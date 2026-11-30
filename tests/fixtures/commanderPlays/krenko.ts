// Krenko, Mob Boss (deck Horda Goblin): o plano de jogo (krenkoDouble), os lances do tutorial v1 (krenkoIntro ... goblinSwarm)
// e o tutorial v2 numa partida só na mesa de 4 (krenkoTutorial, krenkoWipe).
import { tokenImage } from '../tokenArt';
import { land, type CommanderButtons, type CommanderKit, type CommanderPlay, type HandCard, type Step } from './kit';

export const HANDS = {
  krenko: [land('Mountain'), ['Goblin Warchief', 'Creature — Goblin Warrior', '{1}{R}{R}', [2, 2]], ['Lightning Bolt', 'Instant', '{R}'],
    ['Goblin Instigator', 'Creature — Goblin Rogue', '{1}{R}', [1, 1]], ['Skirk Prospector', 'Creature — Goblin', '{R}', [1, 1]], ['Shared Animosity', 'Enchantment', '{2}{R}']],
} satisfies Record<string, HandCard[]>;

export const buttons: CommanderButtons = {
  plan: [['krenkoDouble', 'Krenko dobra os goblins']],
  moments: [['krenkoIntro', 'Krenko: entra e dobra'], ['krenkoHaste', 'Krenko com ímpeto (Greaves)'], ['krenkoInstigator', 'Krenko + Goblin Instigator'],
    ['krenkoTremors', 'Krenko + Impact Tremors'], ['krenkoRemoval', 'Krenko removido (taxa)'], ['goblinSwarm', 'Ataque da horda goblin']],
  tutorial: [['krenkoTutorial', 'Tutorial do Krenko (mesa de 4, turnos 1 a 3)'], ['krenkoWipe', 'Krenko: varredura e taxa +2']],
};

const KRENKO_TEXT ='{T}: Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.';

export function plays(kit: CommanderKit): Record<string, CommanderPlay> {
  const { lab, ME, OPP, held, put, basic, cast, resolve, attack, endCombat, pay, spellCard, me, opp, opponents, lands, tapLands, creatureCard, stageFor, fromHand, landDrop,
    toCommandZone, onField, after, castCommander, castCreature, ability, tokens, nextTurn, main, strike } = kit;

  const krenkoCard = () => creatureCard('Krenko, Mob Boss', 3, 3, '{2}{R}{R}', 'Legendary Creature — Goblin Warrior', [], { commander: true, text: KRENKO_TEXT });
  // Fichas não são achadas pelo nome: a imagem vem pronta, como a ponte manda.
  const goblinToken = () => ({ ...lab.creature('Goblin', 1, 1, ''), token: true, typeLine: 'Token Creature — Goblin', sick: true, ...tokenImage('Goblin') });
  const goblins = () => me().battlefield.filter((x: any) => x.creature && /Goblin/.test(x.typeLine ?? ''));
  /** Krenko vira e cria um goblin para cada goblin que você controla. */
  const krenkoActivates = (resolveIn = 800): Step[] => [
    [0, () => { const k = held().cmd; if (k) k.tapped = true; }],
    ...ability(() => held().cmd, KRENKO_TEXT, () => tokens(goblins().length, goblinToken, 'Krenko, Mob Boss'), resolveIn, false),
  ];

  // ---- para o tutorial v2 (krenkoTutorial, krenkoWipe)
  // Uma partida só na mesa de 4 (?jogadores=4): os três oponentes começam com 40 e o Impact Tremors acerta cada um deles.
  // Os tempos seguem a gravação antiga (os planos de BEATS_B em mesa-de-duelo-reels apontam para esses segundos).
  /**
   * Os três oponentes com 40 (ou 32) e os dois a mais com o campo do começo de novo: `stage` só refaz o primeiro, e a
   * varredura do krenkoWipe limpa o campo deles também.
   */
  let extraFields: Map<number, any[]> | undefined;
  const setOpponentsLife = (life: number) => {
    const extras = opponents().filter((p: any) => p.id !== OPP);
    extraFields ??= new Map(extras.map((p: any) => [p.id, structuredClone(p.battlefield)]));
    for (const p of extras) { p.battlefield = structuredClone(extraFields.get(p.id) ?? []); p.graveyard = []; }
    for (const p of opponents()) p.life = life;
  };
  const greavesCard = () => lab.card('Lightning Greaves', { typeLine: 'Artifact — Equipment', manaCost: '{2}', text: 'Equipped creature has haste and shroud. Equip {0}' });
  const tremorsCard = () => ({ id: lab.newId(), controller: ME, ...lab.card('Impact Tremors', { typeLine: 'Enchantment', manaCost: '{1}{R}', text: 'Whenever a creature you control enters, this enchantment deals 1 damage to each opponent.' }) });
  const instigatorCard = () => creatureCard('Goblin Instigator', 1, 1, '{1}{R}', 'Creature — Goblin Rogue');
  // O oponente da varredura joga de vermelho (Blasphemous Act); o mesmo campo nas duas jogadas.
  const theirs = [() => basic('Mountain'), () => basic('Mountain'), 'land', 'small'];
  /** Cada goblin que entra dispara o Impact Tremors: 1 de dano em cada oponente. */
  const tremorsHit = () => { for (const p of opponents()) lab.damage(held().tremors, { player: p.id }, 1); lab.settle(); };

  return {
    krenkoDouble: {
      note: 'Krenko dobra os goblins: ele vira três vezes, uma por turno, e o exército vai de 1 para 2, 4 e 8 goblins.',
      steps: [
        [0, () => { stageFor(HANDS.krenko, [...lands('Mountain', 4)], ['small', 'land'], [40, 40]); held().cmd = onField(krenkoCard()); }],
        [900, () => {}],
        ...krenkoActivates(),
        [1500, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
        [1500, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
      ],
    },

    // ------------------------------------------------ tutorial v1 do Krenko (deck Horda Goblin)
    krenkoIntro: {
      note: 'Krenko entra e dobra: conjurado da zona de comando (taxa +2), chega com enjoo; nos dois turnos seguintes ele vira e o exército vai de 1 para 2 e 4 goblins.',
      steps: [
        [0, () => { stageFor(HANDS.krenko, [...lands('Mountain', 4)], ['small', 'land'], [40, 40]); toCommandZone(krenkoCard()); }],
        ...pay(4, '{2}{R}{R}', 900, () => {}),
        ...castCommander(),
        [1600, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
        [1500, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
      ],
    },
    krenkoHaste: {
      note: 'Krenko com ímpeto: ele entra com enjoo, as Lightning Greaves (equipar {0}) se prendem a ele, o enjoo some e ele já vira no mesmo turno.',
      steps: [
        [0, () => {
          stageFor(HANDS.krenko, [...lands('Mountain', 4)], ['small', 'land'], [40, 40]);
          held().greaves = put('me', lab.card('Lightning Greaves', { typeLine: 'Artifact — Equipment', manaCost: '{2}', text: 'Equipped creature has haste and shroud. Equip {0}' }));
          toCommandZone(krenkoCard());
        }],
        ...pay(4, '{2}{R}{R}', 900, () => {}),
        ...castCommander(),
        [1400, () => {
          const k = held().cmd, g = held().greaves;
          g.attachedTo = k.id;
          lab.emit('attached', { card: structuredClone(g), sourceId: g.id, actor: ME, targets: { cards: [k.id], players: [] } });
        }],
        [700, () => { const k = held().cmd; k.keywords = [...(k.keywords ?? []), 'HASTE', 'SHROUD']; k.sick = false; }],
        [1000, () => {}],
        ...krenkoActivates(),
      ],
    },
    krenkoInstigator: {
      note: 'Krenko + Goblin Instigator: o Instigator entra e traz uma ficha de goblin; com 3 goblins, Krenko vira e cria mais 3.',
      steps: [
        [0, () => { stageFor(HANDS.krenko, [...lands('Mountain', 6)], ['small', 'land'], [40, 40]); held().cmd = onField(krenkoCard()); }],
        [900, () => { tapLands(2); }],
        ...after(300, castCreature(() => creatureCard('Goblin Instigator', 1, 1, '{1}{R}', 'Creature — Goblin Rogue'), 'instigator')),
        ...after(400, ability(() => held().instigator, 'When this creature enters, create a 1/1 red Goblin creature token.', () => tokens(1, goblinToken, 'Goblin Instigator'), 800)),
        [1400, () => {}],
        ...krenkoActivates(),
      ],
    },
    krenkoTremors: {
      note: 'Krenko + Impact Tremors: com 8 goblins, Krenko cria mais 8; cada um que entra dispara o Impact Tremors, 1 de dano no oponente por goblin (−8).',
      steps: [
        [0, () => {
          stageFor(HANDS.krenko, [...lands('Mountain', 4)], ['small', 'land'], [40, 40]);
          held().tremors = put('me', lab.card('Impact Tremors', { typeLine: 'Enchantment', manaCost: '{1}{R}', text: 'Whenever a creature you control enters, this enchantment deals 1 damage to each opponent.' }));
          held().cmd = onField(krenkoCard());
          for (let i = 0; i < 7; i++) put('me', { ...goblinToken(), sick: false });
        }],
        [1000, () => {}],
        ...krenkoActivates(),
        ...Array.from({ length: 8 }, (_, i): Step => [i ? 220 : 700, () => { lab.damage(held().tremors, { player: OPP }, 1); lab.settle(); }]),
      ],
    },
    krenkoRemoval: {
      note: 'Krenko removido: o oponente conjura Murder nele, Krenko volta para a zona de comando e a taxa para conjurá-lo de novo fica em +2.',
      steps: [
        [0, () => {
          stageFor(HANDS.krenko, [...lands('Mountain', 4), () => ({ ...goblinToken(), sick: false }), () => ({ ...goblinToken(), sick: false })], [...lands('Swamp', 3), 'small'], [40, 40]);
          held().cmd = onField(krenkoCard());
        }],
        [1000, () => {
          for (const x of opp().battlefield.filter((y: any) => y.land)) x.tapped = true;
          held().murder = spellCard('Murder', 'Instant', '{1}{B}{B}', 'Destroy target creature.', OPP);
          held().murderStack = cast(held().murder, { cards: [held().cmd.id], players: [] });
        }],
        [1800, () => {
          const k = held().cmd;
          me().battlefield = me().battlefield.filter((x: any) => x !== k);
          toCommandZone({ ...k, tapped: false, sick: false }, 2);
          lab.emit('left', { card: structuredClone(k), sourceId: k.id, actor: ME, from: 'Battlefield', to: 'Command' });
          resolve(held().murder, held().murderStack);
        }],
      ],
    },
    goblinSwarm: {
      note: 'Ataque da horda goblin: Krenko e onze goblins atacam juntos e o oponente cai de 40 para 26.',
      steps: [
        [0, () => {
          stageFor(HANDS.krenko, [...lands('Mountain', 4)], ['small', 'land'], [40, 40]);
          held().cmd = onField(krenkoCard());
          for (let i = 0; i < 11; i++) put('me', { ...goblinToken(), sick: false });
        }],
        [1000, () => { attack(goblins()); }],
        [1400, () => { strike(goblins(), 'regular'); }],
        [1500, endCombat],
      ],
    },
    // ------------------------------------------------ tutorial do Krenko v2 (mesa de 4)
    krenkoTutorial: {
      note: 'Tutorial do Krenko, uma partida só (mesa de 4): turno 1, Krenko conjurado da zona de comando, as Lightning Greaves (equipar {0}) dão ímpeto e ele vira (1 → 2 goblins); turno 2, o Goblin Instigator entra com uma ficha (4) e ele vira (8); turno 3, o Impact Tremors entra, ele vira e cada um dos oito goblins novos causa 1 de dano a cada um dos três oponentes (16 goblins, −8 em cada, de 40 para 32).',
      steps: [
        [0, () => {
          stageFor(HANDS.krenko, [...lands('Mountain', 4)], theirs, [40, 40]);
          setOpponentsLife(40);
          // Mão do deck Horda Goblin com o que a partida usa: as Montanhas dos turnos 2 e 3, o Instigator e o Impact Tremors.
          me().hand = me().hand.map((x: any) =>
            x.name === 'Lightning Bolt' ? { id: x.id, controller: ME, ...lab.card('Impact Tremors', { manaCost: '{1}{R}' }), typeLine: 'Enchantment' }
            : x.name === 'Skirk Prospector' ? { id: x.id, controller: ME, ...lab.card('Mountain', { manaCost: '', land: true }), typeLine: 'Basic Land — Mountain' }
            : x);
          held().greaves = put('me', greavesCard());
          toCommandZone(krenkoCard());
        }],
        // ---- turno 1: Krenko da zona de comando, Greaves, vira (1 → 2)
        ...pay(4, '{2}{R}{R}', 900, () => {}),
        ...castCommander(),
        [1400, () => {
          const k = held().cmd, g = held().greaves;
          g.attachedTo = k.id;
          lab.emit('attached', { card: structuredClone(g), sourceId: g.id, actor: ME, targets: { cards: [k.id], players: [] } });
        }],
        [700, () => { const k = held().cmd; k.keywords = [...(k.keywords ?? []), 'HASTE', 'SHROUD']; k.sick = false; }],
        [1000, () => {}],
        ...krenkoActivates(),
        // ---- turno 2: Montanha, Goblin Instigator com a ficha (4), vira (8)
        [1500, () => { nextTurn(); }], [500, main],
        [400, landDrop],
        [300, () => { tapLands(2); }],
        ...after(210, castCreature(instigatorCard, 'instigator')),
        ...after(700, ability(() => held().instigator, 'When this creature enters, create a 1/1 red Goblin creature token.', () => tokens(1, goblinToken, 'Goblin Instigator'), 800)),
        [1100, () => {}],
        ...krenkoActivates(),
        // ---- turno 3: Montanha, Impact Tremors, vira (16) e oito projéteis em cada oponente
        [1500, () => { nextTurn(); }], [500, main],
        [400, landDrop],
        [300, () => { tapLands(2); }],
        [200, () => { fromHand('Impact Tremors'); held().tremors = tremorsCard(); held().tremorsStack = cast(held().tremors); }],
        [1100, () => {
          const s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== held().tremorsStack);
          const t = put('me', held().tremors); held().tremors = t;
          lab.emit('entered', { card: structuredClone(t), sourceId: t.id, actor: ME, from: 'Stack', to: 'Battlefield' });
          lab.emit('resolved', { card: structuredClone(t), sourceId: t.id, actor: ME, stackId: held().tremorsStack, from: 'Stack', to: 'Battlefield' });
        }],
        [1420, () => {}],
        ...krenkoActivates(),
        ...Array.from({ length: 8 }, (_, i): Step => [i ? 220 : 700, tremorsHit]),
        [1850, () => {}],
      ],
    },
    krenkoWipe: {
      note: 'Cuidado (tutorial do Krenko, depois do turno 3): o oponente conjura Blasphemous Act, uma varredura sem alvo (as Greaves não protegem); todas as criaturas morrem, o Krenko vai para a zona de comando e as Greaves ficam sem equipar; no seu turno, ele é conjurado de novo com a taxa +{2} e o Impact Tremors dispara.',
      steps: [
        [0, () => {
          // O fim do turno 3: seis Montanhas (duas pagaram o Impact Tremors), Krenko virado com as Greaves, o Instigator e 14 fichas.
          stageFor(HANDS.krenko, [...lands('Mountain', 6)], theirs, [40, 32]);
          setOpponentsLife(32);
          me().hand = me().hand.filter((x: any) => x.name === 'Goblin Warchief' || x.name === 'Shared Animosity'); me().handCount = me().hand.length;
          tapLands(2);
          const k = onField(krenkoCard()); held().cmd = k;
          Object.assign(k, { tapped: true, keywords: ['HASTE', 'SHROUD'] });
          held().greaves = put('me', { ...greavesCard(), attachedTo: k.id });
          held().tremors = put('me', tremorsCard());
          put('me', { ...instigatorCard(), sick: false });
          for (let i = 0; i < 14; i++) put('me', { ...goblinToken(), sick: i >= 6 });
          lab.state().activePlayer = OPP;
        }],
        [1000, () => {
          const mountain = opp().battlefield.find((x: any) => x.land && x.name === 'Mountain'); if (mountain) mountain.tapped = true;
          held().act = spellCard('Blasphemous Act', 'Sorcery', '{8}{R}', 'This spell costs {1} less to cast for each creature on the battlefield. Blasphemous Act deals 13 damage to each creature.', OPP);
          held().actStack = cast(held().act);
        }],
        [1800, () => {
          for (const c of (lab.state().players ?? [me(), opp()]).flatMap((p: any) => p.battlefield.filter((x: any) => x.creature))) lab.damage(held().act, { card: c.id }, 13);
          // Como no Pyroclasm: a mágica resolve e as mortes vêm depois, rachando todas juntas.
          resolve(held().act, held().actStack);
        }],
        // As mortes num pacote à parte: são 41 criaturas na mesa de 4, e a mesa só guarda os 80 eventos mais novos de cada estado.
        [100, () => {
          const k = held().cmd, g = held().greaves;
          // O Krenko morre e o dono escolhe a zona de comando; as Greaves ficam no campo, sem equipar.
          g.attachedTo = undefined;
          me().battlefield = me().battlefield.filter((x: any) => x !== k);
          lab.emit('left', { card: structuredClone(k), sourceId: k.id, actor: ME, from: 'Battlefield', to: 'Command', reason: 'destroyed', stackId: held().actStack, sourceName: 'Blasphemous Act' });
          toCommandZone({ ...krenkoCard(), id: k.id }, 2);
          lab.settle();
        }],
        // ---- seu turno: Krenko de novo, com a taxa +{2} ({4}{R}{R} com seis Montanhas)
        // A mesa redesenha parada antes do seu turno: o aviso minimizado da remoção fica sendo do turno do oponente
        // e some no começo do seu (com a janela de remoção "Sempre minimizada", como a gravação usa).
        [1500, () => {}], [250, () => {}], [250, () => {}], [250, () => {}], [250, () => {}],
        [250, () => { nextTurn(); }], [200, main],
        ...pay(6, '{4}{R}{R}', 170, () => {}),
        ...castCommander(),
        [700, tremorsHit],
        [900, () => {}],
      ],
    },
  };
}
