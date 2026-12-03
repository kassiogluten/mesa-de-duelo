// Blocos de Avisos e de Novidades na tela inicial, ao lado da última partida: atalhos para os dois painéis do topo.
import { noticeBoard, readIds, unreadCount } from './noticeBoard';
import { shortcutHTML } from './announcementsView';
import { RELEASES, releaseTitle, shotsOf, shotSrc, newsUnseen } from './changelog';
import { esc } from './cardtext';
import { ICON_MEGAPHONE } from './icons';
import './announcements.css';

/** O item que o bloco de Novidades mostra: o primeiro da versão mais nova que tenha print, ou o primeiro dela. */
export function newestNews() {
  const release = RELEASES[0];
  if (!release) return null;
  const item = release.items.find(i => shotsOf(release.version, i.title).length) ?? release.items[0];
  if (!item) return null;
  return { release, item, shot: shotsOf(release.version, item.title)[0] };
}

function newsHTML() {
  const news = newestNews();
  if (!news) return '';
  const { release, item, shot } = news;
  return `${shot ? `<img class="atalho-thumb" src="${esc(shotSrc(shot.img))}" alt="" loading="lazy" decoding="async">` : ''}
    <p class="atalho-eyebrow"><span>Novidades</span></p>
    <h2 class="atalho-title">${esc(item.title)}</h2>
    <p class="atalho-foot"><span class="atalho-more">${esc(releaseTitle(release))}</span><button type="button" class="atalho-link" data-news-open>Ver todas ›</button></p>`;
}

/**
 * Monta os dois blocos no fim de `host` (o .home-intro). No celular deitado viram dois botões pequenos (CSS), no fim de
 * `compactHost` (a faixa do estado do servidor), para não gastar mais uma linha da tela.
 */
export function mountHomeShortcuts(host: HTMLElement, opts: { compactHost: HTMLElement; openAnnouncements(): void; openNews(): void }) {
  const el = document.createElement('aside');
  el.className = 'home-shortcuts';
  el.setAttribute('aria-label', 'Avisos e novidades');
  el.innerHTML = `<section class="atalho atalho-avisos" hidden></section>
    <section class="atalho atalho-news">${newsHTML()}</section>`;
  host.append(el);
  const compact = document.createElement('div');
  compact.className = 'atalho-compact';
  compact.innerHTML = `<button type="button" class="atalho-pill" data-avisos-open>${ICON_MEGAPHONE}<span>Avisos</span><span class="atalho-badge" hidden></span></button>
    <button type="button" class="atalho-pill" data-news-open><span>Novidades</span><span class="atalho-dot" ${newsUnseen() ? '' : 'hidden'}></span></button>`;
  opts.compactHost.append(compact);
  const avisos = el.querySelector<HTMLElement>('.atalho-avisos')!;
  const badge = compact.querySelector<HTMLElement>('.atalho-badge')!;
  el.querySelector<HTMLElement>('.atalho-news')!.hidden = !RELEASES.length;
  noticeBoard.subscribe(data => {
    const read = readIds();
    const html = shortcutHTML(data, read);
    avisos.hidden = !html;
    avisos.innerHTML = html;
    avisos.dataset.level = data.status?.level ?? '';
    const unread = unreadCount(data.posts, read);
    badge.hidden = !unread;
    badge.textContent = String(unread);
  });
  const onClick = (e: MouseEvent) => {
    const target = e.target as Element;
    if (target.closest('[data-avisos-open]')) { e.stopPropagation(); opts.openAnnouncements(); }
    else if (target.closest('[data-news-open]')) {
      // O painel Novidades fecha com clique fora dele: este clique não pode chegar lá.
      e.stopPropagation();
      opts.openNews();
      compact.querySelector<HTMLElement>('.atalho-dot')!.hidden = true;
    }
  };
  el.addEventListener('click', onClick);
  compact.addEventListener('click', onClick);
  return el;
}
