// Como a pilha aparece na mesa: dono, tipo do item, forma de conjurar, custo de lealdade, quem decide enquanto o topo resolve e quais jogadas põem ou tiram itens dela.
import type { FState } from '../forge/client';
import { awaitingDecision } from './awaitingDecision';
import type { PresentationEvent } from './presentationTimeline';

export interface StackPresentation {
  stack: FState['stack'];
  replaying: boolean;
}

/** Real pending effects always win. Recorded public frames are inspection-only playback. */
export function stackPresentation(state: FState, event?: PresentationEvent | null): StackPresentation {
  const live = { stack: state.stack, replaying: false };
  if (state.stack.length || state.gameOver || state.sideboarding || state.question) return live;
  const input = state.input;
  // A later, ordinary priority window must not erase an opponent's coalesced cast.
  // Actual choices still replace playback immediately; no frame supplies game input.
  if (input.opening || input.paying || input.targeting || input.blocking || input.suspendCast || input.selection ||
      input.selectable.length || input.selectableStacks?.length || input.selectablePlayers?.length ||
      (!input.priority && (input.ok.enabled || input.cancel.enabled || input.actionable?.length))) return live;
  const stack = event?.frame?.stack;
  return stack?.length ? { stack, replaying: true } : live;
}

type StackItem = FState['stack'][number];

/**
 * O item do topo está resolvendo e parou numa escolha que ele pede (Devorar, "escolha um nome de carta", "sacrifique
 * uma criatura"): de quem é a escolha. `mine` quando é sua; senão, o nome de quem decide. Nulo fora da resolução.
 */
export function resolvingChoice(s: FState): { mine: true } | { mine: false; name: string } | null {
  const top = s.stack[0];
  if (!top?.resolving || s.gameOver) return null;
  if (s.question || awaitingDecision(s) || (s.input.paying && !s.input.priority)) return { mine: true };
  const other = s.deciding?.find(d => d.player !== s.you && d.kind === 'choice');
  return other ? { mine: false, name: s.players.find(p => p.id === other.player)?.name ?? 'Oponente' } : null;
}

/** A frase do selo do topo enquanto ele espera a escolha. */
export const resolvingChoiceLabel = (c: NonNullable<ReturnType<typeof resolvingChoice>>) => c.mine ? 'Aguardando sua escolha' : `${c.name} está escolhendo`;

/** Why an item is on the stack, as the table labels it. */
export const STACK_KINDS = {
  spell: { label: 'Mágica', mine: 'Sua mágica', by: (who: string) => `Mágica conjurada por ${who}`, icon: '<path d="M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8 6.4 6.4Z"/>' },
  ability: { label: 'Habilidade', mine: 'Sua habilidade ativada', by: (who: string) => `Habilidade ativada por ${who}`, icon: '<path d="M8 2.5a5.5 5.5 0 1 0 5.2 3.7l-1.9.7A3.5 3.5 0 1 1 8 4.5V7l3.5-3.5L8 0Z"/>' },
  trigger: { label: 'Gatilho', mine: 'Seu gatilho', by: (who: string) => `Gatilho de ${who}`, icon: '<path d="M9.5 1 3 9h4l-1 6 6.5-8h-4Z"/>' },
} as const;

/** "Sua mágica", "Gatilho de Ana"... Older bridges send no kind: just the controller's name. */
export function stackOwnerLine(item: StackItem, you: number, owner?: string): string {
  const kind = item.kind && STACK_KINDS[item.kind];
  if (!kind) return owner ?? 'Efeito';
  if (item.controller === you) return kind.mine;
  return owner ? kind.by(owner) : kind.label;
}

type StackCast = NonNullable<StackItem['cast']>;

/** Forma de conjurar: o nome curto do selo e como a frase da galeria começa. */
const CAST_MODES: Record<string, [string, string]> = {
  flashback: ['Flashback', 'Conjurada por flashback'],
  escape: ['Fuga', 'Conjurada por fuga'],
  harmonize: ['Harmonizar', 'Conjurada por harmonizar'],
  beammeup: ['Beam me up', 'Conjurada por Beam me up'],
  retrace: ['Retraçar', 'Conjurada por retraçar'],
  jumpstart: ['Jump-start', 'Conjurada por jump-start'],
  evoke: ['Evocar', 'Conjurada por evocar'],
  dash: ['Dash', 'Conjurada por dash'],
  blitz: ['Blitz', 'Conjurada por blitz'],
  madness: ['Loucura', 'Conjurada por loucura'],
  overload: ['Sobrecarga', 'Conjurada com sobrecarga'],
  bestow: ['Agraciar', 'Conjurada por agraciar'],
  disturb: ['Perturbar', 'Conjurada por perturbar'],
  prowl: ['Rondar', 'Conjurada por rondar'],
  spectacle: ['Espetáculo', 'Conjurada por espetáculo'],
  surge: ['Surto', 'Conjurada por surto'],
  emerge: ['Emergir', 'Conjurada por emergir'],
  mutate: ['Mutação', 'Conjurada por mutação'],
  awaken: ['Despertar', 'Conjurada por despertar'],
  warp: ['Dobra', 'Conjurada por dobra'],
  adventure: ['Aventura', 'Conjurada como aventura'],
  omen: ['Presságio', 'Conjurada como presságio'],
  aftermath: ['Consequência', 'Conjurada a metade de consequência'],
  facedown: ['Virada', 'Conjurada virada para baixo'],
  plotted: ['Tramada', 'Conjurada tramada, sem pagar o custo de mana'],
  foretold: ['Prevista', 'Conjurada prevista, pelo custo previsto'],
};

/** Custos opcionais pagos: o nome curto do selo e o pedaço da frase da galeria. */
const CAST_EXTRAS: Record<string, [string, string]> = {
  buyback: ['Recompra', 'com recompra'],
  entwine: ['Entrelaçada', 'com entrelaçar'],
  bargain: ['Barganha', 'com barganha'],
  gift: ['Presente', 'com o presente prometido'],
  teamwork: ['Em equipe', 'com trabalho em equipe'],
  offering: ['Oferenda', 'por oferenda'],
  flash: ['Lampejo', 'pagando a mais para ter lampejo'],
  extra: ['Custo extra', 'com o custo adicional pago'],
};

/** O que mais pesa no selo pequeno: a forma de conjurar, depois o reforço, os outros opcionais e o X. */
export function stackCastTag(cast?: StackCast): string {
  if (!cast) return '';
  const mode = cast.mode && CAST_MODES[cast.mode]?.[0];
  if (mode) return mode;
  if (cast.kicker) return cast.kicker > 1 ? `Reforçada ×${cast.kicker}` : 'Reforçada';
  const extra = cast.extras?.map(e => CAST_EXTRAS[e]?.[0]).find(Boolean);
  if (extra) return extra;
  return cast.x != null ? `X=${cast.x}` : '';
}

/** O custo de lealdade como a carta o imprime ("+2", "0", "−3"), para o oponente achar qual habilidade foi usada. */
export function stackLoyaltyCost(item: StackItem): string {
  return item.loyalty?.cost.trim().replace(/^-/, '−') ?? '';
}

export function stackLoyaltyTone(item: StackItem): 'up' | 'down' | 'zero' {
  const cost = stackLoyaltyCost(item);
  return cost.startsWith('−') ? 'down' : cost.startsWith('+') ? 'up' : 'zero';
}

/** A linha da habilidade com esse custo no texto da carta ("+2: Cada jogador compra um card." → "Cada jogador compra um card."). */
export function loyaltyLineIn(cardText: string | undefined, cost: string): string {
  const want = cost.trim().replace(/^[−–]/, '-');
  for (const line of (cardText ?? '').split('\n')) {
    const m = line.match(/^\s*\[?([+−–-]?(?:\d+|X))\]?\s*:\s*(.+)$/);
    if (m && m[1]!.replace(/^[−–]/, '-') === want) return m[2]!.trim();
  }
  return '';
}

/** O texto do modo de número `index` (1 é o primeiro) no texto da carta, pelas linhas que começam com "•". */
export function modeLineIn(cardText: string | undefined, index: number): string {
  const bullets = (cardText ?? '').split('\n').map(line => line.match(/^\s*[•●]\s*(.+)$/)?.[1]?.trim()).filter((line): line is string => !!line);
  return bullets[index - 1] ?? '';
}

/** "Habilidade de lealdade +2." para a galeria (o efeito já vem logo abaixo); vazio fora das habilidades de lealdade. */
export function stackLoyaltyLine(item: StackItem): string {
  const cost = stackLoyaltyCost(item);
  if (!cost) return '';
  return item.loyalty?.ultimate ? `Ultimate, habilidade de lealdade ${cost}.` : `Habilidade de lealdade ${cost}.`;
}

/** O selo pequeno: na habilidade de lealdade, o custo dela; senão, a forma de conjurar. */
export function stackTag(item: StackItem): string {
  return stackLoyaltyCost(item) || stackCastTag(item.cast);
}

/** "Mágica · Reforçada", "Habilidade · +2": o tipo do item com a forma de conjurar ou o custo de lealdade, quando houver. */
export function stackBadgeText(item: StackItem): string {
  const kind = item.kind && STACK_KINDS[item.kind];
  const tag = stackTag(item);
  return kind && tag ? `${kind.label} · ${tag}` : kind ? kind.label : tag;
}

/** "Conjurada por flashback, com reforço 2 vezes e com recompra. X = 3." para a galeria; vazio no custo normal. */
export function stackCastLine(cast?: StackCast): string {
  if (!cast) return '';
  const parts = [
    ...(cast.kicker ? [cast.kicker > 1 ? `com reforço ${cast.kicker} vezes` : 'com reforço'] : []),
    ...(cast.extras ?? []).map(e => CAST_EXTRAS[e]?.[1]).filter((p): p is string => !!p),
  ];
  const mode = cast.mode && CAST_MODES[cast.mode]?.[1];
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : parts[0];
  const how = mode && list ? `${mode}, ${list}.` : mode ? `${mode}.` : list ? `Conjurada ${list}.` : '';
  const x = cast.x != null ? `X = ${cast.x}.` : '';
  return [how, x].filter(Boolean).join(' ');
}

/** Quantos itens a pilha tem no quadro do evento (o servidor manda a pilha pública em cada um; ao resolver, já sem o que saiu). */
export const stackDepth = (event: PresentationEvent) => event.frame?.stack?.length ?? 1;
/** O evento põe algo na pilha (mágica conjurada, habilidade ativada ou gatilho). */
export const pushesStack = (event: PresentationEvent) => (event.type === 'spell-cast' || event.type === 'ability-activated') && event.to === 'Stack';
/** O evento tira o item da pilha (resolveu ou foi anulado). */
export const leavesStack = (event: PresentationEvent) => (event.type === 'resolved' || event.type === 'countered') && (event.from === 'Stack' || event.stackId !== undefined) && event.to !== 'Stack';
/** Em que fração do passo da anulada a carta se parte (a camada GPU e o CSS usam o mesmo momento, e o som espera por ele). */
export const COUNTER_BREAK = .42;
