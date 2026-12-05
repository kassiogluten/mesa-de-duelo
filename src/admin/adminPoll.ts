// A aba Enquete: quantos votaram em cada opção de "O que devemos melhorar?" e os textos de Recurso novo e Outro, com o botão de apagar um voto.
import { esc } from '../ui/cardtext';
import { POLL_OPTIONS, type PollOption } from '../poll';
import { adminError, adminFetch } from './session';
import { when } from './adminShared';

/** O que a ponte devolve em GET /api/admin/enquete (Poll.adminJson). */
export interface PollResults {
  votos: number;
  contagem: Record<PollOption, number>;
  textos: { id: string; quando: string; recurso?: string; outro?: string }[];
}

export function adminPollHTML(r: PollResults, message = '', ok = false) {
  const rows = POLL_OPTIONS.map(o => ({ ...o, n: r.contagem[o.id] ?? 0 })).sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...rows.map(o => o.n));
  const pct = (n: number) => r.votos ? Math.round(n / r.votos * 100) : 0;
  const bars = rows.map(o => `<li class="adm-poll-row"><span class="adm-poll-label">${esc(o.label)}</span>
      <span class="adm-poll-bar"><span style="width:${o.n / max * 100}%"></span></span>
      <span class="adm-poll-n"><strong>${o.n}</strong> <small class="adm-muted">${pct(o.n)}%</small></span></li>`).join('');
  const texts = r.textos.map(t => `<li class="adm-card adm-poll-text">
      ${t.outro ? `<p><span class="adm-kind">Outro</span> ${esc(t.outro)}</p>` : ''}
      ${t.recurso ? `<p><span class="adm-kind">Recurso novo</span> ${esc(t.recurso)}</p>` : ''}
      <p class="adm-muted adm-poll-meta">${esc(when(t.quando))} <button type="button" class="adm-ghost" data-poll-delete="${esc(t.id)}">Apagar voto</button></p></li>`).join('');
  return `<div class="adm-head"><h1>Enquete</h1><p class="adm-muted">${r.votos} ${r.votos === 1 ? 'voto' : 'votos'}</p><button class="adm-ghost" data-poll-reload>Atualizar</button></div>
    <p class="adm-muted adm-rank-note">"O que devemos melhorar?", na página <a href="/enquete" target="_blank" rel="noopener">/enquete</a> (bloco na tela inicial e link no fim da partida). Só quem entrou na conta vota: um voto por conta, com quantas opções quiser, e mudar o voto troca o antigo. A porcentagem é de quem votou. O voto guarda só um resumo da conta, sem IP nem nome.</p>
    ${message ? `<p class="${ok ? 'adm-muted' : 'adm-error'}" role="alert">${esc(message)}</p>` : ''}
    <ul class="adm-card adm-poll">${bars}</ul>
    <h2>O que escreveram <small class="adm-muted">${r.textos.length}</small></h2>
    ${texts ? `<ul class="adm-poll-texts">${texts}</ul>` : '<p class="adm-empty">Ninguém escreveu nada em Recurso novo nem em Outro ainda.</p>'}`;
}

export function mountAdminPoll(section: HTMLElement, onExpired: () => void) {
  let results: PollResults = { votos: 0, contagem: {} as PollResults['contagem'], textos: [] };
  const render = (message = '', ok = false) => { section.innerHTML = adminPollHTML(results, message, ok); };

  async function load() {
    try {
      const response = await adminFetch('enquete');
      if (response.status === 401) { onExpired(); return; }
      if (!response.ok) { section.innerHTML = `<p class="adm-error">${esc(await adminError(response))}</p>`; return; }
      results = await response.json() as PollResults;
      render();
    } catch { section.innerHTML = '<p class="adm-error">Não consegui ler a enquete na ponte.</p>'; }
  }

  section.addEventListener('click', async e => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-poll-reload]')) { await load(); return; }
    const id = target.closest<HTMLElement>('[data-poll-delete]')?.dataset.pollDelete;
    if (!id || !confirm('Apagar este voto inteiro (as opções e o texto)? Não dá para desfazer.')) return;
    try {
      const response = await adminFetch(`enquete/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (response.status === 401) { onExpired(); return; }
      if (!response.ok) { render(await adminError(response)); return; }
      results = await response.json() as PollResults;
      render('Voto apagado.', true);
    } catch { render('Não consegui falar com a ponte.'); }
  });

  return { load };
}
