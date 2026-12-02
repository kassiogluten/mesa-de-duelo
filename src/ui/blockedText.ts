// As frases e os ícones do que uma permanente impediu em silêncio (gatilho, marcador, vida, compra e busca), para o registro, o aviso e o selo na mesa.
import { counterName } from './cardLabels';
import { listNames } from './historyLog';
import type { PresentationEvent } from './presentationTimeline';

export type BlockedKind = NonNullable<PresentationEvent['blocked']>;

/** O título do aviso e o rótulo curto que sobe do que foi barrado. */
export const BLOCKED_TITLE: Record<BlockedKind, { title: string; tag: string }> = {
  trigger: { title: 'Gatilho impedido', tag: 'Sem gatilho' },
  counters: { title: 'Marcador impedido', tag: 'Sem marcador' },
  life: { title: 'Ganho de vida impedido', tag: 'Sem vida' },
  draw: { title: 'Compra impedida', tag: 'Sem compra' },
  search: { title: 'Busca impedida', tag: 'Sem busca' },
};

// Cada ícone num quadrado de 24, cortado pela faixa da proibição (desenhada por cima em `BAN`).
const GLYPHS: Record<BlockedKind, string> = {
  trigger: '<path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2z"/>',
  counters: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M11 7.5h2v3.5h3.5v2H13v3.5h-2V13H7.5v-2H11z"/>',
  life: '<path d="M12 20.5 4.2 12.9A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 7.8 6.3z"/>',
  draw: '<rect x="6" y="3" width="12" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7.5 14.5 12 12 16.5 9.5 12z"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m14.6 14.6 5.6 5.6" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
};
const BAN = '<g class="ban"><circle cx="12" cy="12" r="10.6" fill="none" stroke-width="2.4"/><path d="M4.6 19.4 19.4 4.6" stroke-width="2.6" stroke-linecap="round"/></g>';

/** O ícone do impedimento: o símbolo do que foi barrado, cortado pela faixa. */
export function blockedIcon(kind: BlockedKind) {
  return `<svg class="blocked-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><g class="glyph" fill="currentColor">${GLYPHS[kind]}</g>${BAN}</svg>`;
}

/**
 * A frase do impedimento: quem impediu e o que não aconteceu. `blocker` é o nome da carta que impediu e `named`
 * traduz o nome de uma carta afetada (os jogadores vêm com o nome deles).
 */
export function blockedText(event: PresentationEvent, blocker: string, named: (name: string) => string = n => n) {
  const kind = event.blocked ?? 'trigger';
  const names = (event.affected ?? []).map(named);
  const who = listNames(names) || 'o jogador';
  switch (kind) {
    case 'trigger': return `${blocker} impediu ${names.length > 1 ? 'as habilidades disparadas' : 'a habilidade disparada'} de ${listNames(names) || 'uma carta'}.`;
    case 'counters': {
      const counter = event.counter ? counterName(event.counter) : '';
      return `${blocker} impediu ${counter ? `os marcadores ${counter}` : 'os marcadores'} em ${who}.`;
    }
    case 'life': return `${blocker} impediu que ${who} ganhasse vida.`;
    case 'draw': return `${blocker} impediu que ${who} comprasse mais cartas neste turno.`;
    case 'search': return `${blocker} impediu que ${who} buscasse no grimório.`;
  }
}
