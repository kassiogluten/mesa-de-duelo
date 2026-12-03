// A parte de publicações da aba Avisos: o estado do servidor agora e por quê, e criar, agendar, fixar, editar e tirar do ar os avisos do painel.
import { esc } from '../ui/cardtext';
import { KIND_LABEL, LEVEL_TEXT, postDate, postHTML } from '../ui/announcementsView';
import type { BoardPost, PostKind, StatusLevel } from '../ui/noticeBoard';
import { adminError, adminFetch } from './session';
import '../ui/announcements.css';

const MAX_TITLE = 80;
const MAX_TEXT = 1000;
const KINDS = Object.keys(KIND_LABEL) as PostKind[];

interface AdminPost extends BoardPost { state?: 'no-ar' | 'agendada'; createdAt?: number; updatedAt?: number }
interface AdminStatus { level: StatusLevel; since: number; cpu: number; occupied: number; limit: number; reason: string; calmingSince?: number }
interface Draft { kind: PostKind; title: string; text: string; startsAt: string; endsAt: string; pinned: boolean }

const EMPTY: Draft = { kind: 'comunicado', title: '', text: '', startsAt: '', endsAt: '', pinned: false };

/** Um instante no formato do campo datetime-local (no relógio de quem está na área de admin). */
export function toLocalInput(at: number | undefined) {
  if (!at) return '';
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** O valor do campo datetime-local como instante; vazio vira 0 (começo: agora; fim: sem fim). */
export function fromLocalInput(value: string) {
  if (!value) return 0;
  const at = new Date(value).getTime();
  return Number.isFinite(at) ? at : 0;
}

/** "3 de dez., 14:30". */
function when(at: number) {
  return `${postDate(at)}, ${new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

export function mountAdminPosts(section: HTMLElement, onExpired: () => void) {
  let posts: AdminPost[] = [];
  let old: AdminPost[] = [];
  let status: AdminStatus | null = null;
  let draft: Draft = { ...EMPTY };
  let editing: string | null = null;
  let message = '';

  function preview(): BoardPost {
    return { id: 'previa', kind: draft.kind, title: draft.title.trim() || 'Título', text: draft.text.trim() || 'Texto do aviso.', startsAt: fromLocalInput(draft.startsAt) || Date.now(), pinned: draft.pinned };
  }

  function statusHTML() {
    if (!status) return '<p class="adm-muted">Sem o estado do servidor agora.</p>';
    const t = LEVEL_TEXT[status.level];
    return `<p class="adm-posts-level" data-level="${status.level}"><span class="status-dot" aria-hidden="true"></span><strong>${t.name}</strong> desde ${esc(when(status.since))}</p>
      <p>${esc(status.reason)}</p>
      <p class="adm-muted">Sobe de nível na hora e só desce depois de 3 minutos abaixo. Movimentado: CPU a partir de 70% ou 60% das vagas; Cheio: CPU a partir de 90% ou as vagas no limite.</p>`;
  }

  function rowHTML(p: AdminPost, current: boolean) {
    const state = !current ? 'Saiu do ar' : p.state === 'agendada' ? `Agendada para ${when(p.startsAt)}` : 'No ar';
    const end = p.endsAt ? ` · até ${when(p.endsAt)}` : '';
    return `<li class="adm-card adm-post${editing === p.id ? ' editing' : ''}" data-state="${current ? p.state ?? 'no-ar' : 'antiga'}">
      <div><p class="adm-muted">${KIND_LABEL[p.kind]}${p.pinned ? ' · fixada' : ''} · ${esc(state)}${esc(end)}</p><strong>${esc(p.title)}</strong></div>
      ${current ? `<div class="adm-post-actions"><button type="button" class="adm-ghost" data-post-edit="${esc(p.id)}">Editar</button><button type="button" class="adm-ghost" data-post-remove="${esc(p.id)}">Tirar do ar</button></div>` : ''}
    </li>`;
  }

  function formHTML() {
    return `<form class="adm-card adm-notice-form adm-posts-form" id="admPostForm">
      <h2>${editing ? 'Editar publicação' : 'Nova publicação'}</h2>
      <div class="adm-posts-row">
        <label>Tipo<select name="kind">${KINDS.map(k => `<option value="${k}"${k === draft.kind ? ' selected' : ''}>${KIND_LABEL[k]}</option>`).join('')}</select></label>
        <label class="adm-posts-check"><input type="checkbox" name="pinned"${draft.pinned ? ' checked' : ''}> Fixar no topo</label>
      </div>
      <label>Título<input name="title" maxlength="${MAX_TITLE}" value="${esc(draft.title)}" required></label>
      <label>Texto<textarea name="text" rows="5" maxlength="${MAX_TEXT}" required aria-describedby="admPostHint">${esc(draft.text)}</textarea></label>
      <p class="adm-muted" id="admPostHint">Sem formatação: linha em branco separa parágrafos e endereços <code>https://</code> viram links. <span data-post="count">${draft.text.length}</span>/${MAX_TEXT} caracteres.</p>
      <div class="adm-posts-row">
        <label>Começa<input type="datetime-local" name="startsAt" value="${esc(draft.startsAt)}"></label>
        <label>Termina<input type="datetime-local" name="endsAt" value="${esc(draft.endsAt)}"></label>
      </div>
      <p class="adm-muted">Começo vazio: agora. Fim vazio: fica até alguém tirar do ar. A tela inicial pega a mudança em até 2 minutos e meio.</p>
      <div class="adm-posts-preview avisos-content" aria-label="Prévia como o jogador vê" data-post="preview">${postHTML(preview(), true)}</div>
      <p class="adm-notice" role="status">${esc(message)}</p>
      <div class="adm-form-end">${editing ? '<button type="button" class="adm-ghost" data-post-cancel>Cancelar</button>' : '<span></span>'}<button class="arena-btn primary" type="submit">${editing ? 'Salvar' : 'Publicar'}</button></div>
    </form>`;
  }

  function render() {
    section.innerHTML = `<div class="adm-head"><h2 class="adm-posts-title">Painel de avisos</h2><button class="adm-ghost" data-post-reload>Atualizar</button></div>
      <p class="adm-muted">Publicações do painel de avisos da tela inicial (o megafone no topo e o bloco ao lado da última partida). Quem ainda não viu uma publicação vê o número no megafone.</p>
      <div class="adm-card adm-notice-card"><h3>Estado do servidor agora</h3>${statusHTML()}</div>
      ${formHTML()}
      <h3>No ar e agendadas</h3>
      ${posts.length ? `<ul class="adm-posts">${posts.map(p => rowHTML(p, true)).join('')}</ul>` : '<p class="adm-muted">Nenhuma publicação no ar.</p>'}
      ${old.length ? `<details class="adm-posts-old"><summary>Antigas (${old.length})</summary><ul class="adm-posts">${old.map(p => rowHTML(p, false)).join('')}</ul></details>` : ''}`;
  }

  function refreshPreview() {
    const box = section.querySelector<HTMLElement>('[data-post="preview"]');
    if (box) box.innerHTML = postHTML(preview(), true);
    const count = section.querySelector<HTMLElement>('[data-post="count"]');
    if (count) count.textContent = String(draft.text.length);
  }

  async function call(path: string, init?: RequestInit) {
    const response = await adminFetch(path, init);
    if (response.status === 401) { onExpired(); return null; }
    if (!response.ok) { message = await adminError(response); return null; }
    return response.json() as Promise<unknown>;
  }

  async function load() {
    try {
      const [list, now] = await Promise.all([call('publicacoes'), call('status')]);
      if (list) { const l = list as { publicacoes: AdminPost[]; antigas: AdminPost[] }; posts = l.publicacoes; old = l.antigas; }
      status = now as AdminStatus | null;
    } catch { message = 'Não consegui falar com o servidor. Ele está no ar?'; }
    render();
  }

  async function save() {
    const body = { kind: draft.kind, title: draft.title, text: draft.text, startsAt: fromLocalInput(draft.startsAt), endsAt: fromLocalInput(draft.endsAt), pinned: draft.pinned };
    try {
      const ok = await call(editing ? `publicacoes/${encodeURIComponent(editing)}` : 'publicacoes', { method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!ok) { render(); return; }
      message = editing ? 'Publicação salva.' : 'Publicação criada.';
      editing = null; draft = { ...EMPTY };
    } catch { message = 'Não consegui falar com o servidor. Ele está no ar?'; }
    await load();
  }

  section.addEventListener('click', e => {
    const el = e.target as Element;
    if (el.closest('[data-post-reload]')) { message = ''; void load(); return; }
    if (el.closest('[data-post-cancel]')) { editing = null; draft = { ...EMPTY }; message = ''; render(); return; }
    const edit = el.closest<HTMLElement>('[data-post-edit]')?.dataset.postEdit;
    const p = edit && posts.find(x => x.id === edit);
    if (p) {
      editing = p.id; message = '';
      draft = { kind: p.kind, title: p.title, text: p.text, startsAt: toLocalInput(p.startsAt), endsAt: toLocalInput(p.endsAt), pinned: !!p.pinned };
      render();
      section.querySelector<HTMLInputElement>('input[name="title"]')?.focus();
      return;
    }
    const remove = el.closest<HTMLElement>('[data-post-remove]')?.dataset.postRemove;
    const r = remove && posts.find(x => x.id === remove);
    if (r && confirm(`Tirar do ar "${r.title}"? Ela some do painel de todos os jogadores.`)) {
      void (async () => {
        try { if (await call(`publicacoes/${encodeURIComponent(r.id)}`, { method: 'DELETE' })) message = 'Publicação tirada do ar.'; }
        catch { message = 'Não consegui falar com o servidor. Ele está no ar?'; }
        if (editing === r.id) { editing = null; draft = { ...EMPTY }; }
        await load();
      })();
    }
  });
  section.addEventListener('input', e => {
    const t = e.target as HTMLInputElement;
    if (!t.closest('#admPostForm')) return;
    if (t.name === 'pinned') draft.pinned = t.checked;
    else if (t.name in draft) (draft as unknown as Record<string, string>)[t.name] = t.value;
    refreshPreview();
  });
  section.addEventListener('change', e => {
    const t = e.target as HTMLSelectElement;
    if (t.name === 'kind') { draft.kind = t.value as PostKind; refreshPreview(); }
  });
  section.addEventListener('submit', e => {
    if ((e.target as HTMLFormElement).id !== 'admPostForm') return;
    e.preventDefault();
    void save();
  });

  render();
  return { load };
}
