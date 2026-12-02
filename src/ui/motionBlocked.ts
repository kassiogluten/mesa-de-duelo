// Animação do impedimento: o selo de proibição acende na permanente que impediu e uma ligação corre dela até a carta ou o retrato que perdeu algo.
import { BLOCKED_TITLE, blockedIcon } from './blockedText';
import type { PresentationEvent } from './presentationTimeline';
import { center, reduced, type MotionKit, type Point } from './motionKit';

export function createBlockedMotion(kit: MotionKit) {
  const { root, later, animate, effect, remove, floatNumber } = kit;

  /** O lugar do que perdeu algo: as cartas no campo e os retratos dos jogadores. */
  function losers(event: PresentationEvent) {
    const cards = (event.targets?.cards ?? []).map(id => root.querySelector<HTMLElement>(`.field [data-fid="${id}"]`));
    const players = (event.targets?.players ?? []).map(id => root.querySelector<HTMLElement>(`.avatar[data-pid="${id}"]`));
    return [...cards, ...players].map(el => center(el)).filter((p): p is Point => !!p);
  }

  /** O selo grande que pulsa sobre a carta que impediu. */
  function seal(at: Point, kind: NonNullable<PresentationEvent['blocked']>, duration: number) {
    const size = Math.max(44, Math.min(72, Math.min(at.w, at.h) * .62));
    const el = effect(`blocked-seal blocked-${kind}`, { ...at, w: size, h: size }, blockedIcon(kind));
    animate(el, [
      { opacity: 0, scale: '1.9', rotate: '-12deg' },
      { opacity: 1, scale: '.9', rotate: '3deg', offset: .16 },
      { opacity: 1, scale: '1.04', rotate: '0deg', offset: .26 },
      { opacity: 1, scale: '1', offset: .78 },
      { opacity: 0, scale: '1.1' }], duration, 'ease-out');
    later(() => remove(el), duration + 20);
  }

  /** A ligação: um traço que sai da carta que impediu e se estende até o que perdeu, e some. */
  function link(from: Point, to: Point, duration: number, delay: number) {
    const dx = to.cx - from.cx, dy = to.cy - from.cy, length = Math.hypot(dx, dy);
    if (length < 8) return;
    const el = effect('blocked-link', { cx: (from.cx + to.cx) / 2, cy: (from.cy + to.cy) / 2, w: length, h: 4 });
    el.style.rotate = `${Math.atan2(dy, dx)}rad`;
    el.style.transformOrigin = '0 50%';
    el.style.left = `${from.cx}px`; el.style.top = `${from.cy}px`;
    el.style.transform = 'translate(0, -50%)';
    animate(el, [{ scale: '0 1', opacity: 0 }, { scale: '1 1', opacity: 1, offset: .35 }, { scale: '1 1', opacity: .9, offset: .7 }, { scale: '1 .5', opacity: 0 }], duration, 'ease-out', delay);
    later(() => remove(el), duration + delay + 20);
  }

  /** O passo de um `blocked`: selo na carta que impediu, ligação até cada afetado e o rótulo curto subindo de cada um. */
  function blocked(event: PresentationEvent, duration: number) {
    const kind = event.blocked;
    if (!kind) return;
    const id = event.card?.id ?? event.sourceId;
    const source = center(id === undefined ? null : root.querySelector<HTMLElement>(`.field [data-fid="${id}"]`));
    const targets = losers(event);
    const tag = BLOCKED_TITLE[kind].tag, icon = blockedIcon(kind);
    // A caixa do lugar da carta pode ser mais alta que ela (a fileira): o rótulo sai do tamanho de uma carta.
    for (const at of targets) floatNumber({ ...at, h: Math.min(at.h, at.w * 1.4) * .6 }, tag, `blocked-tag blocked-${kind}`, [], icon, false, Math.max(2200, duration));
    if (!source) return;
    if (reduced()) return;
    const time = Math.max(2000, duration);
    seal(source, kind, time);
    targets.forEach((at, i) => link(source, at, Math.round(time * .85), 120 + i * 60));
  }
  return { blocked };
}
