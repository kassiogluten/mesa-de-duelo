// A janela dos níveis da conta (item 162): Bronze, Prata e Ouro lado a lado, com como chegar em cada um, o que cada um tem e o seu nível marcado.
import { contaSessao, nivelAtual, onContaChange, type ContaSessao, type Nivel } from '../conta/session';
import { desenharBotao } from '../conta/google';
import { esc } from './cardtext';
import './levelsDialog.css';

/** O que a conta traz além de jogar: o mesmo que tem cadeado sem a conta (loginGate.ts). */
export const ACCOUNT_FEATURES = [
  'Decks e preferências em qualquer aparelho, com lixeira de 30 dias',
  'Compartilhar deck por link',
  'Chat da sala e da partida, e silenciar jogadores',
  'Minhas partidas',
  'Criar torneios',
  'Aparecer no ranking',
];

const LEVELS: { key: Nivel; name: string; how: string }[] = [
  { key: 'bronze', name: 'Bronze', how: 'Jogar sem entrar com a conta. É o começo de todo mundo.' },
  { key: 'prata', name: 'Prata', how: 'Entrar com o Google, no canto de cima da tela inicial. Vale na hora.' },
  { key: 'ouro', name: 'Ouro', how: 'A equipe da Mesa marca a conta, por exemplo de quem apoia o projeto. Pode ter data de fim.' },
];

function features(level: Nivel): string {
  const li = (text: string, cls = '') => `<li${cls ? ` class="${cls}"` : ''}>${esc(text)}</li>`;
  if (level === 'bronze') return li('Jogar contra bots e em salas') + ACCOUNT_FEATURES.map(f => li(f, 'nao')).join('');
  if (level === 'prata') return li('Tudo do Bronze') + ACCOUNT_FEATURES.map(f => li(f)).join('');
  return li('Tudo da Prata') + li('Vantagens próprias do Ouro: em breve', 'breve');
}

/** O conteúdo da janela para quem está em {@code s} (null: sem conta). */
export function levelsHTML(s: ContaSessao | null): string {
  const mine = nivelAtual(s);
  const until = mine === 'ouro' && s?.conta.nivelAte ? `, até ${new Date(s.conta.nivelAte).toLocaleDateString('pt-BR')}` : '';
  const sub = mine === 'bronze' ? 'Você joga como Bronze. Entre com o Google para virar Prata.' : `Você joga como ${mine === 'ouro' ? 'Ouro' : 'Prata'}${until}.`;
  const cards = LEVELS.map(l => `<section class="nivel-cartao n-${l.key}${l.key === mine ? ' atual' : ''}" aria-label="${l.name}${l.key === mine ? ', o seu nível' : ''}">`
    + (l.key === mine ? '<span class="nivel-voce"><span>Você</span></span>' : '')
    + `<h3><i aria-hidden="true"></i>${l.name}</h3><p class="nivel-como"><b>Como chegar</b>${esc(l.how)}</p><ul>${features(l.key)}</ul>`
    + (mine === 'bronze' && l.key === 'prata' ? '<div class="nivel-google" data-nivel-google></div>' : '')
    + '</section>').join('');
  return `<h2 id="niveisTitulo">Níveis da conta</h2><p class="nivel-sub">${esc(sub)} Só você vê o seu nível.</p>`
    + `<div class="nivel-cartoes">${cards}</div><footer><button type="button" class="arena-btn secondary" data-niveis-fechar>Fechar</button></footer>`;
}

/** Abre a janela; entrar com o Google ali mesmo redesenha os cartões com o novo nível. */
export function openLevels() {
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo niveis-dialogo';
  dlg.setAttribute('aria-labelledby', 'niveisTitulo');
  const render = () => {
    dlg.innerHTML = levelsHTML(contaSessao());
    const google = dlg.querySelector<HTMLElement>('[data-nivel-google]');
    if (google) void desenharBotao(google, false);
  };
  render();
  document.body.append(dlg);
  const off = onContaChange(render);
  dlg.addEventListener('click', e => { if (e.target === dlg || (e.target as HTMLElement).closest('[data-niveis-fechar]')) dlg.close(); });
  dlg.addEventListener('close', () => { off(); dlg.remove(); });
  dlg.showModal();
  dlg.querySelector<HTMLElement>('[data-niveis-fechar]')?.focus();
}
