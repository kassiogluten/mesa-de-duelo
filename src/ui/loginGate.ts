// Recursos só de quem entrou na conta: o cadeado nos botões e a janela que pede o login (com o botão do Google) ao tocar num deles.
import { contaSessao, contasLigadas, onContaChange } from '../conta/session';
import { desenharBotao } from '../conta/google';
import { ICON_LOCK } from './icons';
import './loginGate.css';

/** Cada recurso trancado: o título da janela e o que a conta traz. */
const GATES = {
  share: { title: 'Compartilhar deck', text: 'Entre com a sua conta para criar um link deste deck. O link fica ligado à sua conta e acompanha as mudanças que você fizer nele.' },
  chat: { title: 'Chat da sala', text: 'Entre com a sua conta para conversar com quem está na sala. O chat é só entre jogadores com a conta conectada.' },
  'chat-match': { title: 'Chat da partida', text: 'Entre com a sua conta para conversar com os outros jogadores. O chat é só entre jogadores com a conta conectada e passa a valer na próxima partida.' },
  partidas: { title: 'Minhas partidas', text: 'Entre com a sua conta para ver todas as partidas que você jogou, em qualquer aparelho, com as vitórias por formato, deck e oponente.' },
  torneios: { title: 'Criar torneio', text: 'Entre com a sua conta para criar torneios presenciais e lançar os placares. Para acompanhar um torneio, basta o link que o organizador compartilhou.' },
  silenciados: { title: 'Jogadores silenciados', text: 'Entre com a sua conta para silenciar jogadores no chat e ver quem você silenciou.' },
  enquete: { title: 'Enquete', text: 'Entre com a sua conta para votar no que devemos melhorar. O voto fica na sua conta, e dá para mudá-lo depois, em qualquer aparelho.' },
  ranking: { title: 'Aparecer no ranking', text: 'Entre com a sua conta e jogue: as vitórias com a conta conectada passam a contar no ranking, e você escolhe se o seu nome aparece.' },
} as const;
export type GateKey = keyof typeof GATES;

/** O recurso precisa de conta e você não entrou. Com as contas desligadas no servidor, false: o recurso continua escondido. */
export const loginLocked = () => contasLigadas() && !contaSessao();

/** O cadeado que vai antes do rótulo do botão trancado. */
export const LOCK_HTML = `<span class="login-lock">${ICON_LOCK}</span>`;

/** Atributos do botão trancado: aparece apagado e, ao tocar, abre a janela de login. */
export const lockedAttrs = (key: GateKey) => ` data-login-gate="${key}" aria-disabled="true" title="Entre com a sua conta para usar"`;

/** A janela: o que o recurso faz com a conta, o botão do Google e o Agora não. Entrou, ela fecha. */
export function openLoginGate(key: GateKey) {
  const gate = GATES[key];
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo login-gate';
  dlg.setAttribute('aria-labelledby', 'loginGateTitle');
  dlg.innerHTML = `<h2 id="loginGateTitle">${LOCK_HTML}${gate.title}</h2><p>${gate.text}</p><div class="login-gate-google"></div>
    <footer><button type="button" class="arena-btn secondary" data-gate-close>Agora não</button></footer>`;
  document.body.append(dlg);
  const off = onContaChange(() => { if (contaSessao()) dlg.close(); });
  dlg.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-gate-close]') || e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { off(); dlg.remove(); });
  dlg.showModal();
  void desenharBotao(dlg.querySelector<HTMLElement>('.login-gate-google')!, false);
}

// Um ouvinte só, antes dos da tela: o toque num recurso trancado abre a janela e não chega ao botão.
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-login-gate]');
    if (!el || !loginLocked()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openLoginGate(el.dataset.loginGate as GateKey);
  }, true);
  // O que não é botão de verdade (o Novo torneio trancado) também abre com Enter e espaço.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('[data-login-gate]');
    if (!el || el instanceof HTMLButtonElement || !loginLocked()) return;
    e.preventDefault();
    openLoginGate(el.dataset.loginGate as GateKey);
  }, true);
}
