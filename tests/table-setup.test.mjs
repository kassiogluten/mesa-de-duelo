import test from 'node:test';
import assert from 'node:assert/strict';
const { tableSetupHTML, parseTableSetup, SETUP_FORMATS } = await import('../src/ui/tableSetup.ts');
const { tableControlsHTML } = await import('../src/ui/roomSeatsView.ts');

const checked = (html, name) => html.match(new RegExp(`name="${name}" value="([^"]+)" checked`))?.[1];

test('Nova mesa shows every format as a card, with the given choice already marked', () => {
  const html = tableSetupHTML({ format: 'pauper', visibility: 'public', matchLength: 'bo3' }, 'create');
  for (const f of SETUP_FORMATS) assert.match(html, new RegExp(`name="format" value="${f}"`));
  assert.equal(checked(html, 'format'), 'pauper');
  assert.equal(checked(html, 'visibility'), 'public');
  assert.equal(checked(html, 'matchLength'), 'bo3');
  assert.match(html, /Nova mesa/);
  assert.match(html, /Abrir a mesa/);
  assert.doesNotMatch(html, /data-ts-length hidden/, 'a duração aparece num formato de dois');
  assert.doesNotMatch(html, /data-ts-note/, 'o aviso de trocar o deck é só do Mudar');
});

test('with a commander the length is hidden, and nothing marked is private', () => {
  const html = tableSetupHTML({ format: 'commander', visibility: 'private', matchLength: 'bo1' }, 'change', '');
  assert.match(html, /data-ts-length hidden/);
  assert.equal(checked(html, 'visibility'), 'private');
  assert.match(html, /Mudar a mesa/);
  assert.match(html, /data-ts-note hidden/);
  assert.match(tableSetupHTML({ format: 'commander', visibility: 'private', matchLength: 'bo1' }, 'create', 'KNCE'), /código <strong>KNCE<\/strong>/);
});

test('the saved choice is read back safely', () => {
  assert.deepEqual(parseTableSetup(null), {});
  assert.deepEqual(parseTableSetup('{quebrado'), {});
  assert.deepEqual(parseTableSetup('{"format":"vintage","visibility":"todos","matchLength":"bo5"}'), {});
  assert.deepEqual(parseTableSetup('{"format":"precon","visibility":"public","matchLength":"bo1"}'), { format: 'precon', visibility: 'public', matchLength: 'bo1' });
});

test('in the room the host sees the summary with Mudar; the others, only the summary', () => {
  const room = { code: 'KNCE', seat: 0, token: 't', started: false, public: false, capacity: 4, bots: [], config: { format: 'commander', matchLength: 'bo1', playerCount: 4 }, players: [{ seat: 0, name: 'Ana', connected: true, rematch: false }] };
  const host = tableControlsHTML(room);
  assert.match(host, /Sala privada · Commander/);
  assert.match(host, /data-room-setup/);
  assert.doesNotMatch(host, /<select|data-room-visibility/);
  const guest = tableControlsHTML({ ...room, seat: 1, public: true, config: { format: 'pauper', matchLength: 'bo3', playerCount: 2 } });
  assert.match(guest, /Sala pública · Pauper · Melhor de três/);
  assert.doesNotMatch(guest, /data-room-setup/);
});

const { seatHTML, seatSlots, seatCountHTML } = await import('../src/ui/roomSeatsView.ts');
const { IDLE_CLOSED_TEXT } = await import('../src/ui/idleClosedDialog.ts');

test('the host has a × on every other person and bot, never on their own seat', () => {
  const room = { code: 'KNCE', seat: 0, token: 't', started: false, public: false, capacity: 4, bots: [{ seat: 2, style: 'equilibrado' }],
    config: { format: 'commander', matchLength: 'bo1', playerCount: 4 },
    players: [{ seat: 0, name: 'Ana', connected: true, rematch: false }, { seat: 1, name: 'Bia', connected: true, rematch: false }] };
  const html = seatSlots(room).map((slot, i) => seatHTML(slot, i, room, undefined)).join('');
  assert.deepEqual([...html.matchAll(/data-room-remove="(\d)"/g)].map(m => m[1]), ['1', '2']);
  assert.match(html, /aria-label="Tirar Bia da mesa"/);
  assert.match(html, /aria-label="Tirar o bot do lugar 3 da mesa"/);
  const guest = { ...room, seat: 1 };
  assert.doesNotMatch(seatSlots(guest).map((slot, i) => seatHTML(slot, i, guest, undefined)).join(''), /data-room-remove/);
});

test('at four seats the + says the table is full instead of doing nothing', () => {
  const room = { code: 'KNCE', seat: 0, token: 't', started: false, public: false, capacity: 4, bots: [], config: { format: 'commander', matchLength: 'bo1', playerCount: 4 }, players: [{ seat: 0, name: 'Ana', connected: true, rematch: false }] };
  assert.match(seatCountHTML(room), /data-room-count="1" aria-disabled="true"[^>]*data-tip="A mesa já tem o máximo de 4 lugares\."/);
  assert.doesNotMatch(seatCountHTML({ ...room, capacity: 3 }), /data-tip/);
  assert.match(IDLE_CLOSED_TEXT['removido-sala'].text, /tirou você da sala/);
});

const { roomChatNotice } = await import('../src/ui/roomChat.ts');

test('the room chat says why you cannot write, with the same rules as the match chat', () => {
  const on = { on: true, blocked: false, seats: [0, 1], muted: [] };
  assert.equal(roomChatNotice(on, 0, true, true), '', 'com conta e outra pessoa com conta, escreve');
  assert.equal(roomChatNotice({ ...on, on: false }, 0, false, true), '', 'sem conta, quem fala é a caixa trancada');
  assert.match(roomChatNotice({ ...on, blocked: true }, 0, true, true), /bloqueado/);
  assert.match(roomChatNotice({ ...on, seats: [0] }, 0, true, true), /Ninguém mais/);
  assert.equal(roomChatNotice({ ...on, on: false }, 0, false, false), '', 'sem contas no servidor, nem aviso');
});
