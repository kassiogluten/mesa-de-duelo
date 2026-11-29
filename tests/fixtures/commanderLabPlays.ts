// Jogadas de comandantes do laboratório de efeitos: o plano de jogo de cada comandante de deck pronto acontecendo na mesa (Krenko, Edgar Markov, Atraxa, Gisa e Geralf, Atarka), para conferir e gravar os vídeos de divulgação.
import type { LabApi } from './effectsLabPlays';
import { tokenImage } from './tokenArt';

type Side = 'me' | 'opp';
type Step = [number, () => void];
export interface CommanderPlay { note: string; steps: Step[] }

/** O que as jogadas comuns (effectsLabPlays.ts) emprestam: montar a mesa, conjurar, atacar e pagar. */
export interface PlayKit {
  lab: LabApi;
  held(): Record<string, any>;
  stage(mine: (string | (() => any))[], theirs: (string | (() => any))[], life?: [number, number]): void;
  put(side: Side, c: any): any;
  basic(name: string): any;
  cast(spell: any, targets?: { cards: number[]; players: number[] }, from?: string): number;
  resolve(spell: any, stackId: number, to?: string): void;
  attack(attackers: any[], actor?: number): void;
  endCombat(): void;
  pay(n: number, cost: string, wait: number, then: () => void): Step[];
  spellCard(name: string, typeLine: string, manaCost: string, text: string, controller?: number): any;
}

/** Os botões, na ordem do painel. */
export const COMMANDER_PLAY_BUTTONS: [key: string, label: string][] = [
  ['krenkoDouble', 'Krenko dobra os goblins'], ['edgarEminence', 'Edgar Markov (eminência)'], ['atraxaProliferate', 'Atraxa prolifera'],
  ['gisaZombies', 'Gisa e Geralf (zumbis do cemitério)'], ['atarkaStrike', 'Atarka (golpe duplo)'],
  ['krenkoIntro', 'Krenko: entra e dobra'], ['krenkoHaste', 'Krenko com pressa (Greaves)'], ['krenkoInstigator', 'Krenko + Goblin Instigator'],
  ['krenkoTremors', 'Krenko + Impact Tremors'], ['krenkoRemoval', 'Krenko removido (imposto)'], ['goblinSwarm', 'Ataque da horda goblin'],
];

const KRENKO_TEXT ='{T}: Create X 1/1 red Goblin creature tokens, where X is the number of Goblins you control.';

export function createCommanderPlays(kit: PlayKit): Record<string, CommanderPlay> {
  const { lab, stage, put, basic, cast, resolve, attack, endCombat, pay, spellCard } = kit;
  const { ME, OPP } = lab;
  const me = () => lab.player(ME), opp = () => lab.player(OPP);
  const held = () => kit.held();
  const lands = (name: string, n: number) => Array.from({ length: n }, () => () => basic(name));
  const tapLands = (n: number) => { for (const x of me().battlefield.filter((y: any) => y.land && !y.tapped).slice(0, n)) x.tapped = true; };

  // ---------------------------------------------------------------- cartas
  const creatureCard = (name: string, power: number, toughness: number, manaCost: string, typeLine: string, keywords: string[] = [], extra: Record<string, unknown> = {}) =>
    ({ id: lab.newId(), controller: ME, ...lab.creature(name, power, toughness, manaCost, keywords), typeLine, ...extra });
  const krenkoCard = () => creatureCard('Krenko, Mob Boss', 3, 3, '{2}{R}{R}', 'Legendary Creature — Goblin Warrior', [], { commander: true, text: KRENKO_TEXT });
  // Fichas não são achadas pelo nome: a imagem vem pronta, como a ponte manda.
  const goblinToken = () => ({ ...lab.creature('Goblin', 1, 1, ''), token: true, typeLine: 'Token Creature — Goblin', sick: true, ...tokenImage('Goblin') });
  const vampireToken = () => ({ ...lab.creature('Vampire', 1, 1, ''), token: true, typeLine: 'Token Creature — Vampire', sick: true, ...tokenImage('Vampire') });
  const goblins = () => me().battlefield.filter((x: any) => x.creature && /Goblin/.test(x.typeLine ?? ''));

  // ---------------------------------------------------------------- mão
  // A sua mão em cada jogada só tem cartas do deck pronto do comandante (e assim fica na identidade de cor dele), para não
  // aparecer carta de outra cor se a mão entrar no vídeo.
  type HandCard = [name: string, typeLine: string, manaCost: string, stats?: [number, number]];
  const land = (name: string): HandCard => [name, name.match(/^(Mountain|Forest|Island|Swamp|Plains)$/) ? `Basic Land — ${name}` : 'Land', ''];
  const HANDS: Record<string, HandCard[]> = {
    krenko: [land('Mountain'), ['Goblin Warchief', 'Creature — Goblin Warrior', '{1}{R}{R}', [2, 2]], ['Lightning Bolt', 'Instant', '{R}'],
      ['Goblin Instigator', 'Creature — Goblin Rogue', '{1}{R}', [1, 1]], ['Skirk Prospector', 'Creature — Goblin', '{R}', [1, 1]], ['Shared Animosity', 'Enchantment', '{2}{R}']],
    edgar: [land('Sacred Foundry'), ['Vampire Nighthawk', 'Creature — Vampire Shaman', '{1}{B}{B}', [2, 3]], ['Cordial Vampire', 'Creature — Vampire', '{B}{B}', [1, 1]],
      ['Swords to Plowshares', 'Instant', '{W}'], ['Sorin, Imperious Bloodlord', 'Legendary Planeswalker — Sorin', '{2}{B}'], ['Boros Charm', 'Instant', '{R}{W}']],
    atraxa: [land('Breeding Pool'), ['Doubling Season', 'Enchantment', '{4}{G}'], ['Counterspell', 'Instant', '{U}{U}'], ['Swords to Plowshares', 'Instant', '{W}'],
      ['Inexorable Tide', 'Enchantment', '{3}{U}{U}'], ['Cultivate', 'Sorcery', '{2}{G}']],
    gisa: [land('Island'), land('Swamp'), ['Cemetery Reaper', 'Creature — Zombie', '{1}{B}{B}', [2, 2]], ['Murder', 'Instant', '{1}{B}{B}'],
      ['Gray Merchant of Asphodel', 'Creature — Zombie', '{3}{B}{B}', [2, 4]], ['Sinister Sabotage', 'Instant', '{1}{U}{U}']],
    atarka: [land('Forest'), land('Mountain'), ['Dragon Tempest', 'Enchantment', '{1}{R}'], ['Cultivate', 'Sorcery', '{2}{G}'],
      ['Savage Ventmaw', 'Creature — Dragon', '{4}{R}{G}', [4, 4]], ['Chaos Warp', 'Instant', '{2}{R}']],
  };
  function setHand(deck: keyof typeof HANDS) {
    me().hand = HANDS[deck]!.map(([name, typeLine, manaCost, stats]) => ({
      id: lab.newId(), controller: ME,
      ...(stats ? lab.creature(name, stats[0], stats[1], manaCost) : lab.card(name, { manaCost, land: /Land/.test(typeLine) })),
      typeLine,
    }));
    me().handCount = me().hand.length;
  }
  /** Monta a mesa da jogada e põe na sua mão cartas do deck do comandante. */
  function stageFor(deck: keyof typeof HANDS, mine: (string | (() => any))[], theirs: (string | (() => any))[], life?: [number, number]) {
    stage(mine, theirs, life);
    setHand(deck);
  }
  /** Tira da mão a carta com esse nome, se estiver lá (a mágica conjurada sai da mão). */
  function fromHand(name: string) {
    const c = me().hand.find((x: any) => x.name === name);
    if (c) { me().hand = me().hand.filter((x: any) => x !== c); me().handCount = me().hand.length; }
  }

  // ---------------------------------------------------------------- comandante
  /** O seu comandante na zona de comando, com a taxa de agora. */
  function toCommandZone(c: any, tax = 0) {
    me().commanders = [{ id: c.id, name: c.name, tax, casts: tax / 2 }];
    me().commandZone = [c];
  }
  /** Comandante já no campo (sem enjoo), com a zona de comando vazia e a taxa de quem já o conjurou uma vez. */
  function onField(c: any) {
    me().commanders = [{ id: c.id, name: c.name, tax: 2, casts: 1 }];
    me().commandZone = [];
    return put('me', { ...c, sick: false });
  }
  /** Os mesmos passos, com o primeiro esperando `ms` depois do anterior. */
  const after = (ms: number, steps: Step[]): Step[] => steps.map(([wait, fn], i) => [i ? wait : ms, fn]);
  /** Conjura da zona de comando o comandante que está lá (a taxa sobe 2) e, depois de `land` ms, ele chega ao campo. */
  function castCommander(land = 1200, haste = false): Step[] {
    return [
      [0, () => {
        const c = me().commandZone?.[0]; held().cmdCard = c;
        const tax = (me().commanders?.[0]?.tax ?? 0) + 2;
        me().commandZone = [];
        me().commanders = [{ id: c.id, name: c.name, tax, casts: tax / 2 }];
        held().cmdStack = lab.newId();
        lab.state().stack.push({ id: held().cmdStack, text: c.name, source: structuredClone(c), controller: ME });
        lab.emit('spell-cast', { card: structuredClone(c), sourceId: c.id, actor: ME, from: 'Command', to: 'Stack', stackId: held().cmdStack });
      }],
      [land, () => {
        const c = held().cmdCard, s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== held().cmdStack);
        const arrived = put('me', { ...c, sick: !haste });
        held().cmd = arrived;
        lab.emit('entered', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, from: 'Stack', to: 'Battlefield' });
        lab.emit('resolved', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, stackId: held().cmdStack, from: 'Stack', to: 'Battlefield' });
      }],
    ];
  }
  /** Uma criatura da mão (ou de outra zona): vai à pilha e, depois de `land` ms, entra no campo. */
  function castCreature(make: () => any, key: string, from = 'Hand', land = 1100): Step[] {
    return [
      [0, () => { const c = make(); if (from === 'Hand') fromHand(c.name); held()[key] = c; held()[`${key}Stack`] = cast(c, undefined, from); }],
      [land, () => {
        const c = held()[key], s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== held()[`${key}Stack`]);
        const arrived = put('me', { ...c, sick: !c.keywords?.includes('HASTE') });
        held()[key] = arrived;
        lab.emit('entered', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, from: 'Stack', to: 'Battlefield' });
        lab.emit('resolved', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, stackId: held()[`${key}Stack`], from: 'Stack', to: 'Battlefield' });
      }],
    ];
  }
  /** Gatilho ou habilidade de `source` indo à pilha (com o texto da carta); `resolveIn` ms depois resolve e roda `then`. */
  function ability(source: () => any, text: string, then: () => void, resolveIn = 800, trigger = true, targets?: { cards: number[]; players: number[] }): Step[] {
    return [
      [0, () => {
        const c = source(), id = lab.newId(); held().abilityStack = id; held().abilitySource = c;
        lab.state().stack.push({ id, text, kind: trigger ? 'trigger' : 'ability', source: structuredClone(c), controller: c.controller ?? ME, ...(targets ? { targets } : {}) });
        lab.emit('ability-activated', { card: structuredClone(c), sourceId: c.id, actor: c.controller ?? ME, trigger, text, stackId: held().abilityStack, to: 'Stack', ...(targets ? { targets } : {}) });
      }],
      [resolveIn, () => {
        const s = lab.state(), id = held().abilityStack, c = held().abilitySource; s.stack = s.stack.filter((x: any) => x.id !== id);
        then();
        lab.emit('resolved', { card: structuredClone(c), sourceId: c.id, actor: c.controller ?? ME, trigger, stackId: id, from: 'Stack', to: 'Battlefield' });
      }],
    ];
  }
  /** Fichas entrando juntas, da mesma resolução (a mesa junta num movimento só). */
  function tokens(n: number, make: () => any, sourceName: string) {
    const resolution = lab.newId();
    for (let i = 0; i < n; i++) {
      const t = put('me', make());
      lab.emit('entered', { card: structuredClone(t), sourceId: t.id, actor: ME, from: null, to: 'Battlefield', stackId: resolution, sourceName });
    }
  }
  /** Krenko vira e cria um goblin para cada goblin que você controla. */
  const krenkoActivates = (resolveIn = 800): Step[] => [
    [0, () => { const k = held().cmd; if (k) k.tapped = true; }],
    ...ability(() => held().cmd, KRENKO_TEXT, () => tokens(goblins().length, goblinToken, 'Krenko, Mob Boss'), resolveIn, false),
  ];
  /** Passa para o seu próximo turno: desvira tudo e as criaturas perdem o enjoo. */
  function nextTurn() {
    const s = lab.state(); s.turn++; s.activePlayer = ME; s.phase = 'UPKEEP';
    for (const c of me().battlefield) { c.tapped = false; c.sick = false; }
    lab.emit('turn', { actor: ME, turn: s.turn });
  }
  const main = () => { lab.state().phase = 'MAIN1'; };
  /** Marcador em cada carta de `cards`, com o evento que a mesa anima. */
  function addCounter(cards: any[], counter: string) {
    for (const c of cards) {
      c.counters = { ...c.counters, [counter]: (c.counters?.[counter] ?? 0) + 1 };
      if (counter === 'P1P1') { c.power++; c.toughness++; }
      lab.emit('counters', { card: structuredClone(c), sourceId: c.id, actor: c.controller, counter, delta: 1 });
    }
  }
  /** Golpes de combate no oponente, numa etapa, com a vida caindo no fim. */
  function strike(attackers: any[], step: 'first-strike' | 'regular') {
    lab.state().phase = 'COMBAT_DAMAGE';
    for (const a of attackers) lab.damage(a, { player: OPP }, a.power, { combat: true, step, ...(a.commander ? { commander: true } : {}) });
    lab.settle();
  }

  // ---------------------------------------------------------------- jogadas
  return {
    krenkoDouble: {
      note: 'Krenko dobra os goblins: ele vira três vezes, uma por turno, e o exército vai de 1 para 2, 4 e 8 goblins.',
      steps: [
        [0, () => { stageFor('krenko', [...lands('Mountain', 4)], ['small', 'land'], [40, 40]); held().cmd = onField(krenkoCard()); }],
        [900, () => {}],
        ...krenkoActivates(),
        [1500, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
        [1500, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
      ],
    },
    edgarEminence: {
      note: 'Edgar Markov (eminência): ainda na zona de comando, cada vampiro conjurado traz uma ficha de vampiro; depois ele é conjurado, ataca com pressa e todo vampiro ganha um marcador +1/+1.',
      steps: [
        [0, () => {
          stageFor('edgar', [...lands('Swamp', 3), ...lands('Plains', 2), ...lands('Mountain', 2)], ['small', 'land'], [40, 40]);
          toCommandZone(creatureCard('Edgar Markov', 4, 4, '{3}{R}{W}{B}', 'Legendary Creature — Vampire Knight', ['FIRST_STRIKE', 'HASTE'], { commander: true }));
          held().edgar = me().commandZone[0];
        }],
        ...([['Vampire Nighthawk', 2, 3, '{1}{B}{B}', 'Creature — Vampire Shaman', ['FLYING', 'DEATHTOUCH', 'LIFELINK']], ['Cordial Vampire', 1, 1, '{B}{B}', 'Creature — Vampire', []]] as const)
          .flatMap(([name, p, t, cost, typeLine, kw], i): Step[] => [
            [900, () => { tapLands(i ? 2 : 3); }],
            // A eminência dispara ao conjurar (com a mágica ainda na pilha) e resolve antes dela.
            ...after(300, [castCreature(() => creatureCard(name, p, t, cost, typeLine, [...kw]), `vamp${i}`)[0]!]),
            ...after(500, ability(() => held().edgar, 'Eminence — Whenever you cast another Vampire spell, if Edgar is in the command zone or on the battlefield, create a 1/1 black Vampire creature token.',
              () => tokens(1, vampireToken, 'Edgar Markov'), 700)),
            ...after(700, [castCreature(() => held()[`vamp${i}`], `vamp${i}`)[1]!]),
          ]),
        [1300, () => { nextTurn(); }], [500, main],
        [400, () => { tapLands(6); }],
        ...castCommander(1200, true),
        [900, () => { attack([held().cmd]); }],
        ...after(300, ability(() => held().cmd, 'Whenever Edgar attacks, put a +1/+1 counter on each Vampire you control.',
          () => addCounter(me().battlefield.filter((x: any) => /Vampire/.test(x.typeLine ?? '')), 'P1P1'), 900)),
        [1000, () => { strike([held().cmd], 'first-strike'); }],
        [1200, endCombat],
      ],
    },
    atraxaProliferate: {
      note: 'Atraxa prolifera: na etapa final de cada turno seu, o gatilho dela põe mais um em cada marcador — +1/+1 nas criaturas, lealdade na Tamiyo e veneno no oponente —, duas vezes.',
      steps: [
        [0, () => {
          stageFor('atraxa', [...lands('Forest', 2), ...lands('Island', 2)], ['small', 'land'], [40, 40]);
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
    gisaZombies: {
      note: 'Gisa e Geralf: conjurados da zona de comando, entram e moem quatro cartas (zumbis caindo no cemitério); no turno seguinte, um zumbi é conjurado direto do cemitério.',
      steps: [
        [0, () => {
          stageFor('gisa', [...lands('Island', 3), ...lands('Swamp', 3)], ['small', 'land'], [40, 40]);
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
    atarkaStrike: {
      note: 'Atarka: ela e o Thundermaw Hellkite atacam, o gatilho dá golpe duplo a cada dragão que ataca, e os dois golpes levam o oponente de 22 a 0.',
      steps: [
        [0, () => {
          stageFor('atarka', [...lands('Mountain', 4), ...lands('Forest', 3)], ['small', 'land'], [40, 22]);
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

    // ------------------------------------------------ tutorial do Krenko (deck Horda Goblin)
    krenkoIntro: {
      note: 'Krenko entra e dobra: conjurado da zona de comando (taxa +2), chega com enjoo; nos dois turnos seguintes ele vira e o exército vai de 1 para 2 e 4 goblins.',
      steps: [
        [0, () => { stageFor('krenko', [...lands('Mountain', 4)], ['small', 'land'], [40, 40]); toCommandZone(krenkoCard()); }],
        ...pay(4, '{2}{R}{R}', 900, () => {}),
        ...castCommander(),
        [1600, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
        [1500, () => { nextTurn(); }], [500, main],
        ...krenkoActivates(),
      ],
    },
    krenkoHaste: {
      note: 'Krenko com pressa: ele entra com enjoo, as Lightning Greaves (equipar {0}) se prendem a ele, o enjoo some e ele já vira no mesmo turno.',
      steps: [
        [0, () => {
          stageFor('krenko', [...lands('Mountain', 4)], ['small', 'land'], [40, 40]);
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
        [0, () => { stageFor('krenko', [...lands('Mountain', 6)], ['small', 'land'], [40, 40]); held().cmd = onField(krenkoCard()); }],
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
          stageFor('krenko', [...lands('Mountain', 4)], ['small', 'land'], [40, 40]);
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
          stageFor('krenko', [...lands('Mountain', 4), () => ({ ...goblinToken(), sick: false }), () => ({ ...goblinToken(), sick: false })], [...lands('Swamp', 3), 'small'], [40, 40]);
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
          stageFor('krenko', [...lands('Mountain', 4)], ['small', 'land'], [40, 40]);
          held().cmd = onField(krenkoCard());
          for (let i = 0; i < 11; i++) put('me', { ...goblinToken(), sick: false });
        }],
        [1000, () => { attack(goblins()); }],
        [1400, () => { strike(goblins(), 'regular'); }],
        [1500, endCombat],
      ],
    },
  };
}
