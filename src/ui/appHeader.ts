// Cabeçalho da tela inicial e de Meus decks: abas, Instagram, Avisos, Novidades, instalar, menu ⋯ e conta.
import { mountChangelog } from './changelog';
import { mountAnnouncements } from './announcementsPanel';
import { installButton } from './pwa';
import { openFeedbackForm } from './feedbackForm';
import { latestMatch } from '../feedback';
import { mountContaMenu } from './contaMenu';
import { mountMaisMenu } from './maisMenu';
import { INSTAGRAM } from './siteFooter';
import { ICON_INSTAGRAM } from './icons';
import './appHeader.css';

export interface AppHeaderOptions {
  active: 'play' | 'decks';
  onPlay(): void;
  onDecks(): void;
  /** Pergunta antes de sair da tela (por exemplo, da sala de espera); `false` fica onde está. */
  beforeNav?(to: 'play' | 'decks' | 'salas'): boolean | Promise<boolean>;
}

/** Shared navigation stays in the same place throughout setup and the deck library. */
export function mountAppHeader(root: HTMLElement, options: AppHeaderOptions) {
  let disabled = false;
  root.classList.add('home-top', 'shared-shell-header');
  root.innerHTML = `<a class="home-brand" href="#" aria-label="Mesa de Duelo — início" data-app-brand><span class="brand-mark" aria-hidden="true"></span><span>Mesa de Duelo</span></a><nav aria-label="Navegação principal"><button type="button" class="home-nav${options.active === 'play' ? ' active' : ''}" ${options.active === 'play' ? 'aria-current="page"' : ''} data-app-nav="play">Jogar</button><button type="button" class="home-nav${options.active === 'decks' ? ' active' : ''}" ${options.active === 'decks' ? 'aria-current="page"' : ''} data-app-nav="decks">Meus decks</button><a class="home-nav salas-nav" href="/salas" data-app-salas>Salas<span class="nav-count" hidden></span></a></nav><div class="home-news"></div><div data-app-tema></div><div data-app-conta></div>`;
  mountChangelog(root.querySelector('.home-news')!);
  root.querySelector('.home-news')!.prepend(installButton());
  // Instagram da mesa, que ensina a jogar com comandantes: logo antes do sino, com a chamada escrita na tela larga e só o
  // ícone na estreita; abre numa aba nova.
  root.querySelector('.home-news > .news')!.insertAdjacentHTML('beforebegin', `<a class="news-btn news-icon insta-btn" href="${INSTAGRAM.link}" target="_blank" rel="noopener noreferrer" aria-label="Como jogar com comandantes, no Instagram ${INSTAGRAM.handle} (abre numa aba nova)" title="Aprenda a jogar com comandantes no Instagram: ${INSTAGRAM.handle}">${ICON_INSTAGRAM}<span class="insta-text">Como jogar com comandantes</span></a>`);
  // Both screens stay mounted: keep disclosure IDs unique for assistive technology.
  const panel = root.querySelector<HTMLElement>('.news-panel')!;
  // O botão de instalar também usa .news-btn: o que abre o painel é o de dentro de .news.
  const disclosure = root.querySelector<HTMLButtonElement>('.news > .news-btn')!;
  panel.id = `news-panel-${options.active}`;
  disclosure.setAttribute('aria-controls', panel.id);
  // Avisos (megafone): entre o Instagram e as Novidades.
  const announcements = mountAnnouncements(root.querySelector('.home-news > .news')!);
  // O menu ⋯ (relatar e tema) e a conta ficam na ponta, depois de Novidades; no celular, ao lado das abas (CSS).
  mountMaisMenu(root.querySelector<HTMLElement>('[data-app-tema]')!, () => {
    panel.hidden = true; disclosure.setAttribute('aria-expanded', 'false');
    openFeedbackForm({ from: 'inicio', match: latestMatch });
  });
  mountContaMenu(root.querySelector<HTMLElement>('[data-app-conta]')!);
  root.addEventListener('click', async event => {
    // Salas é outra página: o link segue normalmente, com a mesma pergunta de sair da sala de espera.
    const salas = (event.target as HTMLElement).closest<HTMLAnchorElement>('[data-app-salas]');
    if (salas) {
      if (disabled) { event.preventDefault(); return; }
      if (!options.beforeNav) return;
      event.preventDefault();
      if (await options.beforeNav('salas')) location.href = salas.href;
      return;
    }
    const target = (event.target as HTMLElement).closest<HTMLElement>('[data-app-nav], [data-app-brand]');
    if (!target) return;
    event.preventDefault();
    if (disabled) return;
    panel.hidden = true; disclosure.setAttribute('aria-expanded', 'false');
    const to = target.dataset.appNav === 'decks' ? 'decks' : 'play';
    if (options.beforeNav && !await options.beforeNav(to)) return;
    if (to === 'decks') options.onDecks(); else options.onPlay();
  });
  return {
    /** Abre o painel de avisos (a faixa do estado e o bloco de Avisos da tela inicial). */
    openAnnouncements: () => announcements.open(),
    /** Abre o painel Novidades (o bloco de Novidades da tela inicial). */
    openNews() { if (panel.hidden) disclosure.click(); disclosure.focus({ preventScroll: true }); },
    /** A contagem ao lado de Salas: quantas salas esperam jogadores e quantas partidas dá para assistir. */
    setRooms(open: number, live: number, text: string) {
      const link = root.querySelector<HTMLAnchorElement>('[data-app-salas]')!, badge = link.querySelector<HTMLElement>('.nav-count')!;
      const total = open + live;
      badge.hidden = !total; badge.textContent = String(total);
      badge.classList.toggle('open', open > 0);
      link.title = text || 'Nenhuma sala aberta agora';
      link.setAttribute('aria-label', text ? `Salas: ${text}` : 'Salas');
    },
    setDisabled(value: boolean) {
      disabled = value;
      root.querySelectorAll<HTMLButtonElement>('[data-app-nav]').forEach(button => { button.disabled = value; });
      root.querySelector('[data-app-brand]')?.setAttribute('aria-disabled', String(value));
    },
  };
}
