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
  ['krenkoIntro', 'Krenko: entra e dobra'], ['krenkoHaste', 'Krenko com ímpeto (Greaves)'], ['krenkoInstigator', 'Krenko + Goblin Instigator'],
  ['krenkoTremors', 'Krenko + Impact Tremors'], ['krenkoRemoval', 'Krenko removido (taxa)'], ['goblinSwarm', 'Ataque da horda goblin'],
  // ---- botões do tutorial do Krenko v2
  ['krenkoTutorial', 'Tutorial do Krenko (mesa de 4, turnos 1 a 3)'], ['krenkoWipe', 'Krenko: varredura e taxa +2'],
  // ---- botões do tutorial da Yuriko
  ['yurikoTutorial', 'Tutorial da Yuriko (ninjutsu, mesa de 4)'],
  // ---- botões do tutorial do Edgar
  ['edgarTutorial', 'Tutorial do Edgar Markov (eminência, mesa de 4)'],
  // ---- botões do tutorial da Y'shtola
  ['yshtolaTutorial', "Tutorial da Y'shtola (gatilho ao conjurar, mesa de 4)"], ['yshtolaCaution', "Y'shtola: criatura e mágica barata não disparam"],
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
    // ---- mão do tutorial da Yuriko (deck Sombra de Yuriko)
    yuriko: [land('Island'), ['Brainstorm', 'Instant', '{U}'], ['Force of Will', 'Instant', '{3}{U}{U}'], ['Ponder', 'Sorcery', '{U}'], ['Rhystic Study', 'Enchantment', '{2}{U}']],
    // ---- mão do tutorial do Edgar: só cartas que estão nos dois decks do Edgar (Sede de Sangue Vampírica e Banquete de Sangue).
    // Os terrenos dos turnos 2 e 3 na frente (a Montanha primeiro), depois os quatro vampiros que a partida conjura.
    edgarTutorial: [land('Mountain'), land('Swamp'), ['Blood Artist', 'Creature — Vampire', '{1}{B}', [0, 1]], ['Vampire Nighthawk', 'Creature — Vampire Shaman', '{1}{B}{B}', [2, 3]],
      ['Captivating Vampire', 'Creature — Vampire', '{1}{B}{B}', [2, 2]], ['Stromkirk Captain', 'Creature — Vampire Soldier', '{1}{B}{R}', [2, 2]],
      ['Swords to Plowshares', 'Instant', '{W}'], ['Mortify', 'Instant', '{1}{W}{B}']],
    // ---- mão do tutorial da Y'shtola (deck Herdeiros e Feitiçaria): os terrenos dos turnos 2 e 3 na frente (a Ilha
    // primeiro), as três mágicas que a partida conjura e duas que ficam. No "cuidado", a mágica barata e a criatura na frente.
    yshtola: [land('Island'), land('Swamp'), ['Propaganda', 'Enchantment', '{2}{U}'], ['Vindicate', 'Sorcery', '{1}{W}{B}'], ['Exsanguinate', 'Sorcery', '{X}{B}{B}'],
      ['Swords to Plowshares', 'Instant', '{W}'], ['Baleful Strix', 'Artifact Creature — Bird', '{U}{B}', [1, 1]]],
    yshtolaCaution: [['Arcane Signet', 'Artifact', '{2}'], ['Archmage Emeritus', 'Creature — Human Wizard', '{2}{U}{U}', [2, 2]], ['Swords to Plowshares', 'Instant', '{W}'],
      ['Baleful Strix', 'Artifact Creature — Bird', '{U}{B}', [1, 1]], ['Vindicate', 'Sorcery', '{1}{W}{B}'], ['Exsanguinate', 'Sorcery', '{X}{B}{B}']],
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
      note: 'Edgar Markov (eminência): ainda na zona de comando, cada vampiro conjurado traz uma ficha de vampiro; depois ele é conjurado, ataca com ímpeto e todo vampiro ganha um marcador +1/+1.',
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
      note: 'Gisa e Geralf: conjurados da zona de comando, entram e trituram quatro cards (zumbis caindo no cemitério); no turno seguinte, um zumbi é conjurado direto do cemitério.',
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
      note: 'Krenko com ímpeto: ele entra com enjoo, as Lightning Greaves (equipar {0}) se prendem a ele, o enjoo some e ele já vira no mesmo turno.',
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
    // ---- tutorial do Krenko v2 (krenkoTutorial, krenkoWipe)
    // Uma partida só na mesa de 4 (?jogadores=4): os três oponentes começam com 40 e o Impact Tremors acerta cada um deles.
    // Os tempos seguem a gravação antiga (os planos de BEATS_B em mesa-de-duelo-reels apontam para esses segundos).
    ...((): Record<string, CommanderPlay> => {
      const opponents = () => (lab.state().players ?? [opp()]).filter((p: any) => p.id !== ME); // sem a lista (mesa de 2 do teste): só o oponente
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
      /** Joga a Montanha da mão (o terreno do turno). */
      const landDrop = () => { lab.run({ cmd: 'hand', kind: 'land' }); };
      return {
        krenkoTutorial: {
          note: 'Tutorial do Krenko, uma partida só (mesa de 4): turno 1, Krenko conjurado da zona de comando, as Lightning Greaves (equipar {0}) dão ímpeto e ele vira (1 → 2 goblins); turno 2, o Goblin Instigator entra com uma ficha (4) e ele vira (8); turno 3, o Impact Tremors entra, ele vira e cada um dos oito goblins novos causa 1 de dano a cada um dos três oponentes (16 goblins, −8 em cada, de 40 para 32).',
          steps: [
            [0, () => {
              stageFor('krenko', [...lands('Mountain', 4)], theirs, [40, 40]);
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
              stageFor('krenko', [...lands('Mountain', 6)], theirs, [40, 32]);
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
    })(),
    // ---- tutorial da Yuriko (yurikoTutorial)
    yurikoTutorial: (() => {
      // Uma partida só, mesa de 4 (?jogadores=4), deck Sombra de Yuriko. Turno 1: o Slither Blade ataca sem bloqueio, o
      // ninjutsu de comandante ({U}{B}) traz a Yuriko da zona de comando virada e atacando, e o gatilho dela revela o
      // Counterspell (−2 em cada oponente); depois do combate, o Slither Blade volta. No turno do oponente, Swords to
      // Plowshares manda a Yuriko de volta para a zona de comando (a taxa fica +0: ninjutsu não é conjurar). Turno 2: o
      // Slither Blade e o Ornithopter atacam, o ninjutsu devolve o Ornithopter, o Sensei's Divining Top ({1}) põe o
      // Temporal Trespass no topo antes do dano, e o gatilho revela o Trespass: −11 em cada oponente.
      const YURIKO_TEXT = 'Commander ninjutsu {U}{B} ({U}{B}, Return an unblocked attacker you control to hand: Put this card onto the battlefield from your hand or the command zone tapped and attacking.)\nWhenever a Ninja you control deals combat damage to a player, reveal the top card of your library and put that card into your hand. Each opponent loses life equal to that card\'s mana value.';
      const TRIGGER_TEXT = 'Whenever a Ninja you control deals combat damage to a player, reveal the top card of your library and put that card into your hand. Each opponent loses life equal to that card\'s mana value.';
      const TOP_TEXT = '{1}: Look at the top three cards of your library, then put them back in any order.\n{T}: Draw a card, then put Sensei\'s Divining Top on top of its owner\'s library.';
      const yurikoCard = () => creatureCard("Yuriko, the Tiger's Shadow", 1, 3, '{1}{U}{B}', 'Legendary Creature — Human Ninja', [], { commander: true, text: YURIKO_TEXT });
      const slitherBlade = () => creatureCard('Slither Blade', 1, 2, '{U}', 'Creature — Naga Rogue', [], { text: 'This creature can\'t be blocked.' });
      const ornithopter = () => creatureCard('Ornithopter', 0, 2, '{0}', 'Artifact Creature — Thopter', ['FLYING'], { artifact: true });
      const libCard = (name: string, typeLine: string, manaCost: string, extra: Record<string, unknown> = {}) =>
        ({ id: lab.newId(), controller: ME, ...lab.card(name, { typeLine, manaCost, land: /Land/.test(typeLine), ...extra }) });
      const opponents = () => (lab.state().players ?? [opp()]).filter((p: any) => p.id !== ME); // sem a lista (mesa de 2 do teste): só o oponente
      const toHand = (c: any) => { me().hand.push(c); me().handCount = me().hand.length; };
      /** Ninjutsu de comandante: o atacante não bloqueado volta para a mão (custo) e a habilidade vai à pilha com a carta da Yuriko. */
      const ninjutsu = (key: string): Step => [0, () => {
        const x = held()[key], y = me().commandZone[0], stackId = lab.newId();
        held().ninja = y; held().ninjaStack = stackId; held().swapped = x;
        me().battlefield = me().battlefield.filter((c: any) => c !== x);
        toHand({ ...x, tapped: false, attacking: false });
        const s = lab.state(); s.combat = s.combat.filter((e: any) => e.attacker !== x.id);
        lab.emit('left', { card: structuredClone(x), sourceId: x.id, actor: ME, from: 'Battlefield', to: 'Hand', reason: 'ninjutsu', swapFor: y.id });
        s.stack.push({ id: stackId, text: 'Commander ninjutsu {U}{B}', kind: 'ability', source: structuredClone(y), controller: ME });
        lab.emit('ability-activated', { card: structuredClone(y), sourceId: y.id, actor: ME, stackId, to: 'Stack', text: 'Commander ninjutsu {U}{B}' });
      }];
      /** A habilidade resolve: a Yuriko sai da zona de comando e entra no lugar dele, virada e atacando. */
      const ninjaEnters: Step = [0, () => {
        const y = held().ninja, x = held().swapped, s = lab.state();
        s.stack = s.stack.filter((e: any) => e.id !== held().ninjaStack);
        me().commandZone = [];
        const entered = put('me', { ...y, tapped: true, attacking: true, sick: true });
        held().cmd = entered;
        s.combat.push({ attacker: entered.id, defender: OPP, defenderKind: 'player', blockers: [] });
        lab.emit('entered', { card: structuredClone(entered), sourceId: entered.id, actor: ME, from: 'Command', to: 'Battlefield', reason: 'ninjutsu', swapWith: x.id, swapName: x.name, stackId: held().ninjaStack });
      }];
      /** O gatilho da Yuriko: revela o topo (janela das cartas reveladas) e a carta vai para a mão. */
      const revealTop = (card: () => any) => ability(() => held().cmd, TRIGGER_TEXT, () => {
        const c = card(); held().revealed = c;
        me().library--; toHand(c);
        lab.state().revealView = { seq: lab.newId(), source: structuredClone(held().cmd), cards: [structuredClone(c)], waiting: false, mine: true };
      }, 1000);
      /** A janela fecha e cada oponente perde vida igual ao valor de mana da carta revelada (o dreno até cada retrato). */
      const eachOpponentLoses = (n: number): Step => [0, () => {
        delete lab.state().revealView;
        const y = held().cmd;
        for (const p of opponents()) { p.life -= n; lab.emit('life-changed', { actor: p.id, delta: -n, loss: true, card: structuredClone(y), sourceId: y.id }); }
      }];
      return {
        note: 'Tutorial da Yuriko (mesa de 4): dois turnos de ninjutsu de comandante; o gatilho revela o Counterspell (−2 em cada oponente) e, com o topo arrumado pelo Sensei\'s Divining Top, o Temporal Trespass (−11 em cada oponente). No meio, Swords to Plowshares manda a Yuriko de volta para a zona de comando, e a taxa continua +0.',
        steps: [
          [0, () => {
            stageFor('yuriko', [() => basic('Island'), () => basic('Swamp'), () => basic('Island'), () => basic('Swamp')],
              [() => basic('Plains'), () => basic('Plains'), () => basic('Island'), 'small'], [40, 40]);
            for (const p of opponents()) p.life = 40;
            me().library = 62;
            held().top = put('me', lab.card("Sensei's Divining Top", { typeLine: 'Artifact', manaCost: '{1}', artifact: true, text: TOP_TEXT }));
            held().blade = put('me', { ...slitherBlade(), sick: false });
            held().thopter = put('me', { ...ornithopter(), sick: false });
            toCommandZone(yurikoCard(), 0);
            lab.state().phase = 'COMBAT_BEGIN';
          }],
          // ---- turno 1
          [1000, () => { attack([held().blade]); lab.state().phase = 'COMBAT_DECLARE_BLOCKERS'; }],
          ...pay(2, '{U}{B}', 500, () => {}),
          after(570, [ninjutsu('blade')])[0]!,
          after(2300, [ninjaEnters])[0]!,
          [1200, () => { strike([held().cmd], 'regular'); }],
          ...after(1050, revealTop(() => libCard('Counterspell', 'Instant', '{U}{U}'))),
          after(1300, [eachOpponentLoses(2)])[0]!,
          [1900, () => { endCombat(); }],
          ...pay(1, '{U}', 30, () => {}),
          ...castCreature(slitherBlade, 'blade', 'Hand', 780),
          // ---- turno do oponente: Swords to Plowshares na Yuriko, que vai para a zona de comando (taxa +0)
          [1500, () => {
            const s = lab.state(); s.turn++; s.activePlayer = OPP; s.phase = 'UPKEEP';
            for (const c of opp().battlefield) c.tapped = false;
            lab.emit('turn', { actor: OPP, turn: s.turn });
          }],
          [900, () => {
            lab.state().phase = 'MAIN1';
            for (const x of opp().battlefield.filter((y: any) => y.name === 'Plains').slice(0, 1)) x.tapped = true;
            held().swords = spellCard('Swords to Plowshares', 'Instant', '{W}', 'Exile target creature. Its controller gains life equal to its power.', OPP);
            held().swordsStack = cast(held().swords, { cards: [held().cmd.id], players: [] });
          }],
          [1780, () => {
            const y = held().cmd;
            me().battlefield = me().battlefield.filter((x: any) => x !== y);
            toCommandZone({ ...y, tapped: false, attacking: false, sick: false, damage: 0 }, 0);
            lab.emit('left', { card: structuredClone(y), sourceId: y.id, actor: ME, from: 'Battlefield', to: 'Command' });
            lab.lifeChange(ME, y.power);
            resolve(held().swords, held().swordsStack);
          }],
          // ---- turno 2
          [1520, () => { nextTurn(); }],
          [450, () => {
            lab.state().phase = 'DRAW';
            me().library--; toHand(libCard('Preordain', 'Sorcery', '{U}'));
            lab.emit('draw', { actor: ME });
          }],
          [750, () => { attack([held().blade, held().thopter]); lab.state().phase = 'COMBAT_DECLARE_BLOCKERS'; }],
          ...pay(2, '{U}{B}', 480, () => {}),
          after(570, [ninjutsu('thopter')])[0]!,
          after(2290, [ninjaEnters])[0]!,
          // O Top ({1}), ainda no combate, antes do dano: olha os três do topo e põe o Temporal Trespass em cima.
          ...pay(1, '{1}', 750, () => {}),
          [0, () => {
            const t = held().top, id = lab.newId(); held().topStack = id;
            lab.state().stack.push({ id, text: '{1}: Look at the top three cards of your library, then put them back in any order.', kind: 'ability', source: structuredClone(t), controller: ME });
            lab.emit('ability-activated', { card: structuredClone(t), sourceId: t.id, actor: ME, trigger: false, text: '{1}: Look at the top three cards of your library, then put them back in any order.', stackId: id, to: 'Stack' });
          }],
          [1020, () => {
            const cards = [libCard('Swamp', 'Basic Land — Swamp', ''), libCard('Mystical Tutor', 'Instant', '{U}'), libCard('Temporal Trespass', 'Sorcery', '{8}{U}{U}{U}')];
            held().trespass = cards[2];
            lab.state().question = { id: lab.newId(), method: 'orderTop', kind: 'order', purpose: 'library', library: 'top', title: "Sensei's Divining Top", card: structuredClone(held().top),
              options: cards.map(c => ({ label: c.name, card: structuredClone(c) })) };
          }],
          [800, () => { (globalThis.document?.querySelector('[data-lib-move="2:-1"]') as HTMLElement | null)?.click(); }],
          [600, () => { (globalThis.document?.querySelector('[data-lib-move="1:-1"]') as HTMLElement | null)?.click(); }],
          [800, () => {
            const s = lab.state(), t = held().top; delete s.question;
            s.stack = s.stack.filter((e: any) => e.id !== held().topStack);
            lab.emit('resolved', { card: structuredClone(t), sourceId: t.id, actor: ME, trigger: false, stackId: held().topStack, from: 'Stack', to: 'Battlefield' });
          }],
          [510, () => { strike([held().blade, held().cmd], 'regular'); }],
          ...after(1050, revealTop(() => held().trespass)),
          after(1320, [eachOpponentLoses(11)])[0]!,
          [1610, () => {}],
        ],
      };
    })(),
    // ---- tutorial do Edgar (edgarTutorial)
    edgarTutorial: (() => {
      // Uma partida só, mesa de 4 (?jogadores=4), deck Sede de Sangue Vampírica (a mão só tem cartas que também estão no
      // Banquete de Sangue). O Edgar começa na zona de comando e os três oponentes com 40. Turno 1 (cinco terrenos): Blood
      // Artist e Vampire Nighthawk, cada um com a ficha da eminência, que dispara da zona de comando ao conjurar e resolve
      // antes do vampiro (2 e 4 vampiros). Turno 2 (seis terrenos): o Edgar é conjurado da zona de comando (a eminência não
      // dispara com ele), chega com ímpeto e ataca sozinho; o gatilho de ataque põe um marcador +1/+1 em cada um dos cinco
      // vampiros, e ele causa 5 com iniciativa (40 → 35). Turno 3 (sete terrenos): Captivating Vampire e Stromkirk Captain,
      // cada um com a sua ficha (7 e 9 vampiros); Edgar, Blood Artist, Nighthawk e as duas primeiras fichas atacam, outro
      // marcador em todos os nove, e 8 + 4 + 6 + 5 + 5 = 28 com iniciativa, sem bloqueio (35 → 7).
      const EMINENCE_TEXT = 'Eminence — Whenever you cast another Vampire spell, if Edgar is in the command zone or on the battlefield, create a 1/1 black Vampire creature token.';
      const ATTACK_TEXT = 'Whenever Edgar attacks, put a +1/+1 counter on each Vampire you control.';
      const edgarCard = () => creatureCard('Edgar Markov', 4, 4, '{3}{R}{W}{B}', 'Legendary Creature — Vampire Knight', ['FIRST_STRIKE', 'HASTE'], { commander: true });
      const bloodArtist = () => creatureCard('Blood Artist', 0, 1, '{1}{B}', 'Creature — Vampire');
      const nighthawk = () => creatureCard('Vampire Nighthawk', 2, 3, '{1}{B}{B}', 'Creature — Vampire Shaman', ['FLYING', 'DEATHTOUCH', 'LIFELINK']);
      const captivating = () => creatureCard('Captivating Vampire', 2, 2, '{1}{B}{B}', 'Creature — Vampire');
      const stromkirk = () => creatureCard('Stromkirk Captain', 2, 2, '{1}{B}{R}', 'Creature — Vampire Soldier', ['FIRST_STRIKE']);
      const opponents = () => (lab.state().players ?? [opp()]).filter((p: any) => p.id !== ME); // sem a lista (mesa de 2 do teste): só o oponente
      const vampires = () => me().battlefield.filter((x: any) => x.creature && /Vampire/.test(x.typeLine ?? ''));
      /** Joga o terreno da frente da mão (a Montanha no turno 2, o Pântano no turno 3). */
      const landDrop = () => { lab.run({ cmd: 'hand', kind: 'land' }); };
      /** Os senhores e o que dão aos outros vampiros, além do +1/+1. */
      const LORDS: Record<string, string[]> = { 'Captivating Vampire': [], 'Stromkirk Captain': ['FIRST_STRIKE'] };
      const grant = (c: any, keywords: string[]) => { c.power++; c.toughness++; c.keywords = [...new Set([...(c.keywords ?? []), ...keywords])]; };
      /** O vampiro `c`, que está entrando, com o bônus de cada senhor já em campo: os números da mesa vêm prontos. */
      const withLords = (c: any) => { for (const l of me().battlefield) if (l !== c && LORDS[l.name]) grant(c, LORDS[l.name]!); return c; };
      /**
       * Paga `cost` virando, um depois do outro, um terreno desvirado com cada nome (as cores certas do custo), com a mana
       * voando como no `pay`.
       */
      function payWith(names: string[], cost: string, wait: number, gap = 380): Step[] {
        const input = (paying: boolean) => { const s = lab.state(); s.input = { ...s.input, paying, message: paying ? `Pague ${cost}` : 'Laboratório de efeitos: use o painel.' }; };
        const tap = (name: string) => {
          const x = me().battlefield.find((y: any) => y.land && !y.tapped && y.name === name) ?? me().battlefield.find((y: any) => y.land && !y.tapped);
          if (x) x.tapped = true;
        };
        return [...names.map((name, i): Step => [i ? gap : wait, () => { if (!i) input(true); tap(name); }]), [450, () => { input(false); }]];
      }
      /**
       * Um vampiro da mão: paga, vai à pilha e a eminência do Edgar (`edgar`, na zona de comando ou no campo) dispara em
       * cima dele; a ficha resolve primeiro e, depois, o vampiro entra (se for senhor, os outros vampiros ganham o bônus).
       */
      function vampireSpell(make: () => any, key: string, lands: string[], cost: string, wait: number, edgar: () => any): Step[] {
        const [castStep, [, arrive]] = castCreature(make, key) as [Step, Step];
        return [
          ...payWith(lands, cost, wait),
          castStep,
          ...after(650, ability(edgar, EMINENCE_TEXT, () => tokens(1, () => withLords(vampireToken()), 'Edgar Markov'), 900)),
          [900, () => {
            withLords(held()[key]); // ainda na pilha: entra já com os números dos senhores em campo
            arrive();
            const c = held()[key];
            if (LORDS[c.name]) for (const v of vampires()) if (v !== c) grant(v, LORDS[c.name]!);
          }],
        ];
      }
      return {
        note: 'Tutorial do Edgar Markov (mesa de 4): turno 1, Blood Artist e Vampire Nighthawk com a eminência disparando da zona de comando (4 vampiros); turno 2, o Edgar é conjurado, ataca sozinho com ímpeto, marcador +1/+1 em cada vampiro e 5 de dano com iniciativa (40 → 35); turno 3, Captivating Vampire e Stromkirk Captain com as suas fichas (9 vampiros) e o ataque com outro marcador em todos: 28 de dano (35 → 7).',
        steps: [
          [0, () => {
            stageFor('edgarTutorial', [() => basic('Plains'), () => basic('Swamp'), () => basic('Plains'), () => basic('Swamp'), () => basic('Swamp')],
              [() => basic('Plains'), () => basic('Island'), () => basic('Island'), 'artifact'], [40, 40]);
            for (const p of opponents()) p.life = 40;
            toCommandZone(edgarCard(), 0);
            held().edgar = me().commandZone[0];
          }],
          // ---- turno 1: Blood Artist e Vampire Nighthawk, cada um com a ficha da eminência (0 → 2 → 4)
          ...vampireSpell(bloodArtist, 'artist', ['Swamp', 'Plains'], '{1}{B}', 1000, () => held().edgar),
          ...vampireSpell(nighthawk, 'hawk', ['Swamp', 'Swamp', 'Plains'], '{1}{B}{B}', 1000, () => held().edgar),
          // ---- turno 2: Montanha, Edgar da zona de comando ({3}{R}{W}{B}), ataca sozinho, +1/+1 em cada vampiro (5), 5 de dano
          [1300, () => { nextTurn(); }], [500, main],
          [500, landDrop],
          ...payWith(['Mountain', 'Plains', 'Swamp', 'Swamp', 'Swamp', 'Plains'], '{3}{R}{W}{B}', 600, 300),
          ...castCommander(1300, true),
          [1000, () => { attack([held().cmd]); }],
          ...after(500, ability(() => held().cmd, ATTACK_TEXT, () => addCounter(vampires(), 'P1P1'), 1000)),
          [1100, () => { strike([held().cmd], 'first-strike'); }],
          [1100, endCombat],
          // ---- turno 3: Pântano, Captivating Vampire e Stromkirk Captain com as fichas (7, 9), ataque com cinco: 28 de dano
          [1300, () => { nextTurn(); }], [500, main],
          [500, landDrop],
          ...vampireSpell(captivating, 'captivating', ['Swamp', 'Swamp', 'Plains'], '{1}{B}{B}', 700, () => held().cmd),
          ...vampireSpell(stromkirk, 'stromkirk', ['Swamp', 'Mountain', 'Plains'], '{1}{B}{R}', 1000, () => held().cmd),
          // Atacam o Edgar e os que estavam desde o turno 1; os que entraram agora estão com enjoo de invocação.
          [1100, () => { held().attackers = vampires().filter((x: any) => !x.sick); attack(held().attackers); }],
          ...after(500, ability(() => held().cmd, ATTACK_TEXT, () => addCounter(vampires(), 'P1P1'), 1000)),
          [1100, () => { strike(held().attackers, 'first-strike'); }],
          [1000, endCombat],
        ],
      };
    })(),
    // ---- tutorial da Y'shtola (yshtolaTutorial, yshtolaCaution)
    ...((): Record<string, CommanderPlay> => {
      // Uma partida só, mesa de 4 (?jogadores=4), deck Herdeiros e Feitiçaria. A Y'shtola começa na zona de comando e os
      // três oponentes com 40. Turno 1 (cinco terrenos): a Y'shtola é conjurada ({1}{W}{U}{B}) e chega ao campo. Turno 2
      // (seis terrenos): Propaganda ({2}{U}); o gatilho ao conjurar sobe em cima dela e resolve primeiro (−2 em cada
      // oponente, 38, e +2 para você, 42); com a Propaganda ainda na pilha, o oponente responde com Counterspell e ela é
      // anulada. Depois Vindicate ({1}{W}{B}) na criatura do oponente: o gatilho de novo (36, 44). Na etapa final, cada
      // oponente perdeu 4 no turno: o gatilho de compra põe um card na sua mão. Turno 3 (sete terrenos): Exsanguinate com
      // X = 5 ({5}{B}{B}, valor de mana 7 na pilha): o gatilho (34, 46) e o Exsanguinate (−5 em cada um, 29, e +15, 61);
      // na etapa final, a compra de novo.
      const CAST_TEXT = "Whenever you cast a noncreature spell with mana value 3 or greater, Y'shtola deals 2 damage to each opponent and you gain 2 life.";
      const DRAW_TEXT = 'At the beginning of each end step, if a player lost 4 or more life this turn, you draw a card.';
      const yshtolaCard = () => creatureCard("Y'shtola, Night's Blessed", 2, 4, '{1}{W}{U}{B}', 'Legendary Creature — Cat Warlock', ['VIGILANCE'],
        { commander: true, text: `Vigilance\n${DRAW_TEXT}\n${CAST_TEXT}` });
      const opponents = () => (lab.state().players ?? [opp()]).filter((p: any) => p.id !== ME); // sem a lista (mesa de 2 do teste): só o oponente
      const landDrop = () => { lab.run({ cmd: 'hand', kind: 'land' }); };
      const toHand = (c: any) => { me().hand.push(c); me().handCount = me().hand.length; };
      const libCard = (name: string, typeLine: string, manaCost: string) => ({ id: lab.newId(), controller: ME, ...lab.card(name, { typeLine, manaCost }) });
      /** Paga `cost` virando, um depois do outro, um terreno desvirado com cada nome (as cores do custo), com a mana voando. */
      function payWith(names: string[], cost: string, wait: number, gap = 350): Step[] {
        const input = (paying: boolean) => { const s = lab.state(); s.input = { ...s.input, paying, message: paying ? `Pague ${cost}` : 'Laboratório de efeitos: use o painel.' }; };
        const tap = (name: string) => {
          const x = me().battlefield.find((y: any) => y.land && !y.tapped && y.name === name) ?? me().battlefield.find((y: any) => y.land && !y.tapped);
          if (x) x.tapped = true;
        };
        return [...names.map((name, i): Step => [i ? gap : wait, () => { if (!i) input(true); tap(name); }]), [450, () => { input(false); }]];
      }
      /** Uma mágica que não é criatura, da mão para a pilha (com o alvo e o X, se houver), guardada em `key`. */
      function castSpell(key: string, name: string, typeLine: string, manaCost: string, text: string, targets?: () => { cards: number[]; players: number[] }, x?: number): Step {
        return [0, () => {
          fromHand(name);
          const c = spellCard(name, typeLine, manaCost, text), t = targets?.(), id = lab.newId();
          held()[key] = c; held()[`${key}Stack`] = id;
          lab.state().stack.unshift({ id, text, kind: 'spell', source: structuredClone(c), controller: ME, ...(t ? { targets: t } : {}), ...(x !== undefined ? { cast: { x } } : {}) });
          lab.emit('spell-cast', { card: structuredClone(c), sourceId: c.id, actor: ME, from: 'Hand', to: 'Stack', stackId: id, ...(t ? { targets: t } : {}), ...(x !== undefined ? { x } : {}) });
        }];
      }
      /**
       * Gatilho da Y'shtola: entra no topo da pilha (o primeiro item é o topo, o que resolve primeiro) e, `resolveIn` ms
       * depois, resolve e roda `then`.
       */
      function trigger(wait: number, text: string, then: () => void, resolveIn = 1000): Step[] {
        return [
          [wait, () => {
            const c = held().cmd, id = lab.newId(); held().triggerStack = id;
            lab.state().stack.unshift({ id, text, kind: 'trigger', source: structuredClone(c), controller: ME });
            lab.emit('ability-activated', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, text, stackId: id, to: 'Stack' });
          }],
          [resolveIn, () => {
            const s = lab.state(), c = held().cmd, id = held().triggerStack; s.stack = s.stack.filter((x: any) => x.id !== id);
            then();
            lab.emit('resolved', { card: structuredClone(c), sourceId: c.id, actor: ME, trigger: true, stackId: id, from: 'Stack', to: 'Battlefield' });
          }],
        ];
      }
      /**
       * O gatilho ao conjurar: sobe em cima da mágica e, ao resolver, 2 de dano em cada oponente e você ganha 2. Um
       * oponente de cada vez, com a vida caindo em cada um: danos seguidos da mesma fonte saem juntos na mesa, mas com o
       * selo "Dividido", e aqui o dano não é dividido.
       */
      const castTrigger = (wait: number): Step[] => trigger(wait, CAST_TEXT, () => {
        const y = held().cmd;
        for (const p of opponents()) { lab.damage(y, { player: p.id }, 2); lab.settle(); }
        lab.lifeChange(ME, 2);
      });
      /** A etapa final: alguém perdeu 4 ou mais no turno, e o gatilho de compra da Y'shtola põe `card` na sua mão. */
      const endStepDraw = (wait: number, card: () => any): Step[] => [
        [wait, () => { lab.state().phase = 'END_OF_TURN'; }],
        ...trigger(600, DRAW_TEXT, () => { me().library--; toHand(card()); lab.emit('draw', { actor: ME }); }),
      ];
      /** O começo da partida: cinco terrenos, a Y'shtola na zona de comando, os três oponentes com 40 e a mão do deck. */
      function setup() {
        stageFor('yshtola', [() => basic('Plains'), () => basic('Island'), () => basic('Swamp'), () => basic('Swamp'), () => basic('Plains')],
          [() => basic('Island'), () => basic('Island'), () => basic('Island'), 'big'], [40, 40]);
        for (const p of opponents()) p.life = 40;
        me().library = 92;
        toCommandZone(yshtolaCard(), 0);
        lab.state().turn = 1; // o seu turno 1, 2 e 3 no marcador, como no roteiro (e igual a cada vez que a jogada roda)
      }
      /**
       * 4,5 s depois do último passo (a cauda da gravação é de 4 s, `--tail 4000`), a mesa volta ao começo: o ensaio do
       * gravador acaba na mesa do começo, e o clipe não abre com o fim da partida anterior. Só na página e se nenhuma outra
       * jogada começou no meio.
       */
      const backToStart = (reset: () => void): Step => [0, () => {
        const run = held();
        if (globalThis.document) window.setTimeout(() => { if (held() === run) { reset(); lab.flush(); } }, 4500);
      }];
      return {
        yshtolaTutorial: {
          note: "Tutorial da Y'shtola (mesa de 4): turno 1, a Y'shtola conjurada da zona de comando; turno 2, Propaganda com o gatilho ao conjurar em cima (−2 em cada oponente, +2 para você) e o Counterspell do oponente anulando a Propaganda, Vindicate com o gatilho de novo (36) e, na etapa final, o gatilho de compra; turno 3, Exsanguinate com X = 5: o gatilho (34) e −5 em cada oponente (29), você com 61, e a compra de novo. 4,5 s depois, a mesa volta ao começo.",
          steps: [
            [0, setup],
            // ---- turno 1: a Y'shtola da zona de comando ({1}{W}{U}{B})
            ...payWith(['Plains', 'Island', 'Swamp', 'Swamp'], '{1}{W}{U}{B}', 800, 300),
            ...castCommander(1300),
            // ---- turno 2: Ilha, Propaganda (gatilho: 38), Counterspell do oponente, Vindicate (gatilho: 36), compra na etapa final
            [1200, () => { nextTurn(); }], [400, main],
            [400, landDrop],
            ...payWith(['Island', 'Island', 'Plains'], '{2}{U}', 500, 300),
            castSpell('propaganda', 'Propaganda', 'Enchantment', '{2}{U}', "Creatures can't attack you unless their controller pays {2} for each creature they control that's attacking you."),
            ...castTrigger(650),
            // O gatilho já resolveu e a Propaganda continua na pilha: o oponente responde com Counterspell nela.
            [3300, () => {
              for (const x of opp().battlefield.filter((y: any) => y.name === 'Island').slice(0, 2)) x.tapped = true;
              const c = spellCard('Counterspell', 'Instant', '{U}{U}', 'Counter target spell.', OPP), id = lab.newId(), targets = { cards: [held().propaganda.id], players: [] };
              held().counter = c; held().counterStack = id;
              lab.state().stack.unshift({ id, text: c.text, kind: 'spell', source: structuredClone(c), controller: OPP, targets });
              lab.emit('spell-cast', { card: structuredClone(c), sourceId: c.id, actor: OPP, from: 'Hand', to: 'Stack', stackId: id, targets });
            }],
            [1400, () => {
              const p = held().propaganda, s = lab.state();
              resolve(held().counter, held().counterStack);
              s.stack = s.stack.filter((x: any) => x.id !== held().propagandaStack);
              me().graveyard.push(p);
              lab.emit('countered', { card: structuredClone(p), sourceId: p.id, actor: ME, stackId: held().propagandaStack, from: 'Stack', to: 'Graveyard' });
            }],
            ...payWith(['Plains', 'Swamp', 'Swamp'], '{1}{W}{B}', 900, 300),
            castSpell('vindicate', 'Vindicate', 'Sorcery', '{1}{W}{B}', 'Destroy target permanent.', () => {
              held().victim = opp().battlefield.find((x: any) => x.creature);
              return { cards: held().victim ? [held().victim.id] : [], players: [] };
            }),
            ...castTrigger(650),
            [3300, () => {
              const s = lab.state(); s.stack = s.stack.filter((x: any) => x.id !== held().vindicateStack);
              if (held().victim) lab.leave(held().victim, 'Graveyard', 'destroyed', { stackId: held().vindicateStack, sourceName: 'Vindicate' });
              resolve(held().vindicate, held().vindicateStack);
            }],
            ...endStepDraw(1000, () => libCard('Dig Through Time', 'Instant', '{6}{U}{U}')),
            // ---- turno 3: Pântano, Exsanguinate com X = 5 (valor de mana 7): gatilho (34) e −5 em cada oponente (29), +15 (61)
            // Os turnos dos oponentes passaram no meio: as Ilhas do Counterspell estão desviradas de novo.
            [1300, () => { for (const x of opp().battlefield) x.tapped = false; nextTurn(); }], [400, main],
            [400, landDrop],
            ...payWith(['Swamp', 'Swamp', 'Swamp', 'Plains', 'Island', 'Plains', 'Island'], '{5}{B}{B}', 500, 250),
            castSpell('exsanguinate', 'Exsanguinate', 'Sorcery', '{X}{B}{B}', 'Each opponent loses X life. You gain life equal to the life lost this way.', undefined, 5),
            ...castTrigger(900),
            [3400, () => {
              const c = held().exsanguinate, id = held().exsanguinateStack, s = lab.state();
              s.stack = s.stack.filter((x: any) => x.id !== id);
              // A vida dos três cai de uma vez (o quadro de cada evento já mostra os três), e você ganha o que eles perderam.
              const losers = opponents();
              for (const p of losers) p.life -= 5;
              for (const p of losers) lab.emit('life-changed', { actor: p.id, delta: -5, loss: true, card: structuredClone(c), sourceId: c.id });
              me().life += 5 * losers.length;
              lab.emit('life-changed', { actor: ME, delta: 5 * losers.length, card: structuredClone(c), sourceId: c.id });
              me().graveyard.push(c);
              lab.emit('resolved', { card: structuredClone(c), sourceId: c.id, actor: ME, stackId: id, from: 'Stack', to: 'Graveyard' });
            }],
            ...endStepDraw(3000, () => libCard('Lingering Souls', 'Sorcery', '{2}{W}')),
            backToStart(setup),
          ],
        },
        yshtolaCaution: (() => {
          const signet = () => ({ id: lab.newId(), controller: ME, ...lab.card('Arcane Signet', { typeLine: 'Artifact', manaCost: '{2}', artifact: true, text: "{T}: Add one mana of any color in your commander's color identity." }) });
          const archmage = () => creatureCard('Archmage Emeritus', 2, 2, '{2}{U}{U}', 'Creature — Human Wizard', [], { text: 'Magecraft — Whenever you cast or copy an instant or sorcery spell, draw a card.' });
          function setupCaution() {
            stageFor('yshtolaCaution', [() => basic('Plains'), () => basic('Island'), () => basic('Swamp'), () => basic('Island'), () => basic('Swamp'), () => basic('Island')],
              [() => basic('Island'), () => basic('Island'), 'big'], [40, 40]);
            for (const p of opponents()) p.life = 40;
            me().library = 92;
            held().cmd = onField(yshtolaCard());
            lab.state().turn = 2;
          }
          return {
            note: "Cuidado (tutorial da Y'shtola, mesa de 4): com a Y'shtola em campo, o Arcane Signet (valor de mana 2) e o Archmage Emeritus (criatura, valor de mana 4) são conjurados e nada acontece: sem gatilho, a vida dos oponentes fica em 40. 4,5 s depois, a mesa volta ao começo.",
            steps: [
              [0, setupCaution],
              [600, () => { tapLands(2); }],
              ...after(150, castCreature(signet, 'signet', 'Hand', 900)),
              [800, () => { tapLands(4); }],
              ...after(150, castCreature(archmage, 'archmage', 'Hand', 1000)),
              backToStart(setupCaution),
            ],
          };
        })(),
      };
    })(),
  };
}
