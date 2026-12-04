// Chat da partida nas salas em rede, só entre quem joga com a conta conectada: o botão do balão no topo abre o painel
// com as mensagens, as reações, as frases prontas, o texto livre (o servidor filtra) e o silenciar, por jogador ou
// todos. A mensagem de quem não está silenciado aparece também num balão junto do retrato de quem mandou.
import type { ChatMessage, ChatPhrase, ChatReaction, ChatState, FState } from '../forge/client';
import { contaSessao, contasLigadas, onContaChange } from '../conta/session';
import { LOCK_HTML, lockedAttrs, loginLocked } from './loginGate';
import { KEYS, load, save } from '../storage';
import { esc } from './cardtext';
import { sleeveClass } from './sleeves';
import type { TableCtx } from './tableContext';
import './matchChat.css';

export const CHAT_PHRASES: [ChatPhrase, string][] = [
  ['gl', 'Boa sorte!'], ['nice', 'Boa jogada!'], ['thinking', 'Deixa eu pensar…'], ['wait', 'Um momento, por favor'],
  ['oops', 'Ops!'], ['thanks', 'Valeu!'], ['sorry', 'Foi mal!'], ['gg', 'Bom jogo!'],
];
export const CHAT_REACTIONS: [ChatReaction, string, string][] = [
  ['thumbs', '👍', 'Joinha'], ['clap', '👏', 'Palmas'], ['laugh', '😂', 'Risada'], ['wow', '😮', 'Uau'],
  ['sad', '😢', 'Triste'], ['think', '🤔', 'Pensando'], ['fire', '🔥', 'Fogo'], ['heart', '❤️', 'Coração'],
];
const PHRASE = new Map(CHAT_PHRASES);
const REACTION = new Map(CHAT_REACTIONS.map(([key, emoji, name]) => [key, { emoji, name }]));
export const CHAT_MAX = 120;
/** Igual ao intervalo mínimo do servidor: antes disso, a mensagem seria recusada lá. */
const SEND_EVERY_MS = 800;
const KEEP = 80;
const BALLOON_MS = 5000, REACTION_MS = 2600, ERROR_MS = 5000;

/** O texto da mensagem para mostrar (a reação vira o emoji). */
export function chatText(m: Pick<ChatMessage, 'text' | 'phrase' | 'reaction'>): string {
  if (m.reaction) return REACTION.get(m.reaction)?.emoji ?? '';
  if (m.phrase) return PHRASE.get(m.phrase) ?? '';
  return m.text ?? '';
}

/** O botão do chat aparece: com o chat ligado para este assento, ou sem conta (para chamar a entrar) quando há outra pessoa na mesa. */
export function chatVisible(chat: ChatState | null, s: Pick<FState, 'players' | 'you' | 'watching'> | null | undefined, signedIn: boolean, accounts: boolean): boolean {
  if (!chat || !s || s.watching) return false;
  if (chat.on) return true;
  return accounts && !signedIn && s.players.some(p => p.id !== s.you && !p.ai);
}

export const muteAllOn = () => load(KEYS.chatMuteAll) === '1';

export interface ChatDeps extends Pick<TableCtx, 'root' | '$' | 'client' | 'state' | 'announce'> {}

export function createMatchChat(d: ChatDeps) {
  const { root, $ } = d;
  const panel = $('#fChat'), button = $('#fChatBtn'), unreadBadge = $('#fChatUnread');
  panel.innerHTML = `<div class="stack-heading"><h2 id="fChatTitle">Chat da partida</h2><button class="icon-btn" data-ui="chat-close" aria-label="Fechar o chat">Fechar</button></div>
    <p class="chat-notice" id="fChatNotice" hidden></p>
    <button type="button" class="chat-locked" id="fChatLocked"${lockedAttrs('chat-match')} hidden>${LOCK_HTML}Entre com a sua conta para conversar</button>
    <ol class="chat-log" id="fChatLog" aria-live="polite" aria-label="Mensagens"></ol>
    <div class="chat-compose" id="fChatCompose">
      <div class="chat-reactions" role="group" aria-label="Reações">${CHAT_REACTIONS.map(([key, emoji, name]) => `<button type="button" class="chat-reaction" data-chat-reaction="${key}" aria-label="${name}" title="${name}">${emoji}</button>`).join('')}</div>
      <div class="chat-phrases" role="group" aria-label="Frases prontas">${CHAT_PHRASES.map(([key, text]) => `<button type="button" class="chat-phrase" data-chat-phrase="${key}">${esc(text)}</button>`).join('')}</div>
      <form class="chat-form" id="fChatForm"><input id="fChatInput" type="text" maxlength="${CHAT_MAX}" autocomplete="off" enterkeyhint="send" placeholder="Escreva uma mensagem" aria-label="Mensagem para a mesa" aria-describedby="fChatError"><button type="submit" class="arena-btn primary chat-send">Enviar</button></form>
      <p class="chat-error" id="fChatError" role="status" hidden></p>
    </div>
    <details class="chat-people" id="fChatPeople"><summary>Silenciar</summary>
      <div class="game-option-row"><span id="fChatMuteAllLabel">Silenciar todos</span><button type="button" class="sound-switch" id="fChatMuteAll" role="switch" aria-checked="false" aria-labelledby="fChatMuteAllLabel" aria-describedby="fChatMuteAllHint"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fChatMuteAllState" aria-hidden="true">Desligado</span></button></div>
      <p class="chat-hint" id="fChatMuteAllHint">Você não vê as mensagens nem as reações de ninguém, nesta e nas próximas partidas. Os outros não ficam sabendo.</p>
      <ul class="chat-people-list" id="fChatPeopleList"></ul>
      <p class="chat-hint">Quem você silencia continua silenciado nas próximas partidas. Para desfazer depois, use Silenciados, no menu da sua conta.</p>
    </details>`;
  const log = $('#fChatLog'), input = $('#fChatInput') as HTMLInputElement, errorLine = $('#fChatError');

  let chat: ChatState | null = null;
  let roomCode: string | null = null;
  let unread = 0, lastSent = 0, errorTimer = 0;
  const balloons = new Map<number, { el: HTMLElement; timer: number }>();

  const seatOfMine = () => d.state()?.room?.seat;
  const playerOfSeat = (seat: number) => d.state()?.players.find(p => p.seat === seat);
  const open = () => !panel.hidden;

  function syncButton() {
    const visible = chatVisible(chat, d.state(), !!contaSessao(), contasLigadas());
    button.hidden = !visible;
    if (!visible && open()) set(false);
    unreadBadge.hidden = unread === 0;
    unreadBadge.textContent = unread > 9 ? '9+' : String(unread);
    button.setAttribute('aria-label', unread ? `Chat da partida, ${unread} mensage${unread === 1 ? 'm nova' : 'ns novas'}` : 'Chat da partida');
  }

  onContaChange(() => { if (open()) syncPanel(); });
  function syncPanel() {
    const notice = $('#fChatNotice'), compose = $('#fChatCompose'), people = $('#fChatPeople');
    const others = (chat?.seats ?? []).filter(seat => seat !== seatOfMine());
    let text = '';
    const locked = loginLocked();
    $('#fChatLocked').hidden = !locked;
    if (!chat?.on) text = locked ? 'O chat é só entre jogadores com a conta conectada.' : 'Com a conta conectada, o chat abre na próxima partida.';
    else if (chat.blocked) text = 'O seu chat foi bloqueado pela moderação. Você ainda pode ler as mensagens.';
    else if (!others.length) text = 'Os outros jogadores não estão com a conta conectada: ninguém lê o chat por enquanto.';
    notice.textContent = text;
    notice.hidden = !text;
    compose.hidden = !chat?.on || chat.blocked || !others.length;
    people.hidden = !chat?.on;
    const muteAll = muteAllOn();
    const sw = $('#fChatMuteAll');
    sw.setAttribute('aria-checked', String(muteAll));
    $('#fChatMuteAllState').textContent = muteAll ? 'Ligado' : 'Desligado';
    const s = d.state();
    const humans = (s?.players ?? []).filter(p => !p.ai && p.seat !== undefined && p.seat !== seatOfMine());
    $('#fChatPeopleList').innerHTML = humans.map(p => {
      const inChat = chat?.seats.includes(p.seat!);
      const muted = chat?.muted.includes(p.seat!);
      return `<li><span class="chat-person${sleeveClass(p.sleeve)}">${esc(p.name)}</span>${inChat
        ? `<button type="button" class="ghost-btn" data-chat-mute="${p.seat}" aria-pressed="${!!muted}">${muted ? 'Silenciado: desfazer' : 'Silenciar'}</button>`
        : '<span class="chat-hint">Sem conta, fora do chat</span>'}</li>`;
    }).join('');
  }

  function set(on: boolean, restore = true) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    // No toque, o foco no campo abriria o teclado por cima da mesa: o campo só ganha o foco com mouse.
    if (on) { unread = 0; syncPanel(); syncButton(); log.scrollTop = log.scrollHeight; if (!input.closest('[hidden]') && matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true }); }
    else if (restore && !button.hidden) button.focus({ preventScroll: true });
    syncButton();
  }

  function showError(text: string) {
    errorLine.textContent = text;
    errorLine.hidden = !text;
    clearTimeout(errorTimer);
    if (text) errorTimer = window.setTimeout(() => { errorLine.hidden = true; }, ERROR_MS);
    if (text && !open()) d.announce(text);
  }

  function send(msg: { text: string } | { phrase: ChatPhrase } | { reaction: ChatReaction }) {
    const now = Date.now();
    if (now - lastSent < SEND_EVERY_MS) { showError('Calma: espere um pouco para mandar outra mensagem.'); return false; }
    const c = d.client();
    if (!c?.connected) { showError('Sem conexão com o servidor.'); return false; }
    lastSent = now;
    c.send({ type: 'chat', ...msg });
    showError('');
    return true;
  }

  /** Balão junto do retrato de quem mandou; um por jogador (o novo troca o anterior). */
  function balloon(m: ChatMessage, name: string, sleeve: number | undefined) {
    const s = d.state(), player = playerOfSeat(m.seat);
    if (!s || !player || root.closest('[hidden]')) return;
    const anchor = root.querySelector<HTMLElement>(`[data-seat-player="${player.id}"] .avatar-slot`)
      ?? (player.id === s.you ? $('#fMeAvatar') : root.querySelector<HTMLElement>(`#fOppAvatar`));
    const rect = anchor?.getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) return;
    const previous = balloons.get(m.seat);
    if (previous) { clearTimeout(previous.timer); previous.el.remove(); }
    const el = document.createElement('div');
    const below = rect.top + rect.height / 2 < innerHeight / 2;
    el.className = `chat-balloon${m.reaction ? ' reaction' : ''}${below ? ' below' : ''}${sleeveClass(sleeve)}`;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = m.reaction ? `<span class="chat-balloon-emoji">${chatText(m)}</span>` : `<b>${esc(name)}</b> ${esc(chatText(m))}`;
    el.style.left = `${Math.min(Math.max(rect.left + rect.width / 2, 124), innerWidth - 124)}px`;
    el.style.top = `${below ? rect.bottom + 6 : rect.top - 6}px`;
    root.append(el);
    const timer = window.setTimeout(() => { el.remove(); balloons.delete(m.seat); }, m.reaction ? REACTION_MS : BALLOON_MS);
    balloons.set(m.seat, { el, timer });
  }

  function clearBalloons() { for (const b of balloons.values()) { clearTimeout(b.timer); b.el.remove(); } balloons.clear(); }

  function message(m: ChatMessage) {
    const mine = m.seat === seatOfMine();
    if (!mine && (muteAllOn() || chat?.muted.includes(m.seat))) return;
    const text = chatText(m);
    if (!text) return;
    const player = playerOfSeat(m.seat);
    const name = mine ? 'Você' : player?.name ?? 'Jogador';
    const li = document.createElement('li');
    li.className = `chat-line${mine ? ' mine' : ''}${m.reaction ? ' reaction' : ''}${sleeveClass(player?.sleeve)}`;
    li.innerHTML = `<b class="chat-who">${esc(name)}</b> <span class="chat-text">${esc(text)}</span>`;
    if (m.reaction) li.querySelector('.chat-text')!.setAttribute('aria-label', REACTION.get(m.reaction)?.name ?? '');
    const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 24;
    log.append(li);
    while (log.children.length > KEEP) log.firstElementChild?.remove();
    if (atEnd || mine) log.scrollTop = log.scrollHeight;
    if (!mine) balloon(m, name, player?.sleeve);
    if (!mine && !open()) { unread++; syncButton(); d.announce(`${name}: ${m.reaction ? REACTION.get(m.reaction)?.name : text}`); }
  }

  panel.addEventListener('click', e => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-chat-reaction],[data-chat-phrase],[data-chat-mute],#fChatMuteAll');
    if (!t) return;
    if (t.dataset.chatReaction) send({ reaction: t.dataset.chatReaction as ChatReaction });
    else if (t.dataset.chatPhrase) send({ phrase: t.dataset.chatPhrase as ChatPhrase });
    else if (t.dataset.chatMute) d.client()?.send({ type: 'chat-mute', seat: +t.dataset.chatMute, on: t.getAttribute('aria-pressed') !== 'true' });
    else if (t.id === 'fChatMuteAll') {
      save(KEYS.chatMuteAll, muteAllOn() ? null : '1');
      if (muteAllOn()) clearBalloons();
      syncPanel();
    }
  });
  $('#fChatForm').addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    if (send({ text })) input.value = '';
  });
  panel.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    set(false);
  });

  return {
    /** Abre ou fecha o painel (o botão do topo). */
    toggle() { set(panel.hidden); },
    close(restore = true) { if (open()) set(false, restore); },
    isOpen: open,
    message,
    state(s: ChatState) { chat = s; syncButton(); if (open()) syncPanel(); },
    error(text: string) { showError(text); },
    /** A conversa da sala de espera, ao começar a partida dela: entra no começo do chat, e o reset a mantém (mesma sala). */
    carry(code: string, lines: { name: string; text: string; mine: boolean; reaction: boolean }[]) {
      if (!lines.length || code === roomCode) return;
      log.innerHTML = lines.map(l => `<li class="chat-line${l.mine ? ' mine' : ''}${l.reaction ? ' reaction' : ''}"><b class="chat-who">${esc(l.name)}</b> <span class="chat-text">${esc(l.text)}</span></li>`).join('');
      unread = 0;
      roomCode = code;
    },
    /** Partida aberta (nova, revanche ou de volta depois de cair): pede o estado do chat; a conversa fica enquanto a sala for a mesma. */
    reset() {
      const s = d.state();
      const code = s?.session?.code ?? null;
      if (code !== roomCode) { log.innerHTML = ''; unread = 0; }
      roomCode = code;
      chat = null;
      clearBalloons();
      showError('');
      set(false, false);
      if (s?.room && !s.watching && !s.room.lab && !s.room.computer) d.client()?.send({ type: 'chat-state' });
    },
  };
}
