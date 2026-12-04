// A aba Opiniões da área de admin: como os jogadores avaliaram as partidas no fim do jogo (Campo, Cemitério ou Exílio), por versão, e os comentários.
import { esc } from '../ui/cardtext';
import { ZONES, ZONE_ORDER, type Zone } from '../opinion';
import { adminError, adminFetch } from './session';
import { FORMATS, when } from './adminShared';

type Counts = Record<Zone, number>;
/** Um voto como a ponte guarda (Opinions.java). */
export interface OpinionRow {
  id: string; quando: string; versao?: string; zona: Zone; formato?: string; jogadores?: number; bots?: boolean;
  resultado?: 'vitoria' | 'derrota' | 'empate'; toque: boolean; nota?: string;
}
export interface OpinionsData { total: number; versoes: Record<string, Counts>; respostas: OpinionRow[] }

const total = (c: Counts) => c.campo + c.cemiterio + c.exilio;
const pct = (n: number, of: number) => of ? Math.round(n * 100 / of) : 0;
const RESULTS: Record<NonNullable<OpinionRow['resultado']>, string> = { vitoria: 'venceu', derrota: 'perdeu', empate: 'empate' };

/** As versões do mais novo ao mais antigo, pelo número (0.280.0 antes de 0.99.0). */
export function sortVersions(versions: string[]) {
  const key = (v: string) => v.split('.').map(n => Number(n) || 0);
  return [...versions].sort((a, b) => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) if ((y[i] ?? 0) !== (x[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0); return 0; });
}

/** Gostei sobre o total dos votos que passam no filtro, em %; null sem votos. */
export function liked(rows: OpinionRow[], keep: (r: OpinionRow) => boolean = () => true) {
  const chosen = rows.filter(keep);
  return chosen.length ? pct(chosen.filter(r => r.zona === 'campo').length, chosen.length) : null;
}

const bar = (c: Counts) => `<div class="adm-op-bar" title="${ZONE_ORDER.map(z => `${ZONES[z].nome}: ${c[z]}`).join(' · ')}">${ZONE_ORDER.map(z => `<span class="b-${z}" style="width:${pct(c[z], total(c))}%"></span>`).join('')}</div>`;

function versionsHTML(versions: Record<string, Counts>) {
  const rows = sortVersions(Object.keys(versions)).map(v => {
    const c = versions[v]!, n = total(c), ok = pct(c.campo, n);
    return `<tr><th scope="row">${esc(v)}</th><td><span class="adm-bench-score ${ok >= 70 ? 'good' : ok >= 45 ? 'mid' : 'bad'}">${ok}%</span></td>
      <td class="adm-op-bar-cell">${bar(c)}</td><td>${c.campo}</td><td>${c.cemiterio}</td><td>${c.exilio}</td><td>${n}</td></tr>`;
  }).join('');
  return `<div class="adm-card adm-rank-wrap"><table class="adm-rank adm-op">
    <thead><tr><th scope="col">Versão</th><th scope="col" title="Campo sobre o total">Gostei</th><th scope="col">Votos</th>
      <th scope="col" title="${ZONES.campo.sentido}">Campo</th><th scope="col" title="${ZONES.cemiterio.sentido}">Cemitério</th><th scope="col" title="${ZONES.exilio.sentido}">Exílio</th><th scope="col">Total</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function answerHTML(r: OpinionRow) {
  const context = [r.formato ? FORMATS[r.formato] ?? r.formato : '', r.jogadores ? `${r.jogadores} jogadores` : '', r.bots ? 'com bots' : '', r.resultado ? RESULTS[r.resultado] : '', r.toque ? 'toque' : ''].filter(Boolean).join(' · ');
  return `<li class="adm-card adm-op-answer"><header><span class="adm-op-chip z-${r.zona}" title="${esc(ZONES[r.zona]?.sentido ?? '')}">${esc(ZONES[r.zona]?.nome ?? r.zona)}</span>
      <strong>${esc(when(r.quando))}</strong><span class="adm-muted">${esc(r.versao ?? '?')}${context ? ` · ${esc(context)}` : ''}</span>
      <button class="adm-ghost adm-danger" data-op-delete="${esc(r.id)}" aria-label="Apagar a opinião de ${esc(when(r.quando))}">Apagar</button></header>
    ${r.nota ? `<blockquote>${esc(r.nota).replace(/\n/g, '<br>')}</blockquote>` : ''}</li>`;
}

/** A aba inteira: resumo, a tabela por versão e as opiniões mais novas (todas ou só as com comentário). */
export function opinionsHTML(data: OpinionsData, onlyNotes: boolean, notice = '') {
  const head = `<div class="adm-head"><h1>Opiniões</h1><button class="adm-ghost" data-op-reload>Atualizar</button></div>
    <p class="adm-muted adm-rank-note">"Como foi esta partida?", no fim de cada jogo: Campo (gostei), Cemitério (não gostei) ou Exílio (mais ou menos), com um comentário opcional. Os votos são anônimos. O resumo de vitória e derrota conta as ${data.respostas.length} opiniões mais novas.</p>
    <p class="adm-notice" role="status">${esc(notice)}</p>`;
  if (!data.total) return `${head}<p class="adm-empty">Nenhuma opinião ainda.</p>`;
  const r = data.respostas, show = onlyNotes ? r.filter(x => x.nota) : r;
  const tile = (label: string, value: number | null) => `<div class="adm-card adm-tile"><span>${esc(label)}</span><strong>${value == null ? '—' : `${value}%`}</strong></div>`;
  return `${head}<div class="adm-tiles"><div class="adm-card adm-tile"><span>Opiniões</span><strong>${data.total}</strong></div>
      ${tile('Gostei, de quem venceu', liked(r, x => x.resultado === 'vitoria'))}${tile('Gostei, de quem perdeu', liked(r, x => x.resultado === 'derrota'))}${tile('Gostei, contra bots', liked(r, x => !!x.bots))}</div>
    ${versionsHTML(data.versoes)}
    <div class="adm-op-filters"><h2 class="adm-op-title">Opiniões mais novas</h2><label><input type="checkbox" data-op-notes${onlyNotes ? ' checked' : ''}> Só com comentário (${r.filter(x => x.nota).length})</label></div>
    ${show.length ? `<ul class="adm-op-answers">${show.map(answerHTML).join('')}</ul>` : '<p class="adm-empty">Nenhuma opinião com comentário.</p>'}`;
}

export function mountAdminOpinions(section: HTMLElement, onExpired: () => void) {
  let data: OpinionsData = { total: 0, versoes: {}, respostas: [] }, onlyNotes = false;
  const render = (notice = '') => { section.innerHTML = opinionsHTML(data, onlyNotes, notice); };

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
    if (t.matches('[data-op-notes]')) { onlyNotes = t.checked; render(); }
  });
  section.addEventListener('click', async e => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-op-reload]')) { await load(); return; }
    const id = t.closest<HTMLElement>('[data-op-delete]')?.dataset.opDelete;
    if (!id || !confirm('Apagar esta opinião? Não dá para desfazer.')) return;
    const response = await adminFetch(`opinioes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (response.status === 401) { onExpired(); return; }
    if (!response.ok) { render(await adminError(response)); return; }
    await load();
    render('Opinião apagada.');
  });

  return { load };
}
