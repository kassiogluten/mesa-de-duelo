import test from 'node:test';
import assert from 'node:assert/strict';

const op = await import('../src/opinion.ts');
const ui = await import('../src/ui/matchOpinion.ts');
const admin = await import('../src/admin/adminOpinions.ts');

const reply = body => async () => ({ ok: true, status: 200, json: async () => body });
const base = { v: 1, versao: '0.277.0', formato: 'commander', jogadores: 4, bots: true, resultado: 'derrota', toque: false };

test('the vote goes as text/plain and returns its id; the comment goes with the id; failures never throw', async () => {
  const sent = [];
  const id = await op.sendVote({ ...base, zona: 'campo' }, async (url, init) => { sent.push([url, init]); return reply({ id: 'abc' })(); });
  assert.equal(id, 'abc');
  assert.match(sent[0][0], /\/api\/opinioes$/);
  assert.equal(sent[0][1].headers['Content-Type'], 'text/plain');
  assert.equal(sent[0][1].headers.Authorization, undefined, 'nada que identifique o jogador');
  assert.deepEqual(JSON.parse(sent[0][1].body), { ...base, zona: 'campo' });
  assert.equal(await op.sendVote({ ...base, zona: 'campo' }, async () => { throw new Error('offline'); }), null);
  assert.equal(await op.sendVote({ ...base, zona: 'campo' }, async () => ({ ok: false, status: 429 })), null);

  const notes = [];
  assert.equal(await op.sendNote('abc', `  ${'a'.repeat(700)}  `, async (url, init) => { notes.push(JSON.parse(init.body)); return { ok: true }; }), true);
  assert.equal(notes[0].id, 'abc');
  assert.equal(notes[0].nota.length, op.NOTE_LIMIT);
  assert.equal(await op.sendNote('abc', '   ', async () => ({ ok: true })), false, 'comentário vazio nem sai');
});

test('the question asks, locks while sending, opens the comment and thanks at the end', async () => {
  ui.forgetOpinions();
  const key = 'm1:1';
  let html = ui.matchOpinionHTML(key);
  assert.match(html, /Como foi esta partida\?/);
  assert.match(html, /data-opinion-zone="campo"[^>]*aria-pressed="false"/);
  assert.match(html, /Mais ou menos/);
  assert.doesNotMatch(html, /disabled/);

  const seen = [];
  let release;
  const slow = () => new Promise(r => { release = () => r({ ok: true, status: 200, json: async () => ({ id: 'xyz' }) }); });
  const voting = ui.voteOn(key, 'cemiterio', base, () => seen.push(ui.matchOpinionHTML(key)), slow);
  assert.match(seen[0], /Enviando…/);
  assert.match(seen[0], /data-opinion-zone="cemiterio"[^>]*aria-pressed="true" disabled/);
  release(); await voting;
  html = ui.matchOpinionHTML(key);
  assert.match(html, /Quer contar mais\?/);
  assert.match(html, /mandar a partida para o Cemitério/);

  await ui.voteOn(key, 'campo', base, () => {}, reply({ id: 'outro' }));
  assert.match(ui.matchOpinionHTML(key), /data-opinion-zone="cemiterio"[^>]*aria-pressed="true"/, 'um voto por jogo');

  const bodies = [];
  await ui.sendComment(key, '<b>lento</b>', () => {}, async (url, init) => { bodies.push(JSON.parse(init.body)); return { ok: false, status: 503 }; });
  html = ui.matchOpinionHTML(key);
  assert.match(html, /Não deu para enviar o comentário agora/);
  assert.match(html, /&lt;b&gt;lento&lt;\/b&gt;<\/textarea>/, 'o rascunho volta escapado');
  await ui.sendComment(key, undefined, () => {}, async (url, init) => { bodies.push(JSON.parse(init.body)); return { ok: true }; });
  assert.deepEqual(bodies[1], { id: 'xyz', nota: '<b>lento</b>' });
  assert.match(ui.matchOpinionHTML(key), /Obrigado! Sua opinião ajuda a melhorar a mesa/);
  assert.match(ui.matchOpinionHTML('m1:2'), /Como foi esta partida\?/, 'o jogo seguinte pergunta de novo');
});

test('a vote that did not arrive can be tried again', async () => {
  ui.forgetOpinions();
  await ui.voteOn('k', 'exilio', base, () => {}, async () => { throw new Error('offline'); });
  const html = ui.matchOpinionHTML('k');
  assert.match(html, /Não deu para enviar agora/);
  assert.doesNotMatch(html, /disabled/);
  assert.doesNotMatch(html, /aria-pressed="true"/);
  await ui.voteOn('k', 'exilio', base, () => {}, reply({ id: 'ok' }));
  assert.match(ui.matchOpinionHTML('k'), /Quer contar mais\?/);
});

test('the admin tab sorts versions by number, splits by result and escapes the comments', () => {
  assert.deepEqual(admin.sortVersions(['0.99.0', '0.280.0', '0.277.1']), ['0.280.0', '0.277.1', '0.99.0']);
  const rows = [
    { id: 'a', quando: '2026-12-04T15:00:00Z', versao: '0.277.0', zona: 'campo', resultado: 'vitoria', bots: true, toque: false },
    { id: 'b', quando: '2026-12-04T15:01:00Z', versao: '0.277.0', zona: 'cemiterio', resultado: 'derrota', formato: 'commander', jogadores: 4, toque: true, nota: '<b>lento</b>\nmuito' },
    { id: 'c', quando: '2026-12-04T15:02:00Z', versao: '0.277.0', zona: 'campo', resultado: 'derrota', toque: false },
  ];
  assert.equal(admin.liked(rows, r => r.resultado === 'derrota'), 50);
  assert.equal(admin.liked(rows, r => r.resultado === 'empate'), null);
  const data = { total: 3, versoes: { '0.277.0': { campo: 2, cemiterio: 1, exilio: 0 } }, respostas: rows };
  const html = admin.opinionsHTML(data, false);
  assert.match(html, /67%/);
  assert.match(html, /&lt;b&gt;lento&lt;\/b&gt;<br>muito/);
  assert.match(html, /Commander · 4 jogadores · perdeu · toque/);
  assert.equal((admin.opinionsHTML(data, true).match(/data-op-delete/g) ?? []).length, 1, 'só com comentário');
  assert.match(admin.opinionsHTML({ total: 0, versoes: {}, respostas: [] }, false), /Nenhuma opinião ainda/);
});
