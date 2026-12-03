// Botão de avisos (megafone) no topo da tela inicial e de Meus decks, com o número de não lidos, e o painel que ele abre.
import { noticeBoard, markRead, readIds, unreadCount, type BoardData } from './noticeBoard';
import { panelHTML } from './announcementsView';
import { ICON_MEGAPHONE } from './icons';
import './announcements.css';

let mounted = 0;

/** Monta o botão antes de `before` (o botão Novidades); devolve como abrir o painel de fora (a faixa e o bloco da tela inicial). */
export function mountAnnouncements(before: Element) {
  const id = `avisos-panel-${++mounted}`;
  const el = document.createElement('div');
  el.className = 'avisos';
  el.innerHTML = `<button type="button" class="news-btn news-icon avisos-btn" aria-expanded="false" aria-controls="${id}" aria-label="Avisos" title="Avisos">${ICON_MEGAPHONE}<span class="avisos-count" hidden></span></button>
    <div class="avisos-panel avisos-content" id="${id}" role="dialog" aria-label="Avisos" hidden><h2 class="avisos-head">Avisos</h2><div class="avisos-body"></div></div>`;
  before.before(el);
  const btn = el.querySelector<HTMLButtonElement>('.avisos-btn')!;
  const panel = el.querySelector<HTMLElement>('.avisos-panel')!;
  const body = el.querySelector<HTMLElement>('.avisos-body')!;
  const count = el.querySelector<HTMLElement>('.avisos-count')!;

  const render = (data: BoardData) => {
    const unread = unreadCount(data.posts);
    count.hidden = !unread;
    count.textContent = String(unread);
    btn.setAttribute('aria-label', unread ? `Avisos: ${unread} ${unread === 1 ? 'novo' : 'novos'}` : 'Avisos');
    // Aberto, o painel guarda o destaque dos não lidos de quando abriu; só redesenha fechado ou ao abrir.
    if (panel.hidden) body.innerHTML = panelHTML(data, readIds(), Date.now());
  };
  noticeBoard.subscribe(render);

  const toggle = (open: boolean) => {
    if (open) body.innerHTML = panelHTML(noticeBoard.current(), readIds(), Date.now());
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) { markRead(noticeBoard.current().posts); noticeBoard.refresh(); }
  };
  btn.addEventListener('click', () => toggle(panel.hidden));
  document.addEventListener('click', e => {
    if (panel.hidden || el.contains(e.target as Node) || (e.target as Element).closest?.('[data-avisos-open]')) return;
    toggle(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { toggle(false); btn.focus(); } });

  return {
    /** Abre o painel (a faixa e o bloco da tela inicial), com o foco no botão. */
    open() { if (panel.hidden) toggle(true); btn.focus({ preventScroll: true }); },
    close() { if (!panel.hidden) toggle(false); },
  };
}
