// A tela do Pacote de opinião: o pacote fechado, as cartas mandadas uma a uma para o Campo, o Cemitério ou o Exílio, o lembrete e o placar da comunidade.
import { esc, manaHTML } from './cardtext';
import { VERSION } from './changelog';
import {
  NOTE_LIMIT, PACK_SIZE, ZONES, ZONE_ORDER, buildPayload, pickAspects, rememberAnswer, sendOpinion, sendPending, shares,
  type Aspect, type CardPick, type PackContext, type Scoreboard, type SendResult, type Zone,
} from '../opinion';
import './opinionPack.css';

const closeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A moldura da carta pela cor do custo: uma cor, a dela; duas ou mais, dourada; nenhuma, incolor. */
export function frameOf(cost: string) {
  const colors = new Set((cost.match(/[WUBRG]/g) ?? []));
  return colors.size === 0 ? 'C' : colors.size > 1 ? 'M' : [...colors][0]!;
}

export function aspectCardHTML(a: Aspect, extra = '') {
  return `<article class="op-card frame-${frameOf(a.custo)}${extra}" data-aspect="${esc(a.id)}">
    <header class="op-card-name"><span>${esc(a.nome)}</span><span class="op-cost">${manaHTML(a.custo)}</span></header>
    <div class="op-card-art"><img src="${esc(a.arte)}" alt="" draggable="false" decoding="async"></div>
    <div class="op-card-type">${esc(a.tipo)}</div>
    <div class="op-card-text"><p>${esc(a.pergunta)}</p></div>
  </article>`;
}

export function sealedHTML() {
  return `<h2 id="opTitle" class="op-title">Pacote de opinião</h2>
    <p class="op-sub">${PACK_SIZE} cartas, cada uma sobre uma parte da mesa. Mande cada carta para o <b>Campo</b> se gostou, para o <b>Cemitério</b> se não gostou, ou para o <b>Exílio</b> se não usou. Leva uns 20 segundos.</p>
    <button type="button" class="op-booster" data-op="open" aria-label="Abrir o pacote">
      <span class="op-booster-strip" aria-hidden="true"></span>
      <span class="op-booster-body" aria-hidden="true"><span class="op-booster-sigil">✦</span><strong>Pacote de Opinião</strong><small>${PACK_SIZE} cartas</small></span>
    </button>
    <p class="op-hint" aria-hidden="true">Toque no pacote para abrir</p>
    <button type="button" class="op-later" data-op="close">Agora não</button>`;
}

const zoneButtonHTML = (z: Zone, n: number, i: number, last?: Aspect) => `<button type="button" class="op-zone z-${z}" data-zone="${z}" aria-label="${ZONES[z].nome}: ${ZONES[z].sentido.toLowerCase()}${n ? ` (${n})` : ''}">
    <span class="op-pile" aria-hidden="true">${last ? `<img src="${esc(last.arte)}" alt="" draggable="false">` : ''}${n ? `<b>${n}</b>` : ''}</span>
    <strong>${ZONES[z].nome}</strong><small>${ZONES[z].sentido}</small><kbd aria-hidden="true">${i + 1}</kbd></button>`;

export function sortHTML(cards: Aspect[], picks: CardPick[]) {
  const current = cards[picks.length]!;
  const zones = ZONE_ORDER.map((z, i) => {
    const mine = picks.filter(p => p.zona === z);
    const last = mine.length ? cards.find(c => c.id === mine[mine.length - 1]!.aspecto) : undefined;
    return zoneButtonHTML(z, mine.length, i, last);
  }).join('');
  return `<header class="op-head"><h2 id="opTitle" class="op-title">Para onde vai esta carta?</h2><span class="op-progress">${picks.length + 1} de ${cards.length}</span></header>
    <div class="op-table">
      <div class="op-card-slot" tabindex="0" aria-describedby="opTip" aria-label="Carta ${picks.length + 1} de ${cards.length}: ${esc(current.nome)}. ${esc(current.pergunta)}">${aspectCardHTML(current, ' deal')}</div>
      <div class="op-zones" role="group" aria-label="Zonas">${zones}</div>
    </div>
    <footer class="op-foot"><button type="button" class="op-undo" data-op="undo"${picks.length ? '' : ' disabled'}>Desfazer</button><p id="opTip" class="op-tip">Arraste a carta para uma zona, toque na zona ou use as teclas 1, 2 e 3.</p></footer>`;
}

/** O pedido do lembrete: com carta no Cemitério, pergunta o que a tiraria de lá. */
export function notePrompt(cards: Aspect[], picks: CardPick[]) {
  const dead = picks.filter(p => p.zona === 'cemiterio').map(p => cards.find(c => c.id === p.aspecto)!).filter(Boolean);
  if (dead.length === 1) return `O que tiraria ${dead[0]!.nome} do cemitério?`;
  if (dead.length > 1) return 'O que tiraria estas cartas do cemitério?';
  return 'Tem algo que você gostaria de ver na mesa?';
}

export function noteHTML(cards: Aspect[], picks: CardPick[]) {
  const piles = ZONE_ORDER.map(z => {
    const names = picks.filter(p => p.zona === z).map(p => cards.find(c => c.id === p.aspecto)?.nome ?? p.aspecto);
    return `<li class="z-${z}"><strong>${ZONES[z].nome}</strong><span>${names.length ? names.map(esc).join(', ') : '—'}</span></li>`;
  }).join('');
  return `<h2 id="opTitle" class="op-title">Texto de lembrete</h2>
    <ul class="op-summary">${piles}</ul>
    <label class="op-note-label" for="opNote">${esc(notePrompt(cards, picks))} <span>(opcional)</span></label>
    <textarea id="opNote" class="op-note" rows="3" maxlength="${NOTE_LIMIT}" placeholder="Escreva com as suas palavras"></textarea>
    <p class="op-status" role="status" aria-live="polite"></p>
    <footer class="op-foot"><button type="button" class="op-undo" data-op="undo">Voltar</button><button type="button" class="arena-btn primary" data-op="send">Enviar opinião</button></footer>`;
}

function scoreRowHTML(a: Aspect, mine: Zone, placar: Scoreboard) {
  const s = shares(placar[a.id]);
  const bar = s ? `<div class="op-bar" aria-hidden="true">${ZONE_ORDER.map(z => `<span class="b-${z}" style="width:${s[z]}%"></span>`).join('')}</div>
      <small><b>${s.campo}% gostaram</b> · ${s.cemiterio}% não gostaram · ${s.exilio}% não usaram · ${s.total} votos</small>`
    : '<small>Poucos votos ainda: o seu está entre os primeiros.</small>';
  return `<li><img src="${esc(a.arte)}" alt="" draggable="false"><div><p><strong>${esc(a.nome)}</strong><span class="op-you z-${mine}">Você: ${ZONES[mine].nome}</span></p>${bar}</div></li>`;
}

export function doneHTML(cards: Aspect[], picks: CardPick[], result: SendResult) {
  const head = '<h2 id="opTitle" class="op-title">Obrigado, conselheiro!</h2>';
  const close = '<footer class="op-foot op-foot-end"><button type="button" class="arena-btn primary" data-op="close">Fechar</button></footer>';
  if (result.status !== 'sent') {
    const text = result.status === 'queued' ? 'Sem conexão com o servidor agora: sua opinião ficou guardada neste aparelho e vai sozinha depois.' : result.text;
    return `${head}<p class="op-sub">${esc(text)}</p>${close}`;
  }
  const rows = picks.map(p => { const a = cards.find(c => c.id === p.aspecto); return a ? scoreRowHTML(a, p.zona, result.placar) : ''; }).join('');
  return `${head}<p class="op-sub">O que a mesa acha destas cartas, nos últimos 90 dias:</p><ul class="op-score">${rows}</ul>${close}`;
}

let open: HTMLElement | null = null;

/** Abre o pacote sobre a tela inicial ou a partida. `onClose` volta com true se o jogador respondeu. */
export function openOpinionPack(ctx: PackContext, onClose?: (answered: boolean) => void) {
  open?.remove();
  void sendPending();
  const returnFocus = document.activeElement as HTMLElement | null;
  const cards = pickAspects(ctx);
  const picks: CardPick[] = [];
  let step: 'sealed' | 'sort' | 'note' | 'done' = 'sealed', busy = false, answered = false;

  const overlay = document.createElement('div');
  overlay.className = 'op-overlay';
  overlay.innerHTML = `<section class="op-dialog" role="dialog" aria-modal="true" aria-labelledby="opTitle">
    <button type="button" class="op-close" data-op="close" aria-label="Fechar">${closeIcon}</button><div class="op-stage"></div>
    <p class="sr-only" aria-live="polite" data-op-live></p></section>`;
  const stage = overlay.querySelector<HTMLElement>('.op-stage')!;
  const live = overlay.querySelector<HTMLElement>('[data-op-live]')!;
  document.body.append(overlay);
  open = overlay;

  function show(next: typeof step, html: string) {
    step = next;
    overlay.dataset.step = next;
    stage.innerHTML = html;
  }

  function close() {
    document.removeEventListener('keydown', keys, true);
    overlay.remove();
    if (open === overlay) open = null;
    returnFocus?.focus?.();
    onClose?.(answered);
  }

  function renderSort() {
    if (picks.length >= cards.length) { show('note', noteHTML(cards, picks)); overlay.querySelector<HTMLElement>('#opNote')?.focus(); return; }
    show('sort', sortHTML(cards, picks));
    overlay.querySelector<HTMLElement>('.op-card-slot')?.focus({ preventScroll: true });
    bindDrag();
  }

  const zoneEl = (z: Zone) => overlay.querySelector<HTMLElement>(`.op-zone[data-zone="${z}"]`)!;

  async function choose(z: Zone) {
    if (busy || step !== 'sort') return;
    busy = true;
    const card = overlay.querySelector<HTMLElement>('.op-card');
    const target = zoneEl(z).querySelector<HTMLElement>('.op-pile');
    const a = cards[picks.length]!;
    picks.push({ aspecto: a.id, zona: z });
    live.textContent = `${a.nome}: ${ZONES[z].nome}, ${ZONES[z].sentido.toLowerCase()}.`;
    zoneEl(z).classList.add('got');
    if (card && target && !reduced() && card.animate) {
      const from = card.getBoundingClientRect(), to = target.getBoundingClientRect();
      const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const scale = Math.max(0.12, to.height / from.height);
      const start = card.style.transform || 'none';
      card.classList.add(`to-${z}`);
      const spin = z === 'cemiterio' ? -14 : z === 'exilio' ? 10 : 0;
      await card.animate([{ transform: start }, { transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(${spin}deg)`, opacity: z === 'exilio' ? 0.2 : 0.95 }],
        { duration: 420, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }).finished.catch(() => {});
    }
    busy = false;
    renderSort();
  }

  function undo() {
    if (busy || !picks.length) return;
    picks.pop();
    renderSort();
  }

  async function send() {
    if (busy) return;
    busy = true;
    const button = overlay.querySelector<HTMLButtonElement>('[data-op="send"]');
    if (button) { button.disabled = true; button.textContent = 'Enviando…'; }
    const nota = overlay.querySelector<HTMLTextAreaElement>('#opNote')?.value ?? '';
    const result = await sendOpinion(buildPayload(ctx, picks, nota, VERSION));
    busy = false;
    if (result.status === 'rejected') {
      const status = overlay.querySelector<HTMLElement>('.op-status');
      if (status) status.textContent = result.text;
      if (button) { button.disabled = false; button.textContent = 'Enviar opinião'; }
      return;
    }
    answered = true;
    rememberAnswer(picks);
    show('done', doneHTML(cards, picks, result));
    overlay.querySelector<HTMLElement>('[data-op="close"].arena-btn')?.focus();
  }

  async function tear() {
    if (busy) return;
    busy = true;
    const booster = overlay.querySelector<HTMLElement>('.op-booster');
    if (booster && !reduced()) {
      booster.classList.add('tearing');
      await new Promise(r => setTimeout(r, 520));
    }
    busy = false;
    renderSort();
  }

  /** Arrastar a carta até uma zona; solta fora, ela volta ao lugar. */
  function bindDrag() {
    const card = overlay.querySelector<HTMLElement>('.op-card');
    if (!card) return;
    card.addEventListener('pointerdown', e => {
      if (e.button !== 0 || busy) return;
      e.preventDefault();
      card.setPointerCapture(e.pointerId);
      card.classList.add('dragging');
      card.classList.remove('deal');
      const x0 = e.clientX, y0 = e.clientY;
      let over: Zone | null = null;
      const zoneAt = (x: number, y: number) => ZONE_ORDER.find(z => {
        const r = zoneEl(z).getBoundingClientRect();
        return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12;
      }) ?? null;
      const move = (m: PointerEvent) => {
        const dx = m.clientX - x0, dy = m.clientY - y0;
        card.style.transform = `translate(${dx}px, ${dy}px) rotate(${Math.max(-12, Math.min(12, dx / 18))}deg)`;
        const z = zoneAt(m.clientX, m.clientY);
        if (z !== over) { if (over) zoneEl(over).classList.remove('hover'); if (z) zoneEl(z).classList.add('hover'); over = z; }
      };
      const up = () => {
        card.removeEventListener('pointermove', move);
        card.removeEventListener('pointerup', up);
        card.removeEventListener('pointercancel', up);
        card.classList.remove('dragging');
        if (over) { zoneEl(over).classList.remove('hover'); void choose(over); return; }
        card.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1)';
        card.style.transform = '';
        card.addEventListener('transitionend', () => { card.style.transition = ''; }, { once: true });
      };
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerup', up);
      card.addEventListener('pointercancel', up);
    });
  }

  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {
      // O foco fica dentro do pacote enquanto ele está aberto.
      const items = [...overlay.querySelectorAll<HTMLElement>('button:not([disabled]), textarea, [tabindex="0"]')];
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1]?.focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0]?.focus(); }
      return;
    }
    if (step !== 'sort' || e.ctrlKey || e.metaKey || e.altKey) return;
    const z = ZONE_ORDER[Number(e.key) - 1];
    if (z) { e.preventDefault(); void choose(z); return; }
    if (e.key === 'Backspace') { e.preventDefault(); undo(); }
  }
  document.addEventListener('keydown', keys, true);

  overlay.addEventListener('click', e => {
    const t = e.target as HTMLElement;
    const z = t.closest<HTMLElement>('[data-zone]')?.dataset.zone as Zone | undefined;
    if (z) { void choose(z); return; }
    const op = t.closest<HTMLElement>('[data-op]')?.dataset.op;
    if (op === 'close') close();
    else if (op === 'open') void tear();
    else if (op === 'undo') undo();
    else if (op === 'send') void send();
    else if (t === overlay && step === 'sealed') close();
  });

  show('sealed', sealedHTML());
  overlay.querySelector<HTMLElement>('.op-booster')?.focus();
  return { close };
}
