// Atarka, World Render: o plano de jogo, golpe duplo nos dragões que atacam (atarkaStrike).
import { land, type CommanderButtons, type CommanderKit, type CommanderPlay, type HandCard } from './kit';

export const HANDS = {
  atarka: [land('Forest'), land('Mountain'), ['Dragon Tempest', 'Enchantment', '{1}{R}'], ['Cultivate', 'Sorcery', '{2}{G}'],
    ['Savage Ventmaw', 'Creature — Dragon', '{4}{R}{G}', [4, 4]], ['Chaos Warp', 'Instant', '{2}{R}']],
} satisfies Record<string, HandCard[]>;

export const buttons: CommanderButtons = {
  plan: [['atarkaStrike', 'Atarka (golpe duplo)']],
};

export function plays(kit: CommanderKit): Record<string, CommanderPlay> {
  const { held, put, attack, endCombat, lands, creatureCard, stageFor, onField, after, ability, strike } = kit;
  return {
    atarkaStrike: {
      note: 'Atarka: ela e o Thundermaw Hellkite atacam, o gatilho dá golpe duplo a cada dragão que ataca, e os dois golpes levam o oponente de 22 a 0.',
      steps: [
        [0, () => {
          stageFor(HANDS.atarka, [...lands('Mountain', 4), ...lands('Forest', 3)], ['small', 'land'], [40, 22]);
          held().cmd = onField(creatureCard('Atarka, World Render', 6, 4, '{5}{R}{G}', 'Legendary Creature — Dragon', ['FLYING', 'TRAMPLE'], { commander: true }));
          held().hellkite = put('me', { ...creatureCard('Thundermaw Hellkite', 5, 5, '{3}{R}{R}', 'Creature — Dragon', ['FLYING', 'HASTE']), sick: false });
        }],
        [1000, () => { attack([held().cmd, held().hellkite]); }],
        ...after(400, ability(() => held().cmd, 'Whenever a Dragon you control attacks, it gains double strike until end of turn.', () => {
          for (const d of [held().cmd, held().hellkite]) d.keywords = [...(d.keywords ?? []), 'DOUBLE_STRIKE'];
        }, 1000)),
        [1000, () => { strike([held().cmd, held().hellkite], 'first-strike'); }],
        [1300, () => { strike([held().cmd, held().hellkite], 'regular'); }],
        [1500, endCombat],
      ],
    },
  };
}
