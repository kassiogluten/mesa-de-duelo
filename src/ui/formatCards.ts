// O ícone e a frase de cada formato nos cards de escolha (a importação de lista e a janela Nova mesa).
import type { DeckFormat } from '../decks';

export const FORMAT_CARD: Record<DeckFormat, { hint: string; icon: string }> = {
  commander: { hint: 'Um comandante e 99 cartas, uma de cada', icon: '<path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z"/>' },
  precon: { hint: 'Os decks de Commander como vêm na caixa', icon: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>' },
  standard: { hint: '60 cartas das coleções recentes', icon: '<rect x="7" y="3" width="12" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h9"/>' },
  pauper: { hint: '60 cartas, só comuns', icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>' },
  sacola50: { hint: 'Cartas do Legacy, deck até R$ 50', icon: '<path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>' },
  oathbreaker: { hint: 'Um planeswalker e a mágica da assinatura', icon: '<path d="M4 20 14 10"/><path d="m17 3 1.2 2.8L21 7l-2.8 1.2L17 11l-1.2-2.8L13 7l2.8-1.2L17 3Z"/>' },
  free: { hint: 'Qualquer carta, sem regras de deck', icon: '<path d="M12 12c-2-2.5-3.5-4-5.5-4a4 4 0 0 0 0 8c2 0 3.5-1.5 5.5-4Zm0 0c2 2.5 3.5 4 5.5 4a4 4 0 0 0 0-8c-2 0-3.5 1.5-5.5 4Z"/>' },
};

/** O ícone do formato, no traço dos cards. */
export const formatIcon = (format: DeckFormat) => `<svg viewBox="0 0 24 24" aria-hidden="true">${FORMAT_CARD[format].icon}</svg>`;
