// O que a sala de espera desenha (item 158): os lugares (você, pessoas, bots e vagos), o balão de ajustes de cada bot e os ajustes da mesa do anfitrião.
import { cardInfo } from '../cards';
import { FORMAT_LABEL, hasCommandZone } from '../decks';
import type { FRoom, RoomBot } from '../forge/client';
import { cacheGet } from '../scryfall';
import { esc } from './cardtext';
import { bracketLabel, isBracket, BRACKETS, BRACKET_NAME } from '../brackets';
import { bracketTitle } from './deckStats';
import { AI_STYLES, aiStyleName } from '../aiStyle';
import { ICON_CLOSE, ICON_ROBOT } from './icons';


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
/** O × no canto do lugar, para o anfitrião tirar da mesa a pessoa ou o bot (o próprio lugar não tem). */
const removeButton = (seat: number, who: string) => `<button type="button" class="sala-remove" data-room-remove="${seat}" aria-label="Tirar ${esc(who)} da mesa" title="Tirar da mesa">${ICON_CLOSE}</button>`;

/** O máximo de lugares de uma mesa, e a dica do + quando ela chega lá. */
const MAX_SEATS = 4, FULL_TIP = `A mesa já tem o máximo de ${MAX_SEATS} lugares.`;

/** As duas setas do Trocar deck. */
const ICON_SWAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h13l-3.5-3.5M19 16H6l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const isHost = (room: FRoom) => room.seat === 0 && !room.lab && !room.started && room.bots !== undefined;

/** A força do deck sorteado: perto do bracket escolhido, ou do deck mais forte entre as pessoas da mesa. */
const forceLabel = (bot: RoomBot) => isBracket(bot.bracket) ? bracketLabel(bot.bracket) : bot.deck ? '' : 'força igual à mesa';

/** O que só a tela sabe: o seu nome sendo editado e o balão de ajustes aberto num bot. */
export interface SeatUi { renaming: boolean; openBot: number | null; botDecks: BotDeckOption[] }

/** Pessoa ou bot, no lugar vago ou de bot (só o anfitrião vê). */
const kindToggle = (seat: number, bot: boolean) => `<span class="sala-kind" role="group" aria-label="Lugar ${seat + 1}: pessoa ou bot">`
  + `<button type="button" data-seat-kind="person" data-seat="${seat}" aria-pressed="${!bot}">Pessoa</button>`
  + `<button type="button" data-seat-kind="bot" data-seat="${seat}" aria-pressed="${bot}">Bot</button></span>`;

export function seatHTML(slot: SeatSlot, seat: number, room: FRoom, bubble: string | undefined, ui: SeatUi = { renaming: false, openBot: null, botDecks: [] }): string {
  const host = isHost(room), number = `<span class="sala-n">${seat + 1}</span>`;
  if (slot.kind === 'open') {
    return `<li class="room-seat sala-seat open"><span class="seat-art" aria-hidden="true"><span class="seat-plus">+</span></span><span class="seat-info">`
      + `<strong class="seat-name">${number}Lugar vago</strong>${host ? kindToggle(seat, false) : ''}`
      + `<span class="seat-state">${host ? 'Quem entrar pelo convite ou pela lista de Salas senta aqui.' : 'Esperando alguém entrar…'}</span></span></li>`;
  }
  if (slot.kind === 'bot') {
    const { bot } = slot, art = artOf(bot.cover);
    const deck = bot.commander ? bot.commander.split(' + ').map(ptName).join(' + ') : 'Deck aleatório';
    const open = host && ui.openBot === seat;
    return `<li class="room-seat sala-seat bot${open ? ' pop-open' : ''}"><span class="seat-art${art ? '' : ' robot'}"${art ? ` style="background-image:url('${esc(art)}')"` : ''} aria-hidden="true">${art ? '' : ICON_ROBOT}</span><span class="seat-info">`
      + `<strong class="seat-name">${number}Bot</strong>${host ? kindToggle(seat, true) : ''}`
      + `<span class="seat-commander">${esc(deck)}</span><span class="seat-state">${esc([aiStyleName(bot.style), forceLabel(bot)].filter(Boolean).join(' · '))}</span>`
      + (host ? `<button type="button" class="sala-link" data-bot-open="${seat}" aria-expanded="${open}">Ajustar bot</button>` : '')
      + `</span>${host ? removeButton(seat, `o bot do lugar ${seat + 1}`) : ''}${open ? botPopHTML(bot, room, ui.botDecks) : ''}</li>`;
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
    + (me && ui.renaming ? `<form class="sala-rename" data-rename><span class="sala-n">${seat + 1}</span><input class="input-field" name="name" maxlength="24" value="${esc(player.name)}" aria-label="Seu nome na mesa" autocomplete="nickname"><button type="submit" class="ghost-btn">OK</button></form>`
      : `<strong class="seat-name">${number}${esc(player.name)}${me && !room.lab && !room.started ? `<button type="button" class="sala-edit" data-room="rename" aria-label="Trocar o seu nome" title="Trocar o seu nome">✎</button>` : ''}</strong>`)
    + `${commander ? `<span class="seat-commander">${esc(commander)}</span>` : ''}`
    + (isBracket(player.bracket) ? `<span class="deck-bracket seat-bracket" title="${esc(bracketTitle(player.bracket))}">${bracketLabel(player.bracket)}</span>` : '')
    + (state ? `<span class="seat-state">${state}</span>` : '')
    + (me && !room.lab && !room.started ? `<button type="button" class="sala-deck-btn${choosing ? ' choose' : ''}" data-room="decks">${ICON_SWAP}${choosing ? 'Escolher deck' : 'Trocar deck'}</button>` : '')
    + `</span>${host && !me ? removeButton(seat, player.name) : ''}${bubble ? `<span class="seat-bubble">${esc(bubble)}</span>` : ''}</li>`;
}

/** − e + ao lado dos lugares: de 2 a 4 nos formatos com zona de comando. */
export function seatCountHTML(room: FRoom): string {
  if (!isHost(room) || !hasCommandZone(room.config.format)) return '';
  const count = room.capacity ?? room.config.playerCount ?? 2, people = room.players.length;
  return `<div class="sala-count" role="group" aria-label="Lugares na mesa"><button type="button" data-room-count="-1" aria-label="Um lugar a menos"${count <= Math.max(2, people) ? ' disabled' : ''}>−</button>`
    // No limite, o + fica só marcado como indisponível (desativado, não mostraria a dica ao passar o mouse).
    + (count >= MAX_SEATS
      ? `<button type="button" data-room-count="1" aria-disabled="true" aria-label="Um lugar a mais. ${FULL_TIP}" data-tip="${FULL_TIP}">+</button></div>`
      : `<button type="button" data-room-count="1" aria-label="Um lugar a mais">+</button></div>`);
}

/** O formato, pública ou privada e a duração, num resumo; o anfitrião tem o Mudar, que abre a janela da mesa. */
export function tableControlsHTML(room: FRoom): string {
  const f = room.config.format, length = room.config.matchLength === 'bo3' ? 'Melhor de três' : 'Partida única';
  const summary = `<p class="sala-kicker">${[room.public ? 'Sala pública' : 'Sala privada', esc(FORMAT_LABEL[f]), hasCommandZone(f) ? '' : length].filter(Boolean).join(' · ')}</p>`;
  return isHost(room) ? `<div class="sala-controls">${summary}<button type="button" class="ghost-btn sala-change" data-room-setup aria-label="Mudar o formato e quem pode entrar">Mudar</button></div>` : summary;
}

export interface BotDeckOption { id: string; name: string }
/** O deck pronto do bot, pelo nome que a sala traz; '' é o aleatório. */
export const chosenDeck = (bot: RoomBot | undefined, decks: BotDeckOption[]) => (bot?.deck && decks.find(d => d.name === bot.deck)?.id) || '';

/** O balão de ajustes de um bot: o deck (aleatório ou um pronto do formato), o jeito de jogar e, no aleatório, a força. */
function botPopHTML(bot: RoomBot, room: FRoom, decks: BotDeckOption[]): string {
  const deckId = chosenDeck(bot, decks), commander = room.config.format === 'commander' || room.config.format === 'precon';
  return `<div class="sala-bot-pop" role="group" aria-label="Ajustes do bot do lugar ${bot.seat + 1}">`
    + `<label><span>Deck</span><select data-bot-deck="${bot.seat}"><option value="">Aleatório</option>${decks.map(d => `<option value="${esc(d.id)}"${d.id === deckId ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>`
    + `<label><span>Jeito de jogar</span><select data-bot-style="${bot.seat}">${AI_STYLES.map(st => `<option value="${st.id}"${st.id === bot.style ? ' selected' : ''}>${esc(st.name)}</option>`).join('')}</select></label>`
    + (commander && !bot.deck ? `<label><span>Força do deck sorteado</span><select data-bot-bracket="${bot.seat}"><option value="" title="Perto do deck mais forte entre as pessoas da mesa">Igual à mesa</option>${BRACKETS.map(b => `<option value="${b}"${b === bot.bracket ? ' selected' : ''}>Bracket ${b} · ${BRACKET_NAME[b]}</option>`).join('')}</select></label>` : '')
    + `<button type="button" class="ghost-btn sala-pop-close" data-bot-open="${bot.seat}">Pronto</button></div>`;
}

/** O resumo embaixo: quantas pessoas, bots e lugares vagos. */
export function summaryText(room: FRoom): string {
  const slots = seatSlots(room);
  const people = slots.filter(s => s.kind === 'person').length - 1, bots = slots.filter(s => s.kind === 'bot').length, open = slots.filter(s => s.kind === 'open').length;
  const parts = ['Você', people ? `${people} ${people === 1 ? 'pessoa' : 'pessoas'}` : '', bots ? `${bots} ${bots === 1 ? 'bot' : 'bots'}` : ''].filter(Boolean);
  return parts.join(' + ') + (open ? ` · ${open} ${open === 1 ? 'lugar vago' : 'lugares vagos'}` : '');
}
