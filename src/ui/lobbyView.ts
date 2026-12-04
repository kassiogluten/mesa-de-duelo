// A estante "Seu deck" da sala de espera (item 158): os cards dos decks que servem no formato da sala, com o menu de cada um.
import { countEntries, deckSize, FORMAT_LABEL, hasCommandZone, type DeckData, type DeckFormat } from '../decks';
import { esc, pip } from './cardtext';
import { bracketBadgeHTML, deckArt, deckColors, deckPriceHTML } from './deckStats';
import { bracketLabel, deckBracket } from '../brackets';
import { commanderLineHTML } from './deckFilters';
import { ICON_EYE_LOBBY, ICON_MORE, ICON_PENCIL } from './icons';

export const formatName = (f: DeckFormat | null) => f ? FORMAT_LABEL[f] : 'Escolha o formato';

export interface TileContext {
  selectedId: string;
  inRoom: boolean;
  /** O formato escolhido na tela inicial e o da sala de espera, se houver. */
  format: DeckFormat | null;
  roomFormat?: DeckFormat;
  validity(deck: DeckData): string;
  ptName(name: string): string;
}
/** Os cards dos decks, com o menu de cada um (Ver as cartas, Editar). */
export function deckTilesHTML(decks: DeckData[], ctx: TileContext) {
  const { selectedId, inRoom, format, ptName } = ctx;
  return decks.map(d => {
    // Com o selo do formato, a etiqueta "Livre" (todo deck vale no Livre) só repetiria a informação.
    const formatTag = d.builtin && d.format && !hasCommandZone(d.format) ? FORMAT_LABEL[d.format] : d.precon && format !== 'precon' && ctx.roomFormat !== 'precon' ? 'Precon' : '';
    const art = deckArt(d), on = selectedId === d.id, bracket = deckBracket(d), colors = deckColors(d), validity = ctx.validity(d), label = formatTag && validity === 'Livre' ? '' : validity;
    return `<div class="tile-wrap${!d.builtin ? ' personal-tile' : ''}"><button type="button" class="deck-tile${on ? ' on' : ''}" data-deck="${esc(d.id)}" aria-pressed="${on}" aria-label="Escolher ${esc(d.name)}${bracket ? `, ${bracketLabel(bracket)}` : ''}"><span class="tile-cover"><span class="tile-art"${art ? ` style="background-image:url('${esc(art)}')"` : ''}></span>${colors.length ? `<span class="tile-colors">${colors.map(pip).join('')}</span>` : ''}</span><span class="tile-check${on ? '' : ' empty'}" aria-hidden="true">${on ? '✓' : ''}</span><span class="tile-info"><span class="tile-name">${esc(d.name)}</span>${commanderLineHTML(d, ptName, 'tile-commander')}<span class="tile-meta"><span>${deckSize(d) + (hasCommandZone(d.format) ? countEntries(d.commanders ?? []) : 0)} cartas</span>${deckPriceHTML(d, 'tile-price', false)}${bracketBadgeHTML(d, 'tile-format')}${formatTag ? `<span class="tile-format">${esc(formatTag)}</span>` : ''}</span>${label ? `<span class="tile-validity">${esc(label)}</span>` : ''}</span></button><button type="button" class="tile-more" data-tile-menu="${esc(d.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Mais opções de ${esc(d.name)}">${ICON_MORE}</button><div class="tile-menu" role="menu" hidden><button type="button" role="menuitem" data-peek="${esc(d.id)}">${ICON_EYE_LOBBY}Ver as cartas</button>${!d.builtin && !inRoom ? `<button type="button" role="menuitem" data-edit-deck="${esc(d.id)}">${ICON_PENCIL}Editar</button>` : ''}</div></div>`;
  }).join('');
}
/** A prateleira de decks dentro da sala de espera: a explicação, e os seus decks e os prontos que servem no formato dela. */
export function roomDecksHelp(choosing: boolean, ready: boolean, format: DeckFormat) {
  return choosing ? 'Escolhendo o deck…'
    : ready ? `Decks que servem para ${formatName(format)}. Toque em outro para trocar até a partida começar.`
    : `Escolha um deck de ${formatName(format)} para jogar. A partida só começa quando todos tiverem deck.`;
}
/** `query` e `roomFormat` explicam a prateleira vazia: nada na busca, ou nenhum deck no formato da sala. */
export function roomDeckTilesHTML(mine: DeckData[], ready: DeckData[], ctx: TileContext, empty: { query: string; roomFormat: DeckFormat }) {
  const shelf = (title: string, decks: DeckData[]) => decks.length ? `<h3 class="room-decks-group">${title}</h3><div class="deck-tiles">${deckTilesHTML(decks, ctx)}</div>` : '';
  return mine.length || ready.length
    ? shelf('Meus decks', mine) + shelf('Decks prontos', ready)
    : `<p class="shelf-empty">${empty.query ? 'Nenhum deck corresponde à busca.' : `Nenhum deck serve para ${formatName(empty.roomFormat)}.`}</p>`;
}
export const ROOM_DECKS_SHELF = `<header class="shelf-heading"><div><h2 id="roomDecksTitle">Seu deck</h2><p id="roomDecksHelp"></p></div><label class="search room-deck-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg><input id="roomDeckSearch" type="search" placeholder="Buscar um deck" aria-label="Buscar um deck para esta sala"></label></header><div id="roomDeckTiles"></div>`;
