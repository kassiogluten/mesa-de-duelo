// Dicas da tela inicial: quais aparecem em cada aparelho, se os prints que elas mostram existem e o sorteio da ordem.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const { homeTips, shuffled } = await import('../src/ui/homeTips.ts');

test('the Mesa no PC tip only shows on Windows and Linux, with the right download', () => {
  assert.equal(homeTips(null).some(t => t.id === 'pc'), false, 'no celular não há o que baixar');
  const win = homeTips('windows').find(t => t.id === 'pc');
  const linux = homeTips('linux').find(t => t.id === 'pc');
  assert.ok(win && linux);
  assert.match(win.text, /Windows/);
  assert.match(linux.text, /Linux/);
  assert.equal(win.cta.href, '/baixar');
});

test('every tip has a button, and the images it shows exist', () => {
  const ids = new Set();
  for (const tip of homeTips('windows')) {
    assert.ok(!ids.has(tip.id), `id repetido: ${tip.id}`);
    ids.add(tip.id);
    assert.ok(tip.title && tip.text && tip.eyebrow, tip.id);
    assert.ok(tip.cta.href || tip.cta.action, `${tip.id} sem destino`);
    const file = tip.img?.startsWith('/') ? `../public${tip.img}` : `../public/novidades/${tip.img}`;
    if (tip.img) assert.ok(existsSync(new URL(file, import.meta.url)), `${tip.id}: ${tip.img} não existe`);
  }
  // As que o jogador pediu, mais Rever partidas e Ranking e torneios.
  for (const id of ['pc', 'desempenho', 'instagram', 'relatar', 'arte', 'analise', 'laboratorio', 'rever', 'ranking']) assert.ok(ids.has(id), id);
});

test('the order is shuffled without losing or repeating a tip', () => {
  const list = homeTips('windows');
  let seed = 0.37;
  const random = () => (seed = (seed * 9301 + 49297) % 233280 / 233280);
  const out = shuffled(list, random);
  assert.equal(out.length, list.length);
  assert.deepEqual(new Set(out.map(t => t.id)), new Set(list.map(t => t.id)));
  assert.notDeepEqual(out.map(t => t.id), list.map(t => t.id), 'a ordem muda');
  assert.deepEqual(shuffled(list, () => 0.999).map(t => t.id), list.map(t => t.id), 'sorteio no topo mantém a ordem');
});
