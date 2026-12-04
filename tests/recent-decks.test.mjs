import test from 'node:test';
import assert from 'node:assert/strict';
const { recentDecks, recentDecksHTML, RECENT_COUNT } = await import('../src/ui/recentDecks.ts');

const deck = (id, extra = {}) => ({ id, name: `Deck ${id}`, cards: [], ...extra });

test('recent decks: only your own, the most recent between played and edited first', () => {
  const decks = [
    deck('a', { updatedAt: '2026-11-01T00:00:00Z' }),
    deck('b', { updatedAt: '2026-10-01T00:00:00Z' }),
    deck('pronto', { builtin: true, updatedAt: '2026-12-01T00:00:00Z' }),
    deck('c'),
  ];
  const order = recentDecks(decks, { b: '2026-11-20T00:00:00Z' }).map(d => d.id);
  assert.deepEqual(order, ['b', 'a', 'c']);
});

test('recent decks: at most four', () => {
  const decks = Array.from({ length: 7 }, (_, i) => deck(String(i)));
  assert.equal(recentDecks(decks, {}).length, RECENT_COUNT);
});

test('recent decks block: the shortcut to Meus decks, a card per deck with play, and create when there is room', () => {
  const html = recentDecksHTML([deck('x', { format: 'standard' })], () => '');
  assert.match(html, /data-lobby="library"[^>]*>Meus decks/);
  assert.match(html, /data-recent-deck="x"/);
  assert.match(html, /data-recent-play="x"/);
  assert.match(html, /Standard/);
  assert.match(html, /data-lobby="create"/);
  const full = recentDecksHTML(['1', '2', '3', '4'].map(id => deck(id)), () => '');
  assert.doesNotMatch(full, /data-lobby="create"/);
});
