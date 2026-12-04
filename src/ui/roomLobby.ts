// Sala de espera (item 158): a mesa antes de começar, com os lugares de pessoas e bots, os ajustes do anfitrião, o convite e o Começar.
import type { DeckFormat } from '../decks';
import { hasCommandZone } from '../decks';
import type { ChatMessage, ChatState, FRoom, MatchConfig, RoomSaying, RoomVisibility } from '../forge/client';
import { mountRoomChat, type ChatLine } from './roomChat';
import type { AiStyle } from '../aiStyle';
import { cacheGet, fetchByNames } from '../scryfall';
import { esc } from './cardtext';
import { openTableSetup } from './tableSetup';
import { chosenDeck, isHost, seatCountHTML, seatHTML, seatSlots, summaryText, tableControlsHTML, type BotDeckOption } from './roomSeatsView';
import './roomLobby.css';
import { finder } from './dom';

/** Lobby da sala em rede: o que se vê depois de criar ou entrar, até a partida começar. */
export interface RoomLobby {
  render(room: FRoom | null): void;
  /** Balão de mensagem pronta sobre o lugar de quem mandou. */
  say(seat: number, key: RoomSaying): void;
  setStatus(message: string, error: boolean): void;
  /** O chat da sala: a mensagem que chegou, o estado (quem conversa, quem você silenciou), a recusa e a conversa até agora. */
  chatMessage(m: ChatMessage): void;
  chatState(s: ChatState): void;
  chatError(text: string): void;
  chatLines(): ChatLine[];
  /** Onde a tela inicial desenha a prateleira "Seu deck", para escolher ou trocar o deck sem sair da sala. */
  readonly decks: HTMLElement;
}
/** Pessoa ou bot num lugar; o deck do bot pelo id do deck pronto (a tela inicial manda o deck). */
export type SeatChoice = { kind: 'person' } | { kind: 'bot'; deckId?: string; style?: AiStyle; bracket?: number };
export interface RoomLobbyOptions {
  onSay(key: RoomSaying): void;
  onLeave(): void;
  /** Servidores antigos (sem lugares de bot): completa os lugares vazios com computadores e a partida começa. */
  onFillWithComputers(): void;
  /** Pronto (ou não) no próprio lugar; o do anfitrião é o Começar. */
  onReady(on: boolean): void;
  /** Só o anfitrião: pessoa ou bot num lugar vago ou de bot. */
  onSeat(seat: number, choice: SeatChoice): void;
  /** Só o anfitrião: os lugares vagos ganham bots. */
  onFillBots(): void;
  /** Só o anfitrião: tira a pessoa ou o bot de um lugar. */
  onRemove(seat: number): void;
  /** Só o anfitrião: formato, duração, lugares e pública ou privada. */
  onConfig(config: MatchConfig, visibility: RoomVisibility): void;
  /** Os decks prontos que um bot pode usar no formato. */
  botDecks(format: DeckFormat): BotDeckOption[];
  /** O seu nome na mesa, trocado no seu lugar. */
  onRename(name: string): void;
  /** Mensagem do chat da sala; false sem conexão. */
  onChat(text: string): boolean;
  /** Pede ao servidor o estado do chat. */
  onChatState(): void;
}

export const SAYINGS: [RoomSaying, string][] = [['hello', 'Oi, pessoal!'], ['back', 'Já volto'], ['invite', 'Vou chamar mais gente'], ['glhf', 'Boa partida!']];
/** Quanto tempo o balão fica sobre o lugar. */
const SAID_MS = 6000;
/** Igual ao intervalo mínimo da ponte: antes disso, outro clique seria ignorado lá. */
const SAY_EVERY_MS = 1500;
/** Link de convite: abre a tela inicial já na sala (veja o "?sala=" em main.ts). */
export const roomLink = (code: string) => `${location.origin}/?sala=${encodeURIComponent(code)}`;

/** Os menus do topo levam para fora da sala: pergunta antes. "Ficar na sala" vem em foco: na dúvida, ninguém sai. */
export function confirmLeaveRoom(code: string, to: 'play' | 'decks' | 'salas'): Promise<boolean> {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo room-leave';
  dlg.setAttribute('aria-labelledby', 'roomLeaveTitle'); dlg.setAttribute('aria-describedby', 'roomLeaveText');
  dlg.innerHTML = `<h2 id="roomLeaveTitle">Sair da sala ${esc(code)}?</h2>`
    + `<p id="roomLeaveText">Você está esperando jogadores. ${to === 'decks' ? 'Para ir a Meus decks, você sai da sala' : to === 'salas' ? 'Para ver as outras salas, você sai desta' : 'Para voltar à escolha de formato e deck, você sai da sala'}.</p>`
    + `<footer><button type="button" class="arena-btn secondary" data-leave="yes">${to === 'decks' ? 'Sair e ir para Meus decks' : to === 'salas' ? 'Sair e ver as salas' : 'Sair da sala'}</button><button type="button" class="arena-btn primary" data-leave="no">Ficar na sala</button></footer>`;
  document.body.append(dlg);
  return new Promise(resolve => {
    let answer = false;
    dlg.addEventListener('click', e => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-leave]');
      if (btn) { answer = btn.dataset.leave === 'yes'; dlg.close(); }
      else if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => { dlg.remove(); if (!answer && opener?.isConnected) opener.focus({ preventScroll: true }); resolve(answer); });
    dlg.showModal();
    dlg.querySelector<HTMLElement>('[data-leave="no"]')?.focus();
  });
}

/** Antes de tirar uma pessoa da sala. "Cancelar" vem em foco: na dúvida, ninguém sai. */
function confirmRemove(name: string, seatStays: boolean): Promise<boolean> {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo room-leave';
  dlg.setAttribute('aria-labelledby', 'roomRemoveTitle'); dlg.setAttribute('aria-describedby', 'roomRemoveText');
  dlg.innerHTML = `<h2 id="roomRemoveTitle">Tirar ${esc(name)} da sala?</h2>`
    + `<p id="roomRemoveText">${esc(name)} volta à tela inicial, e o lugar ${seatStays ? 'fica vago' : 'sai da mesa'}. Com o código ou o convite, dá para entrar de novo.</p>`
    + `<footer><button type="button" class="arena-btn secondary" data-remove="no">Cancelar</button><button type="button" class="arena-btn primary" data-remove="yes">Tirar da sala</button></footer>`;
  document.body.append(dlg);
  return new Promise(resolve => {
    let answer = false;
    dlg.addEventListener('click', e => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-remove]');
      if (btn) { answer = btn.dataset.remove === 'yes'; dlg.close(); }
      else if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener('close', () => { dlg.remove(); if (!answer && opener?.isConnected) opener.focus({ preventScroll: true }); resolve(answer); });
    dlg.showModal();
    dlg.querySelector<HTMLElement>('[data-remove="no"]')?.focus();
  });
}

export function mountRoomLobby(el: HTMLElement, opts: RoomLobbyOptions): RoomLobby {
  let room: FRoom | null = null;
  /** O balão sobre cada lugar: a frase pronta ou a mensagem do chat de quem mandou. */
  const said = new Map<number, { text: string; timer: ReturnType<typeof setTimeout> }>();
  const requested = new Set<string>();
  let copiedTimer: ReturnType<typeof setTimeout> | undefined;
  /** A estante "Seu deck" aberta por cima dos lugares; abre sozinha enquanto você não tem deck. */
  let decksOpen = false, myDeck = '';
  /** O seu nome sendo editado e o lugar do bot com o balão de ajustes aberto (continuam assim quando a sala muda). */
  let renaming = false, openBot: number | null = null;
  el.innerHTML = `<header class="room-lobby-head sala-head"><div class="sala-title"><p class="room-kicker" id="roomKicker"></p><h1 id="roomTitle"></h1></div>
      <div id="roomControls"></div>
      <div class="sala-invite"><span class="sala-code">Código <strong class="room-lobby-code" id="roomLobbyCode"></strong></span><button type="button" class="arena-btn secondary" data-room="copy">Convidar</button><button type="button" class="arena-btn secondary" data-room="share" hidden>Compartilhar</button><a class="arena-btn secondary" data-room="open-tab" target="_blank" rel="noopener" hidden>Abrir em outra aba</a></div>
      <input id="roomLinkField" class="input-field sala-link-field" readonly aria-label="Link de convite" tabindex="-1">
      <p class="room-share-help" id="roomShareHelp"></p></header>
    <div class="sala-table"><ol class="room-seat-grid sala-seats" id="roomSeatGrid" aria-label="Lugares da mesa"></ol><div id="roomCount"></div></div>
    <section class="sala-chat" id="roomChat" aria-label="Conversa da sala"></section>
    <div class="room-sayings" role="group" aria-labelledby="roomSayingsLabel"><span id="roomSayingsLabel">Mandar para a sala</span>${SAYINGS.map(([key, text]) => `<button type="button" class="ghost-btn" data-say="${key}">${esc(text)}</button>`).join('')}</div>
    <p class="sr-only" id="roomSaid" aria-live="polite"></p>
    <dialog class="sala-decks-dialog" id="roomDrawer" aria-labelledby="roomDecksTitle"><button type="button" class="ghost-btn sala-decks-close" data-room="decks-close" aria-label="Fechar a escolha do deck">✕</button><section class="room-decks" id="roomDecks" aria-labelledby="roomDecksTitle" hidden></section></dialog>
    <footer class="room-lobby-foot sala-foot"><p class="sala-summary" id="roomSummary"></p><p class="room-progress" id="roomProgress"></p><p class="lobby-status" id="roomStatus" role="status" aria-live="polite"></p>
      <div class="sala-actions"><button type="button" class="arena-btn secondary" data-room="leave">Sair</button><button type="button" class="arena-btn secondary" data-room="fill" hidden></button><button type="button" class="arena-btn primary room-ready-btn" data-room="ready" aria-pressed="false" hidden>Pronto</button></div></footer>`;
  const $ = finder(el);
  $('[data-room=share]').hidden = typeof navigator.share !== 'function';

  const chat = mountRoomChat($('#roomChat'), { send: opts.onChat, requestState: opts.onChatState, bubble: (seat, text) => bubble(seat, text) });

  /** Só troca o que mudou: redesenhar à toa fecharia os ajustes abertos e tiraria o foco de quem está escolhendo. */
  const setHTML = (selector: string, html: string) => { const node = $(selector); if (node.dataset.html !== html) { node.innerHTML = html; node.dataset.html = html; } };
  const bubbleOf = (seat: number) => said.get(seat)?.text;
  /** Põe o balão sobre o lugar por alguns segundos (o novo troca o anterior). */
  function bubble(seat: number, text: string) {
    if (!room) return;
    const previous = said.get(seat);
    if (previous) clearTimeout(previous.timer);
    said.set(seat, { text, timer: setTimeout(() => { said.delete(seat); if (room) drawSeats(room); }, SAID_MS) });
    drawSeats(room);
  }
  const drawSeats = (r: FRoom) => {
    const ui = { renaming, openBot, botDecks: isHost(r) ? opts.botDecks(r.config.format) : [] };
    setHTML('#roomSeatGrid', seatSlots(r).map((slot, seat) => seatHTML(slot, seat, r, bubbleOf(seat), ui)).join(''));
  };
  const drawer = $<HTMLDialogElement>('#roomDrawer');
  const setDecksOpen = (open: boolean) => {
    decksOpen = open;
    if (open && !drawer.open && el.isConnected && !el.hidden) drawer.showModal();
    if (!open && drawer.open) drawer.close();
  };
  drawer.addEventListener('close', () => { decksOpen = false; });
  // Tocar fora da estante (no fundo escuro) fecha.
  drawer.addEventListener('click', e => { if (e.target === drawer) drawer.close(); });

  function render(next: FRoom | null) {
    const entering = !room && !!next;
    room = next;
    el.hidden = !next;
    chat.room(next && !next.lab && !next.started ? next : null);
    if (!next) {
      for (const { timer } of said.values()) clearTimeout(timer);
      said.clear(); setDecksOpen(false); myDeck = ''; renaming = false; openBot = null;
      $('#roomStatus').textContent = '';
      return;
    }
    const slots = seatSlots(next), newServer = next.bots !== undefined;
    // O balão fecha se o lugar deixou de ser bot (alguém entrou nele, ou voltou a ser de pessoa).
    if (openBot !== null && !next.bots?.some(b => b.seat === openBot)) openBot = null;
    const mine = next.players.find((p, i) => (p.seat ?? i) === next.seat);
    const open = slots.filter(s => s.kind === 'open').length;
    const choosing = next.players.filter(p => p.ready === false).length;
    // Pontes antigas não mandam confirmed: lá a partida começava sozinha, sem Pronto.
    const usesReady = !next.lab && next.players.some(p => p.confirmed !== undefined);
    const waiting = usesReady ? next.players.filter(p => p !== mine && p.ready !== false && !p.confirmed).length : 0;

    const hostName = next.players.find((p, i) => (p.seat ?? i) === 0)?.name;
    $('#roomTitle').textContent = next.lab ? 'Sala de teste' : next.seat === 0 ? 'Sua mesa' : `Mesa de ${hostName ?? 'quem criou'}`;
    $('#roomKicker').textContent = next.lab ? 'Laboratório' : '';
    setHTML('#roomControls', next.lab ? '' : tableControlsHTML(next));
    setHTML('#roomCount', seatCountHTML(next));
    $<HTMLAnchorElement>('[data-room=open-tab]').hidden = !next.lab;
    $<HTMLAnchorElement>('[data-room=open-tab]').href = roomLink(next.code);
    $('#roomLobbyCode').textContent = next.code;
    $<HTMLInputElement>('#roomLinkField').value = roomLink(next.code);
    $('#roomShareHelp').textContent = next.lab
      ? `Para jogar pelos dois lados, abra o link numa outra aba: ela entra como Jogador 2. Ou mande o link (ou o código ${next.code}) para outra pessoa. A mesa começa como você montou assim que o Jogador 2 entrar.`
      : open ? `Quem abrir o convite vai direto para a sala, ou digita o código ${next.code} em Entrar, na tela inicial.${next.public ? ' A sala também aparece na lista de Salas.' : ''}` : '';
    $('#roomSummary').textContent = next.lab ? '' : summaryText(next);
    $('#roomProgress').textContent = progressText(next, open, choosing, waiting, usesReady);
    drawSeats(next);

    // Completar: com lugares de bot, os vagos ganham bots e a partida espera o Começar; servidor antigo, como antes.
    const fill = $<HTMLButtonElement>('[data-room=fill]');
    fill.hidden = !open || next.seat !== 0 || !!next.lab;
    if (newServer) { fill.disabled = false; fill.title = ''; fill.textContent = 'Completar com bots'; }
    else {
      fill.disabled = choosing > 0 || waiting > 0;
      fill.title = choosing ? 'Espere todos escolherem o deck.' : waiting ? 'Espere todos tocarem em Pronto.' : '';
      fill.textContent = open === 1 ? 'Completar com um bot e começar' : `Completar com ${open} bots e começar`;
    }
    const ready = $<HTMLButtonElement>('[data-room=ready]'), on = !!mine?.confirmed;
    ready.hidden = !usesReady || !mine;
    const startsIt = next.seat === 0 && newServer;
    ready.disabled = mine?.ready === false || (startsIt && open > 0 && !on);
    ready.title = mine?.ready === false ? 'Escolha seu deck antes.' : startsIt && open > 0 ? 'Há lugares vagos: espere alguém entrar ou complete com bots.' : on ? 'Toque de novo se ainda não quiser começar.' : '';
    ready.setAttribute('aria-pressed', String(on));
    ready.textContent = startsIt ? (on ? (waiting ? 'Esperando os outros…' : '✓ Começando') : '▶ Começar') : on ? '✓ Pronto' : 'Pronto';

    // A estante abre sozinha enquanto você escolhe o deck e fecha quando ele chega ao seu lugar.
    const deckNow = mine && mine.ready !== false ? `${mine.commander ?? ''}|${mine.cover ?? ''}` : '';
    // Só abre sozinha ao entrar sem deck ou quando o seu deck deixa de valer (o formato mudou): fechada à mão, fica
    // fechada até você tocar em Escolher deck, mesmo que a sala mude (um lugar trocado para Pessoa, alguém que entra).
    const lacking = !next.lab && !next.started && !!mine && !deckNow;
    if (lacking && (entering || myDeck !== '')) setDecksOpen(true);
    else if (deckNow && deckNow !== myDeck && decksOpen) setDecksOpen(false);
    myDeck = deckNow;

    const covers = [...next.players.map(p => p.cover), ...(next.bots ?? []).map(b => b.cover)];
    const missing = covers.filter((name): name is string => !!name && !cacheGet(name) && !requested.has(name));
    if (missing.length) {
      for (const name of missing) requested.add(name);
      void fetchByNames(missing).then(() => { if (room) drawSeats(room); }).catch(() => {});
    }
    if (entering) { scrollTo({ top: 0 }); $('[data-room=copy]').focus({ preventScroll: true }); }
  }

  function progressText(r: FRoom, open: number, choosing: number, waiting: number, usesReady: boolean) {
    if (r.lab) return `${r.players.length} de ${r.capacity ?? 2} lados na sala.`;
    if (open) return r.seat === 0 && r.bots !== undefined
      ? `${open === 1 ? 'Um lugar vago' : `${open} lugares vagos`}: espere alguém entrar ou complete com bots.`
      : `Esperando ${open === 1 ? 'mais uma pessoa' : `mais ${open} pessoas`} entrar.`;
    if (choosing) return `A partida começa quando ${choosing === 1 ? 'o último jogador escolher' : 'todos escolherem'} o deck.`;
    if (waiting && usesReady) return r.seat === 0 ? `Esperando ${waiting === 1 ? 'mais uma pessoa ficar pronta' : `${waiting} pessoas ficarem prontas`}.` : 'A partida começa quando quem criou a sala tocar em Começar.';
    return r.seat === 0 ? 'Mesa completa: toque em Começar.' : 'Mesa completa: a partida começa quando quem criou a sala tocar em Começar.';
  }

  /** Muda a mesa inteira (formato, lugares, pública, duração), a partir do que a sala tem agora. */
  function configure(change: Partial<MatchConfig> & { visibility?: RoomVisibility }) {
    if (!room) return;
    const { visibility, ...config } = change;
    const format = config.format ?? room.config.format;
    const count = config.playerCount ?? room.capacity ?? room.config.playerCount ?? 2;
    const next: MatchConfig = { ...room.config, ...config, format, ...(hasCommandZone(format) ? { matchLength: 'bo1', playerCount: count } : { playerCount: 2 }) };
    opts.onConfig(next, visibility ?? (room.public ? 'public' : 'private'));
  }

  /** O × de um lugar: o bot sai na hora; a pessoa, depois de confirmar. */
  async function removeSeat(current: FRoom, seat: number) {
    const slot = seatSlots(current)[seat];
    if (!slot || slot.kind === 'open') return;
    if (slot.kind === 'person' && !await confirmRemove(slot.player.name, (current.capacity ?? 2) <= 2)) return;
    if (room && isHost(room)) opts.onRemove(seat);
  }

  /** O Mudar: a janela da mesa com a sala como está; só manda o que mudou. */
  async function changeTable(current: FRoom) {
    const was = { format: current.config.format, visibility: current.public ? 'public' : 'private', matchLength: current.config.matchLength } as const;
    const choice = await openTableSetup(was, 'change');
    if (!choice || !room || !isHost(room) || (choice.format === was.format && choice.visibility === was.visibility && choice.matchLength === was.matchLength)) return;
    configure({ format: choice.format, matchLength: choice.matchLength, visibility: choice.visibility });
  }

  function botChoice(seat: number, change: { deckId?: string; style?: AiStyle; bracket?: number }): SeatChoice {
    const bot = room?.bots?.find(b => b.seat === seat);
    const deckId = 'deckId' in change ? change.deckId : chosenDeck(bot, room ? opts.botDecks(room.config.format) : []);
    const bracket = 'bracket' in change ? change.bracket : bot?.bracket;
    return { kind: 'bot', ...(deckId ? { deckId } : {}), style: change.style ?? bot?.style, ...(bracket ? { bracket } : {}) };
  }

  async function copy() {
    if (!room) return;
    const link = roomLink(room.code), button = $('[data-room=copy]');
    try { await navigator.clipboard.writeText(link); }
    catch { const field = $<HTMLInputElement>('#roomLinkField'); field.classList.add('shown'); field.select(); setStatus('Não deu para copiar daqui: o link ficou selecionado para você copiar.', true); return; }
    button.textContent = 'Link copiado';
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => { button.textContent = 'Convidar'; }, 2000);
  }
  function setStatus(message: string, error: boolean) { $('#roomStatus').textContent = message; $('#roomStatus').classList.toggle('error', error); }
  el.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    const action = target.closest<HTMLElement>('[data-room]')?.dataset.room;
    if (action === 'copy') void copy();
    // Quem fecha a janela de compartilhar sem escolher não precisa de aviso.
    if (action === 'share' && room) void navigator.share({ title: 'Mesa de Duelo', text: `Vem jogar na sala ${room.code}`, url: roomLink(room.code) }).catch(() => {});
    if (action === 'leave') opts.onLeave();
    if (action === 'decks') setDecksOpen(!decksOpen);
    if (action === 'decks-close') setDecksOpen(false);
    if (action === 'ready' && room) { const b = $<HTMLButtonElement>('[data-room=ready]'); if (!b.disabled) opts.onReady(b.getAttribute('aria-pressed') !== 'true'); }
    if (action === 'fill' && room) {
      if (room.bots !== undefined) opts.onFillBots();
      else { $<HTMLButtonElement>('[data-room=fill]').disabled = true; setStatus('Completando a mesa com bots…', false); opts.onFillWithComputers(); }
    }
    const remove = target.closest<HTMLElement>('[data-room-remove]');
    if (remove && room && isHost(room)) { void removeSeat(room, Number(remove.dataset.roomRemove)); return; }
    const botOpen = target.closest<HTMLElement>('[data-bot-open]');
    if (botOpen && room) { const seat = Number(botOpen.dataset.botOpen); openBot = openBot === seat ? null : seat; drawSeats(room); el.querySelector<HTMLElement>('.sala-bot-pop select')?.focus(); return; }
    // Tocar fora do balão fecha.
    if (openBot !== null && room && !target.closest('.sala-bot-pop')) { openBot = null; drawSeats(room); }
    if (action === 'rename' && room) { renaming = true; drawSeats(room); const field = el.querySelector<HTMLInputElement>('[data-rename] input'); field?.focus(); field?.select(); return; }
    const kind = target.closest<HTMLButtonElement>('[data-seat-kind]');
    if (kind && room && kind.getAttribute('aria-pressed') !== 'true') {
      const seat = Number(kind.dataset.seat);
      opts.onSeat(seat, kind.dataset.seatKind === 'bot' ? botChoice(seat, {}) : { kind: 'person' });
    }
    const count = target.closest<HTMLButtonElement>('[data-room-count]');
    if (count && room && !count.disabled && count.getAttribute('aria-disabled') !== 'true') configure({ playerCount: (room.capacity ?? room.config.playerCount ?? 2) + Number(count.dataset.roomCount) });
    if (target.closest('[data-room-setup]') && room && isHost(room)) void changeTable(room);
    const say = target.closest<HTMLButtonElement>('[data-say]');
    if (say && !say.disabled) {
      opts.onSay(say.dataset.say as RoomSaying);
      const buttons = [...el.querySelectorAll<HTMLButtonElement>('[data-say]')];
      for (const b of buttons) b.disabled = true;
      setTimeout(() => { for (const b of buttons) b.disabled = false; }, SAY_EVERY_MS);
    }
  });
  el.addEventListener('change', e => {
    const target = e.target as HTMLSelectElement;
    if (!room) return;
    if (target.matches('[data-bot-deck]')) {
      const seat = Number(target.dataset.botDeck);
      opts.onSeat(seat, botChoice(seat, { deckId: target.value || undefined }));
    }
    if (target.matches('[data-bot-style]')) { const seat = Number(target.dataset.botStyle); opts.onSeat(seat, botChoice(seat, { style: target.value as AiStyle })); }
    if (target.matches('[data-bot-bracket]')) { const seat = Number(target.dataset.botBracket); opts.onSeat(seat, botChoice(seat, { bracket: target.value ? Number(target.value) : undefined })); }
  });
  /** Guarda o nome digitado (vazio volta ao de antes) e sai da edição. */
  function finishRename(save: boolean) {
    if (!renaming || !room) return;
    const name = el.querySelector<HTMLInputElement>('[data-rename] input')?.value.trim() ?? '';
    renaming = false;
    const mine = room.players.find(p => (p.seat ?? -1) === room!.seat);
    if (save && name && name !== mine?.name) opts.onRename(name);
    drawSeats(room);
  }
  el.addEventListener('submit', e => { if ((e.target as HTMLElement).matches('[data-rename]')) { e.preventDefault(); finishRename(true); } });
  el.addEventListener('focusout', e => { if ((e.target as HTMLElement).closest('[data-rename]') && !(e.relatedTarget as HTMLElement | null)?.closest('[data-rename]')) finishRename(true); });
  el.addEventListener('keydown', e => { if (e.key === 'Escape' && renaming) { e.preventDefault(); finishRename(false); } });
  // O balão de ajustes do bot fecha com Esc e com um clique fora dele, em qualquer lugar da página (o topo, o rodapé).
  const closeBot = () => { if (openBot === null || !room) return false; openBot = null; drawSeats(room); return true; };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !renaming && closeBot()) el.querySelector<HTMLElement>('[data-bot-open]')?.focus(); });
  // Pelo caminho do clique, que é o de quando ele aconteceu: o botão que abriu o balão já foi redesenhado e não está mais na página.
  document.addEventListener('click', e => { if (!e.composedPath().includes(el)) closeBot(); });
  return { render, setStatus, decks: $('#roomDecks'), chatMessage: chat.message, chatState: chat.state, chatError: chat.error, chatLines: chat.lines, say(seat, key) {
    if (!room) return;
    bubble(seat, SAYINGS.find(([k]) => k === key)?.[1] ?? '');
    const name = room.players.find((p, i) => (p.seat ?? i) === seat)?.name;
    $('#roomSaid').textContent = `${seat === room.seat ? 'Você' : name ?? 'Alguém'}: ${SAYINGS.find(([k]) => k === key)?.[1] ?? ''}`;
  } };
}
