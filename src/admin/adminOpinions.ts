// A aba Opiniões da área de admin: como os jogadores avaliam cada parte da mesa no Pacote de opinião (por versão) e os lembretes que escreveram.
import { esc } from '../ui/cardtext';
import { ASPECTS, ZONES, ZONE_ORDER, approval, aspectById, type CardPick, type Counts } from '../opinion';
import { adminError, adminFetch } from './session';
import { FORMATS, when } from './adminShared';

/** Uma resposta como a ponte guarda (Opinions.java). */
export interface OpinionRow {
  id: string; quando: string; versao?: string; origem: 'partida' | 'menu'; formato?: string; bots?: boolean; toque: boolean;
  cartas: CardPick[]; nota?: string;
}
export interface OpinionsData { total: number; placar: Record<string, Counts>; versoes: Record<string, Record<string, Counts>>; respostas: OpinionRow[] }
export interface OpinionsView { version: string; onlyNotes: boolean }

const zero = (): Counts => ({ campo: 0, cemiterio: 0, exilio: 0 });
const total = (c: Counts) => c.campo + c.cemiterio + c.exilio;
const pct = (n: number, of: number) => of ? Math.round(n * 100 / of) : 0;

/** As versões do mais novo ao mais antigo, pelo número (0.280.0 antes de 0.99.0). */
export function sortVersions(versions: string[]) {
  const key = (v: string) => v.split('.').map(n => Number(n) || 0);
  return [...versions].sort((a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) if ((y[i] ?? 0) !== (x[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0); return 0; });
}

/** As linhas da tabela: cada carta com os votos, da menos aprovada para a mais (as que pedem atenção primeiro). */
export function aspectRows(board: Record<string, Counts>) {
  return ASPECTS.map(a => ({ a, c: board[a.id] ?? zero() }))
    .sort((x, y) => (approval(x.c) ?? 101) - (approval(y.c) ?? 101) || total(y.c) - total(x.c));
}

function tableHTML(board: Record<string, Counts>) {
  const rows = aspectRows(board).map(({ a, c }) => {
    const n = total(c), ok = approval(c);
    const bar = n ? `<div class="adm-op-bar" title="${ZONE_ORDER.map(z => `${ZONES[z].nome}: ${c[z]}`).join(' · ')}">${ZONE_ORDER.map(z => `<span class="b-${z}" style="width:${pct(c[z], n)}%"></span>`).join('')}</div>` : '<span class="adm-muted">sem votos</span>';
    const okClass = ok == null ? '' : ok >= 70 ? 'good' : ok >= 45 ? 'mid' : 'bad';
    return `<tr><th scope="row">${esc(a.nome)} <small class="adm-muted">${esc(a.id)}</small></th>
      <td>${ok == null ? '—' : `<span class="adm-bench-score ${okClass}">${ok}%</span>`}</td>
      <td class="adm-op-bar-cell">${bar}</td>
      <td>${c.campo}</td><td>${c.cemiterio}</td><td>${c.exilio}</td><td>${n}</td></tr>`;
  }).join('');
  return `<div class="adm-card adm-rank-wrap"><table class="adm-rank adm-op">
    <thead><tr><th scope="col">Carta</th><th scope="col" title="Campo ÷ (Campo + Cemitério): quanto gostou quem usou">Aprovação</th><th scope="col">Votos</th>
      <th scope="col" title="Gostei">Campo</th><th scope="col" title="Não gostei">Cemitério</th><th scope="col" title="Não usei">Exílio</th><th scope="col">Total</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

const chip = (p: CardPick) => `<span class="adm-op-chip z-${p.zona}" title="${ZONES[p.zona].sentido}">${esc(aspectById(p.aspecto)?.nome ?? p.aspecto)}</span>`;

function answerHTML(r: OpinionRow) {
  const context = [r.origem === 'partida' ? 'fim da partida' : 'menu', r.formato ? FORMATS[r.formato] ?? r.formato : '', r.bots ? 'com bots' : '', r.toque ? 'toque' : ''].filter(Boolean).join(' · ');
  return `<li class="adm-card adm-op-answer"><header><strong>${esc(when(r.quando))}</strong><span class="adm-muted">${esc(r.versao ?? '?')} · ${esc(context)}</span>
      <button class="adm-ghost adm-danger" data-op-delete="${esc(r.id)}" aria-label="Apagar a resposta de ${esc(when(r.quando))}">Apagar</button></header>
    <p class="adm-op-chips">${r.cartas.map(chip).join('')}</p>
    ${r.nota ? `<blockquote>${esc(r.nota).replace(/\n/g, '<br>')}</blockquote>` : ''}</li>`;
}

/** A aba inteira: resumo, filtro de versão, a tabela das cartas e as respostas mais novas. */
export function opinionsHTML(data: OpinionsData, view: OpinionsView, notice = '') {
  const versions = sortVersions(Object.keys(data.versoes));
  const board = view.version ? data.versoes[view.version] ?? {} : data.placar;
  const answers = data.respostas.filter(r => (!view.version || r.versao === view.version) && (!view.onlyNotes || r.nota));
  const notes = data.respostas.filter(r => r.nota).length;
  const votes = Object.values(board).reduce((n, c) => n + total(c), 0);
  const tile = (label: string, value: string, detail = '') => `<div class="adm-card adm-tile"><span>${esc(label)}</span><strong>${value}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}</div>`;
  const head = `<div class="adm-head"><h1>Opiniões</h1><button class="adm-ghost" data-op-reload>Atualizar</button></div>
    <p class="adm-muted adm-rank-note">Respostas do Pacote de opinião: cada carta é uma parte da mesa que o jogador mandou para o Campo (gostei), o Cemitério (não gostei) ou o Exílio (não usei). Aprovação é Campo sobre Campo + Cemitério: o Exílio mostra o que pouca gente usa. As cartas menos aprovadas ficam em cima.</p>
    <p class="adm-notice" role="status">${esc(notice)}</p>`;
  if (!data.total) return `${head}<p class="adm-empty">Nenhuma resposta ainda.</p>`;
  return `${head}<div class="adm-tiles">${tile('Respostas', String(data.total))}${tile('Com lembrete', String(notes), `entre as ${data.respostas.length} mais novas`)}${tile('Votos no filtro', String(votes))}</div>
    <div class="adm-op-filters"><label>Versão <select data-op-version><option value="">Todas</option>${versions.map(v => `<option value="${esc(v)}"${v === view.version ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
      <label><input type="checkbox" data-op-notes${view.onlyNotes ? ' checked' : ''}> Só com lembrete</label></div>
    ${tableHTML(board)}
    <h2 class="adm-op-title">Respostas mais novas</h2>
    ${answers.length ? `<ul class="adm-op-answers">${answers.map(answerHTML).join('')}</ul>` : '<p class="adm-empty">Nenhuma resposta neste filtro.</p>'}`;
}

export function mountAdminOpinions(section: HTMLElement, onExpired: () => void) {
  let data: OpinionsData = { total: 0, placar: {}, versoes: {}, respostas: [] };
  const view: OpinionsView = { version: '', onlyNotes: false };
  const render = (notice = '') => { section.innerHTML = opinionsHTML(data, view, notice); };

  async function load() {
    try {
      const response = await adminFetch('opinioes');
      if (response.status === 401) { onExpired(); return; }
      if (!response.ok) { section.innerHTML = `<p class="adm-error">${esc(await adminError(response))}</p>`; return; }
      data = await response.json() as OpinionsData;
      render();
    } catch { section.innerHTML = '<p class="adm-error">Não consegui ler as opiniões na ponte.</p>'; }
  }

  section.addEventListener('change', e => {
    const t = e.target as HTMLInputElement;
    if (t.matches('[data-op-version]')) { view.version = t.value; render(); }
    if (t.matches('[data-op-notes]')) { view.onlyNotes = t.checked; render(); }
  });
  section.addEventListener('click', async e => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-op-reload]')) { await load(); return; }
    const id = t.closest<HTMLElement>('[data-op-delete]')?.dataset.opDelete;
    if (!id || !confirm('Apagar esta resposta do Pacote de opinião? Não dá para desfazer.')) return;
    const response = await adminFetch(`opinioes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (response.status === 401) { onExpired(); return; }
    if (!response.ok) { render(await adminError(response)); return; }
    await load();
    render('Resposta apagada.');
  });

  return { load };
}
