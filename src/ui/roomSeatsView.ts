// O que a sala de espera desenha (item 158): os lugares (você, pessoas, bots e vagos), os ajustes da mesa do anfitrião e os ajustes dos bots.
import { cardInfo } from '../cards';
import { DECK_FORMATS, FORMAT_LABEL, hasCommandZone, type DeckFormat } from '../decks';
import type { FRoom, RoomBot } from '../forge/client';
import { cacheGet } from '../scryfall';
import { esc } from './cardtext';
import { bracketLabel, isBracket, BRACKETS } from '../brackets';
import { bracketTitle } from './deckStats';
import { AI_STYLES, aiStyleName } from '../aiStyle';
import { ICON_ROBOT } from './icons';


const ptName = (name: string) => cacheGet(name)?.pt?.name || name;
const artOf = (name: string | undefined) => { const sc = name ? cacheGet(name) : null; return sc ? cardInfo(sc).artCrop : undefined; };

export type RoomPlayer = FRoom['players'][number];
/** O que há em cada lugar da mesa, na ordem dos lugares. */
export type SeatSlot = { kind: 'person'; player: RoomPlayer } | { kind: 'bot'; bot: RoomBot } | { kind: 'open' };

export function seatSlots(room: FRoom): SeatSlot[] {
  const capacity = room.capacity ?? room.config.playerCount ?? 2;
  return Array.from({ length: capacity }, (_, seat): SeatSlot => {
    const player = room.players.find((p, i) => (p.seat ?? i) === seat);
    if (player) return { kind: 'person', player };
    const bot = room.bots?.find(b => b.seat === seat);
    return bot ? { kind: 'bot', bot } : { kind: 'open' };
  });
}

/** Quem criou a sala, antes de começar e fora do Laboratório: só ele mexe nos lugares e na mesa. */
export const isHost = (room: FRoom) => room.seat === 0 && !room.lab && !room.started && room.bots !== undefined;

const forceLabel = (bot: RoomBot) => bot.deck ? (isBracket(bot.bracket) ? bracketLabel(bot.bracket) : '') : isBracket(bot.bracket) ? `até B${bot.bracket}` : 'força da mesa';

/** Pessoa ou bot, no lugar vago ou de bot (só o anfitrião vê). */
const kindToggle = (seat: number, bot: boolean) => `<span class="sala-kind" role="group" aria-label="Lugar ${seat + 1}: pessoa ou bot">`
  + `<button type="button" data-seat-kind="person" data-seat="${seat}" aria-pressed="${!bot}">Pessoa</button>`
  + `<button type="button" data-seat-kind="bot" data-seat="${seat}" aria-pressed="${bot}">Bot</button></span>`;

export function seatHTML(slot: SeatSlot, seat: number, room: FRoom, bubble: string | undefined): string {
  const host = isHost(room), number = `<span class="sala-n">${seat + 1}</span>`;
  if (slot.kind === 'open') {
    return `<li class="room-seat sala-seat open"><span class="seat-art" aria-hidden="true"><span class="seat-plus">+</span></span><span class="seat-info">`
      + `<strong class="seat-name">${number}Lugar vago</strong>${host ? kindToggle(seat, false) : ''}`
      + `<span class="seat-state">${host ? 'Quem entrar pelo convite ou pela lista de Salas senta aqui.' : 'Esperando alguém entrar…'}</span></span></li>`;
  }
  if (slot.kind === 'bot') {
    const { bot } = slot, art = artOf(bot.cover);
    const deck = bot.commander ? bot.commander.split(' + ').map(ptName).join(' + ') : 'Deck aleatório';
    return `<li class="room-seat sala-seat bot"><span class="seat-art${art ? '' : ' robot'}"${art ? ` style="background-image:url('${esc(art)}')"` : ''} aria-hidden="true">${art ? '' : ICON_ROBOT}</span><span class="seat-info">`
      + `<strong class="seat-name">${number}Bot</strong>${host ? kindToggle(seat, true) : ''}`
      + `<span class="seat-commander">${esc(deck)}</span><span class="seat-state">${esc([aiStyleName(bot.style), forceLabel(bot)].filter(Boolean).join(' · '))}</span></span></li>`;
  }
  const { player } = slot, art = artOf(player.cover), me = seat === room.seat;
  const tags = [seat === 0 ? 'Anfitrião' : '', me ? 'Você' : ''].filter(Boolean);
  const commander = player.commander?.split(' + ').map(ptName).join(' + ');
  // Pontes antigas não mandam ready: lá todo mundo entrava com deck.
  const choosing = player.ready === false, confirmed = !choosing && player.confirmed === true;
  const state = !player.connected ? 'Reconectando…' : choosing ? (me ? 'Escolha seu deck' : 'Escolhendo o deck…')
    : confirmed ? (seat === 0 ? '✓ Quer começar' : '✓ Pronto') : player.confirmed === false ? (me || seat === 0 ? '' : 'Ainda não está pronto') : 'Na sala';
  return `<li class="room-seat sala-seat${me ? ' me' : ''}${player.connected ? '' : ' away'}${choosing ? ' choosing' : ''}${confirmed ? ' confirmed' : ''}"><span class="seat-art"${art ? ` style="background-image:url('${esc(art)}')"` : ''} aria-hidden="true"></span><span class="seat-info">`
    + (tags.length ? `<span class="seat-tags">${tags.map(t => `<span>${t}</span>`).join('')}</span>` : '')
    + `<strong class="seat-name">${number}${esc(player.name)}</strong>${commander ? `<span class="seat-commander">${esc(commander)}</span>` : ''}`
    + (isBracket(player.bracket) ? `<span class="deck-bracket seat-bracket" title="${esc(bracketTitle(player.bracket))}">${bracketLabel(player.bracket)}</span>` : '')
    + (state ? `<span class="seat-state">${state}</span>` : '')
    + (me && !room.lab && !room.started ? `<button type="button" class="sala-link" data-room="decks">${choosing ? 'Escolher deck' : 'Trocar deck'}</button>` : '')
    + `</span>${bubble ? `<span class="seat-bubble">${esc(bubble)}</span>` : ''}</li>`;
}

/** − e + ao lado dos lugares: de 2 a 4 nos formatos com zona de comando. */
export function seatCountHTML(room: FRoom): string {
  if (!isHost(room) || !hasCommandZone(room.config.format)) return '';
  const count = room.capacity ?? room.config.playerCount ?? 2, people = room.players.length;
  return `<div class="sala-count" role="group" aria-label="Lugares na mesa"><button type="button" data-room-count="-1" aria-label="Um lugar a menos"${count <= Math.max(2, people) ? ' disabled' : ''}>−</button>`
    + `<button type="button" data-room-count="1" aria-label="Um lugar a mais"${count >= 4 ? ' disabled' : ''}>+</button></div>`;
}

/** O formato, pública ou privada e a duração: o anfitrião muda; os outros veem o texto. */
export function tableControlsHTML(room: FRoom): string {
  const f = room.config.format, length = room.config.matchLength === 'bo3' ? 'Melhor de três' : 'Partida única';
  if (!isHost(room)) return `<p class="sala-kicker">${room.public ? 'Sala pública' : 'Sala privada'} · ${esc(FORMAT_LABEL[f])} · ${length}</p>`;
  const formats = ['commander', ...DECK_FORMATS.filter(x => x !== 'commander')] as DeckFormat[];
  return `<div class="sala-controls">`
    + `<label class="sala-select"><span class="sr-only">Formato</span><select data-room-format>${formats.map(x => `<option value="${x}"${x === f ? ' selected' : ''}>${esc(FORMAT_LABEL[x])}</option>`).join('')}</select></label>`
    + `<span class="sala-seg" role="group" aria-label="Quem pode entrar"><button type="button" data-room-visibility="public" aria-pressed="${!!room.public}">Pública</button><button type="button" data-room-visibility="private" aria-pressed="${!room.public}">Privada</button></span>`
    + `<span class="sala-seg" role="group" aria-label="Duração"><button type="button" data-room-length="bo1" aria-pressed="${room.config.matchLength !== 'bo3'}">Partida única</button><button type="button" data-room-length="bo3" aria-pressed="${room.config.matchLength === 'bo3'}"${hasCommandZone(f) ? ' disabled title="Nos formatos com comandante é sempre uma partida."' : ''}>Melhor de três</button></span>`
    + `</div>`;
}

export interface BotDeckOption { id: string; name: string }
/** O deck pronto do bot, pelo nome que a sala traz; '' é o aleatório. */
export const chosenDeck = (bot: RoomBot | undefined, decks: BotDeckOption[]) => (bot?.deck && decks.find(d => d.name === bot.deck)?.id) || '';

/** Os ajustes de cada bot: deck (aleatório ou um pronto do formato), jeito de jogar e, no aleatório, a força. */
export function botSettingsHTML(room: FRoom, decks: BotDeckOption[], open = false): string {
  const bots = room.bots ?? [];
  if (!isHost(room) || !bots.length) return '';
  const commander = room.config.format === 'commander' || room.config.format === 'precon';
  const rows = bots.map(bot => {
    const deckId = chosenDeck(bot, decks);
    return `<div class="sala-bot-row"><span class="sala-bot-name"><span class="sala-n">${bot.seat + 1}</span>Bot</span>`
      + `<label><span>Deck</span><select data-bot-deck="${bot.seat}"><option value="">Aleatório</option>${decks.map(d => `<option value="${esc(d.id)}"${d.id === deckId ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>`
      + `<label><span>Jeito de jogar</span><select data-bot-style="${bot.seat}">${AI_STYLES.map(s => `<option value="${s.id}"${s.id === bot.style ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>`
      + (commander && !bot.deck ? `<label><span>Força</span><select data-bot-bracket="${bot.seat}"><option value="">Como a mesa</option>${BRACKETS.map(b => `<option value="${b}"${b === bot.bracket ? ' selected' : ''}>Até B${b}</option>`).join('')}</select></label>` : '')
      + `</div>`;
  }).join('');
  return `<details class="sala-bots"${open || bots.some(b => b.deck || b.style !== 'equilibrado' || b.bracket) ? ' open' : ''}><summary>Ajustes dos bots</summary><div class="sala-bot-rows">${rows}</div></details>`;
}

/** O resumo embaixo: quantas pessoas, bots e lugares vagos. */
export function summaryText(room: FRoom): string {
  const slots = seatSlots(room);
  const people = slots.filter(s => s.kind === 'person').length - 1, bots = slots.filter(s => s.kind === 'bot').length, open = slots.filter(s => s.kind === 'open').length;
  const parts = ['Você', people ? `${people} ${people === 1 ? 'pessoa' : 'pessoas'}` : '', bots ? `${bots} ${bots === 1 ? 'bot' : 'bots'}` : ''].filter(Boolean);
  return parts.join(' + ') + (open ? ` · ${open} ${open === 1 ? 'lugar vago' : 'lugares vagos'}` : '');
}
