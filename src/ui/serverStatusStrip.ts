// Faixa fina do estado do servidor (Tranquilo, Movimentado ou Cheio) no alto da tela inicial, sob o topo.
import { noticeBoard } from './noticeBoard';
import { stripHTML } from './announcementsView';
import './announcements.css';

/**
 * Põe a faixa no começo de `host`; "Saiba mais" chama `openPanel`. Sem estado (servidor antigo ou fora do ar), some; no
 * celular deitado continua, se tiver os botões de Avisos e Novidades (homeShortcuts.ts), que ficam no fim dela.
 */
export function mountServerStatusStrip(host: HTMLElement, openPanel: () => void) {
  const el = document.createElement('div');
  el.className = 'status-strip';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span class="status-main"></span>';
  host.prepend(el);
  const main = el.querySelector<HTMLElement>('.status-main')!;
  let shown = '';
  noticeBoard.subscribe(({ status }) => {
    if (status) el.dataset.level = status.level; else delete el.dataset.level;
    // Só troca o conteúdo quando ele muda: a região é lida pelo leitor de tela a cada troca.
    const html = status ? stripHTML(status) : '';
    if (html !== shown) { main.innerHTML = html; shown = html; }
  });
  el.addEventListener('click', e => { if ((e.target as Element).closest('[data-avisos-open]')) openPanel(); });
  return el;
}
