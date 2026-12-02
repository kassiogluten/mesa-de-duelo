// A pilha na camada GPU: a carta que pousa no monte (onda dupla e faíscas saindo da borda), o topo que sai em luz ao resolver e a mágica anulada, que racha, treme e se parte em pedaços que caem devagar.
import { Container, Graphics, Sprite } from 'pixi.js';
import type { GpuEffect, GpuLayer } from './gpuLayer';
import type { Point } from '../motionKit';
import { holdTexture } from './gpuFlight';
import { COUNTER_BREAK } from '../stackPresentation';
import { colorOf, easeOut, rand, spray, themeColor, timed, type Shared } from './gpuParticles';

export interface StackParams {
  /** Pouso na pilha: duas ondas saindo da carta e faíscas das bordas, mais fortes quanto mais itens há (`depth`). */
  stackLand: { at: Point; color: string; depth: number; delay?: number };
  /** O topo saindo ao resolver: o contorno da carta acende, uma coluna de luz sobe e as faíscas sobem com ela. */
  stackLift: { at: Point; color: string };
  /**
   * Anulada: a carta (a textura de `url`) treme no lugar enquanto as rachaduras se espalham e, em `BREAK` do tempo, se
   * parte nos pedaços entre as rachaduras, que se afastam girando e caem devagar. Sem a textura pronta, não sai (null):
   * quem pediu faz em CSS.
   */
  counterBreak: { at: Point; url: string; duration: number; color?: string };
}

/** Em que fração do tempo a carta anulada se parte (o mesmo momento do CSS e do som). */
const BREAK = COUNTER_BREAK;

type Pt = [number, number];
/**
 * Uma rachadura do ponto (ox, oy) até a borda da carta (w × h, centrada em 0), em zigue-zague: o último ponto fica na
 * borda, para os pedaços entre duas rachaduras fecharem.
 */
function crackToEdge(angle: number, w: number, h: number, ox: number, oy: number): Pt[] {
  const points: Pt[] = [[ox, oy]];
  const step = Math.min(w, h) * .16;
  let [x, y] = [ox, oy];
  for (let i = 0; i < 12; i++) {
    const bend = angle + rand(-.35, .35);
    const nx = x + Math.cos(bend) * step, ny = y + Math.sin(bend) * step;
    if (Math.abs(nx) >= w / 2 || Math.abs(ny) >= h / 2) break;
    [x, y] = [nx, ny]; points.push([x, y]);
  }
  // Até a borda, na direção da rachadura.
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const tx = dx ? ((dx > 0 ? w / 2 : -w / 2) - x) / dx : Infinity, ty = dy ? ((dy > 0 ? h / 2 : -h / 2) - y) / dy : Infinity;
  const k = Math.min(tx, ty);
  points.push([x + dx * k, y + dy * k]);
  return points;
}
const angleOf = ([x, y]: Pt, ox: number, oy: number) => Math.atan2(y - oy, x - ox);
/** O pedaço entre duas rachaduras: uma, os cantos da carta entre as pontas delas (no sentido do giro) e a outra, de volta. */
function piece(a: Pt[], b: Pt[], w: number, h: number, ox: number, oy: number): Pt[] {
  const from = angleOf(a.at(-1)!, ox, oy);
  let to = angleOf(b.at(-1)!, ox, oy);
  while (to <= from) to += Math.PI * 2;
  const corners: Pt[] = ([[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]] as Pt[])
    .map(c => { let ang = angleOf(c, ox, oy); while (ang <= from) ang += Math.PI * 2; return { c, ang }; })
    .filter(x => x.ang < to).sort((p, q) => p.ang - q.ang).map(x => x.c);
  return [...a, ...corners, ...[...b].reverse()];
}
const centroid = (poly: Pt[]): Pt => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];

export const STACK_EFFECTS: { [N in keyof StackParams]: (layer: GpuLayer, s: Shared, p: StackParams[N]) => GpuEffect | null } = {
  stackLand(layer, s, { at, color, depth, delay = 0 }) {
    const { x, y } = layer.local(at.cx, at.cy);
    const tint = colorOf(color, themeColor('--gold', '#f2b54c'));
    const w = Math.max(at.w, 40), h = Math.max(at.h, 56), d = Math.max(w, h);
    const power = Math.min(1, .55 + depth * .09);
    return timed(560, (view, sparks) => {
      const glow = new Sprite({ texture: s.cardGlow, anchor: .5, x, y, tint, blendMode: 'add' });
      glow.scale.set(w / 100, h / 140);
      const wave = new Sprite({ texture: s.ring, anchor: .5, x, y, tint, blendMode: 'add' });
      const echo = new Sprite({ texture: s.ring, anchor: .5, x, y, tint: 0xffffff, blendMode: 'add', alpha: 0 });
      view.addChild(glow, wave, echo);
      // Das bordas da carta para fora, como poeira de luz levantada pelo tranco.
      const n = Math.round((layer.coarse ? 8 : 14) + Math.min(depth, 6) * 2);
      for (let i = 0; i < n; i++) {
        const side = i % 4, u = rand(-.5, .5);
        const [px, py, nx, ny] = side === 0 ? [u * w, -h / 2, 0, -1] : side === 1 ? [w / 2, u * h, 1, 0] : side === 2 ? [u * w, h / 2, 0, 1] : [-w / 2, u * h, -1, 0];
        const speed = rand(70, 170) * power;
        sparks.add(s.spark, s, { x: x + px, y: y + py, vx: nx * speed + rand(-30, 30), vy: ny * speed + rand(-30, 30), life: rand(300, 520), spin: 0, grow: -.6, scale: rand(.2, .4), gravity: 0, drag: 3, tint: i % 3 ? tint : 0xffffff });
      }
      return t => {
        const k = easeOut(t);
        glow.alpha = .42 * power * (1 - t); glow.scale.set(w / 100 * (1 + .1 * k), h / 140 * (1 + .1 * k));
        wave.scale.set(d / 256 * (.95 + .75 * k)); wave.alpha = .7 * power * (1 - t);
        const e = Math.max(0, (t - .16) / .84);
        echo.scale.set(d / 256 * (.9 + .5 * easeOut(e))); echo.alpha = t > .16 ? .45 * power * (1 - e) : 0;
      };
    }, delay);
  },
  stackLift(layer, s, { at, color }) {
    const { x, y } = layer.local(at.cx, at.cy);
    const tint = colorOf(color, themeColor('--gold', '#f2b54c'));
    const w = Math.max(at.w, 40), h = Math.max(at.h, 56);
    return timed(620, (view, sparks) => {
      const outline = new Sprite({ texture: s.cardGlow, anchor: .5, x, y, tint: 0xffffff, blendMode: 'add' });
      const column = new Sprite({ texture: s.glow, anchor: .5, x, y, tint, blendMode: 'add', alpha: 0 });
      view.addChild(column, outline);
      for (let i = 0, n = layer.coarse ? 7 : 14; i < n; i++) {
        sparks.add(s.spark, s, { x: x + rand(-.45, .45) * w, y: y - h * rand(.2, .5), vx: rand(-20, 20), vy: -rand(110, 260), life: rand(380, 620), spin: 0, grow: -.5, scale: rand(.18, .36), gravity: -40, drag: 1.4, tint: i % 3 ? tint : 0xffffff });
      }
      return t => {
        const k = easeOut(t);
        outline.alpha = .9 * (1 - k); outline.scale.set(w / 100 * (1 + .12 * k), h / 140 * (1 + .12 * k));
        // A coluna sobe e se estreita enquanto apaga.
        column.alpha = .55 * Math.sin(Math.PI * Math.min(1, t * 1.2));
        column.position.set(x, y - h * .45 * k);
        column.scale.set(w * 1.1 / 128 * (1 - .4 * k), h * 1.9 / 128);
      };
    });
  },
  counterBreak(layer, s, { at, url, duration, color }) {
    const held = holdTexture(layer, url);
    if (!held) return null;
    const { x, y } = layer.local(at.cx, at.cy);
    const w = Math.max(at.w, 60), h = Math.max(at.h, 84);
    const cold = colorOf(color, 0x9fd8ff);
    const effect = timed(duration, (view, sparks) => {
      // A carta inteira, até partir.
      const card = new Container();
      card.position.set(x, y);
      const whole = new Sprite({ texture: held.texture, anchor: .5 });
      whole.width = w; whole.height = h;
      card.addChild(whole);
      const cracks = new Graphics(), seams = new Graphics();
      seams.blendMode = 'add';
      card.addChild(cracks, seams);
      const chill = new Sprite({ texture: s.cardGlow, anchor: .5, x, y, tint: cold, blendMode: 'add', alpha: 0 });
      chill.scale.set(w / 100, h / 140);
      view.addChild(chill, card);
      // Do ponto do golpe (perto do meio), uma rachadura para cada pedaço.
      const ox = rand(-.12, .12) * w, oy = rand(-.15, .05) * h;
      const count = layer.coarse ? 5 : 7, turn = rand(0, Math.PI * 2);
      const lines = Array.from({ length: count }, (_, i) => crackToEdge(turn + i / count * Math.PI * 2 + rand(-.25, .25), w, h, ox, oy))
        .sort((a, b) => angleOf(a.at(-1)!, ox, oy) - angleOf(b.at(-1)!, ox, oy));
      const shards: { box: Container; vx: number; vy: number; spin: number }[] = [];
      let broken = false, flash: Sprite | null = null;
      const breakApart = () => {
        broken = true; card.visible = false;
        lines.forEach((line, i) => {
          const poly = piece(line, lines[(i + 1) % lines.length]!, w, h, ox, oy);
          const [cx, cy] = centroid(poly);
          const box = new Container();
          box.position.set(x + cx, y + cy);
          const sprite = new Sprite({ texture: held.texture, anchor: .5, x: -cx, y: -cy, tint: 0xd6dde6 });
          sprite.width = w; sprite.height = h;
          const mask = new Graphics().poly(poly.flatMap(([px, py]) => [px - cx, py - cy])).fill(0xffffff);
          // A borda clara de cada pedaço, como vidro partido.
          const edge = new Graphics().poly(poly.flatMap(([px, py]) => [px - cx, py - cy])).stroke({ width: 1.5, color: 0xeaf6ff, alpha: .8, join: 'round' });
          sprite.mask = mask;
          box.addChild(sprite, mask, edge);
          view.addChild(box);
          // Para fora do ponto do golpe, um pouco para cima, e cai devagar.
          const out = Math.hypot(cx - ox, cy - oy) || 1, speed = rand(50, 120);
          shards.push({ box, vx: (cx - ox) / out * speed, vy: (cy - oy) / out * speed - rand(40, 110), spin: rand(-2.6, 2.6) });
        });
        // Clarão frio, lascas de vidro e poeira.
        flash = new Sprite({ texture: s.glow, anchor: .5, x: x + ox, y: y + oy, tint: cold, blendMode: 'add' });
        flash.scale.set(Math.max(w, h) * 1.3 / 128);
        view.addChild(flash);
        for (let i = 0, n = layer.coarse ? 8 : 16; i < n; i++) {
          const angle = rand(0, Math.PI * 2), speed = rand(80, 220);
          sparks.add(s.shard, s, { x: x + ox, y: y + oy, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - rand(60, 140), life: rand(700, 1000), spin: rand(-10, 10), grow: -.4, scale: rand(.18, .4), gravity: 420, drag: 1, tint: i % 2 ? 0xeaf6ff : 0x9aa7b6, blend: 'normal' });
        }
        spray(sparks, s, x + ox, y + oy, layer.coarse ? 6 : 12, { speed: [60, 180], life: [300, 520], scale: [.22, .42], colors: [cold, 0xffffff], drag: 2.6 });
      };
      let last = 0;
      return t => {
        const dt = (t - last) * duration / 1000; last = t;
        if (!broken) {
          // As rachaduras correm do ponto do golpe até a borda; a carta treme cada vez mais e esfria.
          const k = Math.min(1, t / BREAK), grow = easeOut(Math.min(1, k * 1.25));
          const shake = 3.2 * k * k;
          card.position.set(x + rand(-shake, shake), y + rand(-shake, shake) * .6);
          whole.tint = Math.round(0xff - 0x26 * k) * 0x10000 + Math.round(0xff - 0x1c * k) * 0x100 + Math.round(0xff - 0x10 * k);
          chill.alpha = .55 * k;
          cracks.clear(); seams.clear();
          for (const line of lines) {
            const upTo = Math.max(1, Math.round((line.length - 1) * grow));
            cracks.moveTo(line[0]![0], line[0]![1]); seams.moveTo(line[0]![0], line[0]![1]);
            for (let i = 1; i <= upTo; i++) { cracks.lineTo(line[i]![0], line[i]![1]); seams.lineTo(line[i]![0], line[i]![1]); }
          }
          cracks.stroke({ width: 4, color: 0x07080c, alpha: .75, join: 'round', cap: 'round' });
          seams.stroke({ width: 1.4, color: 0xf2fbff, alpha: .9, join: 'round', cap: 'round' });
          if (t >= BREAK) breakApart();
          return;
        }
        // Os pedaços: giram, caem (gravidade mais leve que a dos estilhaços da destruída) e apagam no fim.
        const fade = Math.max(0, (t - BREAK) / (1 - BREAK));
        if (flash) flash.alpha = .9 * (1 - Math.min(1, fade * 3));
        for (const p of shards) {
          p.vy += 360 * dt; p.vx *= Math.max(0, 1 - .6 * dt);
          p.box.x += p.vx * dt; p.box.y += p.vy * dt; p.box.rotation += p.spin * dt;
          p.box.alpha = fade < .55 ? 1 : 1 - (fade - .55) / .45;
        }
        chill.alpha = .5 * (1 - Math.min(1, fade * 2.5));
      };
    });
    effect.view.on('destroyed', () => held.release());
    return effect;
  },
};
