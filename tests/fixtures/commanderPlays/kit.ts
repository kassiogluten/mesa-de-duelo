// O que as jogadas de comandantes têm em comum: os tipos, as cartas da mão e os passos de mesa que mais de um comandante usa
// (conjurar o comandante, uma criatura, um gatilho, fichas, combate...). `createCommanderKit` monta tudo uma vez a partir do
// `PlayKit` (o que effectsLabPlays.ts empresta) e cada comandante (krenko.ts, edgar.ts...) recebe o resultado, o `CommanderKit`.
// O que só um comandante usa fica no arquivo dele.
import type { LabApi } from '../effectsLabPlays';

export type Side = 'me' | 'opp';
export type Step = [number, () => void];
export interface CommanderPlay { note: string; steps: Step[] }
export type PlayButton = [key: string, label: string];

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

// ---------------------------------------------------------------- mão
// A sua mão em cada jogada só tem cartas do deck pronto do comandante (e assim fica na identidade de cor dele), para não
// aparecer carta de outra cor se a mão entrar no vídeo.
export type HandCard = [name: string, typeLine: string, manaCost: string, stats?: [number, number]];
/** Um terreno da mão (básico ou não). */
export const land = (name: string): HandCard => [name, name.match(/^(Mountain|Forest|Island|Swamp|Plains)$/) ? `Basic Land — ${name}` : 'Land', ''];

export type CommanderKit = ReturnType<typeof createCommanderKit>;

export function createCommanderKit(kit: PlayKit) {
  const { lab, stage, put, basic, cast, resolve, attack, endCombat, pay, spellCard } = kit;
  const { ME, OPP } = lab;
  const me = () => lab.player(ME), opp = () => lab.player(OPP);
  const held = () => kit.held();
  const lands = (name: string, n: number) => Array.from({ length: n }, () => () => basic(name));
  const tapLands = (n: number) => { for (const x of me().battlefield.filter((y: any) => y.land && !y.tapped).slice(0, n)) x.tapped = true; };
  /** Os oponentes (os três da mesa de 4; sem a lista, na mesa de 2 do teste, só o oponente). */
  const opponents = () => (lab.state().players ?? [opp()]).filter((p: any) => p.id !== ME);

  // ---------------------------------------------------------------- cartas
  const creatureCard = (name: string, power: number, toughness: number, manaCost: string, typeLine: string, keywords: string[] = [], extra: Record<string, unknown> = {}) =>
    ({ id: lab.newId(), controller: ME, ...lab.creature(name, power, toughness, manaCost, keywords), typeLine, ...extra });

  // ---------------------------------------------------------------- mão
  function setHand(hand: HandCard[]) {
    me().hand = hand.map(([name, typeLine, manaCost, stats]) => ({
      id: lab.newId(), controller: ME,
      ...(stats ? lab.creature(name, stats[0], stats[1], manaCost) : lab.card(name, { manaCost, land: /Land/.test(typeLine) })),
      typeLine,
    }));
    me().handCount = me().hand.length;
  }
  /** Monta a mesa da jogada e põe na sua mão cartas do deck do comandante (`hand`). */
  function stageFor(hand: HandCard[], mine: (string | (() => any))[], theirs: (string | (() => any))[], life?: [number, number]) {
    stage(mine, theirs, life);
    setHand(hand);
  }
  /** Tira da mão a carta com esse nome, se estiver lá (a mágica conjurada sai da mão). */
  function fromHand(name: string) {
    const c = me().hand.find((x: any) => x.name === name);
    if (c) { me().hand = me().hand.filter((x: any) => x !== c); me().handCount = me().hand.length; }
  }
  /** Uma carta que chega na sua mão (compra, revelação, volta do campo). */
  const toHand = (c: any) => { me().hand.push(c); me().handCount = me().hand.length; };
  /** Joga o terreno da frente da mão (o terreno do turno). */
  const landDrop = () => { lab.run({ cmd: 'hand', kind: 'land' }); };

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

  return {
    // o que vem do PlayKit
    lab, ME, OPP, held, stage, put, basic, cast, resolve, attack, endCombat, pay, spellCard,
    // jogadores e terrenos
    me, opp, opponents, lands, tapLands,
    // cartas e mão
    creatureCard, stageFor, fromHand, toHand, landDrop,
    // comandante, pilha e turno
    toCommandZone, onField, after, payWith, castCommander, castCreature, ability, tokens, nextTurn, main, addCounter, strike,
  };
}

// ---------------------------------------------------------------- botões
/**
 * Os botões de um comandante, por seção do painel. As seções aparecem nessa ordem (`plan`, `moments`, `tutorial`) e, dentro
 * de cada uma, os comandantes na ordem da lista do index.ts. Comandante novo: os botões vão em `tutorial`.
 */
export interface CommanderButtons {
  /** O plano de jogo de cada comandante de deck pronto, numa jogada só (a primeira leva). */
  plan?: PlayButton[];
  /** Lances soltos de um comandante (o tutorial v1 do Krenko). */
  moments?: PlayButton[];
  /** Os tutoriais na mesa de 4, um vídeo por comandante. */
  tutorial?: PlayButton[];
}
