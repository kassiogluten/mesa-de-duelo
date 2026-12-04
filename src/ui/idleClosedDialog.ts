// Janela no centro da tela inicial quando a partida foi fechada por inatividade, quando você saiu dela por votação ou quando quem criou a sala tirou você.
import type { IdleReason } from '../forge/protocol';
import { esc } from './cardtext';
import './skipVote.css';
import './idleClosedDialog.css';

interface IdleText { title: string; text: string; again: boolean }

/** Título, texto e se dá para jogar de novo direto, por motivo (os prazos são os padrões do servidor). */
export const IDLE_CLOSED_TEXT: Record<IdleReason, IdleText> = {
  'ia-sem-jogada': {
    title: 'A partida ficou parada',
    text: 'Ficou 15 minutos sem jogada, e a vaga foi liberada para outra pessoa. Seus decks e preferências continuam aqui.',
    again: true,
  },
  'tela-final': {
    title: 'A partida foi fechada',
    text: 'A tela do resultado ficou 10 minutos parada, e a vaga foi liberada para outra pessoa.',
    again: true,
  },
  'sala-parada': {
    title: 'A sala foi fechada',
    text: 'A sala ficou 10 minutos sem começar enquanto o servidor estava cheio, e a vaga foi liberada para quem estava na fila.',
    again: false,
  },
  'removido-sala': {
    title: 'Você saiu da sala',
    text: 'Quem criou a mesa tirou você da sala. Com o código ou o convite, dá para entrar de novo.',
    again: false,
  },
  removido: {
    title: 'Você saiu da partida',
    text: 'Você saiu da partida por votação: a mesa esperou demais pela sua vez.',
    again: false,
  },
};

export function idleClosedHTML(reason: IdleReason) {
  const t = IDLE_CLOSED_TEXT[reason] ?? IDLE_CLOSED_TEXT['ia-sem-jogada'];
  const actions = t.again
    ? '<button type="button" class="arena-btn secondary" data-idle-closed="home">Voltar ao início</button><button type="button" class="arena-btn primary" data-idle-closed="again">Jogar de novo</button>'
    : '<button type="button" class="arena-btn primary" data-idle-closed="home">Entendi</button>';
  return `<section class="vote-dialog" role="alertdialog" aria-modal="true" aria-labelledby="idleClosedTitle" aria-describedby="idleClosedText">
    <p class="vote-kicker">${reason === 'removido-sala' ? 'Sala de espera' : 'Partida encerrada'}</p>
    <h2 id="idleClosedTitle">${esc(t.title)}</h2>
    <p class="vote-help" id="idleClosedText">${esc(t.text)}</p>
    <div class="vote-actions">${actions}</div>
  </section>`;
}

/** Mostra a janela por cima da tela inicial; `playAgain` é o Jogar de novo da tela inicial (refaz a última mesa). */
export function showIdleClosed(reason: IdleReason, playAgain: () => void) {
  document.querySelector('.idle-closed')?.remove();
  const el = document.createElement('div');
  el.className = 'idle-closed';
  el.innerHTML = idleClosedHTML(reason);
  document.body.append(el);
  const close = () => { el.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  el.addEventListener('click', e => {
    const action = (e.target as Element).closest<HTMLElement>('[data-idle-closed]')?.dataset.idleClosed;
    if (!action && e.target !== el) return;
    close();
    if (action === 'again') playAgain();
  });
  el.querySelector<HTMLButtonElement>('.arena-btn.primary')?.focus();
  return el;
}
