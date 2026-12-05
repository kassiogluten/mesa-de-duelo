// A enquete que abre sozinha no fim da partida, uma vez por conta: o formulário numa janela sobre o resultado; depois, só o link.
import { contaSessao } from '../conta/session';
import { loadMyVote, myVote } from '../poll';
import { KEYS } from '../storage';
import { pollFormHTML, votedLabels, wirePollForm } from './pollForm';
import './contaMenu.css';

/** Espera depois de a janela do resultado aparecer, para o jogador ver quem venceu antes. */
const DELAY_MS = 1500;

/** As contas que já viram a janela neste navegador (JSON). */
function shownTo(): string[] {
  try { return JSON.parse(localStorage.getItem(KEYS.enqueteAberta) ?? '[]') as string[]; } catch { return []; }
}

/**
 * Abre a enquete, se esta conta ainda não votou nem a viu abrir sozinha. Marca antes de perguntar ao servidor, para
 * os vários desenhos da janela do resultado não abrirem duas; quem votou em outro aparelho não a vê.
 */
export function openPollOnce(isStillOver: () => boolean) {
  const conta = contaSessao()?.conta.id;
  if (!conta || myVote()) return;
  const seen = shownTo();
  if (seen.includes(conta)) return;
  try { localStorage.setItem(KEYS.enqueteAberta, JSON.stringify([...seen, conta].slice(-20))); } catch { return; /* sem armazenamento, abriria em toda partida */ }
  setTimeout(async () => {
    if (await loadMyVote() || !isStillOver() || document.querySelector('dialog[open]')) return;
    openPollDialog();
  }, DELAY_MS);
}

export function openPollDialog() {
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo poll-dialog';
  dlg.setAttribute('aria-labelledby', 'pollDialogTitle');
  dlg.innerHTML = `<p class="poll-dialog-eyebrow">Enquete</p><h2 id="pollDialogTitle">O que devemos melhorar?</h2>
    <p class="poll-dialog-lead">Marque tudo o que deixaria a Mesa de Duelo melhor para você. Dá para mudar o voto depois, pelo link no fim da partida ou na tela inicial.</p>
    ${pollFormHTML()}`;
  // "Agora não" ao lado do Enviar: fechar não é votar, e o link continua no fim de cada partida.
  dlg.querySelector('.enq-form-btns')!.insertAdjacentHTML('afterbegin', '<button type="button" class="arena-btn secondary" data-poll-close>Agora não</button>');
  document.body.append(dlg);
  wirePollForm(dlg.querySelector<HTMLFormElement>('form')!, () => {
    dlg.innerHTML = `<div class="enq-thanks"><span class="enq-thanks-mark" aria-hidden="true">✓</span><h2 id="pollDialogTitle">Obrigado pelo voto!</h2>
      <p class="poll-dialog-lead">Você marcou: ${votedLabels()}.</p><footer><button type="button" class="arena-btn primary" data-poll-close>Fechar</button></footer></div>`;
    dlg.querySelector<HTMLElement>('[data-poll-close]')?.focus();
  });
  // Sem fechar com o clique fora: um toque errado perderia o que já foi marcado (o Esc e o Agora não fecham).
  dlg.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-poll-close]')) dlg.close(); });
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
}
