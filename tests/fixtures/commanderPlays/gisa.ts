// Gisa and Geralf: o plano de jogo, zumbis do cemitério (gisaZombies).
import { land, type CommanderButtons, type CommanderKit, type CommanderPlay, type HandCard } from './kit';

export const HANDS = {
  gisa: [land('Island'), land('Swamp'), ['Cemetery Reaper', 'Creature — Zombie', '{1}{B}{B}', [2, 2]], ['Murder', 'Instant', '{1}{B}{B}'],
    ['Gray Merchant of Asphodel', 'Creature — Zombie', '{3}{B}{B}', [2, 4]], ['Sinister Sabotage', 'Instant', '{1}{U}{U}']],
} satisfies Record<string, HandCard[]>;

export const buttons: CommanderButtons = {
  plan: [['gisaZombies', 'Gisa e Geralf (zumbis do cemitério)']],
};

export function plays(kit: CommanderKit): Record<string, CommanderPlay> {
  const { lab, ME, held, pay, me, lands, tapLands, creatureCard, stageFor, toCommandZone, after, castCommander, castCreature, ability, nextTurn, main } = kit;
  return {
    gisaZombies: {
      note: 'Gisa e Geralf: conjurados da zona de comando, entram e trituram quatro cards (zumbis caindo no cemitério); no turno seguinte, um zumbi é conjurado direto do cemitério.',
      steps: [
        [0, () => {
          stageFor(HANDS.gisa, [...lands('Island', 3), ...lands('Swamp', 3)], ['small', 'land'], [40, 40]);
          toCommandZone(creatureCard('Gisa and Geralf', 4, 4, '{2}{U}{B}', 'Legendary Creature — Human Wizard', [], { commander: true }));
        }],
        ...pay(4, '{2}{U}{B}', 900, () => {}),
        ...castCommander(),
        ...after(500, ability(() => held().cmd, 'When Gisa and Geralf enters, mill four cards.', () => {
          const milled: [string, Record<string, unknown>][] = [
            ['Diregraf Captain', { creature: true, power: 2, toughness: 2, typeLine: 'Creature — Zombie Soldier', manaCost: '{1}{U}{B}', keywords: ['DEATHTOUCH'] }],
            ['Island', { land: true, typeLine: 'Basic Land — Island' }],
            ['Gravespawn Sovereign', { creature: true, power: 3, toughness: 3, typeLine: 'Creature — Zombie', manaCost: '{4}{B}{B}' }],
            ['Murder', { typeLine: 'Instant', manaCost: '{1}{B}{B}' }],
          ];
          for (const [name, extra] of milled) {
            const c = { id: lab.newId(), controller: ME, ...lab.card(name, extra) };
            me().library--; me().graveyard.push(c);
            lab.emit('mill', { card: structuredClone(c), sourceId: c.id, actor: ME, from: 'Library', to: 'Graveyard', sourceName: 'Gisa and Geralf' });
          }
        }, 900)),
        [1500, () => { nextTurn(); }], [500, main],
        [600, () => { tapLands(3); }],
        ...after(400, castCreature(() => {
          const captain = me().graveyard.find((x: any) => x.name === 'Diregraf Captain');
          me().graveyard = me().graveyard.filter((x: any) => x !== captain);
          return { ...captain, damage: 0, basePower: 2, baseToughness: 2 };
        }, 'zombie', 'Graveyard', 1300)),
      ],
    },
  };
}
