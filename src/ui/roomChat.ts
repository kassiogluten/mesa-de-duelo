// Chat da sala de espera, com as regras do chat da partida: só entre quem está com a conta conectada, o servidor filtra,
// controla o ritmo e não entrega a quem silenciou; a conversa aparece embaixo dos lugares e segue no chat da partida.
import type { ChatMessage, ChatState } from '../forge/client';
import { contaSessao, contasLigadas, onContaChange } from '../conta/session';
import { LOCK_HTML, lockedAttrs, loginLocked } from './loginGate';
import { CHAT_MAX, chatText, muteAllOn } from './matchChat';
import { esc } from './cardtext';
import { finder } from './dom';

/** Uma linha da conversa, para levar para o chat da partida quando ela começa. */
export interface ChatLine { name: string; text: string; mine: boolean; reaction: boolean }

/** Igual ao intervalo mínimo do servidor: antes disso, a mensagem seria recusada lá. */
const SEND_EVERY_MS = 800;
const KEEP = 80, ERROR_MS = 5000;

/** O aviso quando não dá para escrever: sem conta, bloqueado ou ninguém mais com conta na sala. */
export function roomChatNotice(chat: ChatState | null, mySeat: number, signedIn: boolean, accounts: boolean): string {
  if (!accounts) return '';
  // Sem a conta, quem fala é a caixa de escrever trancada.
  if (!signedIn) return '';
  if (!chat?.on) return '';
  if (chat.blocked) return 'O seu chat foi bloqueado pela moderação. Você ainda pode ler as mensagens.';
  if (!chat.seats.some(seat => seat !== mySeat)) return 'Ninguém mais na sala está com a conta conectada: o chat abre quando alguém com conta entrar.';
  return '';
}

export interface RoomChatOptions {
  /** Manda a mensagem ao servidor; false sem conexão. */
  send(text: string): boolean;
  /** Pede o estado do chat (quem pode conversar, quem você silenciou). */
  requestState(): void;
  /** O balão sobre o lugar de quem mandou. */
  bubble(seat: number, text: string): void;
}

export function mountRoomChat(el: HTMLElement, o: RoomChatOptions) {
  el.innerHTML = `<ol class="sala-chat-log" id="roomChatLog" aria-live="polite" aria-label="Conversa da sala" hidden></ol>
    <form class="sala-chat-form" id="roomChatForm" hidden><input class="input-field" id="roomChatInput" type="text" maxlength="${CHAT_MAX}" autocomplete="off" enterkeyhint="send" placeholder="Escreva para a sala…" aria-label="Mensagem para a sala" aria-describedby="roomChatError"><button type="submit" class="arena-btn secondary">Enviar</button></form>
    <button type="button" class="input-field sala-chat-locked" id="roomChatLocked"${lockedAttrs('chat')} hidden>${LOCK_HTML}Entre com a sua conta para conversar na sala</button>
    <p class="sala-chat-note" id="roomChatNote" hidden></p><p class="sala-chat-error" id="roomChatError" role="status" hidden></p>`;
  const $ = finder(el);
  const log = $('#roomChatLog'), form = $<HTMLFormElement>('#roomChatForm'), input = $<HTMLInputElement>('#roomChatInput');
  let chat: ChatState | null = null, code = '', mySeat = -1, lastSent = 0, errorTimer = 0;
  let names = new Map<number, string>(), lines: ChatLine[] = [];

  function sync() {
    const note = roomChatNotice(chat, mySeat, !!contaSessao(), contasLigadas());
    $('#roomChatNote').textContent = note;
    $('#roomChatNote').hidden = !note;
    const locked = loginLocked();
    $('#roomChatLocked').hidden = !locked;
    form.hidden = locked || !chat?.on || chat.blocked || !chat.seats.some(seat => seat !== mySeat);
    log.hidden = !lines.length;
  }

  function showError(text: string) {
    const line = $('#roomChatError');
    line.textContent = text;
    line.hidden = !text;
    clearTimeout(errorTimer);
    if (text) errorTimer = window.setTimeout(() => { line.hidden = true; }, ERROR_MS);
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const now = Date.now();
    if (now - lastSent < SEND_EVERY_MS) { showError('Calma: espere um pouco para mandar outra mensagem.'); return; }
    if (!o.send(text)) { showError('Sem conexão com o servidor.'); return; }
    lastSent = now;
    input.value = '';
    showError('');
  });

  // Entrou ou saiu da conta: a caixa de escrever se destranca (ou se tranca) na hora.
  onContaChange(sync);

  return {
    /**
     * A sala mudou: guarda os nomes por lugar e pede o estado do chat quando entra ou sai alguém. Outra sala
     * (ou nenhuma) começa a conversa do zero.
     */
    room(next: { code: string; seat: number; players: { seat?: number; name: string }[] } | null) {
      const nextCode = next?.code ?? '';
      if (nextCode !== code) { lines = []; log.innerHTML = ''; chat = null; showError(''); input.value = ''; }
      const before = [...names.keys()].join();
      code = nextCode;
      mySeat = next?.seat ?? -1;
      names = new Map((next?.players ?? []).map((p, i) => [p.seat ?? i, p.name]));
      if (next && (!chat || before !== [...names.keys()].join())) o.requestState();
      sync();
    },
    message(m: ChatMessage) {
      const mine = m.seat === mySeat;
      if (!mine && (muteAllOn() || chat?.muted.includes(m.seat))) return;
      const text = chatText(m);
      if (!text) return;
      const line: ChatLine = { name: mine ? 'Você' : names.get(m.seat) ?? 'Jogador', text, mine, reaction: !!m.reaction };
      lines.push(line);
      if (lines.length > KEEP) lines.shift();
      const li = document.createElement('li');
      li.className = `chat-line${mine ? ' mine' : ''}`;
      li.innerHTML = `<b class="chat-who">${esc(line.name)}</b> <span class="chat-text">${esc(text)}</span>`;
      log.append(li);
      while (log.children.length > KEEP) log.firstElementChild?.remove();
      log.scrollTop = log.scrollHeight;
      if (!mine) o.bubble(m.seat, text);
      sync();
    },
    state(s: ChatState) { chat = s; sync(); },
    error: showError,
    /** A conversa até agora, para seguir no chat da partida. */
    lines: () => lines.slice(),
  };
}
