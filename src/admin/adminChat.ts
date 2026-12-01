// A aba Chat: as contas que os jogadores silenciaram no chat da partida, por quantas contas diferentes (desde o começo e
// nos últimos 30 dias), e o botão para bloquear ou liberar o chat de uma conta.
import { esc } from '../ui/cardtext';
import { adminError, adminFetch } from './session';
import { when } from './adminShared';

/** Uma conta como a ponte conta (ChatModeration.adminJson). */
export interface MutedAccount {
  conta: string; apelido?: string;
  /** Contas diferentes que já a silenciaram; nos últimos 30 dias; as que ainda silenciam agora. */
  contas: number; contas30: number; ativos: number;
  ultimo?: number; bloqueado: boolean; bloqueadoEm?: number;
}

const dateOf = (ms?: number) => ms ? when(new Date(ms).toISOString()) : '—';

export function adminChatHTML(list: MutedAccount[], message = '') {
  const rows = list.map(a => `<tr${a.bloqueado ? ' class="on"' : ''}><th scope="row">${esc(a.apelido ?? 'Sem apelido')} <small class="adm-muted" title="${esc(a.conta)}">${esc(a.conta.slice(0, 8))}</small></th>
      <td>${a.contas30}</td><td>${a.contas}</td><td>${a.ativos}</td><td>${dateOf(a.ultimo)}</td>
      <td>${a.bloqueado ? `<span class="adm-status s-descartado">Bloqueado</span> <small class="adm-muted">${dateOf(a.bloqueadoEm)}</small>` : '<span class="adm-muted">Liberado</span>'}</td>
      <td><button type="button" class="adm-ghost" data-chat-block="${esc(a.conta)}" data-on="${!a.bloqueado}">${a.bloqueado ? 'Liberar o chat' : 'Bloquear o chat'}</button></td></tr>`).join('');
  return `<div class="adm-head"><h1>Chat</h1><p class="adm-muted">${list.length} ${list.length === 1 ? 'conta' : 'contas'}</p><button class="adm-ghost" data-chat-reload>Atualizar</button></div>
    <p class="adm-muted adm-rank-note">Contas que outros jogadores silenciaram no chat da partida. Cada conta que silenciou conta uma vez, mesmo que tenha silenciado de novo; quem desfez continua na contagem, mas sai de "Silenciam agora". Bloquear tira o chat da conta em todas as partidas: ela continua lendo, mas não manda nada. As mensagens não ficam guardadas no servidor.</p>
    ${message ? `<p class="adm-error" role="alert">${esc(message)}</p>` : ''}
    ${list.length ? `<div class="adm-card adm-rank-wrap"><table class="adm-rank"><thead><tr><th scope="col">Conta</th><th scope="col" title="Contas diferentes que silenciaram nos últimos 30 dias">30 dias</th><th scope="col" title="Contas diferentes que já silenciaram">Desde o começo</th><th scope="col">Silenciam agora</th><th scope="col">Última vez</th><th scope="col">Chat</th><th scope="col"><span class="sr-only">Ação</span></th></tr></thead><tbody>${rows}</tbody></table></div>`
      : '<p class="adm-empty">Ninguém foi silenciado nem bloqueado.</p>'}`;
}

export function mountAdminChat(section: HTMLElement, onExpired: () => void) {
  let list: MutedAccount[] = [];
  const render = (message = '') => { section.innerHTML = adminChatHTML(list, message); };

  async function load() {
    try {
      const response = await adminFetch('chat');
      if (response.status === 401) { onExpired(); return; }
      if (!response.ok) { section.innerHTML = `<p class="adm-error">${esc(await adminError(response))}</p>`; return; }
      list = (await response.json() as { contas: MutedAccount[] }).contas ?? [];
      render();
    } catch { section.innerHTML = '<p class="adm-error">Não consegui ler o chat na ponte.</p>'; }
  }

  section.addEventListener('click', async e => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-chat-reload]')) { await load(); return; }
    const btn = target.closest<HTMLButtonElement>('[data-chat-block]');
    if (!btn) return;
    const on = btn.dataset.on === 'true';
    const account = btn.dataset.chatBlock!;
    if (on && !confirm('Bloquear o chat desta conta? Ela não vai conseguir mandar mensagens em nenhuma partida até você liberar.')) return;
    btn.disabled = true;
    try {
      const response = await adminFetch(`chat/${encodeURIComponent(account)}/bloqueio`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }) });
      if (response.status === 401) { onExpired(); return; }
      if (!response.ok) { render(await adminError(response)); return; }
      list = (await response.json() as { contas: MutedAccount[] }).contas ?? [];
      render();
      section.querySelector<HTMLElement>(`[data-chat-block="${CSS.escape(account)}"]`)?.focus();
    } catch { render('Não consegui falar com a ponte.'); }
  });

  return { load };
}
