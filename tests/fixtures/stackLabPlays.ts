// Jogadas da pilha do laboratório de efeitos: uma cadeia de respostas (o monte crescendo em diagonal, o som de empilhar subindo a cada item), a resolução uma a uma até a pilha esvaziar, e a contramágica que parte a mágica anulada.
import type { CommanderPlay, PlayKit } from './commanderLabPlays';

/** Os botões, na ordem do painel. */
export const STACK_PLAY_BUTTONS: [key: string, label: string][] = [['stackChain', 'Pilha em cadeia (4 itens)'], ['stackCounter', 'Anular na pilha']];

export function createStackPlays(kit: PlayKit): Record<string, CommanderPlay> {
  const { lab, stage, basic, spellCard } = kit;
  const { ME, OPP } = lab;
  const held = () => kit.held();
  const lands = (name: string, n: number) => Array.from({ length: n }, () => () => basic(name));
  const tap = (who: number, n: number) => { for (const x of lab.player(who).battlefield.filter((y: any) => y.land && !y.tapped).slice(0, n)) x.tapped = true; };
  /** Põe no topo da pilha (o primeiro da lista é o que resolve primeiro, como o servidor manda) e avisa a mesa. */
  function push(card: any, kind: 'spell' | 'trigger', targets?: { cards: number[]; players: number[] }) {
    const stackId = lab.newId();
    lab.state().stack.unshift({ id: stackId, kind, text: card.text ?? card.name, source: structuredClone(card), controller: card.controller, ...(targets ? { targets } : {}) });
    if (kind === 'spell') lab.emit('spell-cast', { card: structuredClone(card), sourceId: card.id, actor: card.controller, from: 'Hand', to: 'Stack', stackId, ...(targets ? { targets } : {}) });
    else lab.emit('ability-activated', { card: structuredClone(card), sourceId: card.id, actor: card.controller, trigger: true, to: 'Stack', stackId, text: card.text });
    return stackId;
  }
  /** Tira da pilha: resolveu (ou foi anulada) e vai para o cemitério; o gatilho volta para a carta que o gerou. */
  function pop(card: any, stackId: number, type: 'resolved' | 'countered' = 'resolved', trigger = false) {
    const s = lab.state();
    s.stack = s.stack.filter((x: any) => x.id !== stackId);
    if (!trigger) lab.player(card.controller).graveyard.push(card);
    lab.emit(type, { card: structuredClone(card), sourceId: card.id, actor: card.controller, stackId, from: 'Stack', ...(trigger ? { trigger: true } : { to: 'Graveyard' }) });
  }
  const bolt = (controller: number) => spellCard('Lightning Bolt', 'Instant', '{R}', 'Lightning Bolt deals 3 damage to any target.', controller);
  const counterspell = (controller: number) => spellCard('Counterspell', 'Instant', '{U}{U}', 'Counter target spell.', controller);
  return {
    stackChain: {
      note: 'Pilha em cadeia: o Raio, a Contramágica do oponente, a sua Negação e o gatilho do Young Pyromancer vão para a pilha um sobre o outro; a diagonal se abre e o som de empilhar sobe a cada item. Depois resolvem um a um: o gatilho, a Negação (a Contramágica se parte), o Raio; a pilha esvazia com um acorde.',
      steps: [
        [0, () => {
          stage([...lands('Mountain', 2), ...lands('Island', 2), () => lab.creature('Young Pyromancer', 2, 1, '{1}{R}')], [...lands('Island', 2), () => lab.creature('Grizzly Bears', 2, 2, '{1}{G}')]);
          const pyro = lab.player(ME).battlefield.find((x: any) => x.name === 'Young Pyromancer');
          if (pyro) pyro.text = 'Whenever you cast an instant or sorcery spell, create a 1/1 red Elemental creature token.';
        }],
        [900, () => {
          const bears = lab.player(OPP).battlefield.find((x: any) => x.name === 'Grizzly Bears');
          tap(ME, 1); held().bears = bears; held().bolt = bolt(ME); held().boltStack = push(held().bolt, 'spell', { cards: bears ? [bears.id] : [], players: [] });
        }],
        [1200, () => { tap(OPP, 2); held().cs = counterspell(OPP); held().csStack = push(held().cs, 'spell', { cards: [held().bolt.id], players: [] }); }],
        [1200, () => { tap(ME, 1); held().negate = spellCard('Negate', 'Instant', '{1}{U}', 'Counter target noncreature spell.', ME); held().negateStack = push(held().negate, 'spell', { cards: [held().cs.id], players: [] }); }],
        [1200, () => { held().pyro = lab.player(ME).battlefield.find((x: any) => x.name === 'Young Pyromancer'); held().trigStack = push(held().pyro, 'trigger'); }],
        [1600, () => { pop(held().pyro, held().trigStack, 'resolved', true); }],
        [1100, () => { pop(held().cs, held().csStack, 'countered'); pop(held().negate, held().negateStack); }],
        [1900, () => {
          pop(held().bolt, held().boltStack);
          if (held().bears) { lab.damage(held().bolt, { card: held().bears.id }, 3); lab.settle(); }
        }],
      ],
    },
    stackCounter: {
      note: 'Anular na pilha: o oponente conjura um Raio em você e você responde com a Contramágica. Ela resolve e o Raio, no topo, treme enquanto racha, se parte e os pedaços caem devagar; a poeira vai para o cemitério.',
      steps: [
        [0, () => { stage([...lands('Island', 2)], [...lands('Mountain', 1)]); }],
        [900, () => { tap(OPP, 1); held().bolt = bolt(OPP); held().boltStack = push(held().bolt, 'spell', { cards: [], players: [ME] }); }],
        [1300, () => { tap(ME, 2); held().cs = counterspell(ME); held().csStack = push(held().cs, 'spell', { cards: [held().bolt.id], players: [] }); }],
        [1500, () => { pop(held().bolt, held().boltStack, 'countered'); pop(held().cs, held().csStack); }],
      ],
    },
  };
}
