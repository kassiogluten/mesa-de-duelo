// O formulário da enquete "O que devemos melhorar?" (as opções em cartões e o envio), usado pela página /enquete e pela janela do fim da partida.
import { esc } from './cardtext';
import { myVote, POLL_MAX_TEXT, POLL_OPTIONS, sendVote, type PollOption } from '../poll';
import '../enquete.css';

/** As opções, já marcadas com o voto da conta (se houver), o aviso de erro e o botão de enviar. */
export function pollFormHTML() {
  const vote = myVote();
  const marked = new Set<PollOption>(vote?.opcoes ?? []);
  const option = (o: typeof POLL_OPTIONS[number]) => {
    const text = o.id === 'recurso'
      ? `<input class="enq-text" type="text" name="recurso" maxlength="${POLL_MAX_TEXT}" placeholder="Qual recurso? (opcional)" value="${esc(vote?.recurso ?? '')}" aria-label="Qual recurso novo">`
      : o.id === 'outro'
        ? `<textarea class="enq-text" name="outro" rows="3" maxlength="${POLL_MAX_TEXT}" placeholder="Conte o que devemos melhorar" aria-label="O que devemos melhorar">${esc(vote?.outro ?? '')}</textarea>`
        : '';
    return `<li class="enq-opt${text ? ' com-texto' : ''}"><label>
        <input type="checkbox" name="opcao" value="${o.id}"${marked.has(o.id) ? ' checked' : ''}>
        <span class="enq-check" aria-hidden="true"></span>
        <span class="enq-label"><strong>${esc(o.label)}</strong><small>${esc(o.hint)}</small></span>
      </label>${text}</li>`;
  };
  return `<form class="enq-form" novalidate>
      <ul class="enq-opts">${POLL_OPTIONS.map(option).join('')}</ul>
      <p class="enq-error" role="alert"></p>
      <div class="enq-form-btns"><button class="arena-btn primary enq-send" type="submit">${vote ? 'Mudar meu voto' : 'Enviar voto'}</button></div>
    </form>`;
}

/** O que a pessoa marcou, para o "Você marcou: …" do agradecimento. */
export const votedLabels = () => POLL_OPTIONS.filter(o => myVote()?.opcoes.includes(o.id)).map(o => esc(o.label)).join(', ');

/** Liga o formulário: o campo de texto aparece com a opção marcada, a conferência antes de enviar e o envio. */
export function wirePollForm(form: HTMLFormElement, onSent: () => void) {
  const error = form.querySelector<HTMLElement>('.enq-error')!;
  const sync = () => form.querySelectorAll<HTMLElement>('.enq-opt.com-texto').forEach(li => { li.classList.toggle('on', li.querySelector<HTMLInputElement>('input[type=checkbox]')!.checked); });
  sync();
  form.addEventListener('change', e => {
    const box = e.target as HTMLInputElement;
    sync();
    if (box.type === 'checkbox' && box.checked) box.closest('li')?.querySelector<HTMLElement>('.enq-text')?.focus();
    error.textContent = '';
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = new FormData(form);
    const opcoes = data.getAll('opcao') as PollOption[];
    const outro = String(data.get('outro') ?? '').trim();
    if (!opcoes.length) { error.textContent = 'Marque pelo menos uma opção.'; return; }
    if (opcoes.includes('outro') && !outro) { error.textContent = 'Escreva o que é em Outro, ou desmarque a opção.'; form.querySelector<HTMLElement>('[name=outro]')?.focus(); return; }
    const button = form.querySelector<HTMLButtonElement>('.enq-send')!;
    button.disabled = true; button.textContent = 'Enviando…';
    const failed = await sendVote({ opcoes, recurso: String(data.get('recurso') ?? ''), outro });
    if (failed) { error.textContent = failed; button.disabled = false; button.textContent = myVote() ? 'Mudar meu voto' : 'Enviar voto'; return; }
    onSent();
  });
}
