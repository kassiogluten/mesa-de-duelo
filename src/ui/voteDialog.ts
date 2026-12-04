import type { FState } from '../forge/client';
import { esc } from './cardtext';

/*
 * O voto que a mesa espera de você, no centro da tela (item 82): o pedido de desfazer de outro jogador e a votação
 * para pular o turno de quem caiu (ou para tirar quem já teve a vez pulada 2 vezes). Bloqueia a mesa até você votar,
 * porque a partida fica parada esperando. Depois do voto (ou com o pedido resolvido), volta a faixa do alto, que mostra
 * quem ainda falta. Contra o computador, a mesma janela faz o "Ainda está aí?" das vagas paradas.
 */

export interface VoteDialog {
  /** Muda quando chega outro pedido: a janela toca o aviso e pega o foco de novo. */
  key: string;
  kind: 'undo' | 'skip' | 'idle';
  html: string;
}

type VoteState = Pick<FState, 'undo' | 'skip' | 'spectating' | 'gameOver'> & { idle?: FState['idle'] };

/** "1:47": quanto falta, em minutos e segundos. */
export const clockLeft = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export function voteDialog(s: VoteState): VoteDialog | null {
  if (s.spectating || s.gameOver) return null;
  if (s.idle) return {
    key: 'idle', kind: 'idle',
    html: `<section class="vote-dialog" role="alertdialog" aria-modal="true" aria-labelledby="fVoteTitle" aria-describedby="fVoteText">
      <p class="vote-kicker">Partida parada</p>
      <h2 id="fVoteTitle">Ainda está aí?</h2>
      <p class="vote-step">A partida termina em <b data-idle-left>${clockLeft(s.idle.closesInMs)}</b></p>
      <p class="vote-help" id="fVoteText">Faz 13 minutos que a mesa espera a sua jogada. Para liberar a vaga para outra pessoa, a partida contra o computador termina se ninguém jogar.</p>
      <div class="vote-actions"><button type="button" class="arena-btn primary" data-idle-ack data-vote-start>Continuar jogando</button></div>
    </section>`,
  };
  const r = s.undo?.request;
  if (r && !r.mine && r.canVote && !r.vote) return {
    key: `undo:${r.player ?? r.name}:${r.step.turn}:${r.step.text}`, kind: 'undo',
    html: `<section class="vote-dialog" role="alertdialog" aria-modal="true" aria-labelledby="fVoteTitle" aria-describedby="fVoteText">
      <p class="vote-kicker">Pedido de desfazer</p>
      <h2 id="fVoteTitle">${esc(r.name)} pediu para desfazer</h2>
      <p class="vote-step">${esc(r.step.text.charAt(0).toUpperCase() + r.step.text.slice(1))}</p>
      <p class="vote-help" id="fVoteText">A mesa volta para antes dessa decisão, para todos. Só volta se todos aceitarem.</p>
      <div class="vote-actions"><button type="button" class="arena-btn secondary" data-undo="no">Recusar</button><button type="button" class="arena-btn primary" data-undo="yes" data-vote-start>Aceitar</button></div>
    </section>`,
  };
  const v = s.skip?.vote;
  if (v && v.canVote && !v.mine && v.remove) return {
    key: `remove:${v.target}`, kind: 'skip',
    html: `<section class="vote-dialog" role="alertdialog" aria-modal="true" aria-labelledby="fVoteTitle" aria-describedby="fVoteText">
      <p class="vote-kicker">Votação</p>
      <h2 id="fVoteTitle">Tirar ${esc(v.name)} da partida?</h2>
      <p class="vote-help" id="fVoteText">A vez de ${esc(v.name)} já foi pulada ${v.skipped ?? 2} vezes e a mesa está esperando de novo. Se a maioria aceitar, ${esc(v.name)} sai da partida como quem desiste, e o jogo segue com quem ficou. Precisa de ${v.needed} ${v.needed === 1 ? 'voto' : 'votos'} entre ${v.voters} online.</p>
      <div class="vote-actions"><button type="button" class="arena-btn secondary" data-skip-vote="${v.target}" data-value="false">Não</button><button type="button" class="arena-btn primary" data-skip-vote="${v.target}" data-value="true" data-vote-start>Sim, tirar</button></div>
    </section>`,
  };
  if (v && v.canVote && !v.mine) return {
    key: `skip:${v.target}`, kind: 'skip',
    html: `<section class="vote-dialog" role="alertdialog" aria-modal="true" aria-labelledby="fVoteTitle" aria-describedby="fVoteText">
      <p class="vote-kicker">Votação</p>
      <h2 id="fVoteTitle">Pular ${v.slow ? 'a vez' : 'o turno'} de ${esc(v.name)}?</h2>
      <p class="vote-help" id="fVoteText">${v.slow
        ? `${esc(v.name)} está demorando: a mesa espera há mais de 2 minutos. Com a vez pulada, a mesa passa a vez no lugar dessa pessoa até o fim deste turno, sem jogar nada.`
        : `${esc(v.name)} caiu e a partida está esperando. Com o turno pulado, a mesa passa a vez no lugar dessa pessoa, sem jogar nada.`} Precisa de ${v.needed} ${v.needed === 1 ? 'voto' : 'votos'} entre ${v.voters} online.</p>
      <div class="vote-actions"><button type="button" class="arena-btn secondary" data-skip-vote="${v.target}" data-value="false">Não</button><button type="button" class="arena-btn primary" data-skip-vote="${v.target}" data-value="true" data-vote-start>Sim, pular</button></div>
    </section>`,
  };
  return null;
}
