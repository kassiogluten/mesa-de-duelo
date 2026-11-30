// Atraxa, Praetors' Voice: o plano de jogo, proliferar na etapa final (atraxaProliferate).
import { land, type CommanderButtons, type CommanderKit, type CommanderPlay, type HandCard, type Step } from './kit';

export const HANDS = {
  atraxa: [land('Breeding Pool'), ['Doubling Season', 'Enchantment', '{4}{G}'], ['Counterspell', 'Instant', '{U}{U}'], ['Swords to Plowshares', 'Instant', '{W}'],
    ['Inexorable Tide', 'Enchantment', '{3}{U}{U}'], ['Cultivate', 'Sorcery', '{2}{G}']],
} satisfies Record<string, HandCard[]>;

export const buttons: CommanderButtons = {
  plan: [['atraxaProliferate', 'Atraxa prolifera']],
};

export function plays(kit: CommanderKit): Record<string, CommanderPlay> {
  const { lab, held, put, me, opp, lands, creatureCard, stageFor, onField, after, ability, nextTurn, addCounter } = kit;
  return {
    atraxaProliferate: {
      note: 'Atraxa prolifera: na etapa final de cada turno seu, o gatilho dela põe mais um em cada marcador — +1/+1 nas criaturas, lealdade na Tamiyo e veneno no oponente —, duas vezes.',
      steps: [
        [0, () => {
          stageFor(HANDS.atraxa, [...lands('Forest', 2), ...lands('Island', 2)], ['small', 'land'], [40, 40]);
          held().cmd = onField(creatureCard("Atraxa, Praetors' Voice", 4, 4, '{G}{W}{U}{B}', 'Legendary Creature — Phyrexian Angel Horror', ['FLYING', 'VIGILANCE', 'DEATHTOUCH', 'LIFELINK'], { commander: true }));
          for (const [name, p, t, cost, typeLine] of [['Evolution Sage', 3, 2, '{2}{G}', 'Creature — Elf Druid'], ['Deepglow Skate', 3, 3, '{4}{U}', 'Creature — Fish']] as const)
            put('me', { ...creatureCard(name, p + 2, t + 2, cost, typeLine), counters: { P1P1: 2 }, sick: false });
          put('me', lab.card('Tamiyo, Field Researcher', { planeswalker: true, typeLine: 'Legendary Planeswalker — Tamiyo', manaCost: '{1}{G}{W}{U}', counters: { LOYALTY: 4 } }));
          opp().counters = { POISON: 4 };
        }],
        ...[0, 1].flatMap((round): Step[] => [
          [round ? 1400 : 1000, () => { if (round) { nextTurn(); } lab.state().phase = round ? 'UPKEEP' : 'END_OF_TURN'; }],
          ...(round ? [[700, () => { lab.state().phase = 'END_OF_TURN'; }] as Step] : []),
          ...after(500, ability(() => held().cmd, 'At the beginning of your end step, proliferate. (Choose any number of permanents and/or players, then give each another counter of each kind already there.)', () => {
            addCounter(me().battlefield.filter((x: any) => x.counters?.P1P1), 'P1P1');
            addCounter(me().battlefield.filter((x: any) => x.planeswalker), 'LOYALTY');
            opp().counters = { ...opp().counters, POISON: (opp().counters?.POISON ?? 0) + 1 };
          }, 1000)),
        ]),
      ],
    },
  };
}
