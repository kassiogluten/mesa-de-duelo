// Animações da mesa: compara o antes e o depois de cada jogada e anima o que mudou.
import type { FPlayer } from '../forge/client';
import type { PresentationEvent } from './presentationTimeline';
import type { AmbienceScene } from './gpu/tableAmbience';
import { center, createMotionKit, LANDING, reduced, SETTLE, sideOf, TAP, turnOf } from './motionKit';
import { createDamageMotion } from './motionDamage';
import { lossAsDamage } from './damageEffects';
import { createAbilityMotion } from './motionAbility';
import { createZoneMotion } from './motionZones';
import { createLibraryMotion } from './motionLibrary';
import { createBoardMotion } from './motionBoard';
import { createStageMotion } from './motionStage';
import { createFlightMotion } from './motionFlights';
import { createImpactMotion } from './motionImpact';
import { createMedalMotion } from './motionMedals';
import { createSweepMotion, type SweepOptions } from './motionSweep';
import { createSurviveMotion } from './motionSurvive';
import { createBlockedMotion } from './motionBlocked';
import { createCommanderMotion } from './motionCommander';
import { createSpellMotion } from './motionSpells';
import { createMomentMotion } from './motionMoments';
import { createStackMotion } from './motionStack';
import { leavesStack, pushesStack } from './stackPresentation';
import { GAME_CHANGER_FLIGHT } from './impactRules';

const KEYED = '[data-fid],[data-peek]';
export interface Motion {
  capture(): void;
  /** `paying`: a cor da mana de cada terreno, enquanto você paga um custo (o terreno que vira solta a mana até o custo). */
  /**
   * `paying`: a cor da mana do terreno que virou pagando um custo (ela voa até a caixa de ação). `pooled`: a cor e o
   * dono da mana do terreno que virou sem pagar nada, com a reserva dele crescendo (ela voa até o retrato).
   */
  play(options?: { silent?: boolean; semantic?: boolean; paying?: (id: number) => string | undefined; pooled?: (id: number) => { tone: string; player: number } | undefined }): void;
  present(event: PresentationEvent, options: { you: number; html?: string; label: string; duration: number; calloutDuration?: number; hideDestination?: boolean; face?: (card: NonNullable<PresentationEvent['card']>) => string }): void;
  /** Primeiro sangue (motionMoments.ts): o corte vermelho e a faixa no retrato atingido. */
  firstBlood(event: PresentationEvent, duration: number): void;
  /** Vários jogadores derrubados pelo mesmo golpe: os retratos se apagam um depois do outro e a faixa da eliminação aparece. */
  multiKill(players: number[], duration: number): void;
  /** O campo lotado rangendo: a mesa balança de leve. */
  creak(): void;
  /** Limpa campo (`event.sweep`): a onda na cor da mágica varre a mesa e cada permanente sai, ou é atingida, quando ela passa. */
  sweep(event: PresentationEvent, options: SweepOptions): void;
  /** Compra: versos de carta saem do grimório e vão para a mão. `cards` são as cartas novas da sua mão, mostradas ao chegar. */
  drew(actor: number, count: number, options: { you: number; cards: HTMLElement[]; fast: boolean; searched?: boolean }): number[];
  /** Sem passo próprio, junto com a jogada: embaralhar (o grimório se mexe) e marcadores (a carta cresce e o número sobe). */
  quick(event: PresentationEvent, options: { you: number }): void;
  /**
   * Permanentes que mudaram de face no campo (transformar, virar de face para cima): sobem, viram mostrando a face de
   * antes e a nova e pousam, na camada GPU. Com `flat` (dia e noite, que viram a mesa inteira) ou sem a camada, giram no lugar.
   */
  transformed(ids: number[], flat?: boolean): void;
  /** Criaturas que ficaram tontas (enjoo de invocação) e que deixaram de estar: as estrelinhas chegam ou voam embora. */
  dizzy(arrived: number[], cleared: number[]): void;
  /** Mão inicial: as cartas saem do grimório uma a uma; num mulligan, a mão anterior volta antes e o grimório embaralha. */
  deal(cards: HTMLElement[], options: { returning: number }): void;
  /** Cartas reveladas numa janela: entram de costas e viram de face, uma depois da outra. */
  revealIn(cards: HTMLElement[]): void;
  /** Fim da partida: o retrato de quem perdeu racha e escurece, o de quem ganhou acende. Devolve quanto dura (0 sem movimento). */
  finale(winners: number[], losers: number[]): number;
  /** Moer: as cartas saem do topo do grimório, viram de face para cima e caem no cemitério, uma depois da outra. */
  milled(event: PresentationEvent, options: { you: number; fast: boolean; face: (card: NonNullable<PresentationEvent['card']>) => string }): void;
  /** Várias permanentes da mesma resolução (fichas, blink em massa): chegam em cascata curta, e cada monte mostra quantas ganhou ("+8"). */
  entered(event: PresentationEvent, options: { you: number; fast: boolean; face: (card: NonNullable<PresentationEvent['card']>) => string; hideDestination?: boolean }): void;
  /** Carta reorganizada na mão: assenta com mola no lugar novo, com um anel dourado pequeno (na camada GPU). */
  settled(id: number): void;
  cancelPresentation(): void;
  /** Mesa nova: limpa os efeitos e, com efeitos completos, prepara a camada GPU (carregada com a mesa ociosa). */
  reset(): void;
  /** A opção "Efeitos" mudou: carrega ou desfaz a camada GPU. */
  effectsChanged(): void;
  /** A mesa viva acompanha a mesa desenhada: quem joga, a cor dele, a sua vida e o combate. */
  ambience(scene: AmbienceScene): void;
  /** Sorteio de quem começa: o dado de `el` rola na camada GPU, no lugar, e para em `result` na metade de `hold`. Devolve se rolou na GPU. */
  rollDie(el: Element, result: number, hold: number): boolean;
  /** Espera a camada GPU (carregando já, sem esperar a mesa ociosa) por até `ms`; devolve se ela está pronta. */
  effectsReady(ms: number): Promise<boolean>;
  /** A partida foi pedida: a camada GPU começa a carregar já, para estar pronta na abertura. */
  warmEffects(): void;
  /** Um anel de luz na cor pedida em volta de `el` (o dado do vencedor do sorteio). */
  glow(el: Element, color: string): void;
  /** Setas de alvo que acabaram de aparecer: cada uma nasce num traço de luz até o alvo. */
  arrowsBorn(arrows: { from: { x: number; y: number }; via: { x: number; y: number }; to: { x: number; y: number }; color: string }[]): void;
  /** Virou dia (`day`) ou noite: o disco de sol e lua vira no meio da mesa e voa até `icon`, o ícone da trilha de fases. */
  dayNight(day: boolean, icon: Element | null): void;
  /**
   * Desenho dos assentos: se a coroa do Monarca ou a Dianteira mudou de mão, o medalhão voa de um retrato para o outro;
   * um emblema novo sai do planeswalker e pousa ao lado do retrato; e o marcador de jogador que subiu (veneno, energia,
   * experiência, radiação) ganha o objeto dele caindo sobre o selo.
   */
  holders(players: FPlayer[], match: string): void;
}

/**
 * Spatial presentation is separate from the board state and can never capture pointer input. Cada família de animação
 * fica no seu módulo (dano, habilidades, montes, grimório, campo, centro da mesa, voos de carta); aqui ficam a foto da
 * mesa antes de cada desenho, o passo de cada carta que mudou de lugar e a escolha de quem apresenta cada evento.
 */
export function createMotion(root: HTMLElement): Motion {
  const kit = createMotionKit(root);
  const { state, animate } = kit;
  const survive = createSurviveMotion(kit);
  const blocks = createBlockedMotion(kit);
  const damage = createDamageMotion(kit, survive, createCommanderMotion(kit));
  const abilities = createAbilityMotion(kit);
  const zones = createZoneMotion(kit);
  const library = createLibraryMotion(kit);
  const spells = createSpellMotion(kit, library.libraryOf);
  const board = createBoardMotion(kit);
  const stage = createStageMotion(kit);
  const medals = createMedalMotion(kit);
  const stack = createStackMotion(kit);
  const flights = createFlightMotion(kit, zones, abilities.walkerArrive, medals.trinket, stack);
  const impact = createImpactMotion(kit);
  const moments = createMomentMotion(kit);
  const sweeps = createSweepMotion(kit, { flights, damage, impact, survive });
  /**
   * As animações contínuas de estado (voar, vínculo, enjoo, alvo possível) seguem um relógio só, o da página: a carta
   * redesenhada continua do ponto em que estava, em vez de recomeçar (a voadora não dá um pulo a cada jogada, nem
   * parece ter mudado de lugar para o passo de cada carta), e as iguais andam juntas.
   */
  function syncLoops() {
    if (typeof root.getAnimations !== 'function' || typeof CSSAnimation === 'undefined') return;
    for (const a of root.getAnimations({ subtree: true })) {
      if (a instanceof CSSAnimation && a.startTime !== 0 && a.effect?.getTiming().iterations === Infinity) a.startTime = 0;
    }
  }

  return {
    capture() {
      const cards: typeof state.cards = state.cards = new Map();
      root.querySelectorAll<HTMLElement>(KEYED).forEach(el => {
        const key = el.dataset.fid ?? el.dataset.peek!;
        if (cards.has(key)) return;
        const at = center(el);
        if (at) cards.set(key, { ...at, el, tapped: !!el.closest('.tapped'), zone: el.parentElement?.closest('[id]')?.id ?? '', side: el.dataset.fid ? sideOf(el) : undefined });
      });
      // As cartas que podem voar logo já carregam a textura delas na camada GPU.
      kit.gpu.preloadTable();
      const now = performance.now();
      const pile = center(kit.stackPile());
      if (pile) state.stackSpot = { ...pile, seen: now };
      for (const [key, spot] of state.handSpots) if (now - spot.seen > 5000) state.handSpots.delete(key);
      root.querySelectorAll<HTMLElement>('#fHand [data-fid]').forEach(el => {
        const at = center(el);
        if (!at) return;
        state.handSpots.set(el.dataset.fid!, { ...at, w: el.offsetWidth || at.w, h: el.offsetHeight || at.h, rot: turnOf(el), seen: now });
      });
    },
    play(options = {}) {
      // Antes de medir: as cartas redesenhadas voltam ao ponto do relógio (a voadora fica onde estava).
      syncLoops();
      // A carta que ainda está virando na camada GPU continua escondida na mesa redesenhada.
      board.keepTurning();
      if (options.silent || reduced()) { state.primed = true; return; }
      const seen = new Set<string>();
      let untapWave = 0;
      root.querySelectorAll<HTMLElement>(KEYED).forEach(el => {
        const key = el.dataset.fid ?? el.dataset.peek!;
        if (seen.has(key)) return;
        seen.add(key);
        const at = center(el), before = state.cards.get(key);
        if (!at) return;
        if (before) {
          const zone = el.parentElement?.closest('[id]')?.id ?? '';
          if (options.semantic && zone !== before.zone) return;
          const dx = before.cx - at.cx, dy = before.cy - at.cy;
          const turned = before.tapped !== !!el.closest('.tapped');
          if (Math.abs(dx) + Math.abs(dy) < 2 && !turned) return;
          const slot = el.closest<HTMLElement>('.slot') ?? el;
          if (turned && slot !== el) {
            // Virar tem peso: a mola passa um pouco do ponto e assenta. Desvirar em lote vai em onda, uma carta depois da outra.
            const untapping = before.tapped;
            const tone = !untapping ? options.paying?.(Number(key)) : undefined;
            const pooled = !untapping && !tone && !el.closest('.attacking') ? options.pooled?.(Number(key)) : undefined;
            if (tone) board.manaOrb(el, tone, 90);
            // Gerou mana sem pagar nada: a mana voa até a reserva, no retrato de quem a gerou.
            else if (pooled) board.manaOrb(el, pooled.tone, 90, pooled.player);
            // Virar sem pagar nada: um pouco de poeira na base, na camada GPU (pagando, a mana já sai da carta).
            else if (!untapping) kit.gpu.play('dust', { at });
            animate(slot, [{ translate: `${dx}px ${dy}px`, rotate: untapping ? '90deg' : '-90deg' }, { translate: '0 0', rotate: '0deg' }],
              TAP.duration, TAP.easing, untapping ? Math.min(untapWave++, 12) * 45 : 0);
          } else {
            // Mudou de tamanho também (o campo apertou, a carta foi para outra fileira): cresce ou encolhe junto com o passo.
            const grow = before.w / at.w;
            const sized = Math.abs(grow - 1) > .03 && grow > .3 && grow < 3;
            // Na mão, vai o lugar inteiro (a carta e a lupa ao lado): a lupa não fica para trás, já no lugar novo.
            const moving = slot === el ? el.closest<HTMLElement>('.hand-slot') ?? el : slot;
            animate(moving, [{ translate: `${dx}px ${dy}px`, ...(sized ? { scale: String(+grow.toFixed(3)) } : {}) }, { translate: '0 0', ...(sized ? { scale: '1' } : {}) }],
              SETTLE.duration, SETTLE.easing);
          }
        } else if (state.primed && !options.semantic) {
          animate(el.closest<HTMLElement>('.slot') ?? el, [{ opacity: 0, scale: '.9' }, { opacity: 1, scale: '1' }], SETTLE.duration, SETTLE.easing);
        }
      });
      state.primed = true;
    },
    present(event, options) {
      // Nothing here mutates card state, waits on a network reply, or creates a priority stop.
      if (document.hidden || root.hidden) return;
      // Perder vida por uma carta (dreno) se desenha como um dano no retrato de quem perde.
      const loss = lossAsDamage(event);
      if (loss) { impact.observe(loss, options.duration); damage.damage(loss, options.duration); return; }
      impact.observe(event, options.duration);
      if (event.type === 'damage') { damage.damage(event, options.duration, options.html); return; }
      // Perder vida pelo dano já aparece no dano (e pagar vida não é dano); fora o dreno, só o ganho tem número próprio.
      if (event.type === 'life-changed') { damage.heal(event); return; }
      if (event.type === 'attackers') { board.attackers(options.label, options.duration); return; }
      if (event.type === 'blockers') { board.blocks(event); return; }
      if (event.type === 'scry') { library.scry(event, options.you); return; }
      if (event.type === 'coin' || event.type === 'die') { stage.chance(event, options.label, options.duration); return; }
      const id = event.card?.id ?? event.sourceId;
      const card = id === undefined ? null : root.querySelector<HTMLElement>(`.field [data-fid="${id}"]`);
      if (event.type === 'attached') { board.attach(event, card); return; }
      if (event.type === 'control-changed') { board.control(event, card, id === undefined ? undefined : state.cards.get(String(id)), options); return; }
      if (event.type === 'turn') { if (event.extra) spells.extraTurn(event, options.you, options.duration); return; }
      if (event.type === 'survived') { survive.survived(event, options.duration); return; }
      if (event.type === 'blocked') { blocks.blocked(event, options.duration); return; }
      if (event.type === 'cascade') { spells.cascade(event, options); return; }
      const mine = event.actor === options.you;
      // Saindo da pilha: o topo sai em luz e a diagonal se fecha (a anulada se parte no voo, motionFlights.ts).
      if (leavesStack(event)) stack.left(event, { mine, countered: event.type === 'countered' });
      if (!options.html) return;
      // Cópias (tempestade, Twincast): desdobram da original na pilha, em vez de voar da mão.
      if (event.type === 'spell-cast' && event.copy) { spells.copies(event, { html: options.html, duration: options.duration }); return; }
      // A habilidade e o gatilho caem no monte de cima, sem voo até ele.
      if (event.type === 'ability-activated') { abilities.ability(event, card, options); if (pushesStack(event)) stack.landed(event, { delay: 0, drop: true, mine }); return; }
      if (event.type === 'resolved' && event.ward && event.held !== undefined && card) abilities.wardEnd(event, card, options.duration);
      flights.cardFlight(event, card, id, options);
      // A mágica pousa no monte quando o voo até ele termina.
      if (event.type === 'spell-cast' && pushesStack(event)) stack.landed(event, { delay: event.gameChanger ? Math.round(options.duration * GAME_CHANGER_FLIGHT) : options.duration, drop: false, mine });
      // Reforçada ou com X: quando a mágica chega à pilha, a energia converge nela e o número aparece.
      if (event.type === 'spell-cast' && (event.kicked || event.x !== undefined)) spells.boost(event, options.duration);
    },
    firstBlood(event, duration) { if (!document.hidden && !root.hidden) moments.firstBlood(event, duration); },
    multiKill(players, duration) { if (!document.hidden && !root.hidden) moments.multiKill(players, duration); },
    creak() { if (!document.hidden && !root.hidden) moments.creak(); },
    sweep: sweeps.sweep,
    drew: library.drew,
    milled: library.milled,
    entered: flights.entered,
    quick(event, options) {
      if (document.hidden || root.hidden) return;
      if (event.type === 'shuffle') library.shuffle(library.libraryOf(event.actor, options.you));
      else if (event.type === 'counters') board.counters(event);
      else if (event.type === 'phased') spells.phased(event);
    },
    transformed: board.transformed,
    dizzy: board.dizzy,
    deal: library.deal,
    revealIn: stage.revealIn,
    finale: stage.finale,
    settled(id) {
      const el = root.querySelector<HTMLElement>(`#fHand [data-fid="${id}"]`);
      const at = center(el);
      if (!el || !at || reduced()) return;
      animate(el, [{ scale: '1.08', translate: '0 -8px' }, { scale: '1', translate: '0 0' }], LANDING.duration, LANDING.easing);
      kit.gpu.play('arrive', { at, color: '#f2b54c', size: Math.max(at.w, at.h) * .95 });
    },
    cancelPresentation: kit.clear,
    reset() { kit.clear(); state.cards = new Map(); state.primed = false; kit.gpu.prepare(); },
    effectsChanged() { kit.gpu.refresh(); },
    ambience(scene) { kit.gpu.ambience(scene); },
    rollDie(el, result, hold) {
      const at = center(el);
      if (!at || reduced()) return false;
      const font = getComputedStyle(el).fontFamily || 'sans-serif';
      return kit.gpu.play('die', { at: { ...at, w: at.w * 1.05, h: at.h * 1.05 }, result: String(result), sides: 6, hold, font, travel: 0, tilt: 0 });
    },
    warmEffects() { if (!reduced()) kit.gpu.warm(); },
    effectsReady: ms => reduced() ? Promise.resolve(false) : kit.gpu.whenReady(ms),
    glow(el, color) { const at = center(el); if (at) kit.gpu.play('arrive', { at, color, size: Math.max(at.w, at.h) * 1.8 }); },
    arrowsBorn(arrows) {
      if (document.hidden || root.hidden) return;
      arrows.forEach((arrow, i) => kit.gpu.play('arrowBirth', { ...arrow, delay: i * 70 }));
    },
    dayNight: medals.dayNight,
    holders: medals.holders,
  };
}
