// O que a tela inicial (o Saguão, item 158) desenha: Monte sua mesa, a última partida ou as boas-vindas, o lugar das dicas e dos seus decks recentes e as janelas de código e de mesa livre.
import { FORMAT_LABEL, hasCommandZone, type DeckData, type DeckFormat } from '../decks';
import type { MatchConfig, RoomVisibility } from '../forge/client';
import type { AiStyle } from '../aiStyle';
import { esc, pip } from './cardtext';
import { deckArt, deckColors } from './deckStats';
import { cacheGet } from '../scryfall';
import { siteFooterHTML } from './siteFooter';
import './saguao.css';

/** A ilustração do Monte sua mesa: a mesa de taverna sob o lampião, com os quatro lugares e as cinco cores de mana (pintada para a mesa, não é arte de carta). */
const TABLE_ART = `<img class="table-art" src="${import.meta.env?.BASE_URL ?? '/'}saguao/mesa-taverna.webp" alt="" width="1832" height="859" decoding="async" fetchpriority="high">`;

/** Um lugar da última mesa, para refazê-la: pessoa (espera alguém) ou bot, com o deck pronto pelo id. */
export type LastSeat = { kind: 'person' } | { kind: 'bot'; deckId?: string; style?: AiStyle; bracket?: number };
/** A última mesa que você criou e começou: o Jogar de novo a monta igual. */
export interface LastTable { config: MatchConfig; visibility: RoomVisibility; seats: LastSeat[]; deckId: string }

export function parseLastTable(raw: string | null): LastTable | null {
  try {
    const t = JSON.parse(raw ?? 'null');
    return t && typeof t.deckId === 'string' && t.config?.format && Array.isArray(t.seats) ? t as LastTable : null;
  } catch { return null; }
}

/** "Commander · você + 3 bots", "Standard · você + 1 pessoa". */
export function tableSummary(t: LastTable): string {
  const bots = t.seats.filter(s => s.kind === 'bot').length, people = t.seats.length - bots;
  const who = ['você', people ? `${people} ${people === 1 ? 'pessoa' : 'pessoas'}` : '', bots ? `${bots} ${bots === 1 ? 'bot' : 'bots'}` : ''].filter(Boolean).join(' + ');
  return `${FORMAT_LABEL[t.config.format]} · ${who}`;
}

/** A mesa padrão do Nova mesa: Commander de 4 (ou o formato e os lugares da última), você e bots nos outros lugares. */
export function newTable(last: LastTable | null, deckId: string): LastTable {
  const format: DeckFormat = last?.config.format ?? 'commander';
  const count = hasCommandZone(format) ? last?.config.playerCount ?? 4 : 2;
  return { config: { format, matchLength: hasCommandZone(format) ? 'bo1' : last?.config.matchLength ?? 'bo1', playerCount: count }, visibility: 'private', seats: Array.from({ length: count - 1 }, () => ({ kind: 'bot' as const })), deckId };
}

/** O esqueleto: o topo, o Saguão e a sala de espera (que ocupa o lugar do Saguão enquanto você está nela). */
export function lobbyHTML() {
  return `<div class="lobby library-home saguao-home"><div class="mat" aria-hidden="true"></div>
    <header class="home-top"></header>
    <main class="home-content"><div class="saguao" id="saguao"><h1 class="sr-only">Jogar</h1>
      <div class="sg-row">
        <section class="sg-hero" aria-labelledby="sgHeroTitle">${TABLE_ART}<span class="sg-live" id="sgLive" hidden></span>
          <div class="sg-hero-text"><h2 id="sgHeroTitle">Monte sua mesa</h2><p>Você e mais três: chame amigos, complete com bots ou os dois. O formato e quem pode entrar você escolhe ao abrir a mesa.</p>
            <p class="sg-free">Só quer testar um deck? <button type="button" class="link-btn" data-lobby="free">Mesa livre</button></p></div>
          <div class="sg-hero-actions"><button type="button" class="arena-btn primary big" data-lobby="new">Nova mesa</button><div class="sg-split" role="group" aria-label="Entrar numa sala"><button type="button" class="arena-btn secondary big" data-lobby="code" title="Entrar com o código ou o convite">Entrar</button><a class="arena-btn secondary big" href="/salas" data-lobby-salas>Ver salas</a></div></div>
        </section>
        <section class="sg-last" id="sgLast" aria-live="polite"></section>
      </div>
      <div class="sg-row sg-row2"><div class="sg-main"><section class="sg-dicas" id="sgDicas" aria-label="Dicas"></section><section class="atalho sg-recent" id="sgRecent" aria-labelledby="sgRecentTitle"></section></div><div class="sg-side" id="sgSide"></div></div>
      <p class="lobby-status sg-status" id="status" role="status" aria-live="polite"></p>
      <p class="sg-cards-error" id="cardsError" hidden>Não deu para carregar as artes de alguns decks. <button type="button" class="link-btn" data-lobby="retry-cards">Tentar de novo</button></p>
    </div>
    <section class="room-lobby" id="roomLobby" aria-label="Sala de espera" hidden></section></main>${siteFooterHTML()}</div>`;
}

/** O comandante do deck pelo nome em português, quando a carta já chegou (com dois, os dois). */
export const commanderName = (deck: DeckData) => deck.commanders?.map(c => cacheGet(c.name)?.pt?.name || c.name).join(' + ') || '';

/** Sua última partida: a arte grande do comandante (sem comandante, a capa do deck), o nome dele, o resumo da mesa e o Jogar de novo. */
export function lastTableHTML(t: LastTable, deck: DeckData): string {
  const art = deckArt(deck), commander = commanderName(deck);
  return `<span class="sg-last-art"${art ? ` style="background-image:url('${esc(art)}')"` : ''} aria-hidden="true"></span>
    <div class="sg-last-text"><p class="sg-eyebrow">Sua última partida</p><h2>${esc(deck.name)}</h2>${commander ? `<p class="sg-last-commander">${esc(commander)}</p>` : ''}<p class="sg-last-summary">${esc(tableSummary(t))}</p></div>
    <button type="button" class="arena-btn primary big sg-again" data-lobby="again">▶ Jogar de novo</button>`;
}

/** Quem ainda não jogou: quatro decks para começar, cada um com o jeito de jogar, e o Jogar com bots. */
export function welcomeHTML(decks: { deck: DeckData; plan: string }[], selectedId: string): string {
  const chosen = decks.find(d => d.deck.id === selectedId) ?? decks[0];
  return `<p class="sg-eyebrow">Bem-vindo à Mesa de Duelo</p><h2>Escolha seu primeiro deck</h2>
    <div class="sg-welcome-decks" role="group" aria-label="Decks para começar">${decks.map(({ deck }) => {
      const on = deck.id === chosen?.deck.id, art = deckArt(deck), colors = deckColors(deck);
      // A arte é a do comandante, e o nome dele vem embaixo do deck.
      const commander = commanderName(deck);
      return `<button type="button" class="sg-welcome-deck${on ? ' on' : ''}" data-welcome-deck="${esc(deck.id)}" aria-pressed="${on}"><span class="sg-welcome-art"${art ? ` style="background-image:url('${esc(art)}')"` : ''}>${colors.length ? `<span class="tile-colors">${colors.map(pip).join('')}</span>` : ''}</span><span class="sg-welcome-name">${esc(deck.name)}</span>${commander ? `<span class="sg-welcome-commander">${esc(commander)}</span>` : ''}</button>`;
    }).join('')}</div>
    <p class="sg-welcome-plan">${esc(chosen?.plan ?? '')}</p>
    <button type="button" class="arena-btn primary big sg-again" data-lobby="welcome-play">▶ Jogar com bots</button>`;
}

/** A janela do Entrar com código: nome e código (4 letras para jogar, 8 para assistir a uma partida contra bots). */
export function codeDialogHTML(name: string, code: string): string {
  return `<form method="dialog" class="sg-code-form"><h2 id="sgCodeTitle">Entrar com código</h2>
    <label>Seu nome<input class="input-field" name="name" maxlength="24" autocomplete="nickname" value="${esc(name)}" required></label>
    <label>Código da sala<input class="input-field sg-code-input" name="code" maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(code)}" required></label>
    <p class="sg-dialog-status" role="status" aria-live="polite"></p>
    <footer><button type="button" class="arena-btn secondary" data-code="cancel">Cancelar</button><button type="submit" class="arena-btn primary">Entrar</button></footer></form>`;
}

/** A janela da mesa livre: o deck para testar, sem regras automáticas e sem servidor. */
export function freeDialogHTML(decks: DeckData[], selectedId: string): string {
  return `<form method="dialog" class="sg-code-form"><h2 id="sgFreeTitle">Mesa livre</h2><p class="sg-dialog-help">Para testar um deck sozinho, movendo as cartas à mão, sem regras automáticas.</p>
    <label>Deck<select class="input-field" name="deck">${decks.map(d => `<option value="${esc(d.id)}"${d.id === selectedId ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>
    <footer><button type="button" class="arena-btn secondary" data-code="cancel">Cancelar</button><button type="submit" class="arena-btn primary">Abrir</button></footer></form>`;
}
