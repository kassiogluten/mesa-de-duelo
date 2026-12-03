// Página Avisos (/avisos): o painel de avisos inteiro, para a mesa no PC abrir no navegador e para quem quiser um link.
import { KEYS } from './storage';
import './style.css';
import './ui/appHeader.css';
import './novidades.css';
import './ui/announcements.css';
import { bridgeHttpUrl, FORGE_URL } from './forge/client';
import { panelHTML } from './ui/announcementsView';
import { markRead, parseBoard, readIds } from './ui/noticeBoard';
import { mountContaMenu } from './ui/contaMenu';
import { iniciarTema } from './ui/temas';

iniciarTema();

/** De quanto em quanto tempo a página pergunta de novo (a mesma conta da tela inicial). */
const A_CADA_MS = 2 * 60_000;

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <header class="home-top shared-shell-header vis-top">
    <a class="home-brand" href="/" aria-label="Mesa de Duelo — início"><span class="brand-mark" aria-hidden="true"></span><span>Mesa de Duelo</span></a>
    <a class="vis-back" href="/">Voltar ao jogo</a>
    <div data-app-conta></div>
  </header>
  <main class="vis avisos-pagina">
    <h1>Avisos</h1>
    <p class="vis-lead">Como o servidor está agora, os melhores horários para jogar e os comunicados da Mesa de Duelo.</p>
    <div class="avisos-content" data-avisos aria-busy="true"><p class="vis-empty">Buscando os avisos…</p></div>
  </main>`;
mountContaMenu(app.querySelector<HTMLElement>('[data-app-conta]')!);
const box = app.querySelector<HTMLElement>('[data-avisos]')!;

/** O endereço do servidor que a tela inicial usa (o campo avançado de Outra pessoa), ou o padrão. */
function servidor() {
  try { return localStorage.getItem(KEYS.forgeUrl)?.trim() || FORGE_URL; } catch { return FORGE_URL; }
}

let mostrou = false;
async function buscar() {
  if (document.hidden && mostrou) return;
  try {
    const response = await fetch(bridgeHttpUrl('/api/avisos', servidor()), { cache: 'no-store' });
    if (!response.ok) throw new Error(String(response.status));
    const data = parseBoard(await response.json());
    // Os não lidos ficam marcados nesta visita; na próxima, já como vistos.
    box.innerHTML = panelHTML(data, readIds(), Date.now());
    markRead(data.posts);
    mostrou = true;
  } catch {
    if (!mostrou) box.innerHTML = '<p class="vis-empty">Não deu para buscar os avisos agora. Confira a internet e recarregue a página.</p>';
  }
  box.removeAttribute('aria-busy');
}
void buscar();
setInterval(() => void buscar(), A_CADA_MS);
document.addEventListener('visibilitychange', () => { if (!document.hidden) void buscar(); });
