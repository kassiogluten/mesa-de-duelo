// A aba Contas Ouro: as contas que o admin marcou como Ouro (com a validade e a nota), a busca de contas e as que
// jogaram por último, para adicionar, e o botão de tirar o Ouro (item 162 do ROADMAP).
import { esc } from '../ui/cardtext';
import { adminError, adminFetch } from './session';
import { when } from './adminShared';

/** Uma conta como a ponte resume (GoldAccounts.summary). */
interface GoldAccount {
  id: string; apelido?: string; nome?: string;
  nivel: 'prata' | 'ouro';
  nivelAte?: number; nivelEm?: number; nivelNota?: string;
  /** Marcada como Ouro, mas a data de fim já passou: vale como Prata. */
  vencido?: boolean;
}

interface State { ouro: GoldAccount[]; recentes: GoldAccount[]; busca: string; achadas: GoldAccount[] | null; message: string }

const dateOf = (ms?: number) => ms ? when(new Date(ms).toISOString()) : '';
const who = (a: GoldAccount) => `${esc(a.apelido ?? a.nome ?? 'Sem apelido')}${a.nome && a.nome !== a.apelido ? ` <small class="adm-muted">${esc(a.nome)}</small>` : ''} <small class="adm-muted" title="${esc(a.id)}">${esc(a.id.slice(0, 8))}</small>`;

function validity(a: GoldAccount) {
  if (a.vencido) return `<span class="adm-status s-descartado">Venceu em ${dateOf(a.nivelAte)}</span>`;
  return a.nivelAte ? `até ${dateOf(a.nivelAte)}` : '<span class="adm-muted">sem data de fim</span>';
}

/** Uma conta da busca ou das recentes, com o formulário de virar Ouro. */
function candidateRow(a: GoldAccount) {
  const gold = a.nivel === 'ouro';
  return `<tr><th scope="row">${who(a)}</th><td>${gold ? '<span class="adm-status e-concedida">Ouro</span>' : 'Prata'}</td>
    <td>${gold ? validity(a) : `<form class="adm-gold-add" data-gold-add="${esc(a.id)}"><label>Até <input type="date" name="ate"></label><label>Nota <input name="nota" maxlength="200" placeholder="por exemplo, apoiador"></label><button class="adm-ghost" type="submit">Fazer Ouro</button></form>`}</td></tr>`;
}

function adminGoldHTML(s: State) {
  const gold = s.ouro.map(a => `<tr${a.vencido ? '' : ' class="on"'}><th scope="row">${who(a)}</th><td>${validity(a)}</td>
      <td>${a.nivelNota ? esc(a.nivelNota) : '<span class="adm-muted">—</span>'}</td><td>${dateOf(a.nivelEm) || '—'}</td>
      <td><button type="button" class="adm-ghost" data-gold-remove="${esc(a.id)}">Tirar o Ouro</button></td></tr>`).join('');
  const candidates = s.achadas ?? s.recentes;
  return `<div class="adm-head"><h1>Contas Ouro</h1><p class="adm-muted">${s.ouro.filter(a => !a.vencido).length} valendo</p><button class="adm-ghost" data-gold-reload>Atualizar</button></div>
    <p class="adm-muted adm-rank-note">Bronze é quem joga sem conta, Prata quem entrou com a conta e Ouro a conta que você marca aqui, com data de fim opcional (sem data, vale até tirar). Por enquanto Ouro tem os mesmos benefícios que Prata. O jogador vê só o próprio nível; quando o Ouro vence, a conta volta a Prata sozinha.</p>
    ${s.message ? `<p class="adm-error" role="alert">${esc(s.message)}</p>` : ''}
    ${s.ouro.length ? `<div class="adm-card adm-rank-wrap"><table class="adm-rank"><thead><tr><th scope="col">Conta</th><th scope="col">Validade</th><th scope="col">Nota</th><th scope="col">Marcada em</th><th scope="col"><span class="sr-only">Ação</span></th></tr></thead><tbody>${gold}</tbody></table></div>`
      : '<p class="adm-empty">Nenhuma conta Ouro ainda.</p>'}
    <h2 class="adm-gold-sub">Adicionar</h2>
    <form class="adm-gold-search" data-gold-search><label for="admGoldBusca" class="sr-only">Buscar conta</label><input id="admGoldBusca" name="busca" type="search" value="${esc(s.busca)}" placeholder="Apelido, nome ou começo do id"><button class="adm-ghost" type="submit">Buscar</button>${s.achadas ? '<button class="adm-ghost" type="button" data-gold-clear>Ver as que jogaram por último</button>' : ''}</form>
    <p class="adm-muted">${s.achadas ? `${s.achadas.length} ${s.achadas.length === 1 ? 'conta achada' : 'contas achadas'}` : 'Contas que jogaram por último'}</p>
    ${candidates.length ? `<div class="adm-card adm-rank-wrap"><table class="adm-rank"><thead><tr><th scope="col">Conta</th><th scope="col">Nível</th><th scope="col">Ouro</th></tr></thead><tbody>${candidates.map(candidateRow).join('')}</tbody></table></div>`
      : `<p class="adm-empty">${s.achadas ? 'Nenhuma conta com esse texto.' : 'Ninguém jogou com a conta ainda.'}</p>`}`;
}

export function mountAdminGold(section: HTMLElement, onExpired: () => void) {
  const state: State = { ouro: [], recentes: [], busca: '', achadas: null, message: '' };
  const render = (message = '') => { state.message = message; section.innerHTML = adminGoldHTML(state); };

  async function call(path: string, init?: RequestInit) {
    const response = await adminFetch(path, init);
    if (response.status === 401) { onExpired(); return null; }
    if (!response.ok) { render(await adminError(response)); return null; }
    return response.json();
  }

  async function load() {
    try {
      const data = await call('contas') as { ouro: GoldAccount[]; recentes: GoldAccount[] } | null;
      if (!data) return;
      state.ouro = data.ouro ?? []; state.recentes = data.recentes ?? [];
      if (state.busca) await search(state.busca); else render();
    } catch { render('Não consegui ler as contas na ponte.'); }
  }

  async function search(text: string) {
    state.busca = text;
    if (!text) { state.achadas = null; render(); return; }
    try {
      const data = await call(`contas?busca=${encodeURIComponent(text)}`) as { contas: GoldAccount[] } | null;
      if (data) { state.achadas = data.contas ?? []; render(); }
    } catch { render('Não consegui buscar as contas.'); }
  }

  async function setLevel(id: string, body: { nivel: 'ouro' | 'prata'; ate?: number; nota?: string }) {
    try {
      const saved = await call(`contas/${encodeURIComponent(id)}/nivel`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (saved) await load();
    } catch { render('Não consegui falar com a ponte.'); }
  }

  section.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-gold-reload]')) { void load(); return; }
    if (target.closest('[data-gold-clear]')) { void search(''); return; }
    const remove = target.closest<HTMLButtonElement>('[data-gold-remove]');
    if (remove && confirm('Tirar o Ouro desta conta? Ela volta a Prata.')) { remove.disabled = true; void setLevel(remove.dataset.goldRemove!, { nivel: 'prata' }); }
  });
  section.addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    if (form.matches('[data-gold-search]')) { void search(String(new FormData(form).get('busca') ?? '').trim()); return; }
    const id = form.dataset.goldAdd;
    if (!id) return;
    const data = new FormData(form);
    const date = String(data.get('ate') ?? '');
    // A data de fim vale até o fim do dia escolhido.
    const ate = date ? new Date(`${date}T23:59:59`).getTime() : undefined;
    const nota = String(data.get('nota') ?? '').trim() || undefined;
    form.querySelector('button')!.disabled = true;
    void setLevel(id, { nivel: 'ouro', ate, nota });
  });

  return { load };
}
