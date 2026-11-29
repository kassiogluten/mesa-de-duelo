// Movimento da tela inicial que depende do estado: a entrada (uma vez por visita), o ✓ e o resumo do deck que acabou de ser escolhido, a pílula dos segmentos e o carregando das artes dos decks.
import { isCardImage } from './imageLoading';

/** A entrada só na primeira vez que a tela inicial aparece na página (voltar de uma partida não repete). */
let entered = false;
/** Artes de deck que já chegaram nesta página: a tela redesenha os cards a cada clique e elas não piscam de novo. */
const readyArt = new Set<string>();
/** Até aqui a arte do aparelho chega e entra direto, sem o brilho (o mesmo prazo das imagens das cartas). */
const SLOW_MS = 140;
const ART = '.tile-art, .welcome-deck-art, .chosen-art';

export interface HomeMotion {
  /** Depois de cada redesenho da tela, com o deck escolhido agora. */
  afterRender(selectedId: string): void;
}

export function createHomeMotion(root: HTMLElement): HomeMotion {
  const screen = root.querySelector<HTMLElement>('.library-home') ?? root;
  if (!entered) {
    entered = true;
    screen.classList.add('home-enter');
    setTimeout(() => screen.classList.remove('home-enter'), 1600);
  }
  watchArt(root);
  const pills = watchPills(root);
  let lastSelected: string | undefined;

  return {
    afterRender(selectedId) {
      // O ✓ salta e o resumo troca só quando o deck muda, não a cada redesenho (filtro, busca, ajustes).
      if (lastSelected !== undefined && selectedId && selectedId !== lastSelected) {
        root.querySelectorAll<HTMLElement>(`.on[data-deck="${CSS.escape(selectedId)}"]`).forEach(el => el.classList.add('picked'));
        const chosen = root.querySelector<HTMLElement>('#chosenDeck');
        if (chosen) replay(chosen, 'swap');
      }
      lastSelected = selectedId;
      pills();
    },
  };
}

function replay(el: HTMLElement, cls: string) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

/** Cada arte de deck que entra na tela: se não chega logo, mostra o brilho até chegar e então entra com fade. */
function watchArt(root: HTMLElement) {
  const seen = new WeakSet<Element>();
  const scan = () => root.querySelectorAll<HTMLElement>(ART).forEach(el => {
    if (seen.has(el)) return;
    seen.add(el);
    const src = /url\(["']?(.*?)["']?\)/.exec(el.style.backgroundImage)?.[1];
    if (!src || !isCardImage(src) || readyArt.has(src)) return;
    const img = new Image();
    img.src = src;
    if (img.complete && img.naturalWidth > 0) { readyArt.add(src); return; }
    let slow = false;
    const timer = setTimeout(() => { slow = true; el.classList.add('art-pending'); }, SLOW_MS);
    const done = (ok: boolean) => {
      clearTimeout(timer);
      if (ok) readyArt.add(src);
      el.classList.remove('art-pending');
      if (ok && slow) el.classList.add('art-in');
    };
    img.onload = () => img.decode().catch(() => {}).then(() => done(true));
    img.onerror = () => done(false);
  });
  // Antes da pintura (o observador roda como microtarefa): o card novo já nasce sabendo se a arte está pronta.
  new MutationObserver(scan).observe(root, { childList: true, subtree: true });
  scan();
}

/** A pílula dos segmentos de uma fileira só: posição e largura do botão escolhido; mede de novo quando o tamanho muda. */
function watchPills(root: HTMLElement): () => void {
  const sync = (seg: HTMLElement) => {
    const buttons = [...seg.querySelectorAll<HTMLElement>(':scope > button')].filter(b => b.offsetParent);
    const oneRow = buttons.length > 1 && buttons.every(b => b.offsetTop === buttons[0]!.offsetTop);
    seg.classList.toggle('has-pill', oneRow);
    if (!oneRow) return;
    const on = buttons.find(b => b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-selected') === 'true');
    seg.style.setProperty('--pill-o', on ? '1' : '0');
    if (on) { seg.style.setProperty('--pill-x', `${on.offsetLeft}px`); seg.style.setProperty('--pill-w', `${on.offsetWidth}px`); }
    if (!seg.classList.contains('pill-ready')) requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.add('pill-ready')));
  };
  const observed = new WeakSet<Element>();
  const resize = new ResizeObserver(entries => entries.forEach(e => sync(e.target as HTMLElement)));
  return () => root.querySelectorAll<HTMLElement>('.match-sidebar .choice-segments').forEach(seg => {
    if (!observed.has(seg)) { observed.add(seg); resize.observe(seg); }
    sync(seg);
  });
}
