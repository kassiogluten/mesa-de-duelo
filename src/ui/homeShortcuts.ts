// Blocos da tela inicial ao lado da última partida: a sala esperando jogadores (quando há), Avisos, Novidades, a Enquete e as dicas dos recursos da mesa.
import { noticeBoard, readIds, unreadCount } from './noticeBoard';
import { shortcutHTML } from './announcementsView';
import { RELEASES, releaseTitle, shotsOf, shotSrc, newsUnseen } from './changelog';
import { esc } from './cardtext';
import { cardInfo } from '../cards';
import type { PublicRoom } from '../forge/client';
import { cacheGet, fetchByNames } from '../scryfall';
import { atalhoSalasHTML, cartasDasSalas, esperando, type Arte } from '../salas/view';
import { ICON_MEGAPHONE } from './icons';
import { loadMyVote, myVote } from '../poll';
import { contaSessao, contasLigadas, onContaChange } from '../conta/session';
import { LOCK_HTML, lockedAttrs } from './loginGate';
import './announcements.css';
import { mountHomeTips, type TipAction } from './homeTips';

/** O item que o bloco de Novidades mostra: o primeiro da versão mais nova que tenha print, ou o primeiro dela. */
export function newestNews() {
  const release = RELEASES[0];
  if (!release) return null;
  const item = release.items.find(i => shotsOf(release.version, i.title).length) ?? release.items[0];
  if (!item) return null;
  return { release, item, shot: shotsOf(release.version, item.title)[0] };
}

/** Como a enquete aparece: sem conta (com o cadeado, abre o login), já votou (atalho para mudar) ou ainda não votou. */
export type PollState = 'locked' | 'voted' | 'open';
export const pollState = (): PollState => !contaSessao() ? 'locked' : myVote() ? 'voted' : 'open';

/** O bloco da enquete: o convite para votar, ou, depois do voto, o atalho para mudar. */
export function pollHTML(state: PollState = pollState()) {
  const voted = state === 'voted', locked = state === 'locked';
  const more = locked ? 'Só com a conta' : voted ? 'Você já votou' : 'Leva menos de um minuto';
  return `<p class="atalho-eyebrow"><span>Enquete</span></p>
    <h2 class="atalho-title">O que devemos melhorar?</h2>
    <p class="atalho-foot"><span class="atalho-more">${more}</span><a class="atalho-link" href="/enquete${voted ? '#mudar' : ''}"${locked ? lockedAttrs('enquete') : ''}>${locked ? LOCK_HTML : ''}${voted ? 'Mudar voto ›' : 'Votar ›'}</a></p>`;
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

const arte: Arte = carta => {
  const sc = cacheGet(carta);
  return { url: sc ? cardInfo(sc).artCrop : undefined, nome: sc?.pt?.name || carta };
};

/**
 * Monta os blocos no fim de `host` (o .home-intro). No celular deitado viram dois botões pequenos (CSS), no fim de
 * `compactHost` (a faixa do estado do servidor), para não gastar mais uma linha da tela.
 */
export function mountHomeShortcuts(host: HTMLElement, opts: { compactHost: HTMLElement; openAnnouncements(): void; openNews(): void; openRoom(code: string): void; onTip(action: TipAction): void; /** Onde as dicas ficam, quando a tela tem um lugar próprio para elas (o Saguão, item 158). */ tipsHost?: HTMLElement }) {
  const el = document.createElement('aside');
  el.className = 'home-shortcuts';
  el.setAttribute('aria-label', 'Salas, avisos, novidades, enquete e dicas');
  // Quem ainda não votou vê a enquete antes de Novidades, à vista sem rolar; depois do voto, ela desce para o fim. Com as
  // contas desligadas no servidor, ninguém vota: o bloco não aparece.
  const voted = pollState() === 'voted';
  const poll = contasLigadas() ? `<section class="atalho atalho-enquete">${pollHTML()}</section>` : '';
  el.innerHTML = `<section class="atalho atalho-salas" aria-label="Salas esperando jogadores" hidden></section>
    <section class="atalho atalho-avisos" hidden></section>
    ${voted ? '' : poll}<section class="atalho atalho-news">${newsHTML()}</section>${voted ? poll : ''}`;
  host.append(el);
  // As dicas ficam embaixo dos blocos; no celular em pé, onde os blocos viram botões, descem para depois das boas-vindas.
  const tips = mountHomeTips({ onAction: opts.onTip });
  const phone = matchMedia('(max-width: 700px) and (min-height: 501px)');
  const placeTips = () => (opts.tipsHost ?? (phone.matches ? host : el)).append(tips.el);
  placeTips();
  phone.addEventListener('change', placeTips);
  const compact = document.createElement('div');
  compact.className = 'atalho-compact';
  compact.innerHTML = `<a class="atalho-pill atalho-pill-salas" href="/salas" hidden><span>Salas</span><span class="atalho-badge"></span></a>
    <button type="button" class="atalho-pill" data-avisos-open>${ICON_MEGAPHONE}<span>Avisos</span><span class="atalho-badge" hidden></span></button>
    <button type="button" class="atalho-pill" data-news-open><span>Novidades</span><span class="atalho-dot" ${newsUnseen() ? '' : 'hidden'}></span></button>
    ${contasLigadas() ? `<a class="atalho-pill atalho-pill-enquete" href="/enquete"><span>Enquete</span><span class="atalho-dot" ${pollState() === 'open' ? '' : 'hidden'}></span></a>` : ''}`;
  opts.compactHost.append(compact);
  // O voto feito em outro aparelho vem do servidor; ao entrar ou sair da conta, o bloco muda junto.
  const drawPoll = () => {
    const block = el.querySelector<HTMLElement>('.atalho-enquete');
    if (block) block.innerHTML = pollHTML();
    const dot = compact.querySelector<HTMLElement>('.atalho-pill-enquete .atalho-dot');
    if (dot) dot.hidden = pollState() !== 'open';
  };
  if (contasLigadas()) {
    void loadMyVote().then(drawPoll);
    onContaChange(() => { drawPoll(); void loadMyVote().then(drawPoll); });
  }
  const avisos = el.querySelector<HTMLElement>('.atalho-avisos')!;
  const badge = compact.querySelector<HTMLElement>('[data-avisos-open] .atalho-badge')!;
  const salas = el.querySelector<HTMLElement>('.atalho-salas')!, salasPill = compact.querySelector<HTMLAnchorElement>('.atalho-pill-salas')!;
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
    // Entrar na sala do bloco: o mesmo caminho do link da página Salas (entra direto, ou pede o nome antes).
    const room = target.closest<HTMLElement>('[data-home-room]')?.dataset.homeRoom;
    if (room) opts.openRoom(room);
    else if (target.closest('[data-avisos-open]')) { e.stopPropagation(); opts.openAnnouncements(); }
    else if (target.closest('[data-news-open]')) {
      // O painel Novidades fecha com clique fora dele: este clique não pode chegar lá.
      e.stopPropagation();
      opts.openNews();
      compact.querySelector<HTMLElement>('.atalho-dot')!.hidden = true;
    }
  };
  el.addEventListener('click', onClick);
  compact.addEventListener('click', onClick);
  let rooms: PublicRoom[] = [];
  const pedidas = new Set<string>();
  const drawRooms = () => {
    const html = atalhoSalasHTML(rooms, arte);
    salas.hidden = !html;
    if (salas.innerHTML !== html) salas.innerHTML = html;
    const open = rooms.filter(esperando).length;
    salasPill.hidden = !open;
    salasPill.querySelector('.atalho-badge')!.textContent = String(open);
    salasPill.setAttribute('aria-label', `Salas: ${open} ${open === 1 ? 'sala esperando' : 'salas esperando'} jogadores`);
  };
  return {
    el,
    /** A lista de salas públicas (a mesma da contagem no topo): mostra a sala mais perto de começar, com a arte do comandante. */
    setRooms(next: PublicRoom[]) {
      rooms = next;
      drawRooms();
      const faltam = cartasDasSalas(next).filter(n => !cacheGet(n) && !pedidas.has(n));
      if (!faltam.length) return;
      faltam.forEach(n => pedidas.add(n));
      void fetchByNames(faltam).then(drawRooms).catch(() => {});
    },
  };
}
