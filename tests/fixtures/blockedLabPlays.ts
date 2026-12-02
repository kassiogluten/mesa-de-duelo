// Jogadas de impedimento do laboratório de efeitos: uma permanente do oponente barra o gatilho, o marcador, a vida, a compra ou a busca, e a mesa mostra o selo, a ligação, o aviso e o som.
import type { CommanderPlay, PlayKit } from './commanderLabPlays';

/** Os botões, na ordem do painel. */
export const BLOCKED_PLAY_BUTTONS: [key: string, label: string][] = [
  ['blockedTrigger', 'Gatilho impedido (Torpor Orb)'], ['blockedCounters', 'Marcador impedido (Solemnity)'], ['blockedLife', 'Vida impedida (Erebos)'],
  ['blockedDraw', 'Compra impedida (Spirit of the Labyrinth)'], ['blockedSearch', 'Busca impedida (Stranglehold)'],
];

export function createBlockedPlays(kit: PlayKit): Record<string, CommanderPlay> {
  const { lab, stage, basic, cast, resolve, spellCard } = kit;
  const { ME, OPP } = lab;
  const me = () => lab.player(ME), opp = () => lab.player(OPP);
  const held = () => kit.held();
  const permanent = (name: string, typeLine: string, manaCost: string, text: string) => () => lab.card(name, { typeLine, manaCost, text });
  const lands = (name: string, n: number) => Array.from({ length: n }, () => () => basic(name));
  const tapLands = (n: number) => { for (const x of me().battlefield.filter((y: any) => y.land && !y.tapped).slice(0, n)) x.tapped = true; };
  const blocker = (name: string) => opp().battlefield.find((x: any) => x.name === name);
  /** O impedimento, como o servidor avisa: a carta que impediu e quem perdeu (cartas ou jogadores). */
  function blocked(kind: string, by: any, lost: { cards?: any[]; players?: number[] }, stackId?: number, extra: Record<string, unknown> = {}) {
    const cards = lost.cards ?? [], players = lost.players ?? [];
    const affected = [...cards.map(c => c.name), ...players.map(id => lab.player(id).name)];
    lab.emit('blocked', { blocked: kind, card: structuredClone(by), sourceId: by.id, actor: cards[0]?.controller ?? players[0] ?? ME,
      targets: { cards: cards.map(c => c.id), players }, affected, ...(stackId === undefined ? {} : { stackId }), ...extra });
  }
  /** A sua mágica, paga com `n` terrenos: vai à pilha e, depois, resolve e o impedimento aparece. */
  function spellPlay(note: string, setup: () => void, n: number, spell: () => any, targets: () => { cards: number[]; players: number[] } | undefined,
    after: (stackId: number) => void): CommanderPlay {
    return {
      note,
      steps: [
        [0, setup],
        [900, () => { tapLands(n); held().spell = spell(); held().stack = cast(held().spell, targets()); }],
        [1500, () => { resolve(held().spell, held().stack); after(held().stack); lab.settle(); }],
      ],
    };
  }
  return {
    blockedTrigger: {
      note: 'Gatilho impedido: você conjura Mulldrifter, mas a Torpor Orb do oponente impede que criaturas entrando disparem habilidades. O selo acende na Torpor Orb, a ligação vai até o Mulldrifter e o aviso diz o que aconteceu.',
      steps: [
        [0, () => stage([...lands('Island', 5)], [permanent('Torpor Orb', 'Artifact', '{2}', 'Creatures entering the battlefield don\'t cause abilities to trigger.'), 'small', 'land'])],
        [900, () => { tapLands(5); held().drifter = { ...lab.creature('Mulldrifter', 2, 2, '{4}{U}', ['FLYING']), id: lab.newId(), controller: ME, sick: true }; held().stack = cast(held().drifter); }],
        [1500, () => {
          const s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== held().stack);
          me().battlefield.push(held().drifter);
          lab.emit('resolved', { card: structuredClone(held().drifter), sourceId: held().drifter.id, actor: ME, stackId: held().stack, from: 'Stack', to: 'Battlefield' });
          lab.emit('entered', { card: structuredClone(held().drifter), sourceId: held().drifter.id, actor: ME, from: 'Stack', to: 'Battlefield' });
        }],
        [1100, () => { blocked('trigger', blocker('Torpor Orb'), { cards: [held().drifter] }, undefined, { mode: 'ChangesZone' }); lab.settle(); }],
      ],
    },
    blockedCounters: spellPlay('Marcador impedido: você conjura Battlegrowth na sua criatura, mas a Solemnity do oponente impede marcadores. O selo acende na Solemnity e a ligação vai até a criatura, que fica sem o +1/+1.',
      () => { stage([...lands('Forest', 2), 'small'], [permanent('Solemnity', 'Enchantment', '{2}{W}', 'Players can\'t get counters. Counters can\'t be put on artifacts, creatures, enchantments, or lands.'), 'land']); held().bear = me().battlefield.find((x: any) => x.creature); },
      1, () => spellCard('Battlegrowth', 'Instant', '{G}', 'Put a +1/+1 counter on target creature.'), () => ({ cards: [held().bear.id], players: [] }),
      stackId => blocked('counters', blocker('Solemnity'), { cards: [held().bear] }, stackId, { counter: 'P1P1' })),
    blockedLife: spellPlay('Vida impedida: você conjura Healing Salve para ganhar 3 de vida, mas Erebos, do oponente, impede que os oponentes dele ganhem vida. O selo acende em Erebos e a ligação vai até o seu retrato.',
      () => stage([...lands('Plains', 2)], [() => ({ ...lab.creature('Erebos, God of the Dead', 5, 7, '{3}{B}', ['INDESTRUCTIBLE']), typeLine: 'Legendary Enchantment Creature — God' }), 'land']),
      1, () => spellCard('Healing Salve', 'Instant', '{W}', 'Choose one — Target player gains 3 life; or prevent the next 3 damage that would be dealt to any target this turn.'), () => ({ cards: [], players: [ME] }),
      stackId => blocked('life', blocker('Erebos, God of the Dead'), { players: [ME] }, stackId)),
    blockedDraw: spellPlay('Compra impedida: você já comprou uma carta neste turno e conjura Divination; o Spirit of the Labyrinth do oponente impede a segunda compra. O selo acende no Spirit e a ligação vai até o seu retrato.',
      () => stage([...lands('Island', 3)], [() => lab.creature('Spirit of the Labyrinth', 3, 1, '{1}{W}'), 'land']),
      3, () => spellCard('Divination', 'Sorcery', '{2}{U}', 'Draw two cards.'), () => undefined,
      stackId => blocked('draw', blocker('Spirit of the Labyrinth'), { players: [ME] }, stackId)),
    blockedSearch: spellPlay('Busca impedida: você conjura Rampant Growth, mas o Stranglehold do oponente impede que você busque no grimório. O selo acende no Stranglehold e a ligação vai até o seu retrato.',
      () => stage([...lands('Forest', 2)], [permanent('Stranglehold', 'Enchantment', '{3}{R}', 'Your opponents can\'t search libraries. If an opponent would begin an extra turn, that player skips that turn instead.'), 'land']),
      2, () => spellCard('Rampant Growth', 'Sorcery', '{1}{G}', 'Search your library for a basic land card, put that card onto the battlefield tapped, then shuffle.'), () => undefined,
      stackId => blocked('search', blocker('Stranglehold'), { players: [ME] }, stackId)),
  };
}
