// Seus decks recentes na tela inicial: quando cada deck foi jogado (guardado no aparelho), a ordem pelo mais recente entre jogar e editar, e o bloco com os cartões e o atalho para Meus decks.
import { FORMAT_LABEL, type DeckData } from '../decks';
import { KEYS, loadJSON, saveJSON } from '../storage';
import { esc, pip } from './cardtext';
import { deckArt, deckColors } from './deckStats';

/** Quantos decks o bloco mostra, e quantas datas de jogo ficam guardadas. */
export const RECENT_COUNT = 4;
const KEEP_PLAYED = 60;

type Played = Record<string, string>;
const loadPlayed = (): Played => { const m = loadJSON<Played | null>(KEYS.deckPlayed, {}); return m && typeof m === 'object' ? m : {}; };

/** O deck foi para uma mesa agora (partida ou mesa livre). */
export function markDeckPlayed(id: string, now = new Date()) {
  const map = { ...loadPlayed(), [id]: now.toISOString() };
  const kept = Object.entries(map).sort((a, b) => b[1].localeCompare(a[1])).slice(0, KEEP_PLAYED);
  saveJSON(KEYS.deckPlayed, Object.fromEntries(kept));
}

const time = (iso?: string) => { const t = iso ? Date.parse(iso) : NaN; return Number.isFinite(t) ? t : 0; };

/** Os seus decks (não os prontos), do jogado ou editado mais recentemente; os sem data nenhuma ficam por último, na ordem da biblioteca. */
export function recentDecks(decks: DeckData[], played: Played = loadPlayed(), count = RECENT_COUNT): DeckData[] {
  return decks.filter(d => !d.builtin)
    .map((deck, i) => ({ deck, i, at: Math.max(time(deck.updatedAt), time(played[deck.id])) }))
    .sort((a, b) => b.at - a.at || a.i - b.i)
    .slice(0, count).map(x => x.deck);
}

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';

/** O bloco (só quando há decks seus; sem nenhum, a tela não o mostra): o título com o atalho para Meus decks, um cartão por deck (ver o deck e ▶ jogar) e, sobrando lugar, o Montar ou importar. */
export function recentDecksHTML(decks: DeckData[], commander: (deck: DeckData) => string): string {
  const tiles = decks.map(deck => {
    const art = deckArt(deck), colors = deckColors(deck), sub = commander(deck) || (deck.format ? FORMAT_LABEL[deck.format] : '');
    return `<li class="sg-recent-deck"><button type="button" class="sg-recent-open" data-recent-deck="${esc(deck.id)}" aria-label="Ver o deck ${esc(deck.name)}">
      <span class="sg-recent-art"${art ? ` style="background-image:url('${esc(art)}')"` : ''}>${colors.length ? `<span class="tile-colors">${colors.map(pip).join('')}</span>` : ''}</span>
      <span class="sg-recent-name">${esc(deck.name)}</span>${sub ? `<span class="sg-recent-sub">${esc(sub)}</span>` : ''}</button>
      <button type="button" class="sg-recent-play" data-recent-play="${esc(deck.id)}" title="Nova mesa com ${esc(deck.name)}" aria-label="Nova mesa com ${esc(deck.name)}">${PLAY}</button></li>`;
  }).join('');
  const add = decks.length < RECENT_COUNT
    ? `<li class="sg-recent-add"><button type="button" data-lobby="create"><span aria-hidden="true">+</span>Montar deck</button><button type="button" data-lobby="import">Importar lista</button></li>` : '';
  return `<div class="sg-recent-head"><h2 class="sg-eyebrow" id="sgRecentTitle">Seus decks recentes</h2><button type="button" class="atalho-link" data-lobby="library">Meus decks ›</button></div>
    <ul class="sg-recent-list">${tiles}${add}</ul>`;
}
