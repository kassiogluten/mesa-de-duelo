// Página Enquete (/enquete): quem entrou na conta marca o que a mesa deve melhorar, com texto livre em Recurso novo e Outro, e muda o voto quando quiser.
import './style.css';
import './ui/appHeader.css';
import './novidades.css';
import { mountContaMenu } from './ui/contaMenu';
import { iniciarTema } from './ui/temas';
import { loadMyVote, myVote } from './poll';
import { pollFormHTML, votedLabels, wirePollForm } from './ui/pollForm';
import { contaSessao, contasLigadas, onContaChange } from './conta/session';
import { desenharBotao } from './conta/google';
import { LOCK_HTML } from './ui/loginGate';

iniciarTema();

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <header class="home-top shared-shell-header vis-top">
    <a class="home-brand" href="/" aria-label="Mesa de Duelo — início"><span class="brand-mark" aria-hidden="true"></span><span>Mesa de Duelo</span></a>
    <a class="vis-back" href="/">Voltar ao jogo</a>
    <div data-app-conta></div>
  </header>
  <main class="vis enquete" data-enquete></main>`;
mountContaMenu(app.querySelector<HTMLElement>('[data-app-conta]')!);
const main = app.querySelector<HTMLElement>('[data-enquete]')!;

function showForm() {
  const vote = myVote();
  main.innerHTML = `<h1>O que devemos melhorar?</h1>
    <p class="vis-lead">Marque tudo o que deixaria a Mesa de Duelo melhor para você. O resultado ajuda a decidir o que vem primeiro. ${vote ? 'Você já votou: mude o que quiser e envie de novo.' : 'Dá para mudar o voto depois.'}</p>
    ${pollFormHTML()}`;
  wirePollForm(main.querySelector<HTMLFormElement>('form')!, () => { main.innerHTML = thanksHTML(); main.querySelector<HTMLElement>('h1')?.focus(); });
}

function thanksHTML() {
  return `<div class="enq-thanks">
      <span class="enq-thanks-mark" aria-hidden="true">✓</span>
      <h1 tabindex="-1">Obrigado pelo voto!</h1>
      <p class="vis-lead">Você marcou: ${votedLabels()}.</p>
      <div class="enq-actions"><a class="arena-btn primary" href="/">Voltar ao jogo</a><button type="button" class="enq-change" data-enq-change>Mudar meu voto</button></div>
    </div>`;
}

/** Sem conta: o convite para entrar, com o botão do Google; entrou, a página segue sozinha. */
function showLogin() {
  main.innerHTML = `<h1>O que devemos melhorar?</h1>
    <div class="enq-login">${contasLigadas()
      ? `<p><strong>${LOCK_HTML}Entre com a sua conta para votar.</strong> O voto fica na sua conta, e dá para mudá-lo depois, em qualquer aparelho.</p><div class="enq-google"></div>`
      : '<p>A enquete precisa da conta, que não está ligada neste servidor.</p>'}</div>`;
  const google = main.querySelector<HTMLElement>('.enq-google');
  if (google) void desenharBotao(google, false);
}

async function start() {
  if (!contaSessao()) { showLogin(); return; }
  // Com a cópia deste navegador, já mostra; a resposta do servidor (o voto feito em outro aparelho) vem logo depois.
  const show = () => { if (myVote() && !location.hash.includes('mudar')) main.innerHTML = thanksHTML(); else showForm(); };
  if (myVote()) show(); else main.innerHTML = '<p class="vis-empty">Buscando o seu voto…</p>';
  const before = JSON.stringify(myVote());
  await loadMyVote();
  // Não refaz o formulário que a pessoa já começou a marcar, a não ser que o servidor tenha trazido outra coisa.
  if (!main.querySelector('form') || JSON.stringify(myVote()) !== before) show();
}

main.addEventListener('click', e => { if ((e.target as Element).closest('[data-enq-change]')) showForm(); });
onContaChange(() => void start());
void start();
