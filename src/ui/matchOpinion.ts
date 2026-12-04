// "Como foi esta partida?" na janela do fim do jogo: Campo, Cemitério ou Exílio, depois um comentário opcional; o estado de cada jogo fica aqui entre um desenho e outro.
import { esc } from './cardtext';
import { NOTE_LIMIT, ZONES, ZONE_ORDER, sendNote, sendVote, type VotePayload, type Zone } from '../opinion';

const ICONS: Record<Zone, string> = {
  campo: '<rect x="7" y="3.5" width="10" height="15" rx="1.6"/><path d="m12 7.6 1.1 2.2 2.4.4-1.7 1.7.4 2.4-2.2-1.2-2.2 1.2.4-2.4-1.7-1.7 2.4-.4z"/><path d="M5 21h14"/>',
  cemiterio: '<path d="M7 20v-9.5a5 5 0 0 1 10 0V20z"/><path d="M4.5 20.5h15M12 9v6M10 11h4"/>',
  exilio: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5a4.5 4.5 0 1 1-4.5 4.5"/><path d="M12 10.5a1.5 1.5 0 1 1-1.5 1.5"/>',
};
const icon = (z: Zone) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[z]}</svg>`;

type Status = 'ask' | 'sending' | 'failed' | 'voted' | 'noteSending' | 'noteFailed' | 'done';
interface Entry { status: Status; zone?: Zone; id?: string; draft: string }
const entries = new Map<string, Entry>();
const entry = (key: string) => { let e = entries.get(key); if (!e) entries.set(key, e = { status: 'ask', draft: '' }); return e; };

/** Esquece as opiniões dos jogos (só para os testes). */
export const forgetOpinions = () => entries.clear();

/** O bloco da pergunta para o jogo `key` (partida:jogo), no estado em que ele está. */
export function matchOpinionHTML(key: string) {
  const e = entry(key);
  if (e.status === 'done') return `<div class="match-opinion done" data-opinion-key="${esc(key)}" role="status"><p>Obrigado! Sua opinião ajuda a melhorar a mesa.</p></div>`;
  const locked = e.status !== 'ask' && e.status !== 'failed';
  const zones = ZONE_ORDER.map(z => `<button type="button" class="mo-zone z-${z}" data-ui="opinion-vote" data-opinion-zone="${z}" aria-pressed="${e.zone === z}"${locked ? ' disabled' : ''}>${icon(z)}<strong>${ZONES[z].nome}</strong><small>${ZONES[z].sentido}</small></button>`).join('');
  const status = e.status === 'sending' ? 'Enviando…' : e.status === 'failed' ? 'Não deu para enviar agora. Tente de novo.' : '';
  const note = e.status === 'voted' || e.status === 'noteSending' || e.status === 'noteFailed' ? `<div class="mo-note">
      <label for="moNote">Quer contar mais? <span>(opcional)</span></label>
      <textarea id="moNote" rows="2" maxlength="${NOTE_LIMIT}" data-opinion-draft placeholder="O que fez você mandar a partida para ${e.zone === 'campo' ? 'o Campo' : e.zone === 'cemiterio' ? 'o Cemitério' : 'o Exílio'}?">${esc(e.draft)}</textarea>
      <div class="mo-note-foot"><span role="status">${e.status === 'noteFailed' ? 'Não deu para enviar o comentário agora.' : ''}</span><button type="button" class="arena-btn secondary" data-ui="opinion-note"${e.status === 'noteSending' ? ' disabled' : ''}>${e.status === 'noteSending' ? 'Enviando…' : 'Enviar'}</button></div>
    </div>` : '';
  return `<div class="match-opinion" data-opinion-key="${esc(key)}">
    <p class="mo-question">${e.status === 'ask' || e.status === 'sending' || e.status === 'failed' ? 'Como foi esta partida?' : 'Obrigado!'}</p>
    <div class="mo-zones" role="group" aria-label="Como foi esta partida?">${zones}</div>
    ${status ? `<p class="mo-status" role="status">${status}</p>` : ''}${note}
  </div>`;
}

/** O jogador tocou numa zona: o voto vai na hora e, se chegou, abre o comentário. */
export async function voteOn(key: string, zone: Zone, payload: Omit<VotePayload, 'zona'>, rerender: () => void, send: typeof fetch = fetch) {
  const e = entry(key);
  if (e.status !== 'ask' && e.status !== 'failed') return;
  e.status = 'sending'; e.zone = zone;
  rerender();
  const id = await sendVote({ ...payload, zona: zone }, send);
  if (id) { e.id = id; e.status = 'voted'; } else { e.status = 'failed'; e.zone = undefined; }
  rerender();
}

/** Manda o comentário escrito (o rascunho guardado ou o que está na caixa agora). */
export async function sendComment(key: string, text: string | undefined, rerender: () => void, send: typeof fetch = fetch) {
  const e = entry(key);
  if (text !== undefined) e.draft = text;
  if (!e.id || !e.draft.trim() || (e.status !== 'voted' && e.status !== 'noteFailed')) return;
  e.status = 'noteSending';
  rerender();
  e.status = await sendNote(e.id, e.draft, send) ? 'done' : 'noteFailed';
  rerender();
}

/** Guarda o que o jogador digita, para um redesenho da janela (a revanche do oponente, por exemplo) não apagar o texto. */
export function bindDrafts(root: HTMLElement) {
  root.addEventListener('input', ev => {
    const t = ev.target as HTMLTextAreaElement;
    if (!t.matches?.('[data-opinion-draft]')) return;
    const key = t.closest<HTMLElement>('[data-opinion-key]')?.dataset.opinionKey;
    if (key) entry(key).draft = t.value;
  });
}
