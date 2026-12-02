// A pilha ganhando e perdendo itens: o item que pousa no monte (tranco, onda e faíscas, a diagonal se abrindo e o contador pulando), o topo que sai em luz ao resolver com a diagonal se fechando, e a mágica anulada, que racha, treme e se parte devagar.
import type { PresentationEvent } from './presentationTimeline';
import { COUNTER_BREAK, stackDepth } from './stackPresentation';
import { center, reduced, type MotionKit, type Point } from './motionKit';

/** A cor da pilha de quem controla o item: dourada a sua, vermelha a do oponente (a mesma de stack.css). */
export const stackTone = (mine: boolean) => mine ? '#f2b54c' : '#ff7a5c';
/** Mola curta, que passa um pouco do ponto: o leque se abrindo e a carta assentando. */
const SPRING = 'cubic-bezier(.34, 1.4, .5, 1)';

export function createStackMotion(kit: MotionKit) {
  const { later, animate, effect, remove, stackPile, recentStack, gpu } = kit;
  /** O passo da diagonal (stack.css), lido na hora: no celular é menor. */
  function stepOf(pile: HTMLElement) {
    const style = getComputedStyle(pile), px = (name: string, fallback: number) => parseFloat(style.getPropertyValue(name)) || fallback;
    return { x: px('--stack-step-x', -13), y: px('--stack-step-y', -19), rot: px('--stack-step-rot', -2.4) };
  }
  const layersOf = (pile: HTMLElement) => [...pile.querySelectorAll<HTMLElement>('.stack-layer')];
  /** Sem a camada GPU: uma onda em CSS, um elemento só. */
  function shock(at: Point, color: string) {
    const ring = effect('stack-shock', { ...at, w: at.w * 1.02, h: at.h * 1.02 });
    ring.style.setProperty('--tone', color);
    animate(ring, [{ opacity: .85, scale: '1' }, { opacity: 0, scale: '1.22' }], 460, 'cubic-bezier(.2,.7,.3,1)');
    later(() => remove(ring), 480);
  }

  /**
   * A mágica voando até a pilha (`duration` ms): só o topo, que é ela, espera escondido; os de baixo continuam à vista
   * no lugar que tinham e descem um passo quando ela chega (`landed`). Fica no painel (`stack-arriving`, stack.css), que
   * não é recriado: um redesenho da pilha no meio do voo não mostra a mágica antes da hora.
   */
  function arriving(pile: HTMLElement, duration: number) {
    const panel = pile.closest<HTMLElement>('.stack-panel');
    if (!panel) return;
    panel.classList.add('stack-arriving');
    const done = () => panel.classList.remove('stack-arriving');
    const forget = kit.onClear(done);
    later(() => { forget(); done(); }, duration);
  }

  /**
   * O item chegou ao monte, `delay` ms depois de agora (a mágica, quando o voo termina; a habilidade e o gatilho, logo).
   * `drop`: o topo cai no monte de cima (não houve voo até ele); senão, só o tranco de quem acabou de chegar.
   */
  function landed(event: PresentationEvent, o: { delay: number; drop: boolean; mine: boolean }) {
    if (reduced()) return;
    const run = () => {
      const pile = stackPile();
      if (!pile || pile.dataset.stack !== String(event.stackId ?? pile.dataset.stack)) return;
      const [top, ...below] = layersOf(pile);
      if (!top) return;
      const step = stepOf(pile), color = stackTone(o.mine), depth = Math.max(below.length + 1, stackDepth(event));
      if (o.drop) animate(top, [{ opacity: 0, translate: '0 -28px', scale: '1.12' }, { opacity: 1, translate: '0 3px', scale: '.97', offset: .62 }, { opacity: 1, translate: '0 0', scale: '1' }], 440, 'cubic-bezier(.3,.7,.4,1)');
      else animate(top, [{ scale: '1.06' }, { scale: '.97', offset: .4 }, { scale: '1' }], 360, 'cubic-bezier(.3,.7,.4,1)');
      // A diagonal se abre: cada item de baixo sai do lugar que tinha (um passo acima) para o novo.
      below.forEach((layer, i) => animate(layer, [{ translate: `${-step.x}px ${-step.y}px`, rotate: `${-step.rot}deg` }, { translate: '0 0', rotate: '0deg' }], 480, SPRING, (o.drop ? 120 : 0) + i * 35));
      const count = pile.closest('.stack-panel')?.querySelector<HTMLElement>('.stack-count');
      if (count) animate(count, [{ scale: '1' }, { scale: '1.4', offset: .3 }, { scale: '1' }], 420, SPRING, o.drop ? 120 : 0);
      const at = center(top);
      if (!at) return;
      if (!gpu.play('stackLand', { at, color, depth, delay: o.drop ? 260 : 0 })) later(() => shock(at, color), o.drop ? 260 : 0);
    };
    if (o.delay > 0) later(run, o.delay); else run();
  }

  /**
   * O topo saiu da pilha: no lugar dele, o contorno acende e uma coluna de luz sobe (na anulada, a carta se parte, em
   * `countered`); o que ficou na pilha desce um passo, fechando a diagonal.
   */
  function left(event: PresentationEvent, o: { mine: boolean; countered: boolean }) {
    if (reduced() || event.repeat) return;
    const spot = recentStack();
    if (spot && !o.countered && !gpu.play('stackLift', { at: spot, color: stackTone(o.mine) })) {
      const flash = effect('stack-flash', spot);
      flash.style.setProperty('--tone', stackTone(o.mine));
      animate(flash, [{ opacity: .9, scale: '.9' }, { opacity: 0, scale: '1.15', translate: '0 -18px' }], 480, 'ease-out');
      later(() => remove(flash), 500);
    }
    const pile = stackPile();
    // Com o item que saiu ainda à vista (o quadro não o tirou), nada a fechar.
    if (!pile || pile.dataset.stack === String(event.stackId)) return;
    const step = stepOf(pile);
    layersOf(pile).forEach((layer, i) => animate(layer, [{ translate: `${step.x}px ${step.y}px`, rotate: `${step.rot}deg` }, { translate: '0 0', rotate: '0deg' }], 520, SPRING, 160 + i * 40));
  }

  /**
   * A mágica anulada: em vez de voar inteira para o cemitério, ela treme no lugar enquanto racha, se parte e os pedaços
   * caem devagar; só a poeira dela segue até o cemitério. `piece` é a carta da apresentação (com a legenda), criada em
   * `end`. Devolve false quando a carta não pode partir na camada GPU: quem chamou faz a versão em CSS (`counteredCss`).
   */
  function countered(piece: HTMLElement, from: Point, to: Point, end: Point, duration: number, into: HTMLElement | null) {
    const url = piece.querySelector<HTMLElement>('.face[data-full]')?.dataset.full;
    if (!url || reduced() || !gpu.play('counterBreak', { at: from, url, duration: Math.round(duration * .9) })) return false;
    // A peça em DOM fica parada no lugar, sem a carta (a camada desenha), só para a legenda.
    piece.classList.add('gpu-flying');
    const dx = `${from.cx - end.cx}px ${from.cy - end.cy}px`;
    animate(piece, [{ translate: dx, opacity: 1 }, { translate: dx, opacity: 1, offset: .82 }, { translate: dx, opacity: 0 }], duration, 'linear');
    // A poeira do que sobrou vai até o cemitério, que a recebe.
    const breakAt = duration * .9 * COUNTER_BREAK;
    gpu.play('trail', { from, to, duration: duration - breakAt - 80, style: 'dust', color: '#9aa7b6', delay: breakAt + 80 });
    if (into) later(() => kit.absorb(into), duration * .92);
    return true;
  }
  /** A anulada em CSS: treme e acinzenta no lugar, racha em estilhaços e só então cai, apagada, no cemitério. */
  function counteredCss(piece: HTMLElement, from: Point, to: Point, end: Point, duration: number, o: { caption?: HTMLElement; into: HTMLElement | null }) {
    const hold = Math.round(duration * COUNTER_BREAK);
    const face = piece.querySelector<HTMLElement>('.face, .stack-effect-face');
    if (face) animate(face, [
      { translate: '0 0', filter: 'none' }, { translate: '-2px 1px', offset: .2 }, { translate: '3px -1px', offset: .4 },
      { translate: '-3px 1px', offset: .6 }, { translate: '3px 0', offset: .8 }, { translate: '0 0', filter: 'grayscale(.7) brightness(.85)' }], hold, 'linear');
    later(() => kit.shatter(from), hold);
    kit.fly(piece, from, to, end, duration - hold, { caption: o.caption, fade: true, tint: 'grayscale(.85) brightness(.7)', delay: hold });
    if (o.into) { const pile = o.into; later(() => kit.absorb(pile), duration * .9); }
  }

  return { arriving, landed, left, countered, counteredCss };
}
