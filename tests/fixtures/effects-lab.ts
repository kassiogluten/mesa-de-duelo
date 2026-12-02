import '../../src/style.css';
import { createForgeTableView } from '../../src/ui/forgeTable';
import { effectsLevel, effectsTier, gpuClock, gpuProbe, TIER1_CUTS } from '../../src/ui/gpu/gpuSupport';
import { latestGpuPort } from '../../src/ui/gpu/gpuPort';
import { center } from '../../src/ui/motionKit';
import { createLabPlays, playButtons } from './effectsLabPlays';
import { markNewButtons, NEW_BUTTON_CSS } from './effectsLabNew';
import { extraOpponents } from './labSeats';
import { tokenImage } from './tokenArt';

/*
 * Laboratório de efeitos (item 18 do roadmap): a mesa de verdade, sem a ponte, para montar o campo e disparar os
 * efeitos de dano (item 15), de movimento (item 16), os efeitos contínuos das permanentes (item 17), o mill (item 24),
 * a mão revelada do oponente (item 41, Telepathy e afins), várias fichas de uma vez (item 43) e os movimentos da 0.117.0
 * (bloqueio, luta, vidência, moeda, dado, embaralhar, equipar, controle, transformar, marcadores, busca, reanimar, conjurar
 * de outro monte, comandante, pagar, mão inicial, revelar e fim da partida), e os efeitos da camada GPU (item 125) um a
 * um, com a troca entre GPU e CSS e a câmera lenta só da camada.
 * Abra /tests/fixtures/effects-lab.html no `npm run dev` (ou /efeitos, o endereço aberto a todos, no menu ⋯). A página mostra o painel e a mesa num quadro do tamanho
 * escolhido (?mesa abre só a mesa, que recebe os comandos do painel). Os eventos têm o mesmo formato que a ponte manda.
 */

type Side = 'me' | 'opp';
type Ref = { card: number } | { player: number } | { spell: true };
interface Command { cmd: string; [key: string]: any }

const ME = 10, OPP = 23;
const KEYWORDS: [string, string][] = [
  ['HEXPROOF', 'Resistência à magia'], ['WARD', 'Proteção contra alvos'], ['SHROUD', 'Manto'], ['INDESTRUCTIBLE', 'Indestrutível'],
  ['PROTECTION', 'Proteção'], ['FLYING', 'Voar'], ['DEATHTOUCH', 'Toque mortífero'], ['LIFELINK', 'Vínculo com a vida'],
  ['FIRST_STRIKE', 'Iniciativa'], ['DOUBLE_STRIKE', 'Golpe duplo'], ['VIGILANCE', 'Vigilância'], ['HASTE', 'Ímpeto'],
  ['DEFENDER', 'Defensor'], ['MENACE', 'Ameaçar'], ['TRAMPLE', 'Atropelar'], ['INFECT', 'Infectar'], ['WITHER', 'Murchar'], ['REACH', 'Alcance'],
  ['INTIMIDATE', 'Intimidar'], ['FEAR', 'Medo'], ['SHADOW', 'Sombra'], ['SKULK', 'Sorrateiro'], ['HORSEMANSHIP', 'Equitação'], ['LANDWALK', 'Travessia'],
];
const STATES: [string, string][] = [
  ['tapped', 'Virada'], ['sick', 'Enjoo de invocação'], ['token', 'Ficha'], ['faceDown', 'Virada para baixo'], ['phasedOut', 'Fora de fase'],
  ['cantAttack', 'Não pode atacar'], ['cantBlock', 'Não pode bloquear'], ['unblockable', 'Não pode ser bloqueada'], ['blockLimited', 'Bloqueio limitado'], ['targeted', 'Alvo de algo na pilha'], ['preventDamage', 'Escudo (prevenir 3)'],
  ['P1P1', 'Marcador +1/+1'], ['M1M1', 'Marcador −1/−1'], ['copyOf', 'Cópia'], ['commander', 'Comandante (selo no dano)'],
];
const TEMPLATES: Record<string, [string, () => Record<string, unknown>]> = {
  small: ['Criatura pequena (Grizzly Bears)', () => creature('Grizzly Bears', 2, 2, '{1}{G}')],
  big: ['Criatura grande (Colossal Dreadmaw)', () => creature('Colossal Dreadmaw', 6, 6, '{4}{G}{G}', ['TRAMPLE'])],
  tapped: ['Criatura virada (Hill Giant)', () => ({ ...creature('Hill Giant', 3, 3, '{3}{R}'), tapped: true })],
  hawk: ['Toque mortífero + vínculo (Vampire Nighthawk)', () => creature('Vampire Nighthawk', 2, 3, '{1}{B}{B}', ['FLYING', 'DEATHTOUCH', 'LIFELINK'])],
  blade: ['Golpe duplo (Boros Swiftblade)', () => creature('Boros Swiftblade', 1, 2, '{R}{W}', ['DOUBLE_STRIKE'])],
  knight: ['Iniciativa + proteção (White Knight)', () => ({ ...creature('White Knight', 2, 2, '{W}{W}', ['FIRST_STRIKE', 'PROTECTION']), protection: ['black'] })],
  agent: ['Infectar (Blighted Agent)', () => creature('Blighted Agent', 1, 1, '{1}{U}', ['INFECT'])],
  ramgang: ['Murchar (Boggart Ram-Gang)', () => creature('Boggart Ram-Gang', 3, 3, '{R/G}{R/G}{R/G}', ['HASTE', 'WITHER'])],
  spawn: ['Ward {2} (Aboleth Spawn)', () => ({ ...creature('Aboleth Spawn', 2, 3, '{2}{U}', ['WARD']), ward: '{2}' })],
  myr: ['Indestrutível (Darksteel Myr)', () => ({ ...creature('Darksteel Myr', 0, 1, '{3}', ['INDESTRUCTIBLE']), typeLine: 'Artifact Creature — Myr' })],
  token: ['Ficha (Goblin)', () => ({ ...creature('Goblin', 1, 1, ''), token: true, typeLine: 'Token Creature — Goblin', ...tokenImage('Goblin') })],
  walker: ['Planeswalker (Jace Beleren)', () => card('Jace Beleren', { planeswalker: true, typeLine: 'Legendary Planeswalker — Jace', manaCost: '{1}{U}{U}', counters: { LOYALTY: 3 } })],
  artifact: ['Artefato (Sol Ring)', () => card('Sol Ring', { typeLine: 'Artifact', manaCost: '{1}' })],
  enchantment: ['Encantamento (Oblivion Ring)', () => card('Oblivion Ring', { typeLine: 'Enchantment', manaCost: '{2}{W}' })],
  aura: ['Aura presa à selecionada (Pacifism)', () => card('Pacifism', { typeLine: 'Enchantment — Aura', manaCost: '{1}{W}' })],
  equipment: ['Equipamento preso à selecionada (Bonesplitter)', () => card('Bonesplitter', { typeLine: 'Artifact — Equipment', manaCost: '{1}' })],
  klass: ['Classe com nível (Druid Class)', () => card('Druid Class', { typeLine: 'Enchantment — Class', manaCost: '{1}{G}', classLevel: 2, classMaxLevel: 3 })],
  land: ['Terreno (Forest)', () => card('Forest', { land: true, typeLine: 'Basic Land — Forest' })],
  facedown: ['Virada para baixo (metamorfose)', () => ({ faceDown: true })],
};
/** Cartas que caem no cemitério ao moer, em rodízio. */
const MILL_POOL: [string, Record<string, unknown>][] = [
  ['Forest', { land: true, typeLine: 'Basic Land — Forest' }], ['Llanowar Elves', { creature: true, typeLine: 'Creature — Elf Druid', manaCost: '{G}' }],
  ['Lightning Bolt', { typeLine: 'Instant', manaCost: '{R}' }], ['Counterspell', { typeLine: 'Instant', manaCost: '{U}{U}' }],
  ['Island', { land: true, typeLine: 'Basic Land — Island' }], ['Giant Growth', { typeLine: 'Instant', manaCost: '{G}' }],
  ['Serra Angel', { creature: true, typeLine: 'Creature — Angel', manaCost: '{3}{W}{W}' }],
];
/** A mão para jogar: terrenos e criaturas, em rodízio. */
const HAND_POOL: [string, Record<string, unknown>][] = [
  ['Forest', { land: true, typeLine: 'Basic Land — Forest' }],
  ['Grizzly Bears', { creature: true, power: 2, toughness: 2, basePower: 2, baseToughness: 2, damage: 0, typeLine: 'Creature — Bear', manaCost: '{1}{G}' }],
  ['Island', { land: true, typeLine: 'Basic Land — Island' }],
  ['Serra Angel', { creature: true, power: 4, toughness: 4, basePower: 4, baseToughness: 4, damage: 0, typeLine: 'Creature — Angel', manaCost: '{3}{W}{W}', keywords: ['FLYING', 'VIGILANCE'] }],
  ['Llanowar Elves', { creature: true, power: 1, toughness: 1, basePower: 1, baseToughness: 1, damage: 0, typeLine: 'Creature — Elf Druid', manaCost: '{G}' }],
  ['Mountain', { land: true, typeLine: 'Basic Land — Mountain' }],
];
let nextId = 1000;
const name3d = (name: string) => ({ Treasure: 'A gema do Tesouro', Clue: 'A lente da Pista', Food: 'A maçã da Comida', Blood: 'A gota do Sangue' } as Record<string, string>)[name] ?? name;
function card(name: string, extra: Record<string, unknown> = {}) { return { name, tapped: false, token: false, creature: false, ...extra }; }
function creature(name: string, power: number, toughness: number, manaCost: string, keywords: string[] = []) {
  return card(name, { creature: true, power, toughness, basePower: power, baseToughness: toughness, damage: 0, manaCost, typeLine: 'Creature', keywords });
}

// ---------------------------------------------------------------- mesa
function table() {
  const params = new URLSearchParams(location.search), slow = Number(params.get('lento')) || 1, fourSeats = params.get('jogadores') === '4';
  const realTimeout = window.setTimeout.bind(window);
  if (slow > 1) {
    // Câmera lenta: os temporizadores e as animações da mesa andam juntos, para o voo e o que vem depois dele combinarem.
    window.setTimeout = ((fn: TimerHandler, ms = 0, ...args: unknown[]) => realTimeout(fn, ms * slow, ...args)) as typeof window.setTimeout;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) { const a = animate.apply(this, args); a.playbackRate = 1 / slow; return a; };
    // A camada GPU anda no mesmo ritmo.
    gpuClock.timeScale = 1 / slow;
  }
  // A camada GPU para os testes e a medição: ?gpu=1 tenta desenhar nela mesmo com efeitos leves, ?gpu=0 fica no CSS.
  // `gpu.load()` carrega na hora (sem esperar a mesa ociosa), `gpu.stats()` conta os quadros desenhados e os efeitos vivos,
  // `gpu.play(nome, parâmetros)` desenha um efeito, `gpu.setTier(n)` põe a mesa num degrau do regulador, `gpu.timeScale(0)` congela a camada (para o print pegar o efeito no meio) e
  // `gpu.probe(true)` zera e liga a medição de área desenhada, objetos e texturas, que `gpu.probed()` devolve (scripts/medir-cada-efeito.mjs).
  (window as any).gpu = { load: () => latestGpuPort()?.loadNow(), stats: () => latestGpuPort()?.stats() ?? null, ambienceStats: () => latestGpuPort()?.ambienceStats() ?? null, ready: () => !!latestGpuPort()?.ready(), play: (name: any, params: any) => latestGpuPort()?.play(name, params) ?? false, setTier: (n: any) => latestGpuPort()?.setTier(n), timeScale: (n: number) => { gpuClock.timeScale = n; }, probe: (on: boolean) => { Object.assign(gpuProbe, { on, fill: 0, peakObjects: 0, peakTextureBytes: 0 }); }, probed: () => ({ ...gpuProbe }) };
  let reduce = false;
  const media = window.matchMedia.bind(window);
  // "Reduzir movimento" só nesta página: a mesa pergunta ao navegador a cada efeito.
  window.matchMedia = (query: string) => query.includes('prefers-reduced-motion')
    ? { matches: reduce, media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false } as MediaQueryList
    : media(query);
  const still = document.createElement('style');
  still.textContent = '*,*::before,*::after{animation-duration:0s!important;animation-iteration-count:1!important;transition:none!important}';

  let players: any[] = [];
  let state: any;
  let seq = 0;
  let batch: any[] = [];
  let commanderFlag = new Set<number>();

  function setup(full = false) {
    players = [
      { id: ME, seat: 0, name: 'Você', ai: false, life: 20, library: 40, handCount: 0, hand: [], pool: {}, graveyard: [], exile: [], battlefield: [] },
      { id: OPP, seat: 1, name: 'Oponente', ai: true, life: 20, library: 40, handCount: 4, hand: [], pool: {}, graveyard: [], exile: [], battlefield: [] },
      // ?jogadores=4: mesa de Commander, com dois oponentes a mais de campo cheio (as jogadas acontecem entre você e o primeiro).
      ...(fourSeats ? extraOpponents(() => nextId++) : []),
    ];
    state = {
      type: 'state', config: fourSeats ? { format: 'commander', matchLength: 'bo1', playerCount: 4 } : { format: 'free', matchLength: 'bo1' }, you: ME, players, turn: 6, phase: 'MAIN1', activePlayer: ME, gameOver: false,
      log: [], decks: [], stack: [], combat: [], castable: [], events: [], eventCursor: seq, matchId: 'effects-lab',
      input: { gen: 1, priority: false, message: 'Laboratório de efeitos: use o painel.', ok: { label: 'OK', enabled: false }, cancel: { label: '', enabled: false }, selectable: [], actionable: [] },
    };
    commanderFlag = new Set();
    deal();
    const start: [Side, string][] = full
      ? [...(['small', 'big', 'tapped', 'hawk', 'blade', 'knight', 'agent', 'ramgang', 'spawn', 'myr', 'token', 'token', 'walker', 'artifact', 'enchantment', 'klass', 'land', 'land', 'land', 'land'] as const).map(t => ['me', t] as [Side, string]),
         ...(['small', 'small', 'big', 'hawk', 'knight', 'spawn', 'myr', 'token', 'token', 'token', 'walker', 'artifact', 'enchantment', 'facedown', 'land', 'land', 'land', 'land'] as const).map(t => ['opp', t] as [Side, string])]
      : [['me', 'big'], ['me', 'hawk'], ['me', 'blade'], ['me', 'land'], ['me', 'land'], ['opp', 'small'], ['opp', 'knight'], ['opp', 'walker'], ['opp', 'land']];
    for (const [side, t] of start) add(side, t, false);
    if (client) client.state = state;
  }
  const player = (id: number) => players.find(p => p.id === id);
  const sideOf = (side: Side) => player(side === 'me' ? ME : OPP);
  const all = () => players.flatMap(p => p.battlefield);
  const byId = (id: number) => all().find((c: any) => c.id === id);
  function add(side: Side, template: string, selected = true, attachTo?: number) {
    const owner = sideOf(side);
    const c: any = { id: nextId++, controller: owner.id, ...TEMPLATES[template][1]() };
    if (['aura', 'equipment'].includes(template)) {
      const host = byId(attachTo ?? -1) ?? owner.battlefield.find((x: any) => x.creature);
      if (host) c.attachedTo = host.id;
    }
    owner.battlefield.push(c);
    if (selected) lastAdded = c.id;
    return c;
  }
  let lastAdded: number | undefined;
  /** A permanente conjurada por dobra, que volta para o exílio no fim do turno (seção Dobra). */
  let warped = 0;
  let turnShown = false;
  /** Enche a sua mão até 6 cartas, com terrenos e criaturas. */
  function deal() {
    const me = player(ME);
    for (let i = me.hand.length; i < 6; i++) {
      const [name, extra] = HAND_POOL[i % HAND_POOL.length];
      me.hand.push({ id: nextId++, controller: ME, ...card(name, extra) });
    }
    me.handCount = me.hand.length;
  }
  /** Tira da sua mão a primeira carta que serve (terreno ou não), como a ponte faria ao jogar. */
  function fromHand(land: boolean) {
    const me = player(ME), c = me.hand.find((x: any) => !!x.land === land);
    if (!c) return undefined;
    me.hand = me.hand.filter((x: any) => x !== c); me.handCount = me.hand.length;
    return c;
  }

  function frame() {
    return structuredClone({ turn: state.turn, phase: state.phase, activePlayer: state.activePlayer, stack: state.stack, combat: state.combat,
      players: players.map(p => ({ id: p.id, life: p.life, battlefield: p.battlefield, handCount: p.handCount, library: p.library, ...(p.commanderDamage ? { commanderDamage: p.commanderDamage } : {}) })) });
  }
  function emit(type: string, extra: Record<string, unknown>) { batch.push({ seq: ++seq, stateVersion: seq, type, ...extra, frame: frame() }); }
  function flush() {
    state.events = [...state.events, ...batch].slice(-80); state.eventCursor = seq; batch = [];
    state.input.gen++;
    // Como a ponte: um objeto novo a cada estado (a mesa guarda cálculos por estado).
    client.state = { ...state, players: players.map(p => ({ ...p })) };
    view.render(); report();
  }

  const isPlayer = (r: Ref): r is { player: number } => 'player' in r;
  const isCard = (r: Ref): r is { card: number } => 'card' in r;
  const targetsOf = (r: Ref) => ({ cards: isCard(r) ? [r.card] : [], players: isPlayer(r) ? [r.player] : [] });
  const has = (c: any, k: string) => !!c?.keywords?.includes(k);
  const bolt = () => ({ id: nextId++, name: 'Lightning Bolt', controller: ME, manaCost: '{R}', typeLine: 'Instant', text: 'Lightning Bolt deals 3 damage to any target.', tapped: false, token: false });

  /** Aplica um dano no estado e manda o evento como a ponte mandaria. */
  function damage(source: any, target: Ref, amount: number, flags: Record<string, unknown> = {}) {
    if (amount <= 0) return;
    const t = isCard(target) ? byId(target.card) : undefined;
    let prevented = 0;
    // Jogador com proteção contra tudo (The One Ring): o golpe de combate é segurado inteiro, como a ponte avisa.
    if (flags.combat && isPlayer(target) && player(target.player).protections?.some((x: any) => x.kind === 'protection' && x.from === 'everything')) {
      emit('damage', { card: structuredClone(source), sourceId: source.id, actor: source.controller, delta: -amount, targets: targetsOf(target), prevented: true, protection: true, combat: true, step: 'regular' });
      return;
    }
    const shield = t ? t.preventDamage ?? 0 : isPlayer(target) ? player(target.player).preventDamage ?? 0 : 0;
    if (shield) {
      prevented = Math.min(shield, amount); amount -= prevented;
      if (t) t.preventDamage = shield - prevented || undefined; else if (isPlayer(target)) player(target.player).preventDamage = shield - prevented || undefined;
      emit('damage', { card: structuredClone(source), sourceId: source.id, actor: source.controller, delta: -prevented, targets: targetsOf(target), prevented: true, combat: !!flags.combat });
      if (!amount) return;
    }
    const infect = has(source, 'INFECT'), wither = has(source, 'WITHER') || (infect && !!t);
    const deathtouch = has(source, 'DEATHTOUCH'), lifelink = has(source, 'LIFELINK');
    let lethal = false, aguenta = false;
    if (t?.planeswalker) { t.counters.LOYALTY = Math.max(0, t.counters.LOYALTY - amount); lethal = t.counters.LOYALTY <= 0; }
    else if (t?.creature) {
      if (wither) { t.toughness -= amount; t.power -= amount; t.counters = { ...t.counters, M1M1: (t.counters?.M1M1 ?? 0) + amount }; }
      else t.damage = (t.damage ?? 0) + amount;
      lethal = deathtouch || t.damage >= t.toughness || t.toughness <= 0;
      // Como a ponte: o golpe letal numa indestrutível vem marcado, e ela fica no campo.
      aguenta = lethal && t.toughness > 0 && has(t, 'INDESTRUCTIBLE');
    } else if (isPlayer(target)) {
      const p = player(target.player);
      if (infect) p.counters = { ...p.counters, POISON: (p.counters?.POISON ?? 0) + amount };
      else lethal = p.life - amount <= 0;
    }
    const combat = !!flags.combat;
    // Como a ponte: o golpe de comandante num jogador soma no dano daquele comandante e diz o total, já com ele.
    let crowned: Record<string, unknown> = {};
    if (flags.commander && combat && isPlayer(target) && !infect) {
      const p = player(target.player), list = p.commanderDamage ??= [];
      let row = list.find((d: any) => d.commanderId === source.id);
      if (!row) list.push(row = { commanderId: source.id, damage: 0 });
      row.damage += amount;
      crowned = { commanderId: source.id, commanderTotal: row.damage };
    }
    emit('damage', { card: structuredClone(source), sourceId: source.id, actor: source.controller, delta: -amount, targets: targetsOf(target), combat,
      ...(combat ? { step: flags.step ?? 'regular' } : {}), ...(has(source, 'DOUBLE_STRIKE') ? { doubleStrike: true } : {}), ...(deathtouch ? { deathtouch: true } : {}),
      ...(lifelink ? { lifelink: true } : {}), ...(infect && isPlayer(target) ? { infect: true } : {}), ...(wither && t ? { wither: true } : {}),
      ...(t?.planeswalker ? { loyalty: true } : {}), ...(lethal ? { lethal: true } : {}), ...(aguenta ? { indestructible: true } : {}), ...flags, ...crowned });
    if (lifelink) lifeChange(source.controller, amount);
    if (isPlayer(target) && !infect) pendingLoss.set(target.player, (pendingLoss.get(target.player) ?? 0) + amount);
    if (lethal && t && !aguenta) dying.add(t);
  }
  const pendingLoss = new Map<number, number>();
  const dying = new Set<any>();
  function lifeChange(id: number, delta: number) { player(id).life += delta; emit('life-changed', { actor: id, delta }); }
  /** Como no Forge: a vida cai de uma vez depois do dano, e as criaturas com dano letal morrem em seguida. */
  function settle() {
    for (const [id, n] of pendingLoss) lifeChange(id, -n);
    pendingLoss.clear();
    for (const c of dying) leave(c, 'Graveyard', 'destroyed');
    dying.clear();
  }
  function leave(c: any, to: string, reason?: string, extra: Record<string, unknown> = {}) {
    const owner = player(c.controller);
    if (!owner.battlefield.includes(c)) return;
    owner.battlefield = owner.battlefield.filter((x: any) => x !== c && x.attachedTo !== c.id);
    const zone = to === 'Exile' ? owner.exile : to === 'Hand' ? owner.hand : owner.graveyard;
    if (to === 'Hand') owner.handCount++;
    zone.push({ ...c, damage: 0, tapped: false });
    emit('left', { card: structuredClone(c), sourceId: c.id, actor: c.controller, from: 'Battlefield', to, ...(reason ? { reason } : {}), ...extra });
  }

  const sourceCard = (r: Ref) => isCard(r) ? byId(r.card) : undefined;
  function withSpell(fn: (spell: any) => void) {
    const spell = bolt();
    state.phase = 'MAIN1'; state.combat = [];
    state.stack = [{ id: nextId++, text: spell.text, source: spell, controller: ME }];
    fn(spell);
    state.stack = []; player(ME).graveyard.push(spell);
    settle();
    emit('resolved', { card: structuredClone(spell), sourceId: spell.id, actor: ME, from: 'Stack', to: 'Graveyard' });
  }
  /** Combate: a fonte ataca; se o alvo for uma criatura, ela bloqueia e revida. Palavras-chave da fonte valem. */
  function combat(attacker: any, target: Ref, extra: Record<string, unknown> = {}) {
    const blocker = isCard(target) ? byId(target.card) : undefined;
    const defender = blocker ? blocker.controller : isPlayer(target) ? target.player : attacker.controller === ME ? OPP : ME;
    state.phase = 'COMBAT_DAMAGE'; state.activePlayer = attacker.controller;
    state.combat = [{ attacker: attacker.id, defender: blocker && !blocker.creature ? blocker.id : defender, defenderKind: blocker && !blocker.creature ? 'card' : 'player', blockers: blocker?.creature ? [blocker.id] : [] }];
    attacker.attacking = true; if (!has(attacker, 'VIGILANCE')) attacker.tapped = true;
    if (blocker?.creature) blocker.blocking = true;
    const commander = commanderFlag.has(attacker.id) ? { commander: true } : {};
    const strike = (step: 'first-strike' | 'regular', a: any, b: any, toBlocker: boolean) => {
      const power = Math.max(0, a.power);
      if (toBlocker && b) {
        const needed = has(a, 'DEATHTOUCH') ? 1 : Math.max(0, (b.toughness ?? 0) - (b.damage ?? 0));
        const onBlocker = has(a, 'TRAMPLE') ? Math.min(power, Math.max(needed, 0)) : power;
        damage(a, { card: b.id }, onBlocker, { combat: true, step });
        if (has(a, 'TRAMPLE') && power > onBlocker) damage(a, { player: b.controller }, power - onBlocker, { combat: true, step, trample: true, ...commander });
      } else damage(a, b ? { card: b.id } : { player: defender }, power, { combat: true, step, ...(b ? {} : commander) });
    };
    const firsts = (c: any) => has(c, 'FIRST_STRIKE') || has(c, 'DOUBLE_STRIKE');
    const regulars = (c: any) => !has(c, 'FIRST_STRIKE') || has(c, 'DOUBLE_STRIKE');
    const fighting = blocker?.creature ? blocker : undefined;
    const targetCard = blocker && !blocker.creature ? blocker : undefined;
    for (const step of ['first-strike', 'regular'] as const) {
      const go = step === 'first-strike' ? firsts : regulars;
      if (go(attacker) && !dying.has(attacker)) strike(step, attacker, fighting ?? targetCard, !!fighting);
      if (fighting && go(fighting) && !dying.has(fighting)) strike(step, fighting, attacker, false);
      settle();
    }
    Object.assign(attacker, extra.restore ?? {});
    attacker.attacking = false; if (fighting) fighting.blocking = false;
    state.combat = []; state.phase = 'COMBAT_END';
  }

  const commands: Record<string, (c: Command) => string | void> = {
    add: c => { add(c.side, c.template, true, c.attachTo); return `${TEMPLATES[c.template][0]} adicionada.`; },
    remove: c => { for (const p of players) p.battlefield = p.battlefield.filter((x: any) => x.id !== c.id && x.attachedTo !== c.id); return 'Removida.'; },
    clear: () => { for (const p of players) p.battlefield = []; return 'Campo limpo.'; },
    reset: () => { setup(); return 'Mesa de volta ao começo.'; },
    full: () => { setup(true); return 'Campo cheio: confira sobreposição e desempenho.'; },
    // Um estado em todas as criaturas (as duas mesas), para medir o custo de um efeito contínuo: scripts/medir-cada-efeito.mjs.
    'state-all': c => { for (const x of all()) if (x.creature) commands.toggle({ cmd: 'toggle', id: x.id, key: c.key, value: true }); return `${c.key} em todas as criaturas.`; },
    // Mesa viva (item 125): a luz vai para o campo de quem joga, e a vida baixa pesa a vinheta.
    turn: () => {
      state.activePlayer = state.activePlayer === ME ? OPP : ME; state.turn++; state.phase = 'MAIN1';
      emit('turn', { actor: state.activePlayer, turn: state.turn });
      return `Turno ${state.activePlayer === ME ? 'seu' : 'do oponente'}: a luz da mesa desliza para o campo de quem joga.`;
    },
    'life-low': () => { player(ME).life = 3; return 'Sua vida em 3: as bordas da mesa escurecem e pulsam em vermelho.'; },
    'life-full': () => { player(ME).life = 20; return 'Sua vida em 20: a vinheta volta ao normal.'; },
    // Objetos 3D (item 140): o degrau do Efeitos automático, para ver o que cada um tira (no 1, as fichas; no 2, os outros
    // objetos voltam a ser chapados ou somem; no 3, tudo em CSS). O regulador pode mudar sozinho depois, medindo os quadros.
    tier: c => {
      latestGpuPort()?.setTier(Number(c.n) as 0 | 1 | 2 | 3);
      return ['Degrau 0: todos os objetos em 3D.', 'Degrau 1: as fichas e os marcadores de jogador ficam sem o objeto (o veneno perto de matar continua); o resto continua em 3D.', 'Degrau 2: moeda e dados chapados; dia e noite, coroa, emblema, brasão e o frasco do veneno não aparecem, e a carta que muda de face gira no lugar.', 'Degrau 3: os efeitos em CSS.'][Number(c.n)] + (new URLSearchParams(location.search).has('gpu') ? ' (Com a versão GPU ou CSS escolhida à mão, o regulador fica desligado e o degrau volta a 0: recarregue sem ela.)' : '');
    },
    // Objetos 3D (item 140): a coroa do Monarca e a Dianteira passam de você para o oponente e de volta (na primeira vez, chegam de ninguém).
    holder: c => {
      const kind = c.kind === 'initiative' ? 'initiative' : 'monarch', name = kind === 'monarch' ? 'A coroa do Monarca' : 'A Dianteira';
      const now = players.find((p: any) => p[kind]), next = now?.id === ME ? OPP : ME;
      for (const p of players) (p as any)[kind] = p.id === next;
      return `${name} ${now ? 'passa' : 'chega'} para ${next === ME ? 'você' : 'o oponente'}: o medalhão ${now ? 'sai do retrato de quem tinha, ' : ''}vira no ar e pousa no selo.`;
    },
    // Objetos 3D (item 140): o disco de sol e lua vira no meio da mesa e voa até o ícone da trilha.
    'day-night': () => {
      if (!state.dayTime) { state.dayTime = 'day'; return 'Agora é dia: o sol aparece na trilha (sem virar). Toque de novo para virar noite.'; }
      state.dayTime = state.dayTime === 'day' ? 'night' : 'day';
      return state.dayTime === 'day' ? 'Virou dia: o disco mostra a lua, vira para o sol e voa até a trilha.' : 'Virou noite: o disco mostra o sol, vira para a lua e voa até a trilha.';
    },
    // A sua decisão esperando a fila (item 131): o oponente conjura um Bolt em você e, no mesmo estado, você ganha a
    // prioridade; o botão diz "Mostrando a jogada de Oponente…" até o passo acabar, e só então vira OK.
    hold: () => {
      const spell = { ...bolt(), controller: OPP }, stackId = nextId++, targets = { players: [ME], cards: [] };
      state.stack = [{ id: stackId, text: spell.text, source: structuredClone(spell), controller: OPP, targets }];
      emit('spell-cast', { card: structuredClone(spell), sourceId: spell.id, actor: OPP, from: 'Hand', to: 'Stack', stackId, targets });
      state.input = { ...state.input, priority: true, ok: { label: 'OK', enabled: true } };
      setTimeout(() => { state.input = { ...state.input, priority: false, ok: { label: 'OK', enabled: false } }; state.stack = []; flush(); }, 4000);
      return 'Decisão esperando: o botão mostra de quem é a jogada até a mesa terminar de mostrá-la.';
    },
    // Momentos grandes (item 131): uma lendária ou uma mágica de valor 6 conjurada da mão, ou o comandante conjurado da
    // zona de comando, que resolve e entra no campo.
    moment: c => {
      const me = player(ME), legend = c.kind === 'legend', commander = c.kind === 'commander';
      const made: any = { id: nextId++, controller: ME, ...(commander ? { ...creature("Yuriko, the Tiger's Shadow", 1, 3, '{1}{U}{B}'), typeLine: 'Legendary Creature — Human Ninja', commander: true }
        : legend ? { ...creature('Isamaru, Hound of Konda', 2, 2, '{W}'), typeLine: 'Legendary Creature — Dog' } : creature('Colossal Dreadmaw', 6, 6, '{4}{G}{G}', ['TRAMPLE'])) };
      const stackId = nextId++;
      state.stack = [{ id: stackId, kind: 'spell', text: made.name, source: structuredClone(made), controller: ME }];
      emit('spell-cast', { card: structuredClone(made), sourceId: made.id, actor: ME, from: commander ? 'Command' : 'Hand', to: 'Stack', stackId });
      flush();
      setTimeout(() => {
        state.stack = []; me.battlefield.push(made); lastAdded = made.id;
        emit('resolved', { card: structuredClone(made), sourceId: made.id, actor: ME, stackId, from: 'Stack', to: 'Battlefield' });
        emit('entered', { card: structuredClone(made), sourceId: made.id, actor: ME, from: 'Stack', to: 'Battlefield' });
        flush();
      }, 1500);
      if (commander) return 'Comandante: sai da zona de comando, paira acima do lugar dele e mergulha; a mesa treme, sobe poeira, a arte sai da moldura e volta, e a coroa salta no canto.';
      return legend ? 'Lendária: ela entra com um brilho dourado leve e raios fracos atrás dela.' : 'Mágica de valor 6: a mesa escurece em volta da pilha e a câmera chega perto; ao resolver, a mesa acende na cor dela.';
    },
    mill: c => {
      // Como a ponte: um evento por carta, do topo do grimório para o cemitério, com a mágica que mandou moer.
      const owner = sideOf(c.side), n = Math.min(Number(c.n), owner.library);
      if (!n) return 'O grimório está vazio.';
      for (let i = 0; i < n; i++) {
        const [name, extra] = MILL_POOL[(nextId + i) % MILL_POOL.length];
        const milled = { id: nextId++, controller: owner.id, ...card(name, extra) };
        owner.library--; owner.graveyard.push(milled);
        emit('mill', { card: structuredClone(milled), sourceId: milled.id, actor: owner.id, from: 'Library', to: 'Graveyard', sourceName: c.surveil ? 'Consider' : 'Thought Scour', ...(c.surveil ? { surveil: true } : {}) });
      }
      return c.surveil ? `Vidência: ${n} carta${n === 1 ? '' : 's'} do grimório para o cemitério.` : `Moer ${n}: as cartas saem do topo, viram e caem no cemitério; "−${n}" junto ao grimório.`;
    },
    tokens: c => {
      // Como a ponte: um `entered` por ficha, todas com a mesma resolução (`stackId`); a mesa junta num movimento só.
      const owner = sideOf(c.side), n = Number(c.n), resolution = nextId++;
      const kinds: [string, string][] = c.mixed ? [['Soldier', 'Token Creature — Soldier'], ['Spirit', 'Token Creature — Spirit']] : [['Soldier', 'Token Creature — Soldier']];
      for (let i = 0; i < n; i++) {
        const [name, typeLine] = kinds[i % kinds.length];
        const token = { id: nextId++, controller: owner.id, ...card(name, { token: true, creature: true, power: 1, toughness: 1, basePower: 1, baseToughness: 1, damage: 0, sick: true, typeLine, keywords: name === 'Spirit' ? ['FLYING'] : [], ...tokenImage(name) }) };
        owner.battlefield.push(token);
        emit('entered', { card: structuredClone(token), sourceId: token.id, actor: owner.id, from: null, to: 'Battlefield', stackId: resolution, sourceName: 'Raise the Alarm' });
      }
      return `Criar ${n} fichas: chegam juntas, em cascata curta, e o monte mostra "+${n}".`;
    },
    // Objetos 3D (item 140): fichas de artefato que caem como um objeto (gema, lente, maçã, gota) sobre a carta.
    trinkets: c => {
      const owner = sideOf(c.side), resolution = nextId++;
      const names: string[] = c.kind === 'all' ? ['Treasure', 'Clue', 'Food', 'Blood'] : [c.kind];
      for (const name of names) {
        const token = { id: nextId++, controller: owner.id, ...card(name, { token: true, typeLine: `Token Artifact — ${name}`, ...tokenImage(name) }) };
        owner.battlefield.push(token);
        emit('entered', { card: structuredClone(token), sourceId: token.id, actor: owner.id, from: null, to: 'Battlefield', stackId: resolution, sourceName: 'Lab' });
      }
      return names.length > 1 ? 'Tesouro, Pista, Comida e Sangue: a gema, a lente, a maçã e a gota caem girando sobre cada ficha (no máximo 3 por jogada).' : `${name3d(names[0]!)} cai girando sobre a ficha e entra nela.`;
    },
    // Objetos 3D: o marcador de jogador sobe e o objeto dele (frasco, raio, estrela, disco) cai sobre o selo, ao lado do retrato.
    tally: c => {
      const owner = sideOf(c.side);
      if (c.kind === 'clear') { owner.counters = {}; return 'Marcadores do jogador zerados.'; }
      const now = owner.counters?.[c.kind] ?? 0, next = c.near ? (now < 6 ? 7 : Math.min(10, now + 1)) : now + 1;
      owner.counters = { ...owner.counters, [c.kind]: next };
      const what = ({ POISON: 'O frasco do veneno', ENERGY: 'O raio da energia', EXPERIENCE: 'A estrela da experiência', RAD: 'O disco da radiação' } as Record<string, string>)[c.kind];
      return c.kind === 'POISON' && next >= 7 ? `Veneno em ${next}: o frasco cai maior, com uma onda em volta${next >= 10 ? ' (é o que mata)' : ''}.` : `${what} cai girando sobre o selo e entra nele.`;
    },
    // Masmorra: o jogador entra na Undercity e anda uma sala por toque (pelo caminho mais longo); a placa cai ao lado do retrato.
    // "Completar" tira a masmorra e a põe nas completadas (a placa dourada).
    dungeon: c => {
      const owner = sideOf(c.side);
      if (c.kind === 'done') {
        const name = owner.dungeon?.name ?? 'Undercity';
        owner.dungeon = undefined;
        owner.completedDungeons = [...(owner.completedDungeons ?? []), name];
        return `${name} completa: a placa dourada cai ao lado do retrato, com faíscas, e entra no selo (✓).`;
      }
      const room = (name: string, text: string, ...next: string[]) => ({ name, text, next });
      const rooms = [room('Secret Entrance', 'Search your library for a basic land card.', 'Forge', 'Lost Well'), room('Forge', 'Put two +1/+1 counters on target creature.', 'Trap!', 'Arena'),
        room('Lost Well', 'Scry 2.', 'Arena', 'Stash'), room('Trap!', 'Target player loses 5 life.', 'Archives'), room('Arena', 'Goad target creature.', 'Archives', 'Catacombs'),
        room('Stash', 'Create a Treasure token.', 'Catacombs'), room('Archives', 'Draw a card.', 'Throne of the Dead Three'), room('Catacombs', 'Create a 4/1 black Skeleton creature token with menace.', 'Throne of the Dead Three'),
        room('Throne of the Dead Three', 'Reveal the top ten cards of your library…')];
      const path = ['Secret Entrance', 'Forge', 'Arena', 'Catacombs', 'Throne of the Dead Three'];
      const d = owner.dungeon ?? { id: nextId++, name: 'Undercity', rooms };
      const at = d.room ? path.indexOf(d.room) : -1;
      if (at >= path.length - 1) return 'Já está na última sala: toque em Completar.';
      owner.dungeon = { ...d, room: path[at + 1] };
      return `${path[at + 1]} (passo ${at + 2} de ${path.length}): a placa cai ao lado do retrato, o passo novo acende e ela entra no selo.`;
    },
    toggle: c => {
      const x = byId(c.id); if (!x) return;
      const on = !!c.value;
      if (KEYWORDS.some(([k]) => k === c.key)) {
        x.keywords = on ? [...new Set([...(x.keywords ?? []), c.key])] : (x.keywords ?? []).filter((k: string) => k !== c.key);
        if (c.key === 'WARD') x.ward = on ? c.ward || '{2}' : undefined;
        if (c.key === 'PROTECTION') x.protection = on ? (c.protection || 'red').split(',') : undefined;
        if (c.key === 'LANDWALK') x.landwalk = on ? (c.landwalk || 'Swamp').split(',') : undefined;
      } else if (c.key === 'P1P1' || c.key === 'M1M1') {
        const n = on ? 1 : 0; const sign = c.key === 'P1P1' ? 1 : -1, before = x.counters?.[c.key] ?? 0;
        x.counters = { ...x.counters, [c.key]: n }; if (!n) delete x.counters[c.key];
        if (x.creature) { x.power += sign * (n - before); x.toughness += sign * (n - before); }
      } else if (c.key === 'preventDamage') x.preventDamage = on ? 3 : undefined;
      else if (c.key === 'copyOf') x.copyOf = on ? 'Clone' : undefined;
      else if (c.key === 'commander') { if (on) commanderFlag.add(x.id); else commanderFlag.delete(x.id); }
      else if (c.key === 'targeted') {
        state.stack = state.stack.filter((s: any) => !s.labTarget || s.labTarget !== x.id);
        if (on) { const spell = bolt(); state.stack.push({ id: nextId++, text: spell.text, source: spell, controller: x.controller === ME ? OPP : ME, targets: { cards: [x.id], players: [] }, labTarget: x.id }); }
      } else if (c.key === 'faceDown') {
        if (on) { x.labFace = { ...x }; for (const k of Object.keys(x)) if (!['id', 'controller', 'tapped', 'token', 'labFace'].includes(k)) delete x[k]; x.faceDown = true; }
        else if (x.labFace) { const { labFace } = x; for (const k of Object.keys(x)) delete x[k]; Object.assign(x, labFace, { tapped: x.tapped }); }
      } else x[c.key] = on || undefined;
    },
    damage: c => {
      const amount = Math.max(1, Number(c.amount) || 1);
      const src = sourceCard(c.source), tgt: Ref = c.target;
      const tgtCard = isCard(tgt) ? byId(tgt.card) : undefined;
      const fromSpell = !src || c.source.spell;
      const attackerFor = (keyword?: string) => {
        if (!src?.creature) return null;
        const restore = keyword && !has(src, keyword) ? { keywords: [...(src.keywords ?? [])] } : undefined;
        if (keyword && !has(src, keyword)) src.keywords = [...(src.keywords ?? []), keyword];
        return { src, restore };
      };
      switch (c.kind) {
        case 'burn': if (fromSpell) withSpell(spell => damage(spell, tgt, amount)); else { damage(src, tgt, amount); settle(); } return 'Dano direto: projétil da fonte até o alvo.';
        case 'lethal': {
          const n = tgtCard?.planeswalker ? tgtCard.counters.LOYALTY : tgtCard?.creature ? Math.max(1, tgtCard.toughness - (tgtCard.damage ?? 0)) : isPlayer(tgt) ? player(tgt.player).life : amount;
          withSpell(spell => damage(spell, tgt, n)); return 'Dano letal: na criatura, treme e escurece; no jogador, impacto maior e a mesa treme.';
        }
        case 'prevented': {
          if (tgtCard) tgtCard.preventDamage = (tgtCard.preventDamage ?? 0) + amount; else if (isPlayer(tgt)) player(tgt.player).preventDamage = (player(tgt.player).preventDamage ?? 0) + amount;
          withSpell(spell => damage(spell, tgt, amount + 1)); return `Escudo de ${amount}: domo azul com o número riscado; passa 1 de dano.`;
        }
        case 'divided': {
          const others: Ref[] = [{ player: OPP }, ...sideOf('opp').battlefield.filter((x: any) => x.creature).map((x: any) => ({ card: x.id }))]
            .filter(r => JSON.stringify(r) !== JSON.stringify(tgt)).slice(0, 2);
          withSpell(spell => [tgt, ...others].forEach(r => damage(spell, r, Math.max(1, Math.round(amount / 3)))));
          return 'Dano dividido: os projéteis saem juntos da mesma fonte, cada um com seu número.';
        }
        case 'protected': {
          if (!isPlayer(tgt)) return 'Proteção do jogador: escolha um jogador como alvo.';
          const a = attackerFor(undefined);
          if (!a) return 'Escolha como fonte uma criatura no campo.';
          player(tgt.player).protections = [{ kind: 'protection', from: 'everything', source: 'The One Ring', until: 'next-turn', untilPlayer: tgt.player }];
          settle();
          combat(a.src, tgt, { restore: a.restore });
          return 'Proteção do jogador: o aro em volta do retrato acende, a onda corre a partir do golpe e a criatura é empurrada; "−N" prateado e riscado, com "Proteção".';
        }
        case 'drain': {
          if (!isPlayer(tgt)) return 'Dreno: escolha como alvo um jogador.';
          const who = tgt.player, self = who === ME;
          withSpell(spell => {
            spell.name = 'Exsanguinate'; spell.manaCost = '{X}{B}{B}'; spell.typeLine = 'Sorcery';
            player(who).life -= amount;
            emit('life-changed', { actor: who, delta: -amount, loss: true, sourceId: spell.id, ...(self ? { self: true } : {}), ...(player(who).life <= 0 ? { lethal: true } : {}) });
            if (!self) lifeChange(ME, amount);
          });
          return self ? 'Perder vida pela própria carta: só o número no próprio retrato.' : 'Dreno: projétil roxo-vinho até a vida do oponente, sem ser dano; quem drena ganha a vida.';
        }
        case 'pain': { const s = src ?? sideOf('me').battlefield.find((x: any) => x.land) ?? bolt(); damage(s, { player: s.controller ?? ME }, amount, { self: true }); settle(); return 'Dor: o dano acontece no próprio retrato, sem trajeto.'; }
        default: {
          const keyword = ({ trample: 'TRAMPLE', double: 'DOUBLE_STRIKE', first: 'FIRST_STRIKE', deathtouch: 'DEATHTOUCH', lifelink: 'LIFELINK', infect: 'INFECT', wither: 'WITHER' } as Record<string, string>)[c.kind];
          const a = attackerFor(keyword);
          if (!a) return 'Escolha como fonte uma criatura no campo.';
          if (c.kind === 'trample' && !tgtCard?.creature) return 'Atropelar: escolha como alvo uma criatura (ela bloqueia, o excesso vai para o jogador).';
          combat(a.src, tgt, { restore: a.restore });
          return ({ combat: 'Combate: o atacante avança até o alvo; uma criatura bloqueia e revida.', trample: 'Atropelar: o excesso segue até o jogador com o selo.',
            double: 'Golpe duplo: "1º golpe" e "2º golpe".', first: 'Iniciativa: o golpe sai antes do revide.', deathtouch: 'Toque mortífero: caveira e morte com qualquer dano.',
            lifelink: 'Vínculo com a vida: "+N" verde no retrato de quem controla.', infect: 'Infectar: veneno no jogador, −1/−1 na criatura.', wither: 'Murchar: marcadores −1/−1 em roxo.' } as Record<string, string>)[c.kind];
        }
      }
    },
    move: c => {
      const x = byId(c.id); if (!x) return 'Escolha uma permanente.';
      switch (c.kind) {
        case 'destroy': if (has(x, 'INDESTRUCTIBLE')) return 'Indestrutível: não sai do campo.'; leave(x, 'Graveyard', 'destroyed'); return 'Destruída: racha e se parte em pedaços.';
        case 'sacrifice': leave(x, 'Graveyard', 'sacrificed'); return 'Sacrificada: afunda e vai para o cemitério.';
        case 'exile': leave(x, 'Exile'); return 'Exilada: sugada por um portal em espiral.';
        case 'bounce': leave(x, 'Hand'); return 'Devolvida: sobe e voa até a mão.';
        case 'blink': {
          leave(x, 'Exile');
          const owner = player(x.controller); owner.exile = owner.exile.filter((e: any) => e.id !== x.id);
          const back = { ...x, tapped: false, damage: 0, sick: !!x.creature };
          owner.battlefield.push(back);
          emit('entered', { card: structuredClone(back), sourceId: back.id, actor: back.controller, from: 'Exile', to: 'Battlefield' });
          return 'Blink: some em luz e volta no mesmo lugar.';
        }
        case 'tap': x.tapped = !x.tapped; return x.tapped ? 'Virada, com peso.' : 'Desvirada.';
        case 'attack': {
          // Declarar ataque, como a ponte manda: a criatura vira, fica atacando e a mesa mostra "attackers".
          if (!x.creature) return 'Escolha uma criatura.';
          const defender = x.controller === ME ? OPP : ME;
          x.attacking = true; if (!has(x, 'VIGILANCE')) x.tapped = true;
          state.phase = 'COMBAT_DECLARE_ATTACKERS'; state.activePlayer = x.controller;
          state.combat = [{ attacker: x.id, defender, defenderKind: 'player', blockers: [] }];
          emit('attackers', { actor: x.controller, attackers: [x.id] });
          setTimeout(() => { x.attacking = false; state.combat = []; state.phase = 'MAIN1'; flush(); }, 2500);
          return 'Ataque: a criatura recua um pouco, avança na direção do oponente e volta.';
        }
        case 'ninjutsu': case 'sneak': {
          // Ninjutsu ou sneak (item 115), como a ponte manda: o atacante volta para a mão (custo) com `swapFor`; a habilidade
          // (ou a mágica) fica na pilha; ao resolver, o ninja entra virado e atacando com `swapWith`.
          if (!x.creature) return 'Escolha uma criatura.';
          const owner = player(x.controller), defender = x.controller === ME ? OPP : ME, sneak = c.kind === 'sneak';
          const ninja = { id: nextId++, controller: x.controller, ...card(sneak ? 'Donatello, Gadget Master' : 'Ninja of the Deep Hours', { creature: true, power: 2, toughness: 2, basePower: 2, baseToughness: 2, damage: 0, manaCost: sneak ? '{2}{U}' : '{3}{U}', typeLine: sneak ? 'Legendary Creature — Mutant Ninja Turtle' : 'Creature — Human Ninja' }) };
          x.attacking = true; x.tapped = true;
          state.phase = 'COMBAT_DECLARE_BLOCKERS'; state.activePlayer = x.controller;
          state.combat = [{ attacker: x.id, defender, defenderKind: 'player', blockers: [] }];
          const stackId = nextId++;
          setTimeout(() => {
            owner.battlefield = owner.battlefield.filter((y: any) => y !== x); owner.hand.push({ ...x, tapped: false, attacking: false }); owner.handCount = owner.hand.length;
            state.combat = [];
            emit('left', { card: structuredClone(x), sourceId: x.id, actor: x.controller, from: 'Battlefield', to: 'Hand', reason: c.kind, swapFor: ninja.id });
            state.stack = [{ id: stackId, text: sneak ? `${ninja.name} (Sneak)` : 'Ninjutsu', source: ninja, controller: x.controller }];
            emit(sneak ? 'spell-cast' : 'ability-activated', { card: structuredClone(ninja), sourceId: ninja.id, actor: x.controller, stackId, to: 'Stack', ...(sneak ? { from: 'Hand' } : { text: 'Ninjutsu' }) });
            flush();
          }, 900);
          setTimeout(() => {
            state.stack = [];
            const entered = { ...ninja, tapped: true, attacking: true, sick: true };
            owner.battlefield.push(entered);
            state.combat = [{ attacker: entered.id, defender, defenderKind: 'player', blockers: [] }];
            emit('entered', { card: structuredClone(entered), sourceId: entered.id, actor: x.controller, from: sneak ? 'Stack' : 'Hand', to: 'Battlefield', reason: c.kind, swapWith: x.id, swapName: x.name, stackId });
            flush();
          }, 3200);
          setTimeout(() => { owner.battlefield.forEach((y: any) => { y.attacking = false; }); state.combat = []; state.phase = 'MAIN1'; flush(); }, 6500);
          return sneak ? 'Sneak: o atacante some na fumaça; a mágica resolve e o ninja surge dela com o shuriken.' : 'Ninjutsu: o atacante some na fumaça; a habilidade resolve e o ninja surge dela com o shuriken.';
        }
        case 'untap-all': { const side = player(x.controller); side.battlefield.forEach((y: any) => { y.tapped = false; }); return 'Desvirar tudo: em onda.'; }
        case 'tap-all': { const side = player(x.controller); side.battlefield.forEach((y: any) => { if (y.land || y.creature) y.tapped = true; }); return 'Virou tudo.'; }
        case 'trigger': case 'ability': {
          const target: Ref = c.target;
          emit('ability-activated', { card: structuredClone(x), sourceId: x.id, actor: x.controller, trigger: c.kind === 'trigger', text: 'Habilidade', targets: targetsOf(target), stackId: nextId++, to: 'Stack' });
          return c.kind === 'trigger' ? 'Gatilho: aviso com o raio e feixe roxo até o alvo.' : 'Habilidade ativada: engrenagem e feixe dourado até o alvo.';
        }
      }
    },
    // Planeswalker (item 80): a entrada e as habilidades de lealdade, como a ponte manda (custo, ultimate e o texto da pilha).
    walker: c => {
      const owner = sideOf(c.side);
      if (c.kind === 'enter' || c.kind === 'enter-gold') {
        const gold = c.kind === 'enter-gold';
        const w = { id: nextId++, controller: owner.id, ...card(gold ? 'Nicol Bolas, Dragon-God' : 'Jace Beleren', { planeswalker: true,
          typeLine: gold ? 'Legendary Planeswalker — Bolas' : 'Legendary Planeswalker — Jace', manaCost: gold ? '{U}{B}{B}{B}{R}' : '{1}{U}{U}', counters: { LOYALTY: gold ? 4 : 3 } }) };
        owner.battlefield.push(w); lastAdded = w.id;
        emit('entered', { card: structuredClone(w), sourceId: w.id, actor: owner.id, from: 'Stack', to: 'Battlefield' });
        return `${w.name} entra: moldura na cor dele, anel de luz e o escudo de lealdade surgindo.`;
      }
      const picked = byId(c.id);
      let w: any = picked?.planeswalker ? picked : [...owner.battlefield].reverse().find((x: any) => x.planeswalker);
      // O emblema precisa de um planeswalker de onde sair: sem nenhum do lado escolhido, o Jace entra calado.
      if (!w && c.kind === 'emblem') {
        w = { id: nextId++, controller: owner.id, ...card('Jace Beleren', { planeswalker: true, typeLine: 'Legendary Planeswalker — Jace', manaCost: '{1}{U}{U}', counters: { LOYALTY: 3 } }) };
        owner.battlefield.push(w); lastAdded = w.id;
      }
      if (!w) return 'Ponha um planeswalker no campo primeiro (Entrar).';
      // Objetos 3D (item 140): o emblema sai do planeswalker como um medalhão, vira e pousa ao lado do retrato.
      if (c.kind === 'emblem') {
        const holder = player(w.controller);
        holder.emblems = [...(holder.emblems ?? []), { id: nextId++, name: `Emblem — ${w.name}`, emblem: true, controller: holder.id }];
        return 'Emblema: o medalhão sobe do planeswalker, vira para a arte e pousa ao lado do retrato.';
      }
      const [cost, text] = ({ plus: ['+2', 'Each player draws a card.'], zero: ['0', 'Look at the top card of target player\'s library.'],
        minus: ['-1', 'Target player draws a card.'], ult: ['-10', 'Target player mills twenty cards.'] } as Record<string, [string, string]>)[c.kind];
      w.counters = { ...w.counters, LOYALTY: Math.max(0, (w.counters?.LOYALTY ?? 0) + Number(cost)) };
      const ultimate = c.kind === 'ult';
      emit('ability-activated', { card: structuredClone(w), sourceId: w.id, actor: w.controller, text: `${w.name} - ${text}`, targets: { cards: [], players: cost === '+2' ? [] : [w.controller === ME ? OPP : ME] },
        stackId: nextId++, to: 'Stack', loyalty: true, cost, ...(ultimate ? { ultimate: true } : {}) });
      return ultimate ? 'Ultimate: onda de luz pela mesa, aviso maior e o som da lealdade mais grave.' : `Lealdade ${cost.replace('-', '−')}: o escudo reage e o custo flutua acima dele.`;
    },
    // Dobra (item 86): conjurada pelo custo de dobra (a pilha diz cast.mode "warp") e, no fim do turno, de volta ao exílio.
    warp: c => {
      const me = player(ME);
      if (c.kind === 'cast') {
        const kite = { id: nextId++, controller: ME, ...card('Nova Hellkite', { creature: true, power: 4, toughness: 5, keywords: ['FLYING', 'HASTE'], typeLine: 'Creature — Dragon', manaCost: '{3}{R}{R}' }) };
        const stackId = nextId++;
        state.stack = [{ id: stackId, kind: 'spell', text: 'Nova Hellkite', source: structuredClone(kite), controller: ME, cast: { mode: 'warp' } }];
        emit('spell-cast', { card: structuredClone(kite), sourceId: kite.id, actor: ME, from: 'Hand', to: 'Stack', stackId });
        flush();
        setTimeout(() => {
          state.stack = []; me.battlefield.push(kite); lastAdded = kite.id; warped = kite.id;
          emit('resolved', { card: structuredClone(kite), sourceId: kite.id, actor: ME, stackId, from: 'Stack', to: 'Battlefield' });
          emit('entered', { card: structuredClone(kite), sourceId: kite.id, actor: ME, from: 'Stack', to: 'Battlefield' });
          flush();
        }, 1400);
        return 'Dobra: a carta chega à pilha rasgando o espaço (anel violeta e ciano), com o som de conjurar mais grave e com eco.';
      }
      const kite = me.battlefield.find((x: any) => x.id === warped);
      if (!kite) return 'Conjure por dobra primeiro.';
      me.battlefield = me.battlefield.filter((x: any) => x !== kite); me.exile = [...(me.exile ?? []), kite]; warped = 0;
      emit('left', { card: structuredClone(kite), sourceId: kite.id, actor: ME, from: 'Battlefield', to: 'Exile', reason: 'warped' });
      return 'Fim do turno: a permanente conjurada por dobra volta para o exílio com um rasgo menor no lugar dela.';
    },
    // Mão revelada (item 41): a ponte manda em revealedHand as cartas que você pode ver; esconder é tirar o campo.
    reveal: c => {
      const opp = sideOf('opp');
      const hand = ['Counterspell', 'Lightning Bolt', 'Serra Angel', 'Island'].map(name => ({ id: nextId++, controller: OPP, ...card(name, ({
        Counterspell: { typeLine: 'Instant', manaCost: '{U}{U}' }, 'Lightning Bolt': { typeLine: 'Instant', manaCost: '{R}' },
        'Serra Angel': { creature: true, power: 4, toughness: 4, typeLine: 'Creature — Angel', manaCost: '{3}{W}{W}' }, Island: { land: true, typeLine: 'Basic Land — Island' } } as Record<string, Record<string, unknown>>)[name]) }));
      opp.handCount = hand.length;
      if (c.kind === 'none') { delete opp.revealedHand; return 'Mão do oponente escondida de novo: o leque volta a ficar de costas.'; }
      opp.revealedHand = c.kind === 'one' ? hand.slice(0, 1) : hand;
      return c.kind === 'one' ? 'Uma carta da mão à vista: ela fica de face para cima e as outras de costas.' : 'Mão revelada (Telepathy): o leque do oponente vira de face para cima; toque numa carta para inspecionar.';
    },
    // Jogar da mão: o terreno vai direto ao campo; a criatura vai à pilha e, depois de um tempo, resolve e entra.
    hand: c => {
      const me = player(ME);
      if (c.kind === 'deal') { deal(); return 'Mão cheia de novo.'; }
      if (c.kind === 'draw') {
        // Como a ponte: um evento "draw" por carta, só com quem comprou; a carta nova aparece na mão.
        const [name, extra] = HAND_POOL[nextId % HAND_POOL.length];
        me.hand.push({ id: nextId++, controller: ME, ...card(name, extra) }); me.handCount = me.hand.length; me.library--;
        // A mesa só mostra o voo da compra depois que a partida começou (o primeiro turno passou pela mesa).
        if (!turnShown) { turnShown = true; emit('turn', { actor: ME, turn: state.turn }); }
        emit('draw', { actor: ME });
        return 'Compra: sobe do grimório em arco e vira de face para cima no leque.';
      }
      if (c.kind === 'bolt') {
        // Lightning Bolt da mão: entra no leque, vai à pilha, causa 3 ao oponente e cai no cemitério.
        const spell = { ...bolt(), id: nextId++ };
        me.hand.push(spell); me.handCount = me.hand.length;
        setTimeout(() => {
          me.hand = me.hand.filter((x: any) => x !== spell); me.handCount = me.hand.length;
          const stackId = nextId++;
          // Com o alvo na pilha, a seta até o oponente aparece (e nasce num traço de luz na camada GPU).
          state.stack = [{ id: stackId, text: spell.text, source: structuredClone(spell), controller: ME, targets: { players: [OPP], cards: [] } }];
          emit('spell-cast', { card: structuredClone(spell), sourceId: spell.id, actor: ME, from: 'Hand', to: 'Stack', stackId, targets: { players: [OPP], cards: [] } });
          flush();
          setTimeout(() => {
            damage(spell, { player: OPP }, 3); settle();
            state.stack = []; me.graveyard.push(spell);
            emit('resolved', { card: structuredClone(spell), sourceId: spell.id, actor: ME, stackId, from: 'Stack', to: 'Graveyard', targets: { players: [OPP], cards: [] } });
            flush();
          }, 1200);
        }, 600);
        return 'Lightning Bolt: da mão para a pilha; o raio sai da pilha e a carta cai no cemitério.';
      }
      const picked = fromHand(c.kind === 'land');
      if (!picked) return c.kind === 'land' ? 'Não há terreno na mão: use "Encher a mão".' : 'Não há criatura na mão: use "Encher a mão".';
      if (c.kind === 'land') {
        me.battlefield.push(picked); lastAdded = picked.id;
        emit('land-played', { card: structuredClone(picked), sourceId: picked.id, actor: ME, to: 'Battlefield' });
        emit('entered', { card: structuredClone(picked), sourceId: picked.id, actor: ME, from: 'Hand', to: 'Battlefield' });
        return `${picked.name}: sai do leque, voa em arco e pousa no campo.`;
      }
      const stackId = nextId++;
      state.stack = [{ id: stackId, text: picked.name, source: structuredClone(picked), controller: ME }];
      emit('spell-cast', { card: structuredClone(picked), sourceId: picked.id, actor: ME, from: 'Hand', to: 'Stack', stackId });
      setTimeout(() => {
        state.stack = [];
        if (c.kind === 'countered') {
          me.graveyard.push(picked);
          emit('countered', { card: structuredClone(picked), sourceId: picked.id, actor: ME, stackId, from: 'Stack', to: 'Graveyard' });
          flush();
          return;
        }
        const arrived = { ...picked, sick: true };
        me.battlefield.push(arrived); lastAdded = arrived.id;
        emit('entered', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, from: 'Stack', to: 'Battlefield' });
        emit('resolved', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, stackId, from: 'Stack', to: 'Battlefield' });
        flush();
      }, 1200);
      return c.kind === 'countered' ? `${picked.name}: sai do leque para a pilha, é anulada, racha e cai no cemitério.` : `${picked.name}: sai do leque para a pilha e, ao resolver, pousa no campo.`;
    },
    style: c => {
      try { localStorage.setItem('mesa:cards', c.value); } catch { /* opcional */ }
      const select = document.querySelector<HTMLSelectElement>('#fCardStyle');
      if (select) { select.value = c.value; select.dispatchEvent(new Event('change', { bubbles: true })); }
      return c.value === 'art' ? 'Cartas em arte e texto.' : c.value === 'arena' ? 'Cartas no estilo Arena: só a arte no campo.' : 'Cartas com a imagem inteira.';
    },
    // Movimentos da 0.117.0: um botão para cada um, como a ponte manda (o selecionado é a permanente escolhida no painel).
    extra: c => {
      const me = player(ME), opp = player(OPP);
      const picked = byId(c.id);
      const mineFirst = (side: any, test: (x: any) => boolean) => side.battlefield.find(test);
      switch (c.kind) {
        case 'block': {
          const attacker = mineFirst(me, (x: any) => x.creature) ?? add('me', 'big', false);
          const blocker = mineFirst(opp, (x: any) => x.creature) ?? add('opp', 'small', false);
          attacker.attacking = true; attacker.tapped = true; blocker.blocking = true;
          state.phase = 'COMBAT_DECLARE_BLOCKERS'; state.activePlayer = ME;
          state.combat = [{ attacker: attacker.id, defender: OPP, defenderKind: 'player', blockers: [blocker.id] }];
          emit('blockers', { actor: OPP, cards: [blocker.id] });
          setTimeout(() => { attacker.attacking = false; blocker.blocking = false; state.combat = []; state.phase = 'MAIN1'; flush(); }, 2600);
          return 'Bloqueio: o bloqueador desliza até o atacante e volta, com a ligação acesa.';
        }
        case 'fight': {
          const a = mineFirst(me, (x: any) => x.creature) ?? add('me', 'big', false);
          const b = mineFirst(opp, (x: any) => x.creature) ?? add('opp', 'small', false);
          const spell = { id: nextId++, name: 'Prey Upon', controller: ME, manaCost: '{G}', typeLine: 'Sorcery', tapped: false, token: false };
          state.stack = [{ id: nextId++, text: 'Prey Upon', source: spell, controller: ME }];
          damage(a, { card: b.id }, a.power, { fight: true });
          damage(b, { card: a.id }, b.power, { fight: true });
          state.stack = []; me.graveyard.push(spell);
          settle();
          return 'Luta: as duas criaturas avançam juntas e se chocam no meio.';
        }
        case 'scry': emit('scry', { actor: c.side === 'opp' ? OPP : ME, top: 1, bottom: 2 }); return 'Vidência 3: as cartas sobem em leque; uma volta por cima e duas passam por baixo.';
        case 'coin': emit('coin', { actor: ME, heads: Math.random() < .5 }); return 'Moeda: gira no ar e cai no resultado.';
        case 'coinEdge': emit('coin', { actor: ME, heads: Math.random() < .5, edge: true }); return 'Moeda em pé (1 em 50 na partida): cai de lado, fica equilibrada balançando e só então tomba no resultado.';
        case 'die': emit('die', { actor: ME, sides: 20, result: 1 + Math.floor(Math.random() * 20), sourceName: 'Delina, Wild Mage' }); return 'Dado: rola, troca de número e para no resultado.';
        case 'd2': case 'd4': case 'd6': case 'd8': case 'd10': case 'd12': case 'd100': {
          const sides = Number(c.kind.slice(1));
          emit('die', { actor: ME, sides, result: 1 + Math.floor(Math.random() * sides), sourceName: 'Delina, Wild Mage' });
          return sides === 2 ? 'd2: uma moeda de 1 e 2 gira no ar e cai no resultado.' : sides === 100 ? 'd100: o d10 das dezenas e o das unidades rolam juntos.' : `d${sides}: rola em 3D e para com o resultado de frente.`;
        }
        case 'shuffle': emit('shuffle', { actor: c.side === 'opp' ? OPP : ME }); return 'Embaralhar: o grimório balança e as metades se abrem.';
        case 'attach': {
          const host = picked?.creature ? picked : mineFirst(me, (x: any) => x.creature);
          if (!host) return 'Escolha uma criatura.';
          let blade = all().find((x: any) => x.name === 'Bonesplitter');
          const moved = !!blade?.attachedTo;
          if (!blade) { blade = add(host.controller === ME ? 'me' : 'opp', 'equipment', false); delete blade.attachedTo; flush(); }
          blade.attachedTo = host.id;
          emit('attached', { card: structuredClone(blade), sourceId: blade.id, actor: blade.controller, targets: { cards: [host.id], players: [] }, ...(moved ? { moved: true } : {}) });
          return moved ? 'Equipar: o Bonesplitter passa para a criatura escolhida.' : 'Equipar: o Bonesplitter se prende à criatura escolhida.';
        }
        case 'control': {
          const x = picked ?? mineFirst(opp, (y: any) => y.creature);
          if (!x) return 'Escolha uma permanente.';
          const from = player(x.controller), to = x.controller === ME ? opp : me;
          from.battlefield = from.battlefield.filter((y: any) => y !== x); x.controller = to.id; to.battlefield.push(x);
          emit('control-changed', { card: structuredClone(x), sourceId: x.id, actor: to.id, previous: from.id });
          return 'Troca de controle: a carta atravessa a mesa e chega na cor do novo dono.';
        }
        case 'transform': {
          // Uma carta que já estava no campo: a mesa percebe a troca de face pelo nome que muda.
          const x = picked ?? mineFirst(me, (y: any) => y.creature);
          if (!x) return 'Ponha uma criatura no campo primeiro.';
          x.name = x.name === 'Insectile Aberration' ? 'Delver of Secrets' : 'Insectile Aberration';
          Object.assign(x, x.name === 'Insectile Aberration' ? { power: 3, toughness: 2, keywords: ['FLYING'], manaCost: '' } : { power: 1, toughness: 1, keywords: [], manaCost: '{U}' });
          return 'Transformar: a carta sobe, vira mostrando a face de antes e a nova e pousa (sem a camada GPU, gira no lugar).';
        }
        case 'counters': case 'lore': {
          if (c.kind === 'lore') {
            let saga = all().find((x: any) => x.name === 'The Eldest Reborn');
            if (!saga) { saga = card('The Eldest Reborn', { typeLine: 'Enchantment — Saga', manaCost: '{4}{B}', counters: { LORE: 0 } }); saga.id = nextId++; saga.controller = ME; me.battlefield.push(saga); flush(); }
            saga.counters = { LORE: Math.min(3, (saga.counters?.LORE ?? 0) + 1) };
            emit('counters', { card: structuredClone(saga), sourceId: saga.id, actor: ME, counter: 'LORE', delta: 1 });
            return `Saga: capítulo ${['', 'I', 'II', 'III'][saga.counters.LORE]}.`;
          }
          const creatures = [...me.battlefield, ...opp.battlefield].filter((x: any) => x.creature).slice(0, 3);
          for (const x of creatures) {
            x.counters = { ...x.counters, P1P1: (x.counters?.P1P1 ?? 0) + 1 }; x.power++; x.toughness++;
            emit('counters', { card: structuredClone(x), sourceId: x.id, actor: x.controller, counter: 'P1P1', delta: 1 });
          }
          return 'Marcadores +1/+1: cada criatura cresce e o "+1/+1" sobe dela (um som só).';
        }
        case 'search': {
          const [name, extra] = HAND_POOL[1];
          me.hand.push({ id: nextId++, controller: ME, ...card(name, extra) }); me.handCount = me.hand.length; me.library--;
          if (!turnShown) { turnShown = true; emit('turn', { actor: ME, turn: state.turn }); }
          emit('draw', { actor: ME, searched: true });
          emit('shuffle', { actor: ME });
          return 'Busca no grimório: a carta sai dourada, e o grimório embaralha depois.';
        }
        case 'reanimate': {
          const dead = { id: nextId++, controller: ME, ...creature('Serra Angel', 4, 4, '{3}{W}{W}', ['FLYING', 'VIGILANCE']) };
          me.graveyard.push(dead); flush();
          setTimeout(() => {
            me.graveyard = me.graveyard.filter((x: any) => x !== dead);
            const back = { ...dead, sick: true }; me.battlefield.push(back);
            emit('entered', { card: structuredClone(back), sourceId: back.id, actor: ME, from: 'Graveyard', to: 'Battlefield' });
            flush();
          }, 700);
          return 'Reanimar: a carta sobe do cemitério em arco e chega com um anel roxo.';
        }
        case 'flashback': {
          const spell = { ...bolt(), name: 'Faithless Looting', manaCost: '{R}', typeLine: 'Sorcery', text: 'Draw two cards, then discard two cards.' };
          me.graveyard.push(spell); flush();
          setTimeout(() => {
            me.graveyard = me.graveyard.filter((x: any) => x !== spell);
            const stackId = nextId++;
            state.stack = [{ id: stackId, text: spell.text, source: structuredClone(spell), controller: ME }];
            emit('spell-cast', { card: structuredClone(spell), sourceId: spell.id, actor: ME, from: 'Graveyard', to: 'Stack', stackId });
            flush();
            setTimeout(() => { state.stack = []; me.exile.push(spell); emit('resolved', { card: structuredClone(spell), sourceId: spell.id, actor: ME, stackId, from: 'Stack', to: 'Exile' }); flush(); }, 1200);
          }, 700);
          return 'Conjurar do cemitério: a carta sai do cemitério com brilho roxo até a pilha.';
        }
        case 'commander': {
          // O seu comandante: volta à zona de comando ou é conjurado de lá (a taxa sobe 2).
          const cmd = { id: me.commanderId ?? nextId++, controller: ME, ...creature('Atraxa, Praetors\' Voice', 4, 4, '{G}{W}{U}{B}', ['FLYING', 'VIGILANCE', 'DEATHTOUCH', 'LIFELINK']), commander: true };
          me.commanderId = cmd.id;
          const onField = me.battlefield.find((x: any) => x.id === cmd.id);
          me.commanders = [{ id: cmd.id, name: cmd.name, tax: me.commanderTax ?? 0, casts: (me.commanderTax ?? 0) / 2 }];
          if (onField) {
            me.battlefield = me.battlefield.filter((x: any) => x !== onField);
            me.commandZone = [structuredClone(onField)];
            emit('left', { card: structuredClone(onField), sourceId: onField.id, actor: ME, from: 'Battlefield', to: 'Command' });
            return 'Comandante volta à zona de comando: voa em arco e a zona ganha uma onda dourada.';
          }
          me.commandZone = [cmd]; flush();
          setTimeout(() => {
            me.commandZone = []; me.commanderTax = (me.commanderTax ?? 0) + 2;
            me.commanders = [{ id: cmd.id, name: cmd.name, tax: me.commanderTax, casts: me.commanderTax / 2 }];
            const stackId = nextId++;
            state.stack = [{ id: stackId, text: cmd.name, source: structuredClone(cmd), controller: ME }];
            emit('spell-cast', { card: structuredClone(cmd), sourceId: cmd.id, actor: ME, from: 'Command', to: 'Stack', stackId });
            flush();
            setTimeout(() => {
              state.stack = []; const arrived = { ...cmd, sick: true }; me.battlefield.push(arrived);
              emit('entered', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, from: 'Stack', to: 'Battlefield' });
              emit('resolved', { card: structuredClone(arrived), sourceId: arrived.id, actor: ME, stackId, from: 'Stack', to: 'Battlefield' });
              flush();
            }, 1200);
          }, 700);
          return 'Comandante conjurado da zona de comando: sai dourado e a taxa "+2" sobe.';
        }
        case 'ability': {
          const x = picked ?? mineFirst(me, (y: any) => y.creature);
          if (!x) return 'Escolha uma permanente.';
          emit('ability-activated', { card: structuredClone(x), sourceId: x.id, actor: x.controller, text: 'Habilidade', targets: { cards: [], players: [] }, stackId: nextId++, to: 'Stack' });
          return 'Habilidade ativada: a carta se ergue um pouco da mesa e assenta.';
        }
        case 'pay': {
          // Pagando um custo: cada terreno que vira solta a mana até a caixa de ação.
          const lands = me.battlefield.filter((x: any) => x.land && !x.tapped).slice(0, 3);
          if (!lands.length) { add('me', 'land', false); add('me', 'land', false); return 'Pus dois terrenos: aperte de novo.'; }
          state.input = { ...state.input, paying: true, priority: false, message: 'Pague {2}{G}', ok: { label: 'OK', enabled: false }, cancel: { label: 'Cancelar', enabled: true } };
          lands.forEach((x: any, i: number) => setTimeout(() => { x.tapped = true; flush(); }, 300 + i * 450));
          setTimeout(() => { state.input = { ...state.input, paying: false, message: 'Laboratório de efeitos: use o painel.', cancel: { label: '', enabled: false } }; flush(); }, 300 + lands.length * 450 + 500);
          return 'Pagar: a mana sai de cada terreno que vira e voa até o custo.';
        }
        case 'float': {
          // Gerar mana sem pagar nada: cada terreno que vira põe a mana na reserva, e ela voa até o seu retrato.
          const lands = me.battlefield.filter((x: any) => x.land && !x.tapped).slice(0, 3);
          if (!lands.length) { add('me', 'land', false); add('me', 'land', false); return 'Pus dois terrenos: aperte de novo.'; }
          const color = (x: any) => /Island/.test(x.name) ? 'U' : /Mountain/.test(x.name) ? 'R' : /Swamp/.test(x.name) ? 'B' : /Plains/.test(x.name) ? 'W' : 'G';
          lands.forEach((x: any, i: number) => setTimeout(() => { x.tapped = true; me.pool = { ...me.pool, [color(x)]: (me.pool?.[color(x)] ?? 0) + 1 }; flush(); }, 300 + i * 450));
          setTimeout(() => { me.pool = {}; flush(); }, 300 + lands.length * 450 + 2500);
          return 'Gerar mana: a mana sai de cada terreno que vira e voa até a reserva, no seu retrato, que pulsa quando ela chega.';
        }
        case 'opening': case 'mulligan': {
          const hand = Array.from({ length: 7 }, (_, i) => { const [name, extra] = HAND_POOL[(i + (c.kind === 'mulligan' ? 3 : 0)) % HAND_POOL.length]; return { id: nextId++, controller: ME, ...card(name, extra) }; });
          me.hand = hand; me.handCount = hand.length;
          state.input = { ...state.input, opening: 'mulligan', ok: { label: 'Manter', enabled: true }, cancel: { label: 'Mulligan', enabled: true } };
          setTimeout(() => { if (state.input.opening) { delete state.input.opening; state.input.ok = { label: 'OK', enabled: false }; state.input.cancel = { label: '', enabled: false }; flush(); } }, 9000);
          return c.kind === 'mulligan' ? 'Mulligan: a mão volta ao grimório, ele embaralha e sai uma nova.' : 'Mão inicial: as cartas saem do grimório uma a uma.';
        }
        case 'reveal': {
          state.question = { id: nextId++, kind: 'reveal', title: 'Oponente revelou', min: -1, max: -1, options: ['Lightning Bolt', 'Serra Angel', 'Island'].map(name => ({ card: { id: nextId++, controller: OPP, ...card(name) } })) };
          setTimeout(() => { delete state.question; flush(); }, 4000);
          return 'Revelar: as cartas da janela entram de costas e viram de face.';
        }
        case 'win': case 'lose': {
          state.gameOver = true; state.winner = c.kind === 'win' ? 'Você' : 'Oponente';
          setTimeout(() => { state.gameOver = false; delete state.winner; flush(); }, 5000);
          return c.kind === 'win' ? 'Vitória: o retrato do oponente racha e o seu acende antes do resultado.' : 'Derrota: o seu retrato racha e o do oponente acende.';
        }
      }
    },
    gpu: c => {
      // Efeitos da camada GPU (item 125) disparados direto, sem mexer no estado da partida.
      if (c.kind === 'slow') { gpuClock.timeScale = 1 / Number(c.value); return Number(c.value) > 1 ? `Câmera lenta da camada GPU: ${c.value}× mais devagar (o resto da mesa no ritmo normal).` : 'Camada GPU no ritmo normal.'; }
      if (c.kind === 'freeze') { gpuClock.timeScale = gpuClock.timeScale ? 0 : 1; return gpuClock.timeScale ? 'Camada GPU andando de novo.' : 'Camada GPU congelada: o efeito fica parado onde estava. Toque de novo para soltar.'; }
      const port = latestGpuPort();
      if (!port?.ready()) return 'A camada GPU não está pronta: efeitos leves, reduzir movimento, ?gpu=0 ou ainda carregando.';
      const pointOf = (r: Ref | undefined) => {
        if (!r) return undefined;
        if (isCard(r)) return center(document.querySelector(`.field [data-fid="${r.card}"]`));
        if (isPlayer(r)) { const avatar = document.querySelector(`.avatar[data-pid="${r.player}"]`); return center(avatar?.querySelector('.life') ?? avatar); }
        const table = document.querySelector('.arena')!.getBoundingClientRect();
        return center(document.querySelector('#fStack .stack-pile')) ?? { cx: table.left + table.width / 2, cy: table.top + table.height * .48, w: 0, h: 0 };
      };
      const selected = pointOf(Number.isFinite(c.id) ? { card: c.id } : undefined);
      const from = pointOf(c.source), to = pointOf(c.target);
      const burst = (tone: string, extra: Record<string, unknown> = {}) => {
        if (!to) return 'Escolha um alvo no campo ou um jogador.';
        port.play('burst', { at: to, tone: tone as any, size: Math.max(64, Math.min(150, (isPlayer(c.target) ? 90 : to.w) * (extra.heavy ? 1.5 : 1.15))), ...extra });
      };
      const needSelected = 'Selecione uma permanente em "Permanente selecionada".';
      switch (c.kind) {
        case 'burst': return burst('damage') ?? 'Impacto do dano: faíscas vermelhas, clarão e anel.';
        case 'heavy': return burst('damage', { heavy: true }) ?? 'Golpe pesado (5 ou mais): clarão maior e mais faíscas.';
        case 'lethal': return burst('damage', { heavy: true, lethal: true }) ?? 'Golpe letal: o núcleo branco maior e mais faíscas.';
        case 'wither': return burst('wither') ?? 'Murchar e veneno: faíscas roxas.';
        case 'loyalty': return burst('loyalty') ?? 'Dano na lealdade: faíscas laranja.';
        case 'shield': return burst('shield') ?? 'Dano prevenido: anel azul e poucas faíscas, sem gravidade.';
        case 'bolt':
          if (!from || !to) return 'Escolha a fonte e o alvo.';
          port.play('bolt', { from, to, tone: 'damage', duration: 420 });
          // O impacto chega junto com o projétil, também na câmera lenta da camada.
          setTimeout(() => burst('damage'), 420 / (gpuClock.timeScale || 1));
          return 'Projétil com rastro de brasas da fonte até o alvo, e o impacto na chegada.';
        case 'ripple': if (!selected) return needSelected; port.play('ripple', { at: selected }); return 'Pouso: onda dourada em volta da carta e poeira saindo da base.';
        case 'stack-land': if (!selected) return needSelected; port.play('stackLand', { at: selected, color: c.color || '#f2b54c', depth: 4 }); return 'Pilha: a carta pousa no monte, com onda dupla e faíscas saindo da borda (mais fortes com mais itens).';
        case 'stack-lift': if (!selected) return needSelected; port.play('stackLift', { at: selected, color: c.color || '#f2b54c' }); return 'Pilha: o topo resolve, o contorno acende e uma coluna de luz sobe.';
        case 'counter-break': {
          if (!selected) return needSelected;
          const url = document.querySelector<HTMLElement>(`.field [data-fid="${c.id}"] .face[data-full], .field [data-fid="${c.id}"][data-full]`)?.dataset.full;
          if (!url || !port.play('counterBreak', { at: selected, url, duration: 1170 })) return 'A imagem da carta selecionada ainda não carregou na camada GPU: tente de novo.';
          return 'Anulada: a carta treme enquanto racha e se parte nos pedaços entre as rachaduras, que caem devagar.';
        }
        case 'shatter': if (!selected) return needSelected; port.play('shatter', { at: selected }); return 'Destruída: clarão e estilhaços que caem girando.';
        case 'vortex': if (!selected) return needSelected; port.play('vortex', { at: selected, duration: 820 }); return 'Exilar: o portal em espiral abre, gira e fecha num clarão.';
        case 'gather': if (!selected) return needSelected; port.play('gather', { at: selected, duration: 760 }); return 'Volta do blink: os grãos de luz voltam de todos os lados e a carta acende.';
        case 'ash': if (!selected) return needSelected; port.play('ash', { at: selected }); return 'Sacrificar: brasas e fumaça escura subindo do lugar da carta.';
        case 'motes': if (!selected) return needSelected; port.play('motes', { at: selected, color: c.color || '#f2b54c' }); return 'Habilidade saindo da carta: grãos de luz subindo em volta dela.';
        case 'puff': if (!selected) return needSelected; port.play('puff', { at: selected, size: Math.max(selected.w, selected.h) * 1.6 }); return 'Fumaça do ninjutsu e do sneak.';
        case 'dust': if (!selected) return needSelected; port.play('dust', { at: selected }); return 'Virar: um pouco de poeira na base da carta.';
        case 'flare': if (!selected) return needSelected; port.play('flare', { at: selected, color: c.color || '#a46bff', duration: 900 }); return 'Brilho de chegada: contorno de luz em volta da carta (roxo na reanimada, branco na ficha, dourado na aura).';
        case 'warp': if (!selected) return needSelected; port.play('warp', { at: selected, size: Math.min(Math.max(selected.w, 60), 150) * 1.45 }); return 'Dobra: o rasgo violeta e ciano gira, puxa grãos e se fecha.';
        case 'counter': case 'counter-harm': if (!selected) return needSelected; port.play('counter', { at: selected, harmful: c.kind === 'counter-harm' }); return c.kind === 'counter' ? 'Marcador +1/+1: faíscas verdes para cima.' : 'Marcador −1/−1: faíscas roxas caindo.';
        case 'heal': { const life = center(document.querySelector('#fMeAvatar .life')); if (life) port.play('heal', { at: life }); return 'Ganho de vida: grãos verdes subindo do total de vida.'; }
        case 'mana': { const land = center(document.querySelector('.field.me .slot .bfc')), cost = center(document.querySelector('#fAction')); if (land && cost) port.play('mana', { from: land, to: cost, color: '#63d68f', duration: 620 }); return 'Mana: orbe de luz do terreno até o custo.'; }
        case 'victory': case 'defeat': { const me = center(document.querySelector('#fMeAvatar')); if (me) port.play(c.kind, { at: me }); return c.kind === 'victory' ? 'Vitória: raios dourados e confete.' : 'Derrota: o retrato racha, com cinzas e fumaça.'; }
        case 'dizzy': case 'undizzy': {
          if (!selected) return needSelected;
          const tag = center(document.querySelector(`.field [data-fid="${c.id}"] .tag.zzz`)) ?? undefined;
          port.play(c.kind, { at: selected, tag });
          return c.kind === 'dizzy' ? 'Chegou tonta: as estrelinhas giram em volta e se recolhem no selo do enjoo.' : 'O enjoo passou: as estrelinhas saem do selo e voam embora.';
        }
        case 'charge': {
          if (!selected) return needSelected;
          const middle = document.querySelector('.arena')!.getBoundingClientRect();
          port.play('charge', { at: selected, ahead: selected.cy > middle.top + middle.height / 2 ? -1 : 1 });
          return 'Atacar: riscos de velocidade e poeira atrás do atacante no bote.';
        }
        case 'beam': if (!from || !to) return 'Escolha a fonte e o alvo.'; port.play('beam', { from, to, color: c.color || '#f2b54c' }); return 'Feixe da habilidade (dourado) ou do gatilho (violeta) até o alvo.';
        case 'trail-sparkle': case 'trail-ember': case 'trail-dust': {
          if (!selected) return needSelected;
          const style = c.kind.slice(6) as 'sparkle' | 'ember' | 'dust';
          const mine = !!document.querySelector(`.field.me [data-fid="${c.id}"]`);
          const end = center(document.querySelector(style === 'sparkle' ? (mine ? '#fHand' : '#fOppHand') : `${mine ? '#fMePiles' : '#fOppPiles'} .gy`));
          if (!end) return 'Não achei para onde a carta iria.';
          port.play('trail', { from: selected, to: end, duration: 760, style });
          return style === 'sparkle' ? 'Rastro da devolvida à mão (só o rastro; a carta fica no campo).' : style === 'ember' ? 'Rastro de brasas da sacrificada até o cemitério.' : 'Rastro de poeira da destruída até o cemitério.';
        }
        case 'glint': if (!selected) return needSelected; port.play('glint', { at: selected, color: c.color || '#63d68f' }); return 'Conjurar: grãos na cor da carta se juntam onde ela sai.';
        case 'arrive': if (!selected) return needSelected; port.play('arrive', { at: selected, color: c.color || '#f2b54c' }); return 'Chegada: anel e faíscas (pilha, compra, cemitério, bloqueio, mão reorganizada).';
        case 'streak': if (!from || !to) return 'Escolha a fonte e o alvo.'; port.play('streak', { from, to, duration: 300 }); return 'Golpe: riscos de velocidade da fonte até o alvo.';
        case 'shockwave': {
          if (!selected) return needSelected;
          const table = document.querySelector('.arena')!.getBoundingClientRect();
          port.play('shockwave', { at: selected, color: c.color || '#f2b54c', reach: Math.max(table.width, table.height) * .99 });
          return 'Ultimate: onda de luz na cor do planeswalker atravessando a mesa.';
        }
        case 'crown': case 'crown-lethal': {
          const portrait = center(document.querySelector('#fOppAvatar .portrait') ?? document.querySelector('#fOppAvatar'));
          if (!portrait) return 'Não achei o retrato do oponente.';
          port.play('crownStamp', { at: portrait, size: Math.max(54, Math.min(110, portrait.w * 1.15)), lethal: c.kind === 'crown-lethal' });
          return c.kind === 'crown' ? 'Golpe de comandante: a coroa dourada cai sobre o retrato do oponente, se estampa com um anel e faíscas, e sobe apagando.' : 'Golpe de comandante que chega a 21: a coroa se estampa, estremece, fica vermelha e se parte ao meio, com estilhaços vermelhos.';
        }
        case 'crown-fly': {
          const portrait = center(document.querySelector('#fOppAvatar .portrait') ?? document.querySelector('#fOppAvatar'));
          const counter = center(document.querySelector('.commander-damage b')) ?? center(document.querySelector('#fOppPiles')) ?? center(document.querySelector('#fOppHand'));
          if (!portrait || !counter) return 'Não achei o retrato ou o contador.';
          port.play('crownFly', { from: portrait, to: counter, duration: 520 });
          return 'A coroa pequena sai do retrato e voa em arco até o contador "Dano X/21" (ou, sem ele, até os montes do oponente).';
        }
        case 'mend-gold': if (!selected) return needSelected; port.play('mend', { at: selected, how: 'indestructible' }); return 'Indestrutível: a carta racha a partir do meio e as rachaduras se fecham em luz dourada, das pontas para dentro.';
        case 'mend-green': if (!selected) return needSelected; port.play('mend', { at: selected, how: 'regenerated' }); return 'Regenerou: as rachaduras se fecham em verde e grãos de luz sobem da carta.';
        case 'slash': case 'slash-2': {
          if (!to) return 'Escolha um alvo no campo ou um jogador.';
          port.play('slash', { at: to, dir: from ? Math.atan2(to.cy - from.cy, to.cx - from.cx) : -Math.PI / 2, second: c.kind === 'slash-2' });
          return c.kind === 'slash' ? 'Primeiro golpe: um corte de lâmina atravessa o alvo, de lado para o golpe.' : 'Segundo golpe do golpe duplo: outro corte cruza o primeiro, que ainda aparece apagado.';
        }
        case 'extra-turn': {
          const table = document.querySelector('.arena')!.getBoundingClientRect(), size = Math.max(110, Math.min(170, table.height * .22));
          port.play('extraTurn', { at: { cx: table.left + table.width / 2, cy: table.top + table.height * .62, w: size, h: size }, size, color: c.color || '#f2b54c', duration: 1300 });
          return 'Turno extra: o relógio aparece no meio da mesa, os ponteiros giram para trás deixando rastro e ele se desfaz num anel.';
        }
        case 'echo': {
          const at = pointOf(undefined)!;
          port.play('echo', { at: at.w ? at : { ...at, w: 100, h: 140 }, color: c.color || '#ff7a3d', copies: 4, side: -1, duration: 900 });
          return 'Cópias: contornos de carta saem da pilha em leque (aqui, 4), com faíscas; as cartas e o "×N" vão por cima, na mesa.';
        }
        case 'game-changer': {
          const at = pointOf(undefined)!, card = at.w ? at : { ...at, w: 100, h: 140 };
          port.play('spotlight', { at: card, radius: Math.max(card.w, card.h) * .75 + 30, duration: 2300, strength: .45 });
          port.play('gameChanger', { at: card, to: { cx: card.cx + card.w * .4, cy: card.cy - card.h * .42, w: 14, h: 14 }, duration: 2300 });
          return 'Game Changer: a mesa escurece, o facho de luz cai sobre a carta com poeira dourada, a gema surge girando com faíscas, fica um instante e voa até o canto da carta (a jogada inteira, com a faixa e o selo, está em Jogadas, Valor e Commander).';
        }
        case 'empower': case 'empower-x': {
          const at = pointOf(undefined)!;
          port.play('empower', { at: at.w ? at : { ...at, w: 100, h: 140 }, color: c.color || '#ff7a3d', power: c.kind === 'empower-x' ? 9 : 3, duration: 680 });
          return c.kind === 'empower' ? 'Reforço: grãos de luz convergem em espiral para a carta e um anel estoura dela.' : 'Mágica com X = 9: mais grãos e um anel maior.';
        }
        case 'ward': if (!selected) return needSelected; port.play('ward', { at: selected, from: pointOf(c.source) }); return 'Ward disparou: a cúpula de favos sobe em volta da carta e o golpe bate nela do lado da Fonte (sem Fonte, de cima).';
        case 'ward-held': if (!selected) return needSelected; port.play('wardEnd', { at: selected, held: true }); return 'Ward segurou: a cúpula acende inteira, incha e se desfaz em luz.';
        case 'ward-paid': if (!selected) return needSelected; port.play('wardEnd', { at: selected, held: false }); return 'Ward pago: a cúpula aparece apagada, pisca, trinca e cai em cacos.';
        case 'sweep': {
          const me = center(document.querySelector('#fMeAvatar')), table = document.querySelector('.arena')!.getBoundingClientRect();
          if (!me) return 'Não achei o seu retrato.';
          const reach = Math.max(...[[table.left, table.top], [table.right, table.top], [table.left, table.bottom], [table.right, table.bottom]].map(([x, y]) => Math.hypot(x! - me.cx, y! - me.cy)));
          port.play('sweep', { from: me, reach, travel: 960, style: (c.color || 'W') as any });
          return 'Limpa campo: a mesa escurece e a onda na cor da mágica sai do seu retrato e varre a mesa (só a onda; as jogadas da seção Limpa campo mostram as cartas saindo).';
        }
      }
    },
    reduce: c => { reduce = !!c.value; if (reduce) document.head.append(still); else still.remove(); return reduce ? 'Reduzir movimento ligado nesta página.' : 'Movimento normal.'; },
  };

  // Jogadas simuladas (effectsLabPlays.ts): montam a mesa e encadeiam os eventos como numa partida.
  const labPlays = createLabPlays({
    ME, OPP, state: () => state, player, newId: () => nextId++, add, card, creature, emit, flush, damage, settle, lifeChange, leave,
    combat: (attacker, target) => combat(attacker, target), run: c => { commands[c.cmd]?.(c); },
  });
  commands.play = c => c.kind === 'all' ? labPlays.startAll() : labPlays.start(c.kind) ?? 'Jogada desconhecida.';

  function report(note?: string) {
    const kind = (c: any) => c.faceDown ? 'virada para baixo' : c.planeswalker ? 'planeswalker' : c.creature ? 'criatura' : c.land ? 'terreno' : c.attachedTo ? 'presa' : 'permanente';
    parent.postMessage({ lab: 'board', note, selected: lastAdded, players: players.map(p => ({ id: p.id, name: p.name, life: p.life })),
      cards: all().map((c: any) => ({ id: c.id, name: c.faceDown ? 'Carta virada para baixo' : c.name, side: c.controller === ME ? 'me' : 'opp', kind: kind(c), creature: !!c.creature,
        keywords: c.keywords ?? [], tapped: !!c.tapped, sick: !!c.sick, token: !!c.token, faceDown: !!c.faceDown, phasedOut: !!c.phasedOut, cantAttack: !!c.cantAttack, cantBlock: !!c.cantBlock, unblockable: !!c.unblockable, blockLimited: !!c.blockLimited,
        targeted: state.stack.some((s: any) => s.labTarget === c.id), preventDamage: !!c.preventDamage, P1P1: !!c.counters?.P1P1, M1M1: !!c.counters?.M1M1, copyOf: !!c.copyOf, commander: commanderFlag.has(c.id) })) }, '*');
  }

  const view = createForgeTableView(document.querySelector('#table')!, { onExit() { location.reload(); }, onRematch() { location.reload(); } });
  const client: any = { state: null, connected: true, send() {} };
  setup();
  client.state = state;
  view.attach(client, []);
  flush();
  window.addEventListener('message', ({ data }) => {
    if (!data?.cmd || !commands[data.cmd]) return;
    lastAdded = undefined;
    const note = commands[data.cmd](data);
    flush();
    if (note) report(note);
  });
  // Para ver ou fotografar um movimento: ?mesa&jogar=land,creature joga da mão, uma a cada 2,5 s (a primeira leva de eventos
  // da página não é apresentada, então jogue duas vezes). &lento=10 deixa a mesa dez vezes mais devagar (a camada GPU junto), e &gpu=0 ou &gpu=1 escolhe os efeitos em CSS ou na GPU. Além das jogadas da
  // mão, aceita move:<movimento> (na sua primeira criatura, como move:attack ou move:destroy), tokens:<quantas> e x:<movimento da
  // 0.117.0> (block, fight, scry, coin, die, shuffle, attach, control, transform, counters, lore, search, reanimate, flashback,
  // commander, ability, pay, float, opening, mulligan, reveal, win, lose), jogada:<nome> (as jogadas simuladas de effectsLabPlays.ts) cheio (o "Campo cheio" do painel, para medir com a mesa
  // lotada: scripts/medir-efeitos.mjs) e pausa (nada: a mesa parada). Para medir um efeito de cada vez (scripts/medir-cada-efeito.mjs):
  // gpu:<efeito> (o efeito sozinho na camada GPU, na sua primeira criatura ou dela até o oponente), dano:<tipo> (burn, lethal, combat…),
  // momento:<legend|big|commander>, walker:<plus|ult|enter>, turno e estado:<chave> (o estado em todas as criaturas, como estado:sick ou estado:FLYING).
  const plays = ['deal', ...(params.get('jogar')?.split(',') ?? [])];
  const firstCreature = () => player(ME).battlefield.find((x: any) => x.creature)?.id;
  const run = (play: string) => {
    const [cmd, arg] = play.split(':');
    if (cmd === 'move') window.postMessage({ cmd, kind: arg, id: firstCreature() }, '*');
    else if (cmd === 'gpu') window.postMessage({ cmd, kind: arg, id: firstCreature(), source: { card: firstCreature() }, target: { player: OPP } }, '*');
    else if (cmd === 'dano') window.postMessage({ cmd: 'damage', kind: arg, amount: 3, source: { card: firstCreature() }, target: { player: OPP } }, '*');
    else if (cmd === 'momento') window.postMessage({ cmd: 'moment', kind: arg }, '*');
    else if (cmd === 'walker') window.postMessage({ cmd, kind: arg, side: player(ME).battlefield.some((x: any) => x.planeswalker) || arg === 'enter' ? 'me' : 'opp' }, '*');
    else if (cmd === 'turno') window.postMessage({ cmd: 'turn' }, '*');
    else if (cmd === 'estado') window.postMessage({ cmd: 'state-all', key: arg }, '*');
    else if (cmd === 'x') window.postMessage({ cmd: 'extra', kind: arg, side: 'me' }, '*');
    else if (cmd === 'tokens') window.postMessage({ cmd, side: 'me', n: arg }, '*');
    else if (cmd === 'cheio') window.postMessage({ cmd: 'full' }, '*');
    else if (cmd === 'jogada') window.postMessage({ cmd: 'play', kind: arg }, '*');
    else if (cmd === 'pausa') return;
    else window.postMessage({ cmd: 'hand', kind: cmd }, '*');
  };
  if (plays.length > 1) plays.forEach((play, i) => realTimeout(() => run(play), 600 + i * 2500));
  // Para quem encadeia as jogadas de fora, com o seu próprio ritmo (o teste de desempenho, benchmark.ts): `lab.run('jogada:bolt')`
  // aceita o mesmo que o ?jogar, `lab.duration('bolt')` diz quanto a jogada leva, e `lab.effects()` a opção de Efeitos e o degrau de agora.
  (window as any).lab = { run, duration: (key: string) => labPlays.duration(key), effects: () => ({ level: effectsLevel(), tier: effectsTier() }) };
}

// ---------------------------------------------------------------- painel
/** Os efeitos da camada pelo nome que o jogador entende (a lista do que cada degrau desliga). */
const EFFECT_LABELS: Record<string, string> = {
  burst: 'faíscas do dano', bolt: 'projétil com rastro', ripple: 'onda do pouso', shatter: 'estilhaços da destruída', shockwave: 'onda do ultimate', sweep: 'onda do limpa campo', ward: 'cúpula do ward', wardEnd: 'desfecho do ward', mend: 'rachaduras que se fecham', slash: 'corte do primeiro golpe', crownStamp: 'coroa do golpe de comandante', crownFly: 'coroa voando ao contador', extraTurn: 'relógio do turno extra', echo: 'eco das cópias', empower: 'energia do reforço e do X',
  vortex: 'portal do exílio', gather: 'volta do blink', ash: 'cinzas do sacrifício', motes: 'grãos da habilidade', puff: 'fumaça do ninja', dust: 'poeira ao virar',
  charge: 'riscos do ataque', beam: 'feixe da habilidade', trail: 'rastro do voo', glint: 'redemoinho ao conjurar', arrive: 'anel de chegada', streak: 'risco do golpe',
  mana: 'orbe de mana', flare: 'brilho de chegada', warp: 'rasgo da dobra', counter: 'faíscas do marcador', heal: 'ganho de vida', dizzy: 'estrelinhas do enjoo',
  undizzy: 'estrelinhas indo embora', coin: 'moeda', die: 'dado', victory: 'vitória', defeat: 'derrota', spotlight: 'mesa escurecendo da mágica grande', legend: 'raios da lendária', gameChanger: 'facho e gema do Game Changer',
  arrowBirth: 'seta de alvo nascendo', shuriken: 'shuriken', shuffle: 'embaralhar', scry: 'vidência', flight: 'carta voando', tally: 'objeto do marcador de jogador', cardTurn: 'carta mudando de face',
};
/** O que cada degrau desliga, lido da lista do regulador (TIER1_CUTS), para conferir à mão. */
function tierList() {
  const cuts = Object.entries(TIER1_CUTS).map(([name, to]) => `${EFFECT_LABELS[name] ?? name} (${to === 'css' ? 'versão simples' : 'desligado'})`);
  return [
    '<li><b>E0</b>: todos os efeitos.</li>',
    `<li><b>E1</b>: faíscas pela metade${cuts.length ? `; sem ${cuts.join(', ')}` : ''}; as animações contínuas das permanentes paradas (vento do voar, seiva do vínculo, aberração do enjoo, mira e luz da seta de alvo). Golpe letal e ultimate inteiros.</li>`,
    '<li><b>E2</b>: o E1, mais a mesa viva parada e sem a câmera aproximando.</li>',
    '<li><b>E3</b>: os efeitos leves, em CSS.</li>',
  ].join('');
}

function panel() {
  document.title = 'Laboratório de efeitos';
  document.body.innerHTML = '';
  const css = document.createElement('style');
  css.textContent = `
    body { margin: 0; background: #070b14; color: #e9eef7; font: 500 13px/1.4 system-ui, sans-serif; display: flex; height: 100dvh; overflow: hidden; }
    #lab { width: 300px; flex: none; overflow: auto; padding: 12px 14px 40px; box-sizing: border-box; background: #0c1222; border-right: 1px solid #f2b54c44; }
    #lab h1 { font-size: 15px; color: #f2b54c; margin: 0 0 4px; } #lab h2 { font-size: 11px; color: #9aa5bb; text-transform: uppercase; letter-spacing: .06em; margin: 14px 0 6px; }
    #lab p { margin: 0 0 6px; color: #c7cfdd; } #lab p.play-group { margin: 10px 0 3px; color: #9aa5bb; font-weight: 600; } #note { min-height: 36px; color: #ffe2a0; }
    #lab select, #lab input[type=number], #lab input[type=text] { width: 100%; box-sizing: border-box; margin: 2px 0 6px; padding: 5px 6px; border-radius: 6px; border: 1px solid #ffffff30; background: #131d30; color: inherit; font: inherit; }
    #lab button { margin: 2px 2px 2px 0; padding: 5px 9px; border-radius: 7px; border: 1px solid #ffffff30; background: #ffffff10; color: inherit; font: 600 12px system-ui; cursor: pointer; }
    #lab button:hover { background: #ffffff22; } #lab button.on { border-color: #f2b54c; color: #ffe2a0; }
    #lab label.chk { display: inline-flex; align-items: center; gap: 4px; width: 48%; margin: 1px 0; font-size: 12px; }
    #lab .row { display: flex; gap: 6px; } #lab .row > * { flex: 1; }
    #stage { flex: 1; position: relative; display: grid; place-items: center; overflow: hidden; background: repeating-linear-gradient(45deg, #0a0f1b 0 12px, #0c1220 12px 24px); }
    #frame { border: 0; background: #000; box-shadow: 0 0 0 1px #ffffff22, 0 20px 50px #000a; transform-origin: 50% 50%; }
    #size { position: absolute; top: 8px; right: 10px; font-size: 11px; color: #9aa5bb; }
    /* Tela estreita (celular em pé): a mesa em cima e o painel embaixo, rolando. */
    @media (max-width: 720px) {
      body { flex-direction: column; }
      #stage { order: -1; min-height: 0; }
      #lab { width: auto; height: 45dvh; border-right: 0; border-top: 1px solid #f2b54c44; }
    }${NEW_BUTTON_CSS}`;
  document.head.append(css);
  const lab = document.createElement('aside'); lab.id = 'lab';
  const stage = document.createElement('div'); stage.id = 'stage';
  const frame = document.createElement('iframe'); frame.id = 'frame'; frame.title = 'Mesa'; frame.src = `${location.pathname}?mesa`;
  const sizeTag = document.createElement('span'); sizeTag.id = 'size';
  stage.append(frame, sizeTag); document.body.append(lab, stage);

  const opt = (value: string, text: string) => `<option value="${value}">${text}</option>`;
  lab.innerHTML = `
    <h1>Laboratório de efeitos</h1><p id="note">Monte o campo, escolha fonte e alvo e dispare os efeitos.</p>
    <h2>Jogadas</h2>
    <p>Cada uma monta a mesa e encadeia os efeitos na ordem de uma partida. As seções abaixo disparam um efeito de cada vez.</p>
    ${playButtons()}<div><button data-play="all">Todas em sequência</button></div>
    <h2>Campo</h2>
    <div class="row"><select id="side">${opt('me', 'Você')}${opt('opp', 'Oponente')}</select></div>
    <select id="template">${Object.entries(TEMPLATES).map(([k, [name]]) => opt(k, name)).join('')}</select>
    <button data-c="add">Adicionar</button><button data-c="remove">Remover selecionada</button><button data-c="clear">Limpar campo</button><button data-c="full">Campo cheio</button><button data-c="reset">Recomeçar</button>
    <h2>Permanente selecionada</h2><select id="selected"></select>
    <div id="toggles"></div>
    <div class="row"><input type="text" id="ward" value="{2}" title="Custo do ward" aria-label="Custo do ward"><input type="text" id="protection" value="red" title="Proteção contra (red, black, artifact…)" aria-label="Proteção contra"></div>
    <h2>Dano (item 15)</h2>
    <label>Fonte</label><select id="source"></select><label>Alvo</label><select id="target"></select>
    <label>Quantidade</label><input type="number" id="amount" value="3" min="1" max="20">
    ${[['burn', 'Mágica'], ['combat', 'Combate'], ['trample', 'Atropelar'], ['double', 'Golpe duplo'], ['first', 'Iniciativa'], ['deathtouch', 'Toque mortífero'], ['lifelink', 'Vínculo'], ['infect', 'Infectar'], ['wither', 'Murchar'], ['prevented', 'Prevenido'], ['protected', 'Proteção do jogador'], ['divided', 'Dividido'], ['pain', 'Dor'], ['drain', 'Perder vida'], ['lethal', 'Letal']]
      .map(([k, t]) => `<button data-d="${k}">${t}</button>`).join('')}
    <h2>Movimento (item 16, na selecionada)</h2>
    ${[['destroy', 'Destruir'], ['sacrifice', 'Sacrificar'], ['tap', 'Virar/desvirar'], ['attack', 'Atacar'],['tap-all', 'Virar tudo do lado'], ['untap-all', 'Desvirar tudo (onda)'], ['blink', 'Blink'], ['bounce', 'Devolver à mão'], ['exile', 'Exilar'], ['trigger', 'Gatilho → alvo'], ['ability', 'Habilidade → alvo'], ['ninjutsu', 'Ninjutsu'], ['sneak', 'Sneak']]
      .map(([k, t]) => `<button data-m="${k}">${t}</button>`).join('')}
    <h2>Moer (item 24, do lado escolhido em Campo)</h2>
    ${[['1', 'Moer 1'], ['3', 'Moer 3'], ['10', 'Moer 10']].map(([n, t]) => `<button data-mill="${n}">${t}</button>`).join('')}<button data-mill="2" data-surveil="1">Vidência 2 (cemitério)</button>
    <h2>Fichas (item 43, do lado escolhido em Campo)</h2>
    ${[['1', 'Criar 1'], ['3', 'Criar 3'], ['8', 'Criar 8'], ['20', 'Criar 20']].map(([n, t]) => `<button data-tokens="${n}">${t}</button>`).join('')}<button data-tokens="4" data-mixed="1">4 fichas mistas</button>
    <h2>Planeswalker (item 80, do lado escolhido em Campo)</h2>
    ${[['enter', 'Entrar (Jace)'], ['enter-gold', 'Entrar (multicolor)'], ['plus', '+2'], ['zero', '0'], ['minus', '−1'], ['ult', 'Ultimate (−10)']].map(([k, t]) => `<button data-walker="${k}">${t}</button>`).join('')}
    <h2>Dobra (item 86)</h2>
    ${[['cast', 'Conjurar por dobra'], ['back', 'Fim do turno: volta ao exílio']].map(([k, t]) => `<button data-warp="${k}">${t}</button>`).join('')}
    <h2>Jogar da mão</h2>
    ${[['land', 'Jogar terreno'], ['creature', 'Conjurar criatura'], ['countered', 'Conjurar e anular'], ['bolt', 'Lightning Bolt da mão'], ['draw', 'Comprar'], ['deal', 'Encher a mão']].map(([k, t]) => `<button data-hand="${k}">${t}</button>`).join('')}
    <h2>Movimentos da 0.117.0 (na selecionada, ou do lado escolhido)</h2>
    ${[['block', 'Bloquear'], ['fight', 'Lutar'], ['scry', 'Vidência 3'], ['coin', 'Moeda'], ['coinEdge', 'Moeda em pé'], ['die', 'Dado d20'], ['shuffle', 'Embaralhar'], ['attach', 'Equipar'], ['control', 'Trocar de controle'],
       ['transform', 'Transformar'], ['counters', '+1/+1 em três'], ['lore', 'Saga: capítulo'], ['search', 'Buscar no grimório'], ['reanimate', 'Reanimar'], ['flashback', 'Conjurar do cemitério'],
       ['commander', 'Comandante (ida e volta)'], ['ability', 'Habilidade (se ergue)'], ['pay', 'Pagar com terrenos'], ['float', 'Gerar mana (reserva)'], ['opening', 'Mão inicial'], ['mulligan', 'Mulligan'], ['reveal', 'Revelar'], ['win', 'Vitória'], ['lose', 'Derrota']]
      .map(([k, t]) => `<button data-x="${k}">${t}</button>`).join('')}
    <h2>Objetos 3D (item 140, do lado escolhido em Campo)</h2>
    <p>Dados, moeda e medalhões em 3D de verdade na camada GPU. A vitória põe o brasão em você; a derrota, no oponente.</p>
    <div>${[['d2', 'd2'], ['d4', 'd4'], ['d6', 'd6'], ['d8', 'd8'], ['d10', 'd10'], ['d12', 'd12'], ['die', 'd20'], ['d100', 'd100'], ['coin', 'Moeda']].map(([k, t]) => `<button data-x="${k}">${t}</button>`).join('')}</div>
    <div><button data-c="day-night">Dia e noite</button><button data-holder="monarch">Monarca</button><button data-holder="initiative">Dianteira</button><button data-walker="emblem">Emblema</button>${[['win', 'Vitória (brasão)'], ['lose', 'Derrota (brasão do oponente)']].map(([k, t]) => `<button data-x="${k}">${t}</button>`).join('')}</div>
    <div>${[['Treasure', 'Tesouro'], ['Clue', 'Pista'], ['Food', 'Comida'], ['Blood', 'Sangue'], ['all', 'As quatro (só 3 ganham o objeto)']].map(([k, t]) => `<button data-trinket="${k}">${t}</button>`).join('')}</div>
    <div>${[['POISON', 'Veneno'], ['ENERGY', 'Energia'], ['EXPERIENCE', 'Experiência'], ['RAD', 'Radiação']].map(([k, t]) => `<button data-tally="${k}">${t}</button>`).join('')}<button data-tally="POISON" data-near="1">Veneno perto de matar</button><button data-tally="clear">Zerar marcadores</button></div>
    <div><button data-dungeon="room">Masmorra: próxima sala</button><button data-dungeon="done">Masmorra: completar</button></div>
    <p>A carta que muda de face sobe e vira de verdade: use Transformar (acima) ou marque e desmarque "Virada para baixo" na selecionada.</p>
    <div>Degrau do automático: ${[0, 1, 2, 3].map(n => `<button data-tier="${n}">${n}</button>`).join('')}</div>
    <h2>Efeitos na GPU (item 125)</h2>
    <p>Desenhados direto na camada GPU, sem mudar a partida. Impactos e projétil usam Fonte e Alvo da seção Dano; pouso, estilhaços e ultimate, a permanente selecionada.</p>
    <p id="gpuStatus">Camada GPU: …</p>
    <div>${[['1', 'GPU'], ['0', 'CSS (leves)']].map(([k, t]) => `<button data-gpu-version="${k}">${t}</button>`).join('')}</div>
    ${[['burst', 'Impacto'], ['heavy', 'Golpe pesado'], ['lethal', 'Golpe letal'], ['wither', 'Murchar/veneno'], ['loyalty', 'Lealdade'], ['shield', 'Prevenido'], ['bolt', 'Projétil → alvo'], ['ripple', 'Pouso'], ['shatter', 'Estilhaços']]
      .map(([k, t]) => `<button data-gpu="${k}">${t}</button>`).join('')}
    ${[['#f2b54c', 'Ultimate (dourado)'], ['#6fb8ff', 'Ultimate (azul)'], ['#b07cff', 'Ultimate (preto)'], ['#ff7a4d', 'Ultimate (vermelho)'], ['#63d68f', 'Ultimate (verde)']]
      .map(([k, t]) => `<button data-gpu="shockwave" data-color="${k}">${t}</button>`).join('')}
    <p>Limpa campo (a onda sai do seu retrato):</p>
    ${[['W', 'Branco (luz)'], ['U', 'Azul (maré)'], ['B', 'Preto (névoa)'], ['R', 'Vermelho (fogo)'], ['G', 'Verde (folhas)'], ['M', 'Várias cores'], ['C', 'Incolor (prata)']]
      .map(([k, t]) => `<button data-gpu="sweep" data-color="${k}">${t}</button>`).join('')}
    <p>Proteção contra alvos (ward), na permanente selecionada; o golpe vem da Fonte da seção Dano:</p>
    ${[['ward', 'Ward disparou'], ['ward-held', 'Ward segurou'], ['ward-paid', 'Ward pago']].map(([k, t]) => `<button data-gpu="${k}">${t}</button>`).join('')}
    <p>Aguentar e cortar: as rachaduras na permanente selecionada; o corte no Alvo, vindo da Fonte:</p>
    ${[['mend-gold', 'Indestrutível'], ['mend-green', 'Regenerou'], ['slash', 'Primeiro golpe'], ['slash-2', 'Golpe duplo (2º)']].map(([k, t]) => `<button data-gpu="${k}">${t}</button>`).join('')}
    <p>Golpe de comandante (a coroa no retrato do oponente e o voo até o "Dano X/21"; a jogada inteira está em Jogadas, Valor e Commander):</p>
    ${[['crown', 'Coroa no retrato'], ['crown-lethal', 'Coroa partida (21)'], ['crown-fly', 'Coroa voando ao contador']].map(([k, t]) => `<button data-gpu="${k}">${t}</button>`).join('')}
    <p>Mágicas (o relógio no meio da mesa; o eco, a energia e a gema do Game Changer, na pilha ou no meio da mesa):</p>
    ${[['extra-turn', 'Turno extra'], ['echo', 'Cópias (eco)'], ['empower', 'Reforço'], ['empower-x', 'X = 9'], ['game-changer', 'Game Changer'], ['stack-land', 'Pilha: pouso'], ['stack-lift', 'Pilha: saída'], ['counter-break', 'Anulada se parte']].map(([k, t]) => `<button data-gpu="${k}">${t}</button>`).join('')}
    <p>Movimento (na permanente selecionada; o feixe vai da Fonte ao Alvo):</p>
    ${[['vortex', 'Exilar (portal)'], ['gather', 'Volta do blink'], ['ash', 'Sacrificar'], ['trail-ember', 'Rastro: sacrificada'], ['trail-dust', 'Rastro: destruída'], ['trail-sparkle', 'Rastro: devolvida'],
       ['charge', 'Atacar'], ['dust', 'Virar'], ['puff', 'Fumaça do ninja'], ['motes', 'Habilidade (grãos)'], ['dizzy', 'Chegou tonta (enjoo)'], ['undizzy', 'O enjoo passou'],
       ['flare', 'Brilho de chegada'], ['warp', 'Dobra'], ['counter', 'Marcador +1/+1'], ['counter-harm', 'Marcador −1/−1'], ['heal', 'Ganho de vida'], ['mana', 'Mana até o custo'], ['victory', 'Vitória'], ['defeat', 'Derrota']]
      .map(([k, t]) => `<button data-gpu="${k}">${t}</button>`).join('')}<button data-gpu="motes" data-color="#9b7bff">Gatilho (grãos)</button><button data-gpu="beam">Feixe: habilidade</button><button data-gpu="glint">Conjurar (redemoinho)</button><button data-gpu="arrive">Chegada (anel)</button><button data-gpu="arrive" data-color="#9b7bff">Chegada no cemitério</button><button data-gpu="streak">Golpe (riscos)</button><button data-gpu="beam" data-color="#9b7bff">Feixe: gatilho</button>
    <p>Os botões da seção Movimento (item 16) já usam esses efeitos quando a camada está pronta. Ligar e desligar "Enjoo de invocação" na permanente selecionada mostra a aberração de cor e solta as estrelinhas ao ligar e ao desligar.</p>
    <div>Câmera lenta só da camada: ${[['1', '1×'], ['4', '4×'], ['10', '10×']].map(([k, t]) => `<button data-gpu-slow="${k}">${t}</button>`).join('')}<button data-gpu="freeze">Congelar</button></div>
    <h2>Degraus do automático (item 134)</h2>
    <p>Põe a mesa num degrau do Efeitos: automático, como se os quadros tivessem caído. Com a versão GPU escolhida acima, o degrau fica onde você pôs; sem ela, o regulador pode mudá-lo de novo.</p>
    <div>${[0, 1, 2, 3].map(n => `<button data-tier="${n}">E${n}</button>`).join('')}</div>
    <ul id="tiers" style="margin:4px 0 0;padding-left:18px">${tierList()}</ul>
    <h2>Momentos e mesa viva (itens 125 e 131)</h2>
    <p>A mesa viva só aparece com a camada GPU. O Tour roda os efeitos em sequência (toque de novo para parar).</p>
    <button data-tour>Tour: todos os efeitos</button>
    <div><button data-c="turn">Passar o turno</button><button data-c="life-low">Vida baixa</button><button data-c="life-full">Vida cheia</button></div>
    <div><button data-moment="legend">Lendária entrando</button><button data-moment="commander">Comandante entrando</button><button data-moment="big">Mágica de valor 6</button><button data-walker="ult">Ultimate</button><button data-hand="bolt">Seta de alvo (Bolt)</button><button data-c="hold">Decisão esperando</button></div>
    <h2>Mão revelada (item 41)</h2>
    ${[['all', 'Revelar a mão do oponente'], ['one', 'Só uma carta à vista'], ['none', 'Esconder de novo']].map(([k, t]) => `<button data-reveal="${k}">${t}</button>`).join('')}
    <h2>Aparência e tela</h2>
    <select id="style">${opt('full', 'Imagem completa')}${opt('art', 'Arte e texto')}${opt('arena', 'Arena')}</select>
    <label class="chk" style="width:100%"><input type="checkbox" id="reduce"> Reduzir movimento (só nesta página)</label>
    <div>${[['desktop', 'Computador'], ['tablet', 'Tablet'], ['phone', 'Celular deitado']].map(([k, t]) => `<button data-s="${k}">${t}</button>`).join('')}</div>`;

  // Os botões novos desta versão (ou da próxima) ganham o selo "novo" (effectsLabNew.ts).
  markNewButtons(lab);
  const $ = <T extends HTMLElement>(id: string) => lab.querySelector<T>(`#${id}`)!;
  lab.querySelector('#toggles')!.innerHTML = [...KEYWORDS, ...STATES].map(([k, t]) => `<label class="chk"><input type="checkbox" data-t="${k}"> ${t}</label>`).join('');
  let board: any = { cards: [], players: [] };
  const send = (cmd: Command) => frame.contentWindow?.postMessage(cmd, '*');
  const ref = (value: string) => value.startsWith('p') ? { player: Number(value.slice(1)) } : value === 'spell' ? { spell: true } : { card: Number(value.slice(1)) };
  const selectedId = () => Number($<HTMLSelectElement>('selected').value || NaN);

  function fill(select: HTMLSelectElement, items: [string, string][], keep: string) {
    select.innerHTML = items.map(([v, t]) => opt(v, t)).join('');
    if (items.some(([v]) => v === keep)) select.value = keep;
  }
  function syncToggles() {
    const c = board.cards.find((x: any) => x.id === selectedId());
    lab.querySelectorAll<HTMLInputElement>('[data-t]').forEach(box => {
      const k = box.dataset.t!;
      box.checked = !!c && (c.keywords.includes(k) || !!c[k]);
      box.disabled = !c;
    });
  }
  window.addEventListener('message', ({ data }) => {
    if (data?.lab !== 'board') return;
    board = data;
    if (data.note) $('note').textContent = data.note;
    const cards: [string, string][] = data.cards.map((c: any) => [`c${c.id}`, `${c.side === 'me' ? 'Você' : 'Oponente'}: ${c.name} (${c.kind})`]);
    const people: [string, string][] = data.players.map((p: any) => [`p${p.id}`, `Jogador: ${p.name} (${p.life} de vida)`]);
    const keepSel = data.selected !== undefined ? String(data.selected) : $<HTMLSelectElement>('selected').value;
    fill($('selected'), cards.map(([v, t]) => [v.slice(1), t]), keepSel);
    fill($('source'), [['spell', 'Mágica: Lightning Bolt'], ...cards], $<HTMLSelectElement>('source').value || `c${data.cards.find((c: any) => c.side === 'me' && c.creature)?.id}`);
    fill($('target'), [...people, ...cards], $<HTMLSelectElement>('target').value || `p${data.players[1]?.id}`);
    syncToggles();
  });
  $('selected').addEventListener('change', syncToggles);
  // Tour (item 131): toca os botões do painel um depois do outro, com tempo para cada efeito terminar.
  const TOUR: [string, number][] = [
    ['[data-c="reset"]', 1500], ['[data-hand="land"]', 2600], ['[data-hand="creature"]', 3000], ['[data-hand="bolt"]', 3200],
    ['[data-x="scry"]', 2400], ['[data-x="shuffle"]', 1800], ['[data-mill="3"]', 2800], ['[data-tokens="3"]', 2600], ['[data-trinket="all"]', 2600],
    ['[data-x="coin"]', 2400], ['[data-x="die"]', 2400], ['[data-x="d100"]', 2400], ['[data-moment="legend"]', 3600], ['[data-moment="big"]', 3800],
    ['[data-walker="enter"]', 2400], ['[data-walker="ult"]', 3400], ['[data-walker="emblem"]', 2400], ['[data-c="turn"]', 2800], ['[data-c="life-low"]', 3400],
    ['[data-c="life-full"]', 1600], ['[data-c="day-night"]', 600], ['[data-c="day-night"]', 2400], ['[data-c="day-night"]', 2400],
    ['[data-holder="monarch"]', 1600], ['[data-holder="monarch"]', 2200], ['[data-holder="initiative"]', 1600], ['[data-holder="initiative"]', 2200],
    ['[data-x="d2"]', 2400], ['[data-x="d6"]', 2400], ['[data-x="win"]', 3200],
  ];
  let touring = 0;
  function tour(button: HTMLButtonElement) {
    clearTimeout(touring);
    if (button.classList.toggle('on')) {
      const step = (i: number) => {
        if (i >= TOUR.length) { button.classList.remove('on'); return; }
        const [selector, wait] = TOUR[i]!;
        lab.querySelector<HTMLButtonElement>(selector)?.click();
        touring = window.setTimeout(() => step(i + 1), wait);
      };
      step(0);
    }
  }
  lab.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.tour !== undefined) { tour(b); return; }
    if (b.dataset.play) { send({ cmd: 'play', kind: b.dataset.play }); return; }
    if (b.dataset.moment) send({ cmd: 'moment', kind: b.dataset.moment });
    if (b.dataset.c) send({ cmd: b.dataset.c, side: $<HTMLSelectElement>('side').value, template: $<HTMLSelectElement>('template').value, id: selectedId(), attachTo: selectedId() });
    if (b.dataset.d) send({ cmd: 'damage', kind: b.dataset.d, source: ref($<HTMLSelectElement>('source').value), target: ref($<HTMLSelectElement>('target').value), amount: $<HTMLInputElement>('amount').value });
    if (b.dataset.m) send({ cmd: 'move', kind: b.dataset.m, id: selectedId(), target: ref($<HTMLSelectElement>('target').value) });
    if (b.dataset.mill) send({ cmd: 'mill', side: $<HTMLSelectElement>('side').value, n: b.dataset.mill, surveil: !!b.dataset.surveil });
    if (b.dataset.tokens) send({ cmd: 'tokens', side: $<HTMLSelectElement>('side').value, n: b.dataset.tokens, mixed: !!b.dataset.mixed });
    if (b.dataset.warp) send({ cmd: 'warp', kind: b.dataset.warp });
    if (b.dataset.walker) send({ cmd: 'walker', kind: b.dataset.walker, side: $<HTMLSelectElement>('side').value, id: selectedId() });
    if (b.dataset.holder) send({ cmd: 'holder', kind: b.dataset.holder });
    if (b.dataset.tier) send({ cmd: 'tier', n: b.dataset.tier });
    if (b.dataset.dungeon) send({ cmd: 'dungeon', kind: b.dataset.dungeon, side: $<HTMLSelectElement>('side').value });
    if (b.dataset.tally) send({ cmd: 'tally', kind: b.dataset.tally, near: !!b.dataset.near, side: $<HTMLSelectElement>('side').value });
    if (b.dataset.trinket) send({ cmd: 'trinkets', kind: b.dataset.trinket, side: $<HTMLSelectElement>('side').value });
    if (b.dataset.reveal) send({ cmd: 'reveal', kind: b.dataset.reveal });
    if (b.dataset.x) send({ cmd: 'extra', kind: b.dataset.x, id: selectedId(), side: $<HTMLSelectElement>('side').value });
    if (b.dataset.hand) send({ cmd: 'hand', kind: b.dataset.hand });
    if (b.dataset.gpu) send({ cmd: 'gpu', kind: b.dataset.gpu, id: selectedId(), color: b.dataset.color, source: ref($<HTMLSelectElement>('source').value), target: ref($<HTMLSelectElement>('target').value) });
    if (b.dataset.gpuSlow) { send({ cmd: 'gpu', kind: 'slow', value: b.dataset.gpuSlow }); lab.querySelectorAll<HTMLButtonElement>('[data-gpu-slow]').forEach(x => x.classList.toggle('on', x === b)); }
    if (b.dataset.gpuVersion) {
      // Trocar de versão recarrega a mesa (o campo volta ao começo).
      gpuVersion = b.dataset.gpuVersion;
      frame.src = `${location.pathname}?mesa&gpu=${gpuVersion}`;
      syncGpu();
    }
    if (b.dataset.tier) {
      (frame.contentWindow as any)?.gpu?.setTier(Number(b.dataset.tier));
      lab.querySelectorAll<HTMLButtonElement>('[data-tier]').forEach(x => x.classList.toggle('on', x === b));
    }
    if (b.dataset.s) resize(b.dataset.s);
  });
  lab.addEventListener('change', e => {
    const t = e.target as HTMLInputElement;
    if (t.dataset.t) send({ cmd: 'toggle', id: selectedId(), key: t.dataset.t, value: t.checked, ward: $<HTMLInputElement>('ward').value, protection: $<HTMLInputElement>('protection').value });
    if (t.id === 'style') send({ cmd: 'style', value: t.value });
    if (t.id === 'reduce') send({ cmd: 'reduce', value: t.checked });
  });

  // Situação da camada GPU da mesa no quadro, lida a cada meio segundo.
  let gpuVersion = '';
  function syncGpu() {
    const gpu = (frame.contentWindow as any)?.gpu;
    const stats = gpu?.stats?.();
    $('gpuStatus').textContent = gpuVersion === '0' ? 'Camada GPU: desligada (?gpu=0), efeitos em CSS.'
      : gpu?.ready?.() ? `Camada GPU: pronta · ${stats?.live ?? 0} efeitos vivos · ${stats?.frames ?? 0} quadros desenhados`
        : 'Camada GPU: carregando, ou desligada (efeitos leves ou reduzir movimento).';
    lab.querySelectorAll<HTMLButtonElement>('[data-gpu-version]').forEach(x => x.classList.toggle('on', x.dataset.gpuVersion === (gpuVersion || '1')));
  }
  setInterval(syncGpu, 500);
  const SIZES: Record<string, [number, number] | null> = { desktop: null, tablet: [1024, 768], phone: [844, 390] };
  let size = 'desktop';
  function resize(next = size) {
    size = next;
    const box = stage.getBoundingClientRect();
    const [w, h] = SIZES[size] ?? [box.width, box.height];
    frame.style.width = `${w}px`; frame.style.height = `${h}px`;
    const scale = Math.min(1, (box.width - 24) / w, (box.height - 24) / h);
    frame.style.transform = SIZES[size] ? `scale(${scale})` : '';
    sizeTag.textContent = `${Math.round(w)}×${Math.round(h)}${SIZES[size] && scale < 1 ? ` (mostrado a ${Math.round(scale * 100)}%)` : ''}`;
    lab.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.classList.toggle('on', b.dataset.s === size));
  }
  new ResizeObserver(() => resize()).observe(stage);
  resize();
}

// Por último: as constantes do arquivo (como EFFECT_LABELS) já existem quando a mesa ou o painel montam.
if (new URLSearchParams(location.search).has('mesa')) table(); else panel();
