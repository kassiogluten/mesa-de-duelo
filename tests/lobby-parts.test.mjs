import test from 'node:test';
import assert from 'node:assert/strict';
const { roomDeckTilesHTML, roomDecksHelp } = await import('../src/ui/lobbyView.ts');
const { lobbyHTML, lastTableHTML, newTable, parseLastTable, tableSummary } = await import('../src/ui/saguaoView.ts');

test('the Saguão has Nova mesa, Entrar com código, the free table and the room in the same screen', () => {
  const page = lobbyHTML();
  for (const action of ['new', 'code', 'free']) assert.match(page, new RegExp(`data-lobby="${action}"`));
  assert.match(page, /id="sgLast"/);
  assert.match(page, /id="sgDicas"/, 'o lugar das dicas');
  assert.match(page, /class="table-art"/, 'a ilustração da mesa, não a arte de uma carta');
  assert.match(page, /id="roomLobby"[^>]*hidden/);
  assert.doesNotMatch(page, /contra o computador/i);
});

test('Nova mesa starts as Commander for four with bots, keeping the format of the last table', () => {
  const t = newTable(null, 'deck-1');
  assert.deepEqual(t.config, { format: 'commander', matchLength: 'bo1', playerCount: 4 });
  assert.equal(t.visibility, 'private');
  assert.deepEqual(t.seats, [{ kind: 'bot' }, { kind: 'bot' }, { kind: 'bot' }]);
  const duel = newTable({ config: { format: 'pauper', matchLength: 'bo3', playerCount: 2 }, visibility: 'public', seats: [{ kind: 'person' }], deckId: 'x' }, 'y');
  assert.deepEqual(duel.config, { format: 'pauper', matchLength: 'bo3', playerCount: 2 });
  assert.deepEqual(duel.seats, [{ kind: 'bot' }]);
});

test('the last table is read back safely and summed up in one line', () => {
  assert.equal(parseLastTable(null), null);
  assert.equal(parseLastTable('{quebrado'), null);
  assert.equal(parseLastTable('{"deckId":"a"}'), null);
  const t = { config: { format: 'commander', matchLength: 'bo1', playerCount: 4 }, visibility: 'private', seats: [{ kind: 'person' }, { kind: 'bot' }, { kind: 'bot', deckId: 'z' }], deckId: 'a' };
  assert.deepEqual(parseLastTable(JSON.stringify(t)), t);
  assert.equal(tableSummary(t), 'Commander · você + 1 pessoa + 2 bots');
  const html = lastTableHTML(t, { id: 'a', name: 'Horda Goblin', cards: [] });
  assert.match(html, /Sua última partida/);
  assert.match(html, /Horda Goblin/);
  assert.match(html, /data-lobby="again"/);
});

test('the room shelf texts', () => {
  assert.equal(roomDecksHelp(true, true, 'pauper'), 'Escolhendo o deck…');
  const ctx = { selectedId: '', inRoom: true, format: null, validity: () => '', ptName: n => n };
  assert.equal(roomDeckTilesHTML([], [], ctx, { query: 'zz', roomFormat: 'pauper' }), '<p class="shelf-empty">Nenhum deck corresponde à busca.</p>');
});
