// Real-engine regression: node forge-bridge/scripts/test-skip-remove.mjs [ws://127.0.0.1:7172/ws]
// Two players in a room; one stays connected but stops answering. After their turn was skipped by vote twice (slow limit
// MESA_SLOW_MS on the bridge, 4 s in test:e2e), the next vote is to remove them: approved, they get idle-closed
// "removido" and leave as if they conceded.
import assert from 'node:assert/strict';
const endpoint = process.argv[2] || 'ws://127.0.0.1:7172/ws';
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const deck = {name: 'Skip remove', cards: [{name: 'Plains', count: 99}], commanders: [{name: 'Isamaru, Hound of Konda', count: 1}]};
const config = {format: 'commander', matchLength: 'bo1', playerCount: 2};
const peers = [];
async function peer(name) {
  const p = {name, ws: new WebSocket(endpoint), state: null, room: null, toasts: [], closed: null, seen: new Set(), paused: false};
  peers.push(p);
  p.send = value => p.ws.send(JSON.stringify(value));
  p.ws.addEventListener('message', ({data}) => {
    const m = JSON.parse(data);
    if (m.room) p.room = m.room;
    if (m.type === 'toast' || m.type === 'error') p.toasts.push(m.text);
    if (m.type === 'idle-closed') p.closed = m;
    if (m.type === 'state') p.state = m;
  });
  await new Promise((resolve, reject) => { p.ws.addEventListener('open', resolve, {once: true}); p.ws.addEventListener('error', reject, {once: true}); });
  return p;
}
/** Players never play anything: they only get through the opening and pass. A paused player answers nothing. */
function advance() {
  for (const p of peers) {
    const s = p.state;
    if (p.paused || !s || s.gameOver) continue;
    const key = `${s.input.gen}:${s.question?.id ?? ''}:${s.input.selectable.length}`;
    if (p.seen.has(key)) continue;
    let msg = null;
    if (s.question) msg = s.question.kind === 'confirm' ? {type: 'answer', id: s.question.id, value: true} : {type: 'answer', id: s.question.id, indices: s.question.kind === 'order' ? s.question.options.map((_, i) => i) : [0]};
    else if (s.input.opening === 'starting-player' && s.input.selectablePlayers.length) msg = {type: 'player', id: s.you, gen: s.input.gen};
    else if (s.input.ok.enabled) msg = {type: 'ok', gen: s.input.gen};
    else if (s.input.selectable.length) msg = {type: 'card', id: s.input.selectable[0], gen: s.input.gen};
    if (msg) { p.seen.add(key); p.send(msg); }
  }
}
async function until(test, label, timeout = 90000) {
  const start = Date.now();
  while (!test()) {
    if (Date.now() - start > timeout) throw new Error(`Timeout: ${label} ${JSON.stringify(peers.map(p => ({n: p.name, turn: p.state?.turn, phase: p.state?.phase, active: p.state?.activePlayer, skip: p.state?.skip, closed: p.closed})))}`);
    advance(); await wait(40);
  }
}
try {
  const a = await peer('Ana'), b = await peer('Bruno');
  a.send({type: 'host', name: a.name, config, deck}); a.send({type: 'room-ready'});
  await until(() => a.room?.code, 'host');
  b.send({type: 'join', code: a.room.code, name: b.name, deck}); b.send({type: 'room-ready'});
  await until(() => peers.every(p => p.state?.turn >= 1 && !p.state.input.opening), 'game under way');
  const bruno = b.state.you;
  b.paused = true;

  // Two skips by vote: each lasts until the end of that turn.
  for (let round = 1; round <= 2; round++) {
    await until(() => a.state.skip?.slow?.includes(bruno) && !a.state.skip?.vote, `Bruno slow (round ${round})`, 120000);
    a.send({type: 'skip-vote', target: bruno});
    await until(() => a.state.skip?.skipping?.includes(bruno), `skip approved (round ${round})`);
    const turn = a.state.turn;
    await until(() => a.state.turn > turn && !a.state.skip?.skipping?.includes(bruno), `turn moves on (round ${round})`, 120000);
  }

  // The third vote is to remove Bruno from the match.
  await until(() => a.state.skip?.slow?.includes(bruno), 'Bruno slow again', 120000);
  // Ana is the only voter: her "no" settles it at once, and nobody leaves.
  a.send({type: 'skip-vote', target: bruno, value: false});
  await until(() => a.toasts.some(t => /tirar Bruno da partida não passou/.test(t)) || b.closed, 'the removal vote fails on a no');
  assert.ok(!b.closed, 'a "no" vote must not remove anyone');
  assert.ok(b.toasts.some(t => /tirar você da partida/.test(t)), JSON.stringify(b.toasts));
  a.send({type: 'skip-vote', target: bruno, value: true});
  await until(() => b.closed, 'Bruno is removed');
  assert.equal(b.closed.reason, 'removido');
  await until(() => a.toasts.some(t => /saiu da partida/.test(t)), 'Ana is told');
  console.log('PASS skip remove: Bruno skipped twice by vote, then removed by the third vote (idle-closed "removido")');
} finally {
  for (const p of peers) if (p.ws.readyState === WebSocket.OPEN) p.send({type: 'leave'});
  await wait(300); for (const p of peers) p.ws.close();
}
