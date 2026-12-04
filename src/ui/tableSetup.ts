// A janela Nova mesa (e o Mudar da sala): o formato em cards, quem pode entrar e a duração, com a última escolha já marcada.
import { FORMAT_LABEL, hasCommandZone, type DeckFormat } from '../decks';
import type { MatchConfig, RoomVisibility } from '../forge/client';
import { esc } from './cardtext';
import { FORMAT_CARD, formatIcon } from './formatCards';
import './tableSetup.css';

export interface TableSetup { format: DeckFormat; visibility: RoomVisibility; matchLength: MatchConfig['matchLength'] }
/** Os formatos de uma mesa: primeiro os com comandante, de até quatro, depois os de dois. */
export const SETUP_FORMATS: DeckFormat[] = ['commander', 'precon', 'oathbreaker', 'standard', 'pauper', 'sacola50', 'free'];

/** A escolha guardada, se ainda for uma escolha que a janela oferece. */
export function parseTableSetup(raw: string | null): Partial<TableSetup> {
  try {
    const t = JSON.parse(raw ?? 'null');
    if (!t || typeof t !== 'object') return {};
    return {
      ...(SETUP_FORMATS.includes(t.format) ? { format: t.format } : {}),
      ...(t.visibility === 'public' || t.visibility === 'private' ? { visibility: t.visibility } : {}),
      ...(t.matchLength === 'bo1' || t.matchLength === 'bo3' ? { matchLength: t.matchLength } : {}),
    };
  } catch { return {}; }
}

const option = (name: string, value: string, checked: boolean, title: string, hint: string, extra = '') =>
  `<label class="ts-option${extra ? ` ${extra}` : ''}"><input class="sr-only" type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}>${name === 'format' ? formatIcon(value as DeckFormat) : ''}<strong>${title}</strong><small>${hint}</small></label>`;

/** O conteúdo da janela: `create` abre a mesa (com o código do convite, se veio de um); `change` ajusta a sala aberta. */
export function tableSetupHTML(choice: TableSetup, mode: 'create' | 'change', code = ''): string {
  return `<form method="dialog" class="ts-form"><h2 id="tsTitle">${mode === 'create' ? 'Nova mesa' : 'Mudar a mesa'}</h2>`
    + (code ? `<p class="ts-help">A mesa abre com o código <strong>${esc(code)}</strong>, o do convite.</p>` : '')
    + `<fieldset><legend>Formato</legend><div class="ts-formats">${SETUP_FORMATS.map(f => option('format', f, f === choice.format, FORMAT_LABEL[f], FORMAT_CARD[f].hint, 'ts-format')).join('')}</div></fieldset>`
    + `<div class="ts-row"><fieldset><legend>Quem pode entrar</legend><div class="ts-pair">`
    + option('visibility', 'private', choice.visibility !== 'public', 'Privada', 'Só quem tiver o código ou o convite')
    + option('visibility', 'public', choice.visibility === 'public', 'Pública', 'Aparece em Salas para qualquer um entrar')
    + `</div></fieldset>`
    // Nos formatos com comandante é sempre uma partida só: a duração some.
    + `<fieldset data-ts-length${hasCommandZone(choice.format) ? ' hidden' : ''}><legend>Duração</legend><div class="ts-pair">`
    + option('matchLength', 'bo1', choice.matchLength !== 'bo3', 'Partida única', 'Um jogo decide')
    + option('matchLength', 'bo3', choice.matchLength === 'bo3', 'Melhor de três', 'Ganha quem vencer dois jogos')
    + `</div></fieldset></div>`
    + (mode === 'change' ? `<p class="ts-note" data-ts-note hidden>Mudando o formato, todos escolhem o deck de novo.</p>` : '')
    + `<footer><button type="button" class="arena-btn secondary" data-ts="cancel">Cancelar</button><button type="submit" class="arena-btn primary">${mode === 'create' ? 'Abrir a mesa' : 'Salvar'}</button></footer></form>`;
}

/** Abre a janela; resolve com a escolha confirmada, ou null se ela foi fechada sem confirmar. */
export function openTableSetup(initial: TableSetup, mode: 'create' | 'change', code = ''): Promise<TableSetup | null> {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo ts-dialog';
  dlg.setAttribute('aria-labelledby', 'tsTitle');
  dlg.innerHTML = tableSetupHTML(initial, mode, code);
  document.body.append(dlg);
  const form = dlg.querySelector('form')!;
  const value = (name: string) => (form.elements.namedItem(name) as RadioNodeList).value;
  const read = (): TableSetup => ({ format: value('format') as DeckFormat, visibility: value('visibility') as RoomVisibility, matchLength: value('matchLength') as TableSetup['matchLength'] });
  form.addEventListener('change', () => {
    const { format } = read();
    dlg.querySelector<HTMLElement>('[data-ts-length]')!.hidden = hasCommandZone(format);
    const note = dlg.querySelector<HTMLElement>('[data-ts-note]');
    if (note) note.hidden = format === initial.format;
  });
  return new Promise(resolve => {
    let answer: TableSetup | null = null;
    dlg.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-ts=cancel]') || e.target === dlg) dlg.close(); });
    form.addEventListener('submit', e => { e.preventDefault(); answer = read(); dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); if (!answer && opener?.isConnected) opener.focus({ preventScroll: true }); resolve(answer); });
    dlg.showModal();
    form.querySelector<HTMLInputElement>('input[name=format]:checked')?.focus();
  });
}
