// Página Ranking: o pódio de quem mais venceu com a conta, no mês e desde o começo, em rede e contra o computador.
import './style.css';
import './ui/appHeader.css';
import './novidades.css';
import './ranking.css';
import { cardInfo } from './cards';
import { contaFetch, contaSessao, contasLigadas, onContaChange } from './conta/session';
import { NAME_KEY } from './conta/prefs';
import { bridgeHttpUrl } from './forge/client';
import { abasHTML, primeiroComandante, secaoHTML, suaContaHTML, type Arte, type Periodo, type Resposta, type SuaConta } from './ranking/view';
import { cacheGet, fetchByNames, loadCardCache } from './scryfall';
import { mountContaMenu } from './ui/contaMenu';
import { esc } from './ui/cardtext';
import { finder } from './ui/dom';
import { iniciarTema } from './ui/temas';

iniciarTema();

/*
 * Ranking (/ranking), aberto pelo menu ⋯: os dados vêm de GET /api/ranking (PublicRanking na ponte), sem login. Quem
 * está com a conta conectada pode esconder o nome dali (GET e PUT /api/conta/ranking).
 */
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <header class="home-top shared-shell-header vis-top rk-top">
    <a class="home-brand" href="/" aria-label="Mesa de Duelo — início"><span class="brand-mark" aria-hidden="true"></span><span>Mesa de Duelo</span></a>
    <a class="vis-back" href="/">Voltar ao jogo</a>
    <div data-app-conta></div>
  </header>
  <main class="vis rk-pagina">
    <h1>Ranking</h1>
    <p class="vis-lead">Quem mais venceu na Mesa de Duelo. Contam as partidas jogadas com a conta conectada; o empate em vitórias fica com quem tem a melhor porcentagem.</p>
    <div data-abas></div>
    <div id="rk-listas" role="tabpanel" data-listas aria-live="polite"><p class="rk-carregando">Carregando o ranking…</p></div>
    <aside class="rk-conta" data-conta-ranking hidden></aside>
    <p class="rk-nota" data-nota></p>
  </main>`;
mountContaMenu(app.querySelector<HTMLElement>('[data-app-conta]')!);
const $ = finder(app);
const abas = $('[data-abas]'), listas = $('[data-listas]'), contaBox = $('[data-conta-ranking]'), nota = $('[data-nota]');

let periodo: Periodo = location.hash === '#tudo' ? 'tudo' : 'mes';
let dados: Resposta | null = null;

const arte: Arte = carta => {
  const sc = cacheGet(carta);
  return { url: sc ? cardInfo(sc).artCrop : undefined, nome: sc?.pt?.name || carta };
};

function desenhar() {
  if (!dados) return;
  abas.innerHTML = abasHTML(periodo, dados.mes);
  const l = periodo === 'mes' ? dados.mesAtual : dados.tudo;
  listas.innerHTML = secaoHTML('rede', l.rede, periodo, arte) + secaoHTML('ia', l.ia, periodo, arte);
  const quando = dados.atualizadoEm ? new Date(dados.atualizadoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  nota.textContent = `${periodo === 'mes' ? 'O mês vira às 21h (horário de Brasília) do último dia. ' : ''}A queda de conexão não conta. O ranking se atualiza a cada poucos minutos${quando ? ` (última vez às ${quando})` : ''}.`;
}

/** As artes dos comandantes do pódio: primeiro o que já está no aparelho, depois o que chegar do Scryfall. */
async function carregarArtes(r: Resposta) {
  const nomes = new Set<string>();
  for (const l of [r.mesAtual, r.tudo]) for (const linha of [...l.rede, ...l.ia])
    for (const c of linha.comandante?.split(' + ') ?? []) nomes.add(primeiroComandante(c));
  if (!nomes.size) return;
  await loadCardCache().catch(() => {});
  desenhar();
  const faltam = [...nomes].filter(n => !cacheGet(n));
  if (faltam.length) { await fetchByNames(faltam).catch(() => null); desenhar(); }
}

async function buscar() {
  try {
    const response = await fetch(bridgeHttpUrl('/api/ranking'), { cache: 'no-store' });
    const body = await response.json().catch(() => null) as (Resposta & { error?: string }) | null;
    if (!response.ok || !body?.mesAtual) throw new Error(body?.error ?? 'Não deu para carregar o ranking agora. Tente de novo daqui a pouco.');
    dados = body;
    desenhar();
    void carregarArtes(body);
  } catch (e) {
    listas.innerHTML = `<div class="rk-aviso" role="alert"><h2>Ranking fora do ar</h2><p>${esc(e instanceof TypeError ? 'Sem conexão com o servidor. Tente de novo quando a internet voltar.' : (e as Error).message)}</p><p><button type="button" class="arena-btn primary" data-tentar>Tentar de novo</button></p></div>`;
  }
}

abas.addEventListener('click', e => {
  const botao = (e.target as HTMLElement).closest<HTMLElement>('[data-periodo]');
  if (!botao || botao.dataset.periodo === periodo) return;
  periodo = botao.dataset.periodo as Periodo;
  history.replaceState(null, '', periodo === 'tudo' ? '#tudo' : location.pathname + location.search);
  desenhar();
  abas.querySelector<HTMLElement>(`[data-periodo="${periodo}"]`)?.focus();
});
abas.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  abas.querySelector<HTMLElement>(`[data-periodo="${periodo === 'mes' ? 'tudo' : 'mes'}"]`)?.click();
});
listas.addEventListener('click', e => {
  if ((e.target as HTMLElement).closest('[data-tentar]')) { listas.innerHTML = '<p class="rk-carregando">Carregando o ranking…</p>'; void buscar(); }
});

// ---------- A conta de quem vê ----------

let suaConta: SuaConta = { tipo: 'carregando' };
const meuNome = () => { try { return localStorage.getItem(NAME_KEY)?.trim() || contaSessao()?.conta.apelido || contaSessao()?.conta.nome || ''; } catch { return contaSessao()?.conta.apelido ?? ''; } };
function desenharConta() {
  contaBox.hidden = !contasLigadas() || suaConta.tipo === 'carregando';
  contaBox.innerHTML = suaContaHTML(suaConta);
}

async function lerConta() {
  if (!contaSessao()) { suaConta = { tipo: 'sem-conta' }; desenharConta(); return; }
  try {
    const response = await contaFetch('ranking');
    const body = await response.json().catch(() => null) as { oculto?: boolean } | null;
    if (!contaSessao()) { suaConta = { tipo: 'sem-conta' }; desenharConta(); return; }
    suaConta = response.ok && body ? { tipo: body.oculto ? 'oculta' : 'visivel', nome: meuNome() } : { tipo: 'carregando' };
  } catch { suaConta = { tipo: 'carregando' }; }
  desenharConta();
}

contaBox.addEventListener('click', async e => {
  const botao = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-rk-oculto]');
  if (!botao || (suaConta.tipo !== 'visivel' && suaConta.tipo !== 'oculta')) return;
  const oculto = botao.dataset.rkOculto === 'true';
  const antes = suaConta;
  suaConta = { ...antes, ocupado: true, erro: undefined };
  desenharConta();
  try {
    const response = await contaFetch('ranking', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oculto }) });
    if (response.status === 401) { suaConta = { tipo: 'sem-conta' }; desenharConta(); return; }
    const body = await response.json().catch(() => null) as { oculto?: boolean; error?: string } | null;
    if (!response.ok || !body) throw new Error(body?.error ?? 'Não deu para mudar agora. Tente de novo.');
    suaConta = { tipo: body.oculto ? 'oculta' : 'visivel', nome: meuNome() };
    desenharConta();
    contaBox.querySelector<HTMLElement>('[data-rk-oculto]')?.focus();
    void buscar();
  } catch (err) {
    suaConta = { ...antes, ocupado: false, erro: err instanceof TypeError ? 'Sem conexão com o servidor. Tente de novo.' : (err as Error).message };
    desenharConta();
  }
});

onContaChange(() => { void lerConta(); });
void lerConta();
void buscar();
