import { test } from 'node:test';
import assert from 'node:assert/strict';

const { StackWatch, soundDelay, SOUND_FILES } = await import('../src/ui/audio.ts');
const { pushesStack, leavesStack } = await import('../src/ui/stackPresentation.ts');

const frame = n => ({ players: [], stack: Array.from({ length: n }, (_, i) => ({ id: i + 1 })), turn: 1, phase: 'MAIN1', activePlayer: 1 });
const cast = (seq, depth, extra = {}) => ({ seq, type: 'spell-cast', to: 'Stack', stackId: seq, frame: frame(depth), ...extra });
const resolve = (seq, left, type = 'resolved') => ({ seq, type, from: 'Stack', to: 'Graveyard', stackId: seq, frame: frame(left) });

test('stack sound: an item landing on others sounds a semitone higher each time; the first one is silent', () => {
  const watch = new StackWatch();
  assert.equal(watch.observe(cast(1, 1), 'm'), null);
  const second = watch.observe(cast(2, 2), 'm');
  assert.deepEqual(second, { cue: 'stack', rate: 1, at: 'land' });
  const third = watch.observe({ seq: 3, type: 'ability-activated', trigger: true, to: 'Stack', stackId: 3, frame: frame(3) }, 'm');
  assert.equal(third.at, 'now');
  assert.ok(Math.abs(third.rate - 2 ** (1 / 12)) < 1e-9);
  // Até sete semitons acima, por mais alta que a pilha fique.
  assert.ok(Math.abs(watch.observe(cast(4, 20), 'm').rate - 2 ** (7 / 12)) < 1e-9);
  assert.ok(SOUND_FILES.stack && SOUND_FILES['stack-clear']);
});

test('stack sound: the pile emptying after 3 or more items plays the chord once; a small pile does not', () => {
  const watch = new StackWatch();
  for (const [seq, depth] of [[1, 1], [2, 2], [3, 3]]) watch.observe(cast(seq, depth), 'm');
  assert.equal(watch.observe(resolve(3, 2), 'm'), null);
  assert.equal(watch.observe(resolve(2, 1, 'countered'), 'm'), null);
  assert.deepEqual(watch.observe(resolve(1, 0), 'm'), { cue: 'stack-clear', rate: 1, at: 'now' });
  watch.observe(cast(5, 1), 'm'); watch.observe(cast(6, 2), 'm');
  watch.observe(resolve(6, 1), 'm');
  assert.equal(watch.observe(resolve(5, 0), 'm'), null);
  // Outra partida começa do zero.
  for (const [seq, depth] of [[7, 1], [8, 2], [9, 3]]) watch.observe(cast(seq, depth), 'm');
  assert.equal(watch.observe(resolve(9, 0), 'outra'), null);
});

test('stack sound: the countered cue waits for the card to break; pushes and leaves are told apart', () => {
  assert.ok(soundDelay({ type: 'countered' }, 1300) > .4);
  assert.equal(soundDelay({ type: 'resolved' }, 1300), 0);
  assert.ok(pushesStack(cast(1, 1)) && !pushesStack({ type: 'spell-cast', to: 'Battlefield' }));
  assert.ok(leavesStack(resolve(1, 0)) && !leavesStack({ type: 'resolved', from: 'Stack', to: 'Stack', stackId: 1 }));
});
