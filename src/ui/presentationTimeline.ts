import type { FCard, FState, FTargets } from '../forge/client';
import { bigSpell, commanderEntry, COMMANDER_ENTRY, GAME_CHANGER, gameChangerPlay, legendaryEntry } from './impactRules';
import { isGameChanger } from '../brackets';
import { sweepDuration } from './boardSweep';
import { combatHitOnPlayer } from './tableMoments';

/** Public, immutable board view at an engine event boundary. Never contains a hand or prompt. */
export interface PresentationFrame {
  players: { id: number; life: number; battlefield: FCard[]; handCount: number; library: number }[];
  stack: FState['stack'];
  combat?: FState['combat'];
  turn: number;
  phase: string | null;
  activePlayer: number | null;
}
export interface PresentationEvent {
  seq: number;
  type: string;
  actor?: number;
  card?: FCard;
  cards?: number[];
  sourceId?: number;
  stackId?: number;
  /** Habilidade desencadeada (gatilho), e não ativada por um jogador. */
  trigger?: boolean;
  targets?: FTargets;
  text?: string;
  from?: string;
  to?: string;
  delta?: number;
  /** Dano (`damage`): o que a ponte diz sobre o golpe. */
  combat?: boolean;
  step?: 'first-strike' | 'regular';
  doubleStrike?: boolean;
  trample?: boolean;
  deathtouch?: boolean;
  lifelink?: boolean;
  infect?: boolean;
  wither?: boolean;
  loyalty?: boolean;
  commander?: boolean;
  /** Golpe de comandante: o comandante que conta e o total que ele já causou ao jogador, com este golpe. */
  commanderId?: number;
  commanderTotal?: number;
  self?: boolean;
  lethal?: boolean;
  prevented?: boolean;
  /** Com `prevented`: foi a proteção do jogador que segurou o golpe (ver `FEvent`). */
  protection?: boolean;
  /** `life-changed` sem dano, com a carta que resolve como fonte (ver `FEvent`). */
  loss?: boolean;
  /** Gatilho de ward: o item da pilha que mirou a permanente e, ao resolver, se anulou quem mirou (ver `FEvent`). */
  ward?: boolean;
  wardAgainst?: number;
  held?: boolean;
  /** Ficou no campo no lugar de ser destruída (`survived`), e o golpe letal numa indestrutível (`damage`). */
  survived?: 'indestructible' | 'regenerated';
  indestructible?: boolean;
  /** O que uma permanente impediu em silêncio (`blocked`), quem perdeu (nomes) e o tipo do gatilho (ver `FEvent`). */
  blocked?: 'trigger' | 'counters' | 'life' | 'draw' | 'search';
  affected?: string[];
  mode?: string;
  /** Mágica chegando à pilha (`spell-cast`): cópia, reforçada e o valor do X. */
  copy?: boolean;
  kicked?: boolean;
  x?: number;
  /** Só na mesa: quantas cópias seguidas da mesma mágica viraram uma entrada só (`spell-cast` com `copy`). */
  copies?: number;
  /** Cascata e descobrir (`cascade`): as cartas que saíram do grimório, a que parou a busca e se foi conjurada. */
  dig?: 'cascade' | 'discover';
  revealed?: FCard[];
  hit?: number;
  cast?: boolean;
  /** Mudança de fase (`phased`): saiu de fase; sem ele, voltou. */
  out?: boolean;
  /** Número do turno que começou (`turn`), e se é um turno extra. */
  turn?: number;
  extra?: boolean;
  /** Só na mesa: quantas compras seguidas do mesmo jogador viraram uma entrada só (`draw`). */
  count?: number;
  /** Só na mesa: quantos alvos o mesmo dano dividido atinge junto (vários `damage` seguidos da mesma fonte). */
  divided?: number;
  reason?: 'destroyed' | 'sacrificed' | 'warped' | 'ninjutsu' | 'sneak';
  /** Ninjutsu e sneak: no `left` do atacante, a carta do ninja; no `entered` do ninja, o atacante que voltou para a mão. */
  swapFor?: number;
  swapWith?: number;
  swapName?: string;
  /** Moer (`mill`): de onde veio a ordem e se foi vidência. */
  sourceName?: string;
  surveil?: boolean;
  /** Só na mesa: as cartas moídas seguidas do mesmo jogador, do topo para baixo, numa entrada só (`mill`). */
  milled?: FCard[];
  /** Só na mesa: as permanentes que a mesma resolução pôs no campo, uma depois da outra, num movimento só (`entered`). */
  entries?: FCard[];
  /** Só na mesa: o comandante entrando no campo depois de ser conjurado da zona de comando (`entered`), com a entrada própria. */
  commanderEntry?: boolean;
  /**
   * Só na mesa: carta da lista de Game Changers chegando à mesa (`spell-cast`, sem ser cópia, ou `land-played`) numa
   * partida com as regras do Commander, com o holofote e a gema (gameChangerMoment.ts).
   */
  gameChanger?: boolean;
  /** Só na mesa: o primeiro golpe de combate num jogador neste jogo (tableMoments.ts), com o corte e a voz do narrador. */
  firstBlood?: boolean;
  /** Só na mesa: gatilho da mesma carta logo depois de outro igual (blink em todos), com um aviso mais curto. */
  repeat?: boolean;
  /** Marcadores (`counters`): o tipo, como o Forge chama (P1P1, M1M1, LOYALTY, POISON…), e se vieram com a entrada. */
  counter?: string;
  entering?: boolean;
  /** Marcador de lealdade posto como custo (`counters`): a habilidade de lealdade que vem logo depois já o mostra. */
  paid?: boolean;
  /** Habilidade de lealdade (`ability-activated` com `loyalty`): o custo impresso ("+2", "-3", "0") e se é o ultimate. */
  cost?: string;
  ultimate?: boolean;
  /** Luta (`damage`), busca no grimório (`draw`), vidência (`scry`), moeda (`coin`), dado (`die`), anexar (`attached`) e troca de controle (`control-changed`). */
  fight?: boolean;
  searched?: boolean;
  top?: number;
  bottom?: number;
  heads?: boolean;
  startingToss?: boolean;
  /** Só na mesa: a moeda cai em pé antes de tombar no resultado (sem ele, sorteado em `coinOnEdge`; o laboratório força). */
  edge?: boolean;
  sides?: number;
  result?: number;
  /** O d6 de quem começa (`starting-roll`): as rodadas, e `actor` é quem escolhe. */
  rolls?: { player: number; roll: number }[][];
  moved?: boolean;
  previous?: number;
  /** Só na mesa: os marcadores seguidos que viraram um som só, para cada carta crescer (`counters`). */
  grouped?: PresentationEvent[];
  /** Só na mesa: golpe de combate que sai junto com o revide do alvo; os dois se chocam no meio. */
  clash?: boolean;
  /**
   * Só na mesa: limpa campo (boardSweep.ts). As saídas do campo, ou os danos, da mesma mágica ou habilidade num passo
   * só, com a carta que as causou (ou o nome dela) e quem a controla. Sem `wave`: as mortes logo depois de um limpa
   * campo de dano, que já teve a onda.
   */
  sweep?: { events: PresentationEvent[]; cause?: FCard; name?: string; controller?: number; wave: boolean; /** As indestrutíveis que ficaram (`survived`). */ survivors?: PresentationEvent[] };
  stateVersion?: number;
  frame?: PresentationFrame;
}
export interface PresentationEntry { event: PresentationEvent; audible: boolean; audioOnly?: boolean; /** Uma jogada antiga vista de novo pelo Histórico. */ replay?: true }
// O histórico agrupa os eventos por turno e jogada; guardar a partida inteira não enche a lista.
const HISTORY_LIMIT = 3000;
// A fila não descarta jogadas: com ela crescendo, os passos encurtam (presentationPace). Só um acúmulo que nenhum ritmo
// alcança (o computador repetindo uma jogada em loop) pula para o fim.
const QUEUE_LIMIT = 60;
const CATCH_UP_LIMIT = 4;
const AUDIO_QUEUE_LIMIT = 4;
// Ordinary draws and priority changes should not turn a board game into an activity feed.
const PRESENTABLE = new Set(['land-played', 'spell-cast', 'ability-activated', 'resolved', 'countered', 'entered', 'left', 'discard', 'mill', 'attackers', 'blockers', 'damage', 'life-changed', 'turn',
  'scry', 'coin', 'die', 'attached', 'control-changed', 'starting-roll', 'survived', 'cascade', 'blocked']);
// Sem passo próprio: tocam (e animam) junto com o que vier, sem segurar a partida.
const AUDIO_ONLY = new Set(['draw', 'counters', 'shuffle', 'phased']);

/** Cartas moídas uma depois da outra pelo mesmo jogador (e pelo mesmo motivo) viram um só movimento. */
function sameMill(a: PresentationEvent | undefined, b: PresentationEvent) {
  return a?.type === 'mill' && b.type === 'mill' && a.actor === b.actor && !!a.surveil === !!b.surveil && a.sourceName === b.sourceName;
}
function joinMill(a: PresentationEvent, b: PresentationEvent): PresentationEvent {
  return { ...b, milled: [...(a.milled ?? []), ...(b.milled ?? [])] };
}

/** Entradas seguidas do mesmo jogador, vindas do mesmo lugar e da mesma resolução (fichas, blink em massa). */
function sameEntry(a: PresentationEvent | undefined, b: PresentationEvent) {
  return a?.type === 'entered' && b.type === 'entered' && a.actor === b.actor && (a.from ?? null) === (b.from ?? null) &&
    a.stackId !== undefined && a.stackId === b.stackId && !a.commanderEntry && !b.commanderEntry;
}
function joinEntry(a: PresentationEvent, b: PresentationEvent): PresentationEvent {
  return { ...b, repeat: a.repeat, entries: [...(a.entries ?? (a.card ? [a.card] : [])), ...(b.card ? [b.card] : [])] };
}
/** Cópias seguidas da mesma mágica, do mesmo jogador (tempestade, replicar): chegam à pilha num movimento só, com "×N". */
function sameCopy(a: PresentationEvent | undefined, b: PresentationEvent) {
  return a?.type === 'spell-cast' && b.type === 'spell-cast' && !!a.copy && !!b.copy && a.actor === b.actor && !!a.card?.name && a.card.name === b.card?.name;
}
function joinCopy(a: PresentationEvent, b: PresentationEvent): PresentationEvent {
  return { ...b, copies: (a.copies ?? 1) + 1 };
}
/** Gatilho (na pilha ou resolvendo), por jogador e nome da carta: vários iguais seguidos passam mais rápido. */
function triggerKey(event: PresentationEvent) {
  return (event.type === 'ability-activated' || event.type === 'resolved') && event.trigger && event.card?.name ? `${event.actor}:${event.card.name}` : null;
}
// O que um gatilho causa ao resolver não interrompe a sequência de gatilhos iguais.
const TRIGGER_EFFECTS = new Set(['entered', 'left', 'damage', 'life-changed', 'mill', 'discard']);

/** Marcadores que atrapalham quem os recebe: -1/-1 (e os outros que tiram força), veneno e radiação. */
export function harmfulCounter(counter: string | undefined) {
  return !!counter && (/^M\d+M\d+$/.test(counter) || counter === 'POISON' || counter === 'RAD');
}
/** Marcador que soa mal: um que atrapalha chegando ou um que ajuda indo embora (tirar -1/-1 soa bem). */
export function counterHurts(event: Pick<PresentationEvent, 'counter' | 'delta'>) {
  return harmfulCounter(event.counter) !== (event.delta ?? 0) < 0;
}
function sameAudio(a: PresentationEvent, b: PresentationEvent) {
  if (a.type !== b.type) return false;
  if (a.type === 'draw' && !!a.searched !== !!b.searched) return false;
  if (a.type === 'phased') return !!a.out === !!b.out;
  return a.type === 'counters' ? counterHurts(a) === counterHurts(b) : a.actor === b.actor;
}

/** Compras seguidas do mesmo jogador: no histórico, "Bruno comprou 2 cartas". */
function sameDraw(a: PresentationEvent | undefined, b: PresentationEvent) {
  return a?.type === 'draw' && b.type === 'draw' && a.actor === b.actor && !!a.searched === !!b.searched;
}
function join(a: PresentationEvent, b: PresentationEvent): PresentationEvent {
  return sameDraw(a, b) ? { ...b, count: (a.count ?? 1) + (b.count ?? 1) } : joinMill(a, b);
}

function sameLandTransition(a: PresentationEvent, b: PresentationEvent) {
  const entry = a.type === 'entered' ? a : b.type === 'entered' ? b : null;
  const played = a.type === 'land-played' ? a : b.type === 'land-played' ? b : null;
  return !!entry && !!played && entry.from === 'Hand' && entry.to === 'Battlefield' &&
    (entry.card?.id ?? entry.sourceId) !== undefined && (entry.card?.id ?? entry.sourceId) === (played.card?.id ?? played.sourceId) &&
    Math.abs(entry.seq - played.seq) <= 2;
}

/** Algum destes eventos tem passo na mesa (o Histórico só oferece ver de novo a jogada que tem o que mostrar). */
export const replayable = (events: readonly PresentationEvent[]) => events.some(e => PRESENTABLE.has(e.type));

/** Game Changer conjurado (a cópia não) ou jogado como terreno. */
function markGameChanger(event: PresentationEvent) {
  const played = (event.type === 'spell-cast' && !event.copy) || event.type === 'land-played';
  if (played && event.card?.name && !event.card.token && !event.card.faceDown && isGameChanger(event.card.name)) event.gameChanger = true;
}

/** Pure, bounded presentation queue. It never schedules engine input or changes authoritative state. */
export class PresentationTimeline {
  matchId = '';
  cursor = 0;
  history: PresentationEvent[] = [];
  current: PresentationEntry | null = null;
  private pending: PresentationEntry[] = [];
  private initialized = false;
  private lastPresentedSeq = 0;
  /** As cartas conjuradas da zona de comando que ainda não resolveram: ao entrar no campo, ganham a entrada de comandante. */
  private commandCasts = new Set<number>();
  /** Os gatilhos iguais da sequência atual: quantos foram para a pilha. */
  private triggers: { key: string; count: number } | null = null;
  /**
   * Já houve golpe de combate num jogador neste jogo. Começa marcado: só o começo do jogo visto (o turno 1) o desmarca,
   * para quem abre a partida no meio não ver um primeiro sangue que não foi o primeiro.
   */
  private bloodied = true;
  get queued() { return this.pending.length; }
  /** Passos com imagem que ainda esperam a vez (os só de som e os gatilhos repetidos não contam). */
  get queuedSteps() { return this.pending.filter(entry => !entry.audioOnly && !entry.event.repeat).length; }

  /**
   * `gameChangers`: a partida tem as regras do Commander, e as cartas da lista de Game Changers ganham o momento
   * próprio ao chegar à mesa.
   */
  ingest(matchId: string, events: readonly PresentationEvent[], options: { silent?: boolean; cursor?: number; gameChangers?: boolean } = {}) {
    const fresh = !this.initialized || matchId !== this.matchId;
    if (fresh) this.reset(matchId);
    this.initialized = true;
    const ordered = [...events].filter(e => Number.isSafeInteger(e.seq) && e.seq > this.cursor).sort((a, b) => a.seq - b.seq);
    const accepted: PresentationEvent[] = [];
    for (const event of ordered) {
      if (event.seq <= this.cursor) continue;
      this.cursor = event.seq;
      if (!PRESENTABLE.has(event.type) && !AUDIO_ONLY.has(event.type)) continue;
      if (event.type === 'counters' && (event.entering || event.paid)) continue;
      const copy = structuredClone(event);
      this.markCommanderEntry(copy);
      this.markFirstBlood(copy);
      if (options.gameChangers) markGameChanger(copy);
      if (copy.type === 'mill') copy.milled = copy.card ? [copy.card] : [];
      if (sameMill(accepted.at(-1), copy)) accepted[accepted.length - 1] = joinMill(accepted.at(-1)!, copy);
      else accepted.push(copy);
    }
    this.cursor = Math.max(this.cursor, options.cursor ?? 0);
    const combined = [...this.history, ...accepted];
    // Um mill que chega em dois pacotes continua sendo uma linha só no histórico.
    // As compras entram no histórico (com a quantidade), mas não na apresentação da mesa.
    this.history = combined.filter((event, i) => (PRESENTABLE.has(event.type) || event.type === 'draw') &&
      (event.type !== 'entered' || !combined.slice(Math.max(0, i - 3), i + 4).some(other => sameLandTransition(event, other))))
      .reduce<PresentationEvent[]>((list, event) => { if (sameMill(list.at(-1), event) || sameDraw(list.at(-1), event)) list[list.length - 1] = join(list.at(-1)!, event); else list.push(event); return list; }, [])
      .slice(-HISTORY_LIMIT);
    if (fresh || options.silent) { this.catchUp(); return accepted.length > 0; }
    for (const event of accepted) {
      // Blink: a volta em luz já mostra a saída; a carta não precisa voar para o exílio antes.
      if (event.type === 'left' && event.to === 'Exile' && accepted.some(other => other.seq > event.seq && other.type === 'entered' &&
        other.from === 'Exile' && (other.card?.id ?? other.sourceId) === (event.card?.id ?? event.sourceId))) continue;
      const partner = combined.find(other => sameLandTransition(event, other));
      if (partner) {
        if (event.type === 'entered' || partner.seq <= this.lastPresentedSeq) continue;
        this.pending = this.pending.filter(entry => !sameLandTransition(event, entry.event));
      }
      const audioOnly = AUDIO_ONLY.has(event.type);
      const previous = this.pending.at(-1);
      // A batch of draws by one player needs one cue, without adding a visual pause; so does a batch of counters of
      // the same kind (proliferar, um marcador em cada criatura), whoever gets them.
      if (audioOnly && previous?.audioOnly && sameAudio(previous.event, event)) {
        this.pending[this.pending.length - 1] = { event: { ...event, count: (previous.event.count ?? 1) + 1, grouped: [...(previous.event.grouped ?? [previous.event]), event] }, audible: true, audioOnly: true };
      } else if (previous && sameMill(previous.event, event)) {
        // O resto de um mill que ainda espera a vez entra no mesmo movimento.
        this.pending[this.pending.length - 1] = { ...previous, event: joinMill(previous.event, event) };
      } else if (previous && sameCopy(previous.event, event)) {
        // As cópias da tempestade se desdobram juntas da original, e não uma por passo.
        this.pending[this.pending.length - 1] = { ...previous, event: joinCopy(previous.event, event) };
      } else if (previous && sameEntry(previous.event, event)) {
        // Fichas criadas juntas entram juntas: um movimento, e não um passo de 340 ms por ficha.
        this.pending[this.pending.length - 1] = { ...previous, event: joinEntry(previous.event, event) };
      } else {
        if (!audioOnly) this.markRepeat(event);
        this.pending.push({ event, audible: true, ...(audioOnly ? { audioOnly: true } : {}) });
      }
    }
    const visual = this.pending.filter(entry => !entry.audioOnly);
    // Os passos curtos dos gatilhos repetidos não contam: o blink em todos não é descartado no meio.
    if (visual.filter(entry => !entry.event.repeat).length > QUEUE_LIMIT) {
      // History retains the actions; the table catches up silently instead of playing a sound storm.
      this.pending = visual.slice(-CATCH_UP_LIMIT).map(entry => ({ ...entry, audible: false }));
      this.current = null;
    } else {
      // Draw bursts have their own bound and cannot evict casts or resolutions.
      let audioToDiscard = this.pending.length - visual.length - AUDIO_QUEUE_LIMIT;
      this.pending = this.pending.filter(entry => {
        if (entry.audioOnly && audioToDiscard > 0) { audioToDiscard--; return false; }
        return true;
      });
    }
    return accepted.length > 0;
  }
  /**
   * Blink em todos: o primeiro gatilho tem o aviso inteiro; do segundo em diante, e nas resoluções de uma sequência de
   * gatilhos iguais, o passo é curto.
   */
  private markRepeat(event: PresentationEvent) {
    const key = triggerKey(event);
    if (!key) {
      if (!TRIGGER_EFFECTS.has(event.type)) this.triggers = null;
      else if (event.type === 'entered' && (this.triggers?.count ?? 0) > 1) event.repeat = true;
      return;
    }
    if (event.type === 'ability-activated') {
      this.triggers = this.triggers?.key === key ? { key, count: this.triggers.count + 1 } : { key, count: 1 };
      if (this.triggers.count > 1) event.repeat = true;
    } else if (this.triggers?.key === key && this.triggers.count > 1) event.repeat = true;
  }
  /** Primeiro sangue: o primeiro golpe de combate num jogador de cada jogo (o turno 1 começa outro jogo, na melhor de três). */
  private markFirstBlood(event: PresentationEvent) {
    if (event.type === 'turn' && event.turn === 1) { this.bloodied = false; return; }
    if (this.bloodied || !combatHitOnPlayer(event)) return;
    this.bloodied = true;
    event.firstBlood = true;
  }
  /** Conjurado da zona de comando: quando a mesma carta sai da pilha para o campo, a entrada é a do comandante. */
  private markCommanderEntry(event: PresentationEvent) {
    const id = event.card?.id ?? event.sourceId;
    if (id === undefined) return;
    if (event.type === 'spell-cast') { if (event.from === 'Command') this.commandCasts.add(id); else this.commandCasts.delete(id); }
    else if (event.type === 'countered') this.commandCasts.delete(id);
    else if (event.type === 'entered' && this.commandCasts.delete(id) && event.from === 'Stack') event.commanderEntry = true;
  }
  /**
   * Tira da fila os próximos eventos que ainda fazem parte do atual (como dano dividido entre vários alvos). Com `min`,
   * só tira se forem pelo menos tantos; senão, não tira nenhum.
   */
  takeWhile(test: (event: PresentationEvent) => boolean, min = 1) {
    let count = 0;
    while (this.pending[count] && !this.pending[count]!.audioOnly && test(this.pending[count]!.event)) count++;
    if (count < min) return [];
    const taken = this.pending.splice(0, count);
    if (taken.length) this.lastPresentedSeq = Math.max(this.lastPresentedSeq, taken.at(-1)!.event.seq);
    return taken;
  }
  /** Compras ainda na fila de um jogador: a mesa segura as cartas novas da mão até a animação de compra levá-las. */
  pendingDraws(actor: number) {
    return this.pending.reduce((total, entry) => total + (entry.event.type === 'draw' && entry.event.actor === actor ? entry.event.count ?? 1 : 0), 0);
  }
  advance(): PresentationEntry | null {
    this.current = this.pending.shift() ?? null;
    if (this.current) this.lastPresentedSeq = Math.max(this.lastPresentedSeq, this.current.event.seq);
    return this.current;
  }
  /**
   * Ver a jogada de novo (Histórico): os passos dela entram na fila, cada um com o quadro da mesa daquele momento, como
   * se chegassem agora. Só com a fila parada; as compras ficam de fora, como na apresentação ao vivo.
   */
  replay(events: readonly PresentationEvent[]) {
    if (this.current || this.pending.length) return false;
    this.pending = events.filter(e => PRESENTABLE.has(e.type)).sort((a, b) => a.seq - b.seq)
      .map(e => ({ event: { ...structuredClone(e), repeat: undefined }, audible: true, replay: true as const }));
    return this.pending.length > 0;
  }
  /** A fila está mostrando uma jogada vista de novo. */
  get replaying() { return !!(this.current?.replay || this.pending[0]?.replay); }
  catchUp() { this.pending = []; this.current = null; this.lastPresentedSeq = this.cursor; }
  /** O evento tem (ou ainda vai ter) o seu passo na mesa: não foi alcançado em silêncio nem descartado com a fila cheia. */
  shows(seq: number) { return this.current?.event.seq === seq || this.pending.some(entry => !entry.audioOnly && entry.event.seq === seq); }
  reset(matchId = '') {
    this.matchId = matchId; this.cursor = 0; this.history = []; this.current = null;
    this.pending = []; this.initialized = false; this.lastPresentedSeq = 0; this.triggers = null;
    this.commandCasts.clear(); this.bloodied = true;
  }
}

/** A real decision always wins over visual playback, including targeting, mana payment and questions. */
export function hasLiveDecision(state: FState) {
  return !!(state.gameOver || state.sideboarding || state.question || state.input.ok.enabled || state.input.cancel.enabled ||
    state.input.paying || state.input.targeting || state.input.attacking || state.input.blocking || state.input.suspendCast || state.input.selection || state.input.selectable.length || state.input.selectableStacks?.length || state.input.selectablePlayers?.length || state.input.actionable?.length || state.castable?.length);
}
/**
 * O estado com a sua decisão guardada, enquanto a mesa termina de mostrar as jogadas que vieram antes dela: sem
 * pergunta, botões, alvos, pagamento, ataque ou bloqueio, e com a geração -1 (um clique na mesa desenhada assim não vale).
 * O fim da partida e o sideboard não esperam.
 */
export function holdDecision(state: FState): FState {
  if (state.gameOver || state.sideboarding || !hasLiveDecision(state)) return state;
  const { input } = state;
  return { ...state, question: undefined, castable: [],
    input: { ...input, gen: -1, message: '', priority: false, ok: { ...input.ok, enabled: false }, cancel: { ...input.cancel, enabled: false },
      selectable: [], selectableStacks: [], selectablePlayers: [], actionable: [], untappable: [], manaOnly: [], paying: false, payingFor: undefined,
      manaCost: undefined, selection: undefined, tapToPay: undefined, proliferate: undefined, suspendCast: undefined, commanderMove: undefined,
      blocking: undefined, attacking: undefined, targeting: undefined, vote: undefined, card: undefined } };
}
/** `replaying`: a mesa está repetindo uma jogada; no fim do jogo, só assim ela volta ao quadro daquela jogada (o destaque do jogo). */
export function stateWithFrame(state: FState, frame: PresentationFrame | null, replaying = false): FState {
  if (!frame || (hasLiveDecision(state) && !(replaying && state.gameOver))) return state;
  return { ...state, turn: frame.turn, phase: frame.phase, activePlayer: frame.activePlayer,
    players: state.players.map(player => ({ ...player, ...frame.players.find(p => p.id === player.id) })),
    stack: frame.stack, combat: frame.combat ?? [],
    input: { ...state.input, gen: -1, actionable: [], selectable: [], selectableStacks: [], selectablePlayers: [], paying: false, targeting: undefined }, castable: [],
  };
}
/**
 * Quanto do tempo cheio cada passo leva: 1 no Normal com a fila curta; o Rápido começa em 0,6, e a fila crescendo
 * encurta os passos até 0,35, para a mesa alcançar o jogo sem descartar nenhuma jogada.
 */
export function presentationPace(waiting: number, fast: boolean) {
  const crowd = waiting <= 3 ? 1 : waiting <= 6 ? .8 : waiting <= 12 ? .6 : waiting <= 24 ? .45 : .35;
  return Math.min(fast ? .6 : 1, crowd);
}
/** De vez em quando (1 em 50), a moeda cai em pé, fica equilibrada e só então tomba no resultado, que não muda. */
export const COIN_EDGE_ODDS = 50;
/** O tempo a mais da moeda em pé, em ms (o equilíbrio e o tombo). */
export const COIN_EDGE = 1500;
/**
 * A moeda desta jogada cai em pé. O sorteio sai do número do evento, e não do acaso: ver a jogada de novo repete
 * igual. A moeda de quem começa fica de fora (ela tem a apresentação própria).
 */
export function coinOnEdge(event: PresentationEvent) {
  if (event.type !== 'coin' || event.startingToss) return false;
  return event.edge ?? (Math.imul(event.seq, 2654435761) >>> 0) % COIN_EDGE_ODDS === 7;
}
/** `pace`: true é o Rápido (0,6); um número é a fração do tempo cheio (presentationPace). */
export function presentationDuration(event: PresentationEvent, pace: boolean | number) {
  const scale = typeof pace === 'number' ? pace : pace ? .6 : 1, fast = scale < 1;
  if (event.sweep) return sweepDuration(event.sweep, scale);
  if (event.type === 'cascade') { const c = cascadeTiming(event.revealed?.length ?? 1, fast); return c.start + (c.shown - 1) * c.gap + c.hold; }
  // Faixa de ataque e aviso de habilidade precisam ficar na tela o bastante para serem lidos.
  if (event.type === 'mill' || (event.entries?.length ?? 0) > 1) {
    const m = event.type === 'mill' ? millTiming(event.milled?.length ?? 1, fast) : entryTiming(event.entries!.length, fast || !!event.repeat);
    return m.travel + (m.flights - 1) * m.gap + 160;
  }
  // Planeswalker: a entrada e o ultimate ganham um pouco mais de tempo, sem segurar a partida.
  // Momentos grandes (impactRules.ts): a lendária chegando e a mágica grande ganham tempo para a cena.
  // O comandante saindo da zona de comando tem a cena mais longa das entradas (commanderEntry.ts).
  // Game Changer: o voo até a pilha (ou o campo) e a cena do holofote com a gema (gameChangerMoment.ts).
  const duration = gameChangerPlay(event) ? GAME_CHANGER : commanderEntry(event) ? COMMANDER_ENTRY : legendaryEntry(event) ? 700 : bigSpell(event) ? 1000 : event.type === 'attackers' ? 1300 : event.type === 'ability-activated' ? (event.repeat ? 400 : event.ultimate ? 1300 : 1000)
    : event.type === 'coin' || event.type === 'die' ? 1250 + (coinOnEdge(event) ? COIN_EDGE : 0) : event.type === 'scry' ? 900
    : event.type === 'control-changed' ? 640 : event.type === 'attached' ? 520
    // Destruída e exilada têm cena própria (leaveEffects.ts): rachar e se partir, ou ser sugada pelo portal.
    : event.type === 'left' && event.to === 'Exile' ? 820 : event.type === 'left' && event.reason === 'destroyed' ? 760
    : event.type === 'blockers' ? 620
    : event.type === 'entered' && event.card?.planeswalker && event.from !== 'Exile' ? 560
    // Ninjutsu e sneak: o shuriken precisa ser visto cruzando a mesa até a fumaça.
    : event.reason === 'ninjutsu' || event.reason === 'sneak' ? (event.type === 'entered' ? 1100 : 560)
    // Cópias desdobrando da original, e a mágica reforçada ou com X: um pouco mais para o leque e para o número.
    : event.type === 'spell-cast' && event.copy ? 900 : event.type === 'spell-cast' && (event.kicked || event.x !== undefined) ? 900
    // Indestrutível ou regenerada: as rachaduras aparecem e se fecham (gpuSurvive.ts).
    : event.type === 'survived' ? 820
    // Impedido: o selo acende na carta que impediu e a ligação corre até o que perdeu (motionBlocked.ts).
    : event.type === 'blocked' ? 2600
    : event.type === 'resolved' && event.repeat ? 180 : event.type === 'spell-cast' ? 720
    // O ward resolvendo: a habilidade volta à carta e a cúpula segura ou trinca (gpuWard.ts).
    : event.type === 'resolved' && event.ward && event.held !== undefined ? 760
    // O golpe de combate toma impulso e congela no contato (motionDamage.ts): pede um pouco mais que os 620 de antes.
    : event.type === 'damage' ? 760
    // Perder vida por uma carta (dreno): o projétil até o retrato, como o dano.
    : event.type === 'life-changed' ? ((event.delta ?? 0) > 0 ? 520 : event.loss ? (event.self ? 520 : 760) : 260)
    // Anulada: a carta treme no lugar enquanto racha e só então se parte e cai, devagar (motionStack.ts).
    : event.type === 'countered' ? 1300
    : ['land-played', 'discard'].includes(event.type) ? 540
      // Turno extra: o relógio volta no meio da mesa.
      : event.type === 'turn' ? (event.extra ? 1300 : 480) : 340;
  // Encurtado pela fila, nenhum passo fica rápido demais para ser visto.
  return Math.round(Math.max(duration * scale, Math.min(duration, 200)));
}
/**
 * Ritmo das permanentes que entram juntas (fichas, blink em massa): uma cascata curta, de 60 a 110 ms entre elas, e só
 * as 8 primeiras voam; o resto chega com a última.
 */
export function entryTiming(count: number, fast: boolean) {
  const flights = Math.max(1, Math.min(count, 8));
  const gap = (count >= 8 ? 60 : count >= 5 ? 80 : 110) * (fast ? .6 : 1);
  return { flights, gap: Math.round(gap), travel: fast ? 260 : 420 };
}
/**
 * Ritmo da cascata e do descobrir: as cartas saem do grimório em leque, uma depois da outra (só as 7 últimas aparecem,
 * com a que parou a busca por último), e a cena segura um instante com a achada acesa.
 */
export function cascadeTiming(count: number, fast: boolean) {
  const shown = Math.max(1, Math.min(count, 7));
  const gap = Math.round((shown >= 6 ? 110 : 150) * (fast ? .6 : 1));
  return { shown, gap, start: fast ? 240 : 380, hold: fast ? 620 : 950 };
}
/**
 * Ritmo do mill: uma carta voa depois da outra; com muitas, o intervalo encurta e só as primeiras voam (o resto chega
 * junto com a última), para moer 10 ou 30 não segurar a partida.
 */
export function millTiming(count: number, fast: boolean) {
  const flights = Math.max(1, Math.min(count, 8));
  const gap = (count >= 10 ? 70 : count >= 5 ? 110 : 160) * (fast ? .6 : 1);
  return { flights, gap: Math.round(gap), travel: fast ? 320 : 520 };
}
/**
 * Quanto o aviso de habilidade fica ao lado da carta. É mais longo que o passo da apresentação (que segura o
 * próximo evento): o aviso continua legível enquanto o resto da jogada segue no ritmo de sempre.
 */
export function calloutDuration(event: PresentationEvent, fast: boolean) {
  if (event.type !== 'ability-activated') return presentationDuration(event, fast);
  if (event.repeat) return fast ? 1000 : 1400;
  if (event.ultimate) return fast ? 2000 : 2600;
  return event.trigger ? (fast ? 2000 : 2600) : (fast ? 1600 : 2000);
}
