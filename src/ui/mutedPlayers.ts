// Silenciados, no menu da conta: quem a conta silenciou no chat da partida, com Desfazer (GET e DELETE em
// /api/conta/silenciados). O silêncio vale em todas as partidas até ser desfeito aqui ou no painel do chat.
import { contaFetch } from '../conta/session';
import { esc } from './cardtext';

export interface MutedPlayer { id: string; nome: string; em: number }

export async function mutedPlayers(): Promise<MutedPlayer[]> {
  const response = await contaFetch('silenciados');
  if (!response.ok) throw new Error(response.status === 401 ? 'A sessão acabou. Entre de novo.' : 'Não deu para abrir a lista agora.');
  const json = await response.json() as { silenciados?: MutedPlayer[] };
  return Array.isArray(json.silenciados) ? json.silenciados : [];
}

export async function unmutePlayer(id: string): Promise<void> {
  const response = await contaFetch(`silenciados/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!response.ok) throw new Error('Não deu para desfazer agora. Tente de novo.');
}

/** A janela Silenciados, no mesmo jeito da Lixeira. */
export async function openMutedPlayers() {
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo conta-lixeira';
  dlg.setAttribute('aria-labelledby', 'contaSilenciadosTitulo');
  dlg.innerHTML = `<h2 id="contaSilenciadosTitulo">Silenciados</h2><p class="conta-dica">Jogadores que você silenciou no chat da partida. Você não vê as mensagens nem as reações deles, e eles não ficam sabendo.</p><div data-silenciados><p>Carregando…</p></div>`
    + `<footer><button type="button" class="arena-btn primary" data-fechar>Fechar</button></footer>`;
  document.body.append(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  const list = dlg.querySelector<HTMLElement>('[data-silenciados]')!;
  dlg.addEventListener('click', async e => {
    const target = e.target as HTMLElement;
    if (e.target === dlg || target.closest('[data-fechar]')) { dlg.close(); return; }
    const btn = target.closest<HTMLButtonElement>('[data-desfazer]');
    if (!btn) return;
    btn.disabled = true; btn.textContent = 'Desfazendo…';
    try {
      await unmutePlayer(btn.dataset.desfazer!);
      btn.closest('li')!.querySelector('small')!.textContent = 'volta a aparecer no chat';
      btn.remove();
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Desfazer';
      list.insertAdjacentHTML('afterbegin', `<p class="conta-erro" role="alert">${esc(err instanceof Error ? err.message : 'Não deu para desfazer.')}</p>`);
    }
  });
  dlg.showModal();
  dlg.querySelector<HTMLElement>('[data-fechar]')?.focus();
  try {
    const muted = await mutedPlayers();
    list.innerHTML = muted.length
      ? `<ul>${muted.map(m => `<li><span><strong>${esc(m.nome || 'Jogador')}</strong><small>silenciado em ${new Date(m.em).toLocaleDateString('pt-BR')}</small></span><button type="button" class="arena-btn secondary" data-desfazer="${esc(m.id)}">Desfazer</button></li>`).join('')}</ul>`
      : '<p>Você não silenciou ninguém.</p>';
  } catch (e) { list.innerHTML = `<p class="conta-erro" role="alert">${esc(e instanceof Error ? e.message : 'Não deu para abrir a lista.')}</p>`; }
}
