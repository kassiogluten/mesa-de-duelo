import '../../src/style.css';
import { mountLobby } from '../../src/ui/lobby';
import { openTableSetup } from '../../src/ui/tableSetup';
import type { FRoom } from '../../src/forge/client';

/*
 * Sala de espera sem a ponte: a tela inicial já dentro de uma sala, com a prateleira Seu deck. Escolher um deck
 * marca o seu lugar com deck e o botão Pronto confirma, como a ponte faria. Pelo console, window.fixture muda a sala:
 * fixture.room({ format: 'commander', players: 4, ready: [true, false], confirmed: [true] }) e fixture.choose('id-do-deck').
 * fixture.say(0, 'Bora!') traz uma mensagem do chat da sala; o que você escreve volta como sua.
 * fixture.room({ host: true, seated: 2, bots: [2] }) é a sua sala, com o Mudar, Bia e um bot no lugar 3; fixture.setup('create' | 'change') abre a janela Nova mesa.
 */

const lobby = mountLobby(document.querySelector('#scrLobby')!, {
  onPlay: async () => {}, onFreePlay() {}, onHost: async () => {}, onJoin: async () => {}, onJoinLab: async () => {}, onWatch: async () => {},
  onValidate: async () => ({ valid: true, issues: [], rulesVersion: 'fixture', engineVersion: 'fixture' }),
  onLookup: async () => { throw new Error('Sem servidor na página de teste.'); },
  onListRooms: async () => [],
  onCancelRoom() {}, onSay() {}, onRoomRemove() {}, onRoomChat: text => { setTimeout(() => lobby.roomChat.chatMessage({ seat: current.seat, id: ++chatId, text })); return true; }, onRoomChatState() { setTimeout(() => lobby.roomChat.chatState({ on: true, blocked: false, seats: current.players.map(p => p.seat!), muted: [] })); }, onRoomSeat() {}, onRoomBots() {}, onRoomConfig() {}, onRoomName() {}, onFillWithComputers() {},
  onReady(on) { const me = current.players.find(p => p.seat === current.seat); if (me) me.confirmed = on; lobby.showRoom(current); }, onDecks() {}, onEditDeck() {},
  async onChooseRoomDeck(deck) {
    await new Promise(r => setTimeout(r, 150));
    const me = current.players.find(p => p.seat === current.seat);
    const commander = deck.commanders?.map(c => c.name).join(' + ');
    if (me) Object.assign(me, { ready: true, confirmed: false, commander, cover: deck.commanders?.[0]?.name ?? deck.cards[0]?.name });
    lobby.showRoom(current);
  },
});

const NAMES = ['Ana', 'Você', 'Caio', 'Dora'];
let chatId = 0;
/** Mensagem do chat da sala chegando de alguém: fixture.say(0, 'Bora, falta um!'). */
const say = (seat: number, text: string) => lobby.roomChat.chatMessage({ seat, id: ++chatId, text });
let current: FRoom;
function room({ format = 'commander' as FRoom['config']['format'], players = 4, seated = 3, seat = 1, ready = [true, false, false], confirmed = [true, false, false], host = false, isPublic = true, bots = [] as number[] } = {}) {
  if (host) seat = 0;
  current = {
    code: 'K7QM', seat, token: 't', started: false, public: isPublic, capacity: players, ...(host ? { bots: bots.map(b => ({ seat: b, style: 'equilibrado' as const })) } : {}),
    config: { format, matchLength: 'bo1', playerCount: players },
    players: Array.from({ length: seated }, (_, i) => ({ seat: i, name: NAMES[i], connected: true, rematch: false, ready: ready[i] ?? true, confirmed: (ready[i] ?? true) && (confirmed[i] ?? false),
      ...(ready[i] ?? true) && i === 0 && format === 'commander' ? { commander: 'Atarka, World Render', cover: 'Atarka, World Render', bracket: 3 } : {} })),
  };
  lobby.showRoom(current);
}
room();
const setup = (mode: 'create' | 'change' = 'create', code = '') => openTableSetup(mode === 'create' ? { format: 'commander', visibility: 'private', matchLength: 'bo1' } : { format: current.config.format, visibility: current.public ? 'public' : 'private', matchLength: current.config.matchLength }, mode, code);
(window as any).fixture = { room, lobby, setup, say, choose: (id: string) => (document.querySelector(`#roomDeckTiles [data-deck="${CSS.escape(id)}"]`) as HTMLElement | null)?.click() };
