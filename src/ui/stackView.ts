// A pilha na mesa: o monte de cartas ao lado do campo (o topo com o selo do tipo, a faixa da habilidade de lealdade ou do
// modo escolhido, o destaque enquanto ele espera uma escolha ao resolver, a aura e as faíscas) e a galeria que abre ao tocar nele.
import type { FCard, FState } from '../forge/client';
import { esc, richText } from './cardtext';
import { countSealsHTML } from './cardCounts';
import { gameChangerBadge, gameChangerCard } from './gameChanger';
import { STACK_KINDS, loyaltyLineIn, modeLineIn, resolvingChoice, resolvingChoiceLabel, stackBadgeText, stackCastLine, stackLoyaltyCost, stackLoyaltyLine, stackLoyaltyTone, stackOwnerLine, stackTag } from './stackPresentation';

/** O que a pilha precisa da mesa. */
export interface StackView {
  /** A carta em tamanho normal. */
  face(c: FCard): string;
  label(c: FCard): string;
  /** Texto em português da carta, quando a mesa o tem. */
  ptText(name: string | undefined): string | undefined;
  playerName(id: number): string;
  you: number | undefined;
  /** "Alvos: …" do item. */
  targetsText(targets: FState['stack'][number]['targets']): string;
}

/** Selo que diz por que o item está na pilha (mágica, habilidade ou gatilho) e, se houver, como foi conjurado ou o custo de lealdade. */
/** Mágica da lista de Game Changers na pilha (não uma habilidade dela): a gema no canto da carta. */
const stackGameChanger = (s: FState, si: FState['stack'][number]) => !si.kind || si.kind === 'spell' ? (gameChangerCard(s, si.source) ? gameChangerBadge() : '') : '';

export function stackKindBadge(si: FState['stack'][number]) {
  const kind = si.kind && STACK_KINDS[si.kind];
  const tag = stackTag(si);
  if (!kind && !tag) return '';
  // No celular, com a forma de conjurar, o ícone já diz o tipo: a palavra sai para o selo caber na pilha estreita.
  const label = kind ? `<span class="stack-kind-label${tag ? ' with-cast' : ''}">${kind.label}${tag ? ' · ' : ''}</span>` : '';
  return `<span class="stack-kind ${si.kind ?? 'spell'}" title="${esc(stackBadgeText(si))}">${kind ? `<svg viewBox="0 0 16 16" aria-hidden="true">${kind.icon}</svg>` : ''}${label}${esc(tag)}</span>`;
}
/** Faixa no pé da carta do topo: qual habilidade de lealdade foi usada, com o custo e o texto dela. */
export function stackLoyaltyStrip(v: StackView, si: FState['stack'][number]) {
  const cost = stackLoyaltyCost(si);
  if (!cost) return '';
  const tone = stackLoyaltyTone(si);
  // O texto em português da carta, quando a mesa o tem; senão, o que o servidor manda.
  const text = (si.loyalty && loyaltyLineIn(v.ptText(si.source?.name), si.loyalty.cost)) || si.loyalty?.text;
  return `<span class="stack-loyalty ${tone}${si.loyalty?.ultimate ? ' ultimate' : ''}"><b class="loyalty-chip ${tone}">${esc(cost)}</b>${text ? `<span>${richText(text)}</span>` : ''}</span>`;
}
/** Faixa no pé da carta do topo: o modo escolhido de uma mágica modal (um por linha, na ordem em que resolvem). */
export function stackModeStrip(v: StackView, si: FState['stack'][number]) {
  if (!si.modes?.length) return '';
  // O texto em português da carta, quando a mesa o tem; senão, o que o servidor manda.
  const pt = v.ptText(si.source?.name);
  const rows = si.modes.map(m => `<span class="stack-mode-row"><b class="mode-chip" title="Modo ${m.index} da carta" aria-label="Modo ${m.index}:">${m.index}</b><span>${richText(modeLineIn(pt, m.index) || m.text)}</span></span>`).join('');
  return `<span class="stack-loyalty stack-mode" title="${si.modes.length > 1 ? 'Modos escolhidos' : 'Modo escolhido'}">${rows}</span>`;
}
/**
 * O efeito de um item da pilha, para ler: numa mágica sem modos, o texto impresso da carta em português (quando a mesa o
 * tem); senão, o texto do Forge sem o "Nome (id) - " da frente. Os alvos e a forma de conjurar continuam em linhas próprias.
 */
export function stackEffectText(v: Pick<StackView, 'ptText'>, si: FState['stack'][number]) {
  const pt = (si.kind ?? 'spell') === 'spell' && !si.modes?.length && !si.loyalty ? v.ptText(si.source?.name) : undefined;
  if (pt) return pt;
  return abilityLineIn(v.ptText(si.source?.name), si) || si.text.replace(/^.+? \(\d+\) - /, '').trim() || si.text;
}
/**
 * Habilidade ativada: a linha dela no texto em português da carta, sem o custo (já pago). Só quando o texto em português
 * tem as mesmas linhas do texto da carta que o servidor conhece; senão, vazio (fica a descrição do servidor).
 */
export function abilityLineIn(ptText: string | undefined, si: FState['stack'][number]): string {
  if (si.kind !== 'ability' || si.line === undefined || !ptText || !si.source?.text) return '';
  const lines = (text: string) => text.split(/\r?\n/).filter(line => line.trim());
  const pt = lines(ptText), en = lines(si.source.text);
  if (pt.length !== en.length) return '';
  const line = pt[si.line]?.trim() ?? '';
  const colon = line.indexOf(': ');
  return (colon > 0 ? line.slice(colon + 2) : line).trim();
}
export function stackFace(v: StackView, si: FState['stack'][number]) {
  // O valor que a carta conta (item 56), atualizado enquanto ela espera na pilha.
  const counted = si.source ? countSealsHTML(si.source, v.playerName, v.you) : '';
  return si.source ? v.face(si.source) + counted : `<div class="stack-effect-face"><span>Efeito na pilha</span><p>${richText(si.text)}</p></div>`;
}
/** Quantos itens o monte mostra em diagonal (os outros só no contador e na galeria). */
const STACK_LAYERS = 4;
/** As faíscas que sobem pelas bordas do monte (stack.css): poucas, cada uma com o seu atraso. */
const STACK_MOTES = Array.from({ length: 6 }, (_, m) => `<i style="--m:${m}"></i>`).join('');
export function stackPanel(v: StackView, s: FState, replaying: boolean, o: { minimized: boolean; galleryOpen: boolean }) {
  const count = s.stack.length;
  const top = s.stack[0];
  if (!top) return '';
  // O topo resolvendo parado numa escolha: ele fica no lugar, aceso, e o selo diz de quem é a vez.
  const waiting = replaying ? null : resolvingChoice(s);
  const topLabel = replaying ? 'Jogada recente' : waiting ? resolvingChoiceLabel(waiting) : 'Resolve primeiro';
  return `<div class="stack-heading"><h2>Pilha</h2><span class="stack-count">${count}</span>${`<button class="stack-size-toggle" data-ui="stack-size" aria-label="${o.minimized ? 'Expandir a pilha' : 'Recolher a pilha para ver o campo'}" aria-expanded="${!o.minimized}">${o.minimized ? '+' : '−'}</button>`}</div>
    <button class="stack-pile ${top.controller === s.you ? 'tone-mine' : 'tone-theirs'}${waiting ? ` awaiting-choice${waiting.mine ? ' mine' : ''}` : ''}" style="--stack-n:${Math.min(count, 6)};--stack-fan:${Math.min(count, STACK_LAYERS) - 1}" data-ui="${replaying ? 'stack-replay' : 'stack-open'}" data-stack="${top.id}" ${replaying ? 'data-stack-replay' : `data-gen="${s.input.gen}" aria-haspopup="dialog" aria-expanded="${o.galleryOpen}" aria-controls="fStackGallery"`} aria-label="${stackBadgeText(top) ? `${esc(stackBadgeText(top))}. ` : ''}${replaying ? `Inspecionar ${top.source ? esc(v.label(top.source)) : 'efeito'}. Reprodução de uma jogada já processada; não está mais na pilha.` : `Abrir a pilha: ${count} ${count === 1 ? 'efeito' : 'efeitos'}. ${top.source ? esc(v.label(top.source)) : 'O efeito do topo'} ${waiting ? `está resolvendo e ${waiting.mine ? 'aguarda a sua escolha' : `${esc(waiting.name)} está escolhendo`}.` : 'resolve primeiro.'}`}">
      <span class="stack-aura" aria-hidden="true"></span><span class="stack-motes" aria-hidden="true">${STACK_MOTES}</span>
      ${s.stack.slice(0, STACK_LAYERS).map((si, i) => `<div class="stack-layer ${si.controller === s.you ? 'mine' : 'theirs'}${!replaying && s.input.selectableStacks?.includes(si.id) ? ' actionable' : ''}" style="--depth:${i}" ${i ? `data-stack="${si.id}"` : ''} aria-hidden="true">${stackFace(v, si)}${i ? '' : stackKindBadge(si) + stackLoyaltyStrip(v, si) + stackModeStrip(v, si) + stackGameChanger(s, si)}</div>`).join('')}
      <span class="stack-top-label">${esc(topLabel)}</span>
    </button><span class="stack-open-hint">${replaying ? 'Clique para inspecionar' : 'Clique para ver a pilha'}</span>`;
}

type StackItem = FState['stack'][number];
/** O que faz dois itens da pilha serem iguais para a galeria: mesmo dono, carta, tipo, efeito, alvos e forma de conjurar. */
const sameKey = (si: StackItem) => JSON.stringify([si.controller, si.kind, si.source?.name, si.text, si.targets, si.cast, si.modes, si.loyalty]);
/**
 * Itens seguidos iguais (uma cadeia de gatilhos de ganho de vida, por exemplo) viram um cartão só, com ×N; no jogo
 * cada um continua resolvendo separado. Um item que dá para escolher como alvo nunca entra num grupo.
 */
export function groupStack(stack: StackItem[], selectable: number[] = []) {
  const groups: { item: StackItem; at: number; count: number }[] = [];
  stack.forEach((si, at) => {
    const last = groups.at(-1);
    if (last && !selectable.includes(si.id) && !selectable.includes(last.item.id) && sameKey(last.item) === sameKey(si)) last.count++;
    else groups.push({ item: si, at, count: 1 });
  });
  return groups;
}

/** A pilha aberta em galeria: um item por vez (os iguais seguidos juntos), na ordem em que resolvem, com efeito, alvos e o que dá para fazer. */
export function stackGalleryHTML(v: StackView, s: FState) {
  const count = s.stack.length;
  return `<section class="stack-gallery" role="dialog" aria-modal="true" aria-labelledby="fStackGalleryTitle" aria-describedby="fStackGalleryHint">
    <header class="stack-gallery-heading"><div><h2 id="fStackGalleryTitle">Pilha <span aria-live="polite">${count}</span></h2><p id="fStackGalleryHint">O primeiro efeito à esquerda resolve primeiro.</p></div><button class="icon-btn" data-ui="stack-close" aria-label="Fechar pilha">Fechar</button></header>
    <ol class="stack-gallery-track" tabindex="0" aria-label="Efeitos em ordem de resolução. Role para ver todos.">${groupStack(s.stack, s.input.selectableStacks).map(({ item: si, at: i, count: copies }) => {
      const selectable = !!s.input.selectableStacks?.includes(si.id);
      const name = si.source ? v.label(si.source) : 'Efeito';
      const owner = s.players.find(p => p.id === si.controller)?.name;
      return `<li class="stack-gallery-item ${si.controller === s.you ? 'mine' : 'theirs'}" data-stack-instance="${si.id}">
        <div class="stack-gallery-order">${copies > 1
          ? `<b>${i + 1}–${i + copies}</b><span>${copies} iguais</span>`
          : `<b>${i + 1}</b><span>${i === 0 ? 'Resolve primeiro' : `${i + 1}º na resolução`}</span>`}</div>
        <button class="stack-gallery-card${selectable ? ' actionable' : ''}" data-stack="${si.id}" data-gen="${s.input.gen}" aria-label="${selectable ? 'Selecionar como alvo' : 'Inspecionar'}: ${esc(name)}${copies > 1 ? `, ${copies} efeitos iguais` : ''}">${stackFace(v, si)}${stackKindBadge(si)}${stackGameChanger(s, si)}${copies > 1 ? `<span class="stack-gallery-copies" title="${copies} efeitos iguais, cada um resolve separado">×${copies}</span>` : ''}</button>
        <div class="stack-gallery-owner">${esc(stackOwnerLine(si, s.you, owner))}</div>
        <div class="stack-gallery-effect" tabindex="0" aria-label="Efeito e alvos de ${esc(name)}">${stackLoyaltyLine(si) ? `<p class="stack-cast">${esc(stackLoyaltyLine(si))}</p>` : ''}<p>${richText(stackEffectText(v, si))}</p>${stackCastLine(si.cast) ? `<p class="stack-cast">${esc(stackCastLine(si.cast))}</p>` : ''}${v.targetsText(si.targets) ? `<p class="stack-targets">${esc(v.targetsText(si.targets))}</p>` : ''}</div>
        <div class="stack-gallery-actions">${selectable ? `<button class="arena-btn primary" data-stack="${si.id}" data-gen="${s.input.gen}">Selecionar como alvo</button>` : ''}${si.source ? `<button class="icon-btn" data-stack-inspect="${si.id}" aria-label="Inspecionar ${esc(name)}">Inspecionar</button>` : ''}</div>
      </li>`;
    }).join('')}</ol>
    <p class="stack-gallery-help">Use ← e → nas cartas para percorrer a pilha. Esc fecha.</p>
  </section>`;
}
