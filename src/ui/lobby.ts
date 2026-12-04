// Tela inicial (o Saguão, item 158): Nova mesa, Entrar com código, Jogar de novo e a mesa livre, e a sala de espera de cada partida.
import { EVENTS, KEYS, PREFIXES, load, save } from '../storage';
import { allDecks, DECK_FORMATS, hasCommandZone, isPrecon, readyDeckFits, loadUserDecks, saveUserDecks, type DeckData, type DeckFormat } from '../decks';
import { FORGE_URL, RequestError, type MatchConfig, type DeckValidation, type RoomInfo, type FRoom, type PublicRoom, type RoomSaying, type RoomVisibility } from '../forge/client';
import { cacheGet, fetchByNames, fetchPrintings } from '../scryfall';
import { mountAppHeader } from './appHeader';
import { mountServerStatusStrip } from './serverStatusStrip';
import { mountHomeShortcuts } from './homeShortcuts';
import { openDeckPreview } from './deckPreview';
import type { DeckTab } from '../deckView/view';
import type { TipAction } from './homeTips';
import { joinableRooms, watchableRooms } from './publicRooms';
import { contagemTexto } from '../salas/view';
import { confirmLeaveRoom, mountRoomLobby, type RoomLobby } from './roomLobby';
import { chosenDeck, seatSlots } from './roomSeatsView';
import type { AiStyle } from '../aiStyle';
import { deckArt, missingCardData } from './deckStats';
import { validateDeckLocal } from './deckRules';
import { matchesQuery } from './deckFilters';
import { ROOM_DECKS_SHELF, roomDeckTilesHTML, roomDecksHelp, type TileContext } from './lobbyView';
import { recentDecks, recentDecksHTML } from './recentDecks';
import { codeDialogHTML, commanderName, freeDialogHTML, lastTableHTML, lobbyHTML, newTable, parseLastTable, welcomeHTML, type LastSeat, type LastTable } from './saguaoView';
import { attachTileMenus } from './tileMenus';
import { createFirstVisitTour } from './firstVisitTour';
import { openTableSetup, parseTableSetup } from './tableSetup';
import { WELCOME_DECKS, welcomeDecks } from './welcomeView';
import './deckFilters.css';
import './lobby.css';
import { prefsChanged } from '../conta/sync';
import { finder } from './dom';
import { countFunnel } from '../funnel';
export { deckArt, deckColors, deckCover } from './deckStats';

type DeckAction = 'library' | 'create' | 'import';
/** Pessoa ou bot num lugar, com o deck pronto do bot. */
export type SeatChoice = { kind: 'person' } | { kind: 'bot'; deck?: DeckData; style?: AiStyle; bracket?: number };
export interface Lobby {
  refresh(): void;
  setStatus(msg: string, error?: boolean): void;
  setBusy(busy: boolean): void;
  showRoom(room: FRoom | null): void;
  roomSay(seat: number, key: RoomSaying): void;
  /** O chat da sala de espera (mensagem, estado, recusa e a conversa até agora, que segue na partida). */
  readonly roomChat: Pick<RoomLobby, 'chatMessage' | 'chatState' | 'chatError' | 'chatLines'>;
  /** Link de convite (?sala=CÓDIGO): busca a sala e entra, como pelo código. */
  openRoomLink(code: string): void;
  /** Vindo da página Salas (?criar-sala=1): a janela Nova mesa, com Pública marcada. */
  openCreateRoom(): void;
  /** O tour da tela inicial, pelo menu ⋯ (Como jogar). */
  startTour(): void;
}
export interface LobbyOptions {
  /** Mesa livre: sem servidor e sem regras automáticas. */
  onFreePlay(you: DeckData, format: DeckFormat): void;
  /** Cria a sala; you null escolhe o deck lá dentro (onChooseRoomDeck); seats são os lugares 2 em diante. */
  onHost(you: DeckData | null, name: string, url: string, config: MatchConfig, visibility: RoomVisibility, code: string, seats?: SeatChoice[]): Promise<void>;
  onJoin(you: DeckData | null, name: string, code: string, url: string): Promise<void>;
  /** Na sala de espera: escolhe ou troca o deck; recusa com o motivo. */
  onChooseRoomDeck(deck: DeckData): Promise<void>;
  /** Entrar numa sala de teste do Laboratório: sem deck, cada lado joga com as cartas do cenário. */
  onJoinLab(code: string, name: string, url: string): Promise<void>;
  /** Assistir à partida já começada de uma sala, sem deck e sem assento. */
  onWatch(code: string, name: string, url: string): Promise<void>;
  onValidate(deck: DeckData, format: DeckFormat, url: string): Promise<DeckValidation>;
  onLookup(code: string, url: string): Promise<RoomInfo>;
  /** Salas públicas na ponte, com lugar ou em andamento. */
  onListRooms(url: string): Promise<PublicRoom[]>;
  onCancelRoom(): void;
  onSay(key: RoomSaying): void;
  /** Servidores antigos: o anfitrião completa os lugares vazios com computadores. */
  onFillWithComputers(): void;
  /** Pronto (ou não) na sala de espera; o do anfitrião é o Começar. */
  onReady(on: boolean): void;
  /** Só o anfitrião: pessoa ou bot num lugar (item 158), com o deck pronto escolhido para o bot. */
  onRoomSeat(seat: number, choice: SeatChoice): void;
  /** Só o anfitrião: os lugares vagos ganham bots. */
  onRoomBots(): void;
  /** Só o anfitrião: tira a pessoa ou o bot de um lugar. */
  onRoomRemove(seat: number): void;
  /** Mensagem do chat da sala de espera; false sem conexão. */
  onRoomChat(text: string): boolean;
  /** Pede o estado do chat da sala. */
  onRoomChatState(): void;
  /** Só o anfitrião: formato, duração, lugares e pública ou privada. */
  onRoomConfig(config: MatchConfig, visibility: RoomVisibility): void;
  /** O seu nome na sala de espera. */
  onRoomName(name: string): void;
  onDecks(action?: DeckAction, format?: DeckFormat): void;
  onEditDeck(deckId: string): void;
}
/** A contagem de Salas no cabeçalho se atualiza com menos pressa que a lista aberta. */
const ROOM_COUNT_EVERY_MS = 30_000;
/** Os sorteados evitam O/0 e I/1, mas quem escolhe o código pode usar qualquer letra ou número. */
const ROOM_CODE = /^[A-Z0-9]{4}$/;
const WATCH_CODE = /^[A-Z0-9]{8}$/;

export function mountLobby(root: HTMLElement, opts: LobbyOptions): Lobby {
  let busy = false, waitingRoom: FRoom | null = null;
  // Na sala de espera: o deck com que você está sentado ('' enquanto escolhe), a busca da estante e o pedido em andamento.
  let roomDeckId = '', roomQuery = '', choosingDeck = false;
  /** Jogar de novo (e as boas-vindas) só de bots: começa assim que a sala chega com o seu deck. */
  let autoStart = false;
  /** O deck com que você criou a mesa, para a estante da sala marcá-lo. */
  let hostingDeck = '';
  let welcomeId = WELCOME_DECKS[0]!.id;
  const ptName = (name: string) => cacheGet(name)?.pt?.name || name;
  const url = () => load(KEYS.forgeUrl) || FORGE_URL;
  const playerName = () => load(KEYS.name)?.trim() || 'Jogador';
  root.innerHTML = lobbyHTML();
  const $ = finder(root);
  /** Se o deck serve no formato, pelos mesmos critérios da lista de decks, sem esperar o servidor. */
  const fitsIn = (deck: DeckData, f: DeckFormat) => f === 'precon' ? isPrecon(deck) : !(hasCommandZone(deck.format) && f !== deck.format) && !(deck.builtin && !readyDeckFits(deck, f)) && validateDeckLocal(deck, f).status !== 'invalid';
  const rememberedDeck = (f: DeckFormat) => { const id = load(PREFIXES.deck + f) ?? (f === 'free' ? load(KEYS.deckLegacy) : null); return allDecks().find(d => d.id === id && fitsIn(d, f)); };
  const botDecks = (f: DeckFormat) => allDecks().filter(d => d.builtin && fitsIn(d, f)).map(d => ({ id: d.id, name: d.name }));

  const roomLobby = mountRoomLobby($('#roomLobby'), {
    onSay: key => opts.onSay(key), onFillWithComputers: () => opts.onFillWithComputers(),
    onReady: on => { if (on) rememberTable(); opts.onReady(on); },
    onLeave: () => { opts.onCancelRoom(); waitingRoom = null; refresh(); },
    onSeat: (seat, choice) => {
      if (choice.kind === 'person') { opts.onRoomSeat(seat, choice); return; }
      const { deckId, ...rest } = choice;
      opts.onRoomSeat(seat, { ...rest, ...(deckId ? { deck: allDecks().find(d => d.id === deckId) } : {}) });
    },
    onFillBots: () => opts.onRoomBots(),
    onRemove: seat => opts.onRoomRemove(seat),
    onConfig: (config, visibility) => {
      // A próxima Nova mesa vem marcada com a escolha mais recente, feita na janela ou pelo Mudar da sala.
      save(KEYS.tableSetup, JSON.stringify({ format: config.format, visibility, matchLength: config.matchLength }));
      opts.onRoomConfig(config, visibility);
    },
    botDecks,
    onRename: name => { save(KEYS.name, name); prefsChanged(); opts.onRoomName(name); },
    onChat: text => opts.onRoomChat(text),
    onChatState: () => opts.onRoomChatState(),
  });
  // Na sala de espera os avisos (alguém voltou, erro do servidor) aparecem nela.
  const setStatus = (message: string, error = false) => { $('#status').textContent = message; $('#status').classList.toggle('error', error); roomLobby.setStatus(message, error); };

  // ---------- A última mesa ----------
  const lastTable = () => parseLastTable(load(KEYS.lastTable));
  /** A mesa que o Jogar de novo refaz: a última que você começou, ou, para quem já jogou antes, você e bots com o deck lembrado. */
  function againTable(): { table: LastTable; deck: DeckData } | null {
    const last = lastTable();
    const table = last ?? (load(KEYS.played) ? playedTable() : null);
    const deck = table && allDecks().find(d => d.id === table.deckId && fitsIn(d, table.config.format));
    return table && deck ? { table, deck } : null;
  }
  /** Quem já jogou, mas nunca criou uma mesa (só entrou na de alguém): você e bots, com o deck lembrado (o de Commander primeiro). */
  function playedTable(): LastTable | null {
    const f = (['commander', ...DECK_FORMATS.filter(x => x !== 'commander')] as DeckFormat[]).find(x => rememberedDeck(x));
    if (!f) return null;
    const count = hasCommandZone(f) ? 4 : 2;
    return newTable({ config: { format: f, matchLength: 'bo1', playerCount: count }, visibility: 'private', seats: [], deckId: '' }, rememberedDeck(f)!.id);
  }
  /** Quem criou a sala tocou em Começar: a mesa fica guardada para o Jogar de novo. */
  function rememberTable() {
    const r = waitingRoom;
    if (!r || r.seat !== 0 || r.lab || r.bots === undefined || !roomDeckId) return;
    const decks = botDecks(r.config.format);
    const seats: LastSeat[] = seatSlots(r).slice(1).map(slot => slot.kind === 'bot'
      ? { kind: 'bot', ...(chosenDeck(slot.bot, decks) ? { deckId: chosenDeck(slot.bot, decks) } : {}), style: slot.bot.style, ...(slot.bot.bracket ? { bracket: slot.bot.bracket } : {}) }
      : { kind: 'person' });
    const table: LastTable = { config: r.config, visibility: r.public ? 'public' : 'private', seats, deckId: roomDeckId };
    save(KEYS.lastTable, JSON.stringify(table));
  }

  // ---------- Criar e entrar ----------
  /** Cria a sala com a mesa dada; `start` começa sozinha quando todos os outros lugares são bots. */
  async function createTable(table: LastTable, o: { start?: boolean; code?: string } = {}) {
    if (busy || waitingRoom) return;
    const deck = allDecks().find(d => d.id === table.deckId && fitsIn(d, table.config.format)) ?? rememberedDeck(table.config.format) ?? null;
    const seats: SeatChoice[] = table.seats.map(s => s.kind === 'person' ? s : { kind: 'bot', style: s.style, bracket: s.bracket, deck: s.deckId ? allDecks().find(d => d.id === s.deckId) : undefined });
    autoStart = !!o.start && !!deck && table.seats.every(s => s.kind === 'bot');
    hostingDeck = deck?.id ?? '';
    setBusy(true); setStatus('Criando a mesa…');
    countFunnel('deck');
    try { await opts.onHost(deck, playerName(), url(), table.config, table.visibility, o.code ?? '', seats); setStatus(''); }
    catch (error) { autoStart = false; setStatus(error instanceof Error ? error.message : 'Não foi possível criar a mesa.', true); }
    finally { setBusy(false); }
  }
  /** Nova mesa: a janela pergunta formato, quem pode entrar e duração (com a última escolha marcada) e só então cria a sala. */
  async function newMesa(o: { visibility?: RoomVisibility; code?: string; deck?: DeckData } = {}) {
    if (busy || waitingRoom) return;
    const last = lastTable(), saved = parseTableSetup(load(KEYS.tableSetup));
    // Vindo de um deck (Seus decks recentes): o formato dele já vem marcado.
    const deckFormat = o.deck?.format && o.deck.format !== 'free' ? o.deck.format : undefined;
    const choice = await openTableSetup({
      format: deckFormat ?? saved.format ?? last?.config.format ?? 'commander',
      visibility: o.visibility ?? saved.visibility ?? 'private',
      matchLength: saved.matchLength ?? last?.config.matchLength ?? 'bo1',
    }, 'create', o.code);
    if (!choice || busy || waitingRoom) return;
    save(KEYS.tableSetup, JSON.stringify(choice));
    // Os lugares da última mesa com comandante; vindo de um formato de dois, a mesa de quatro.
    const playerCount = hasCommandZone(choice.format) ? (last && hasCommandZone(last.config.format) ? last.config.playerCount ?? 4 : 4) : 2;
    const t = newTable({ config: { format: choice.format, matchLength: choice.matchLength, playerCount }, visibility: choice.visibility, seats: [], deckId: '' }, (o.deck && fitsIn(o.deck, choice.format) ? o.deck.id : rememberedDeck(choice.format)?.id) ?? '');
    void createTable({ ...t, visibility: choice.visibility }, { code: o.code });
  }

  /** Entra pelo código: sala esperando (com o deck lembrado, se servir), partida começada para assistir, ou sala de teste. */
  async function joinByCode(code: string, name: string, say: (text: string, error?: boolean) => void): Promise<boolean | 'missing'> {
    if (WATCH_CODE.test(code)) { await opts.onWatch(code, name, url()); return true; }
    if (!ROOM_CODE.test(code)) { say('O código da sala tem 4 letras ou números.', true); return false; }
    let info: RoomInfo;
    try { info = await opts.onLookup(code, url()); }
    catch (error) {
      if (error instanceof RequestError && error.reason === 'room-not-found') return 'missing';
      throw error;
    }
    if (info.lab) { await opts.onJoinLab(info.code, 'Jogador 2', url()); return true; }
    // A partida já começada abre para assistir.
    if (!info.available && info.started) { await opts.onWatch(code, name, url()); return true; }
    if (!info.available) { say(`A sala ${info.code} já está completa.`, true); return false; }
    await opts.onJoin(rememberedDeck(info.config.format) ?? null, name, code, url());
    return true;
  }

  /** A janela do Entrar com código (o link de convite abre com o código já preenchido). */
  function openCodeDialog(code = '', autoJoin = false) {
    if (busy || waitingRoom) return;
    const dlg = document.createElement('dialog');
    dlg.className = 'conta-dialogo sg-dialog';
    dlg.setAttribute('aria-labelledby', 'sgCodeTitle');
    dlg.innerHTML = codeDialogHTML(load(KEYS.name) ?? '', code);
    document.body.append(dlg);
    const form = dlg.querySelector('form')!, status = dlg.querySelector<HTMLElement>('.sg-dialog-status')!;
    const nameField = form.elements.namedItem('name') as HTMLInputElement, codeField = form.elements.namedItem('code') as HTMLInputElement;
    const say = (text: string, error = false) => { status.textContent = text; status.classList.toggle('error', error); };
    codeField.addEventListener('input', () => { codeField.value = codeField.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
    dlg.addEventListener('click', e => {
      const action = (e.target as HTMLElement).closest<HTMLElement>('[data-code]')?.dataset.code;
      if (action === 'cancel' || e.target === dlg) dlg.close();
      // A sala do link que ainda não existe: abre com esse código, pública, para quem convidou entrar.
      if (action === 'create') { dlg.close(); void newMesa({ visibility: 'public', code: codeField.value }); }
    });
    dlg.addEventListener('close', () => dlg.remove());
    async function submit() {
      const name = nameField.value.trim(), roomCode = codeField.value.trim().toUpperCase();
      if (!name) { say('Digite seu nome: é como os outros vão ver você na mesa.', true); nameField.focus(); return; }
      save(KEYS.name, name); prefsChanged();
      say('Buscando a sala…');
      for (const b of form.querySelectorAll('button')) b.disabled = true;
      try {
        const result = await joinByCode(roomCode, name, say);
        if (result === true) { dlg.close(); return; }
        if (result === 'missing') {
          status.innerHTML = '';
          status.append(`A sala ${roomCode} não existe. `);
          const create = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn', textContent: `Criar a sala ${roomCode}` });
          create.dataset.code = 'create';
          status.append(create);
          status.classList.add('error');
        }
      } catch (error) { say(error instanceof Error ? error.message : 'Não foi possível entrar na sala.', true); }
      finally { for (const b of form.querySelectorAll('button')) b.disabled = false; }
    }
    form.addEventListener('submit', e => { e.preventDefault(); void submit(); });
    dlg.showModal();
    (code && nameField.value ? codeField : nameField).focus();
    if (autoJoin && code && nameField.value.trim()) void submit();
  }

  /** A janela da mesa livre: escolhe o deck e abre. */
  function openFreeDialog() {
    if (busy || waitingRoom) return;
    const decks = [...allDecks().filter(d => !d.builtin), ...allDecks().filter(d => d.builtin)];
    if (!decks.length) { opts.onDecks('create'); return; }
    const dlg = document.createElement('dialog');
    dlg.className = 'conta-dialogo sg-dialog';
    dlg.setAttribute('aria-labelledby', 'sgFreeTitle');
    dlg.innerHTML = freeDialogHTML(decks, rememberedDeck('free')?.id ?? rememberedDeck('commander')?.id ?? decks[0]!.id);
    document.body.append(dlg);
    const form = dlg.querySelector('form')!;
    dlg.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-code=cancel]') || e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => dlg.remove());
    form.addEventListener('submit', e => {
      e.preventDefault();
      const deck = decks.find(d => d.id === (form.elements.namedItem('deck') as HTMLSelectElement).value);
      if (!deck) return;
      save(PREFIXES.deck + 'free', deck.id);
      dlg.close();
      opts.onFreePlay(deck, 'free');
    });
    dlg.showModal();
  }

  // ---------- Desenho ----------
  /** Os decks da última partida cujas cartas já foram pedidas, para não pedir de novo a cada redesenho. */
  const artRequested = new Set<string>();
  function renderLast() {
    const el = $('#sgLast'), again = againTable();
    el.classList.toggle('welcome', !again);
    if (again) {
      el.innerHTML = lastTableHTML(again.table, again.deck);
      // Deck que chegou depois (da conta, de outra aba, ou montado agora): sem os dados do comandante não há arte; busca e redesenha.
      if (!deckArt(again.deck) && !artRequested.has(again.deck.id)) {
        artRequested.add(again.deck.id);
        void fetchByNames([...(again.deck.commanders ?? []), ...again.deck.cards].map(c => c.name)).then(renderLast).catch(() => {});
      }
      return;
    }
    const decks = welcomeDecks(allDecks());
    el.innerHTML = decks.length ? welcomeHTML(decks, welcomeId) : '';
    el.hidden = !decks.length;
  }
  function refresh() {
    header.setDisabled(busy);
    $('#saguao').hidden = !!waitingRoom;
    renderLast();
    // Sem decks seus o bloco some: nada de lugar vazio na tela inicial.
    const recent = recentDecks(allDecks());
    $('#sgRecent').hidden = !recent.length;
    $('#sgRecent').innerHTML = recent.length ? recentDecksHTML(recent, commanderName) : '';
    for (const b of root.querySelectorAll<HTMLButtonElement>('#saguao [data-lobby], #saguao [data-welcome-deck], #saguao [data-recent-deck], #saguao [data-recent-play]')) b.disabled = busy;
    roomLobby.render(waitingRoom);
    renderRoomDecks();
  }
  const setBusy = (value: boolean) => { busy = value; refresh(); };

  // ---------- Seu deck, dentro da sala ----------
  /** O seu lugar na sala de espera, com o deck escolhido ou não. */
  const mySeat = () => waitingRoom?.players.find((p, i) => (p.seat ?? i) === waitingRoom!.seat);
  const tileContext = (selectedId: string): TileContext => ({ selectedId, inRoom: true, format: waitingRoom?.config.format ?? null, roomFormat: waitingRoom?.config.format, validity: () => '', ptName });
  /** Os decks que servem para o formato da sala: os seus primeiro, depois os prontos (os do formato antes dos outros). */
  function roomDecks() {
    const f = waitingRoom!.config.format, decks = allDecks().filter(d => fitsIn(d, f) && matchesQuery(d, roomQuery, ptName));
    return { mine: decks.filter(d => !d.builtin), ready: decks.filter(d => d.builtin).sort((a, b) => Number(b.format === f) - Number(a.format === f)) };
  }
  /** A estante inteira só é montada ao entrar na sala: digitar na busca redesenha só os cards, sem perder o foco. */
  function renderRoomDecks() {
    const el = roomLobby.decks, show = !!waitingRoom && !waitingRoom.lab && !waitingRoom.started;
    el.hidden = !show;
    if (!show) { el.innerHTML = ''; return; }
    if (!el.firstChild) {
      el.innerHTML = ROOM_DECKS_SHELF;
      $<HTMLInputElement>('#roomDeckSearch').value = roomQuery;
    }
    renderRoomDeckTiles();
  }
  function renderRoomDeckTiles() {
    if (!waitingRoom || !$('#roomDeckTiles')) return;
    const f = waitingRoom.config.format, ready = mySeat()?.ready !== false;
    // Pontes antigas não mandam ready: o deck com que se entrou continua marcado.
    const selectedId = ready ? roomDeckId : '';
    $('#roomDecksHelp').textContent = roomDecksHelp(choosingDeck, ready, f);
    const focusedDeck = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('#roomDeckTiles [data-deck]')?.dataset.deck;
    const { mine, ready: templates } = roomDecks();
    $('#roomDeckTiles').innerHTML = roomDeckTilesHTML(mine, templates, tileContext(selectedId), { query: roomQuery, roomFormat: f });
    for (const tile of root.querySelectorAll<HTMLButtonElement>('#roomDeckTiles [data-deck]')) tile.disabled = choosingDeck;
    if (focusedDeck) root.querySelector<HTMLElement>(`#roomDeckTiles [data-deck="${CSS.escape(focusedDeck)}"]`)?.focus({ preventScroll: true });
  }
  /**
   * Abre a tela de detalhes do deck (na aba `tab`), com Escolher e, nos prontos, Fazer a minha versão. Na sala, escolher
   * senta com ele; na tela inicial, ele fica lembrado para a próxima Nova mesa.
   */
  function peekDeck(deck: DeckData, tab?: DeckTab) {
    const f = waitingRoom?.config.format ?? (hasCommandZone(deck.format) ? deck.format! : 'commander');
    const pick = (d: DeckData) => { if (waitingRoom) void chooseInRoom(d); else { save(PREFIXES.deck + f, d.id); refresh(); } };
    // No Precon o deck vai como saiu da caixa: sem fazer a sua versão.
    openDeckPreview(deck, { selected: deck.id === (waitingRoom ? roomDeckId : rememberedDeck(f)?.id), onPick: () => pick(deck), onCopy: deck.builtin && f !== 'precon' ? () => {
      const copy: DeckData = { ...structuredClone(deck), id: crypto.randomUUID(), name: `${deck.name} — minha versão`, builtin: false, sourceTemplateId: deck.id };
      const result = saveUserDecks([...loadUserDecks(), copy]); pick(copy);
      if (!result.ok) setStatus(result.error, true);
    } : undefined }, tab);
  }
  /** Senta com o deck escolhido na sala (ou troca o de antes). */
  async function chooseInRoom(deck: DeckData) {
    if (!waitingRoom || choosingDeck || (deck.id === roomDeckId && mySeat()?.ready !== false)) return;
    choosingDeck = true; setStatus(`Escolhendo ${deck.name}…`); renderRoomDeckTiles();
    countFunnel('deck');
    try {
      await opts.onChooseRoomDeck(deck);
      roomDeckId = deck.id;
      // Fica lembrado como o deck do formato.
      if (waitingRoom) save(PREFIXES.deck + waitingRoom.config.format, deck.id);
      setStatus('');
    } catch (error) { setStatus(error instanceof Error ? error.message : 'Não foi possível escolher este deck.', true); }
    finally { choosingDeck = false; renderRoomDeckTiles(); }
  }

  // ---------- Cliques ----------
  const tileMenus = attachTileMenus(root);
  root.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    const menuButton = target.closest<HTMLButtonElement>('[data-tile-menu]');
    if (menuButton) { tileMenus.toggle(menuButton); return; }
    tileMenus.close();
    const editId = target.closest<HTMLButtonElement>('[data-edit-deck]')?.dataset.editDeck;
    if (editId && !busy && loadUserDecks().some(d => d.id === editId)) { opts.onEditDeck(editId); return; }
    const welcome = target.closest<HTMLButtonElement>('[data-welcome-deck]')?.dataset.welcomeDeck;
    if (welcome && !busy) { welcomeId = welcome; renderLast(); root.querySelector<HTMLElement>(`[data-welcome-deck="${CSS.escape(welcome)}"]`)?.focus(); return; }
    // Seus decks recentes: o cartão abre o deck; o ▶, a Nova mesa com ele.
    const recent = target.closest<HTMLButtonElement>('[data-recent-deck], [data-recent-play]');
    if (recent && !recent.disabled && !waitingRoom) {
      const deck = allDecks().find(d => d.id === (recent.dataset.recentDeck ?? recent.dataset.recentPlay));
      if (deck && recent.dataset.recentPlay) void newMesa({ deck }); else if (deck) peekDeck(deck);
      return;
    }
    const picked = target.closest<HTMLElement>('#roomDeckTiles [data-deck]')?.dataset.deck;
    if (picked && !busy && waitingRoom) { const deck = allDecks().find(d => d.id === picked); if (deck) void chooseInRoom(deck); return; }
    const peek = target.closest<HTMLElement>('[data-peek]')?.dataset.peek;
    if (peek && !busy && waitingRoom) { const deck = allDecks().find(d => d.id === peek); if (deck) peekDeck(deck); return; }
    // Como jogar, no rodapé: o mesmo tour do menu ⋯.
    // No quadro seguinte: o mesmo clique, chegando ao documento, fecharia o tour que acabou de abrir.
    if (target.closest('[data-footer-tour]')) { requestAnimationFrame(startTour); return; }
    const action = target.closest<HTMLButtonElement>('[data-lobby]');
    if (!action || action.disabled) return;
    const what = action.dataset.lobby;
    if (!busy && !waitingRoom && ['library', 'create', 'import'].includes(what ?? '')) opts.onDecks(what as DeckAction);
    if (what === 'new') void newMesa();
    if (what === 'code') openCodeDialog();
    if (what === 'free') openFreeDialog();
    if (what === 'retry-cards') loadCards();
    if (what === 'again') { const again = againTable(); if (again) void createTable(again.table, { start: true }); }
    if (what === 'welcome-play') {
      const deck = allDecks().find(d => d.id === welcomeId);
      if (deck) { save(PREFIXES.deck + 'commander', deck.id); void createTable(newTable(null, deck.id), { start: true }); }
    }
  });
  root.addEventListener('input', e => {
    const target = e.target as HTMLInputElement;
    if (target.id === 'roomDeckSearch') { roomQuery = target.value.trim(); renderRoomDeckTiles(); }
  });

  const header = mountAppHeader($('.home-top'), { active: 'play', onPlay: () => {}, onDecks: () => { if (!busy && !waitingRoom) opts.onDecks('library'); },
    async beforeNav(to) {
      if (!waitingRoom) return true;
      if (!await confirmLeaveRoom(waitingRoom.code, to) || !waitingRoom) return false;
      opts.onCancelRoom(); waitingRoom = null; refresh();
      return !busy;
    } });
  // O estado do servidor vira um selo no topo; a sala mais perto de começar, o aviso em vigor e a novidade ficam ao lado das dicas.
  const strip = mountServerStatusStrip(root.querySelector<HTMLElement>('.home-top .home-news') ?? $('.home-top'), header.openAnnouncements);
  const shortcuts = mountHomeShortcuts($('#sgSide'), { compactHost: strip, openAnnouncements: header.openAnnouncements, openNews: header.openNews, openRoom: code => openCodeDialog(code, true), onTip, tipsHost: $('#sgDicas') });
  /** Os botões das dicas que não são links: o relato, o Laboratório e o seu deck (o da última mesa) na Visão geral (análise) ou nas Cartas (arte). */
  function onTip(action: TipAction) {
    if (action === 'feedback') { header.openFeedback(); return; }
    if (busy || waitingRoom) return;
    if (action === 'lab') { dispatchEvent(new CustomEvent(EVENTS.laboratorio)); return; }
    const deck = againTable()?.deck ?? rememberedDeck('commander');
    if (deck) peekDeck(deck, action === 'deck-art' ? 'cards' : 'overview');
    else opts.onDecks('library');
  }
  refresh();
  const tour = createFirstVisitTour(root);
  const startTour = () => { if (!busy && !waitingRoom) tour.start(); };
  // Pelo menu ⋯: de Meus decks, espera a volta para a tela inicial.
  addEventListener(EVENTS.comoJogar, () => requestAnimationFrame(startTour));
  // Salas no cabeçalho com a contagem (item 87): quantas salas esperam e quantas partidas dá para assistir.
  async function countRooms() {
    if (root.hidden || document.visibilityState !== 'visible') return;
    try { showRoomCount(await opts.onListRooms(url())); } catch { /* sem servidor: a contagem fica como estava */ }
  }
  function showRoomCount(rooms: PublicRoom[]) {
    header.setRooms(joinableRooms(rooms).length, watchableRooms(rooms).length, contagemTexto(rooms));
    shortcuts.setRooms(rooms);
    const playing = rooms.filter(r => r.started).reduce((n, r) => n + r.players, 0), live = $('#sgLive');
    live.hidden = !playing;
    live.textContent = `● ${playing} ${playing === 1 ? 'pessoa jogando' : 'pessoas jogando'} agora`;
  }
  void countRooms();
  setInterval(() => void countRooms(), ROOM_COUNT_EVERY_MS);
  /** Abre a sala pelo código, como o link de convite (e a página Salas): entra direto ou pede o nome antes. */
  function openRoomLink(code: string) {
    // 8 caracteres: uma partida só de bots, que dá para assistir (o link do admin, por exemplo).
    if (!ROOM_CODE.test(code) && !WATCH_CODE.test(code)) { setStatus('O link da sala está incompleto. Peça o código para quem convidou você.', true); return; }
    openCodeDialog(code, true);
  }
  let loadingCards = false;
  /** Busca os dados das cartas dos decks; se falhar e faltar a arte ou as cores de algum deck, avisa com Tentar de novo. */
  function loadCards() {
    if (loadingCards) return;
    loadingCards = true; $('#cardsError').hidden = true;
    let failed = false;
    const fail = () => { failed = true; };
    void fetchByNames(allDecks().flatMap(d => (d.commanders ?? []).map(c => c.name))).then(refresh)
      .then(() => fetchPrintings(allDecks().flatMap(d => d.commanders ?? []))).then(refresh).catch(fail)
      .then(() => fetchByNames(allDecks().flatMap(d => [...d.cards, ...(d.sideboard ?? []), ...(d.commanders ?? [])].map(c => c.name)))).then(refresh).catch(fail)
      .then(() => { loadingCards = false; $('#cardsError').hidden = !(failed && missingCardData(allDecks())); });
  }
  // Os comandantes vêm primeiro: são as capas dos decks, e a lista inteira (milhares de cartas) demora a chegar.
  loadCards();
  return { refresh, setStatus, setBusy, startTour, roomSay: (seat, key) => roomLobby.say(seat, key), roomChat: roomLobby, openRoomLink, openCreateRoom() { void newMesa({ visibility: 'public' }); }, showRoom(nextRoom) {
    if (!nextRoom) { roomDeckId = ''; roomQuery = ''; choosingDeck = false; autoStart = false; hostingDeck = ''; }
    const formatChanged = !!nextRoom && !!waitingRoom && !nextRoom.lab && nextRoom.config.format !== waitingRoom.config.format;
    waitingRoom = nextRoom;
    const mine = mySeat();
    // Entrou com deck: ele fica marcado na estante.
    if (nextRoom && mine && mine.ready !== false && !roomDeckId && !formatChanged) roomDeckId = (nextRoom.seat === 0 && hostingDeck) || rememberedDeck(nextRoom.config.format)?.id || '';
    // O anfitrião mudou o formato: todos escolhem de novo; quem já tem um deck lembrado para o formato senta com ele.
    if (formatChanged && mine?.ready === false) {
      const deck = rememberedDeck(nextRoom!.config.format);
      roomDeckId = '';
      if (deck) queueMicrotask(() => void chooseInRoom(deck));
    }
    // A partida começou (ou a sala acabou) com a pergunta de sair aberta: não há mais de onde sair.
    if (!nextRoom) document.querySelector<HTMLDialogElement>('dialog.room-leave')?.close();
    // Jogar de novo só de bots: a mesa chegou com o seu deck, começa sem esperar o toque.
    if (autoStart && nextRoom && !nextRoom.started && nextRoom.seat === 0 && mine && mine.ready !== false) {
      autoStart = false;
      queueMicrotask(() => { rememberTable(); opts.onReady(true); });
    }
    refresh();
  } };
}
