// Boas-vindas de quem ainda não jogou: os quatro decks fáceis de Commander, com o jeito de jogar de cada um (o Saguão os mostra).
import type { DeckData } from '../decks';

/** Os decks prontos de Commander para começar, com uma frase de como cada um joga. O primeiro já vem escolhido. */
export const WELCOME_DECKS: readonly { id: string; plan: string }[] = [
  { id: 'commander-goblins', plan: 'Enche a mesa de goblins pequenos e ataca com todos juntos.' },
  { id: 'commander-dragoes', plan: 'Dragões enormes que voam por cima de tudo e queimam o caminho.' },
  { id: 'commander-vampiros', plan: 'Cada vampiro que você joga traz outro junto, e todos crescem ao atacar.' },
  { id: 'commander-anjos', plan: 'Anjos voadores que já entram mais fortes a cada anjo na mesa.' },
];

/** Os decks de boas-vindas que existem entre os decks da mesa, na ordem da lista. */
export function welcomeDecks(all: DeckData[]) {
  return WELCOME_DECKS.flatMap(w => { const deck = all.find(d => d.id === w.id); return deck ? [{ deck, plan: w.plan }] : []; });
}
