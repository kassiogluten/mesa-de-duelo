import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const op = await import('../src/opinion.ts');
const view = await import('../src/ui/opinionPack.ts');
const admin = await import('../src/admin/adminOpinions.ts');

const DAY = 86_400_000;
const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; };

test('every card has a unique id, a cost, a question and art that exists', () => {
  const ids = op.ASPECTS.map(a => a.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= op.PACK_SIZE * 2, 'cartas para variar entre os pacotes');
  for (const a of op.ASPECTS) {
    assert.match(a.custo, /^(\{[0-9WUBRG]\})+$/, a.id);
    assert.ok(a.nome && a.tipo && a.pergunta, a.id);
    assert.ok(existsSync(new URL(`../public${a.arte}`, import.meta.url)), `${a.id}: ${a.arte}`);
  }
});

test('the invite shows from the 3rd game, then every 5, never within a week of an answer, and once per game', () => {
  op.forgetInvites();
  const s = memory(), t0 = Date.UTC(2026, 11, 4);
  const at = (n, now = t0) => op.resultInvite(`m${n}:1`, now, s);
  assert.equal(at(1), false);
  assert.equal(at(2), false);
  assert.equal(at(3), true);
  assert.equal(at(3), true, 'redesenhar o mesmo jogo repete a decisão');
  assert.equal(JSON.parse(s.m.get('mesa:opiniao:v1')).partidas, 3, 'e não conta de novo');
  for (let n = 4; n <= 7; n++) assert.equal(at(n), false);
  assert.equal(at(8), true);
  op.rememberAnswer([{ aspecto: 'bots', zona: 'campo' }], t0, s);
  for (let n = 9; n <= 13; n++) assert.equal(at(n, t0 + 2 * DAY), false, 'menos de 7 dias depois de responder');
  assert.equal(at(14, t0 + 8 * DAY), true);
  op.consumeInvites();
  assert.equal(at(14, t0 + 8 * DAY), false, 'aberto, o convite some do resultado');
});

test('the pack brings the cards of the match first, rotates the answered ones and leaves the phone card to touch devices', () => {
  const s = memory(), now = Date.UTC(2026, 11, 4), noLuck = () => 0;
  const pack = op.pickAspects({ from: 'partida', format: 'commander', bots: true, players: 4, touch: false }, now, s, noLuck);
  assert.equal(pack.length, op.PACK_SIZE);
  assert.deepEqual(pack.slice(0, 2).map(a => a.id).sort(), ['bots', 'commander']);
  assert.ok(!pack.some(a => a.id === 'celular'));
  const phone = op.pickAspects({ from: 'partida', touch: true }, now, s, noLuck);
  assert.equal(phone[0].id, 'celular');
  op.rememberAnswer(pack.map(a => ({ aspecto: a.id, zona: 'campo' })), now, s);
  const next = op.pickAspects({ from: 'menu', touch: false }, now + DAY, s, noLuck);
  assert.ok(!next.some(a => pack.some(p => p.id === a.id)), 'o próximo pacote traz as outras cartas');
});

test('the payload trims the note and leaves out what is empty', () => {
  const p = op.buildPayload({ from: 'menu', touch: true }, [{ aspecto: 'ritmo', zona: 'exilio' }], '   ', '0.277.0');
  assert.deepEqual(p, { v: 1, versao: '0.277.0', origem: 'menu', toque: true, cartas: [{ aspecto: 'ritmo', zona: 'exilio' }] });
  const q = op.buildPayload({ from: 'partida', format: 'pauper', bots: false, touch: false }, [], ` ${'a'.repeat(700)} `, '1');
  assert.equal(q.nota.length, op.NOTE_LIMIT);
  assert.equal(q.formato, 'pauper');
  assert.equal(q.bots, false);
});

test('sending returns the score, keeps the answer when offline and sends it again later', async () => {
  const s = memory(), payload = op.buildPayload({ from: 'menu', touch: false }, [{ aspecto: 'bots', zona: 'campo' }], '', '1');
  const sent = [];
  const ok = async (url, init) => { sent.push([url, init]); return { ok: true, status: 200, json: async () => ({ placar: { bots: { campo: 3, cemiterio: 1, exilio: 0 } } }) }; };
  const r = await op.sendOpinion(payload, ok, s);
  assert.equal(r.status, 'sent');
  assert.equal(r.placar.bots.campo, 3);
  assert.match(sent[0][0], /\/api\/opinioes$/);
  assert.equal(sent[0][1].headers.Authorization, undefined, 'nada que identifique o jogador');
  assert.deepEqual(JSON.parse(sent[0][1].body), payload);

  assert.equal((await op.sendOpinion(payload, async () => { throw new Error('offline'); }, s)).status, 'queued');
  assert.deepEqual(JSON.parse(s.m.get('mesa:opiniao:v1')).pendente, payload);
  assert.equal(await op.sendPending(async () => ({ ok: false, status: 503 }), s), false);
  assert.ok(JSON.parse(s.m.get('mesa:opiniao:v1')).pendente, 'servidor fora: continua guardada');
  assert.equal(await op.sendPending(ok, s), true);
  assert.equal(JSON.parse(s.m.get('mesa:opiniao:v1')).pendente, undefined);

  const bad = await op.sendOpinion(payload, async () => ({ ok: false, status: 400, json: async () => ({ error: 'Resposta inválida.' }) }), s);
  assert.deepEqual(bad, { status: 'rejected', text: 'Resposta inválida.' });
});

test('the score needs a few votes and the shares add up to 100', () => {
  assert.equal(op.shares({ campo: 1, cemiterio: 1, exilio: 0 }), null);
  assert.deepEqual(op.shares({ campo: 2, cemiterio: 1, exilio: 0 + 3 }), { campo: 33, cemiterio: 17, exilio: 50, total: 6 });
  assert.equal(op.approval({ campo: 3, cemiterio: 1, exilio: 9 }), 75);
  assert.equal(op.approval({ campo: 0, cemiterio: 0, exilio: 4 }), null);
});

test('the pack screens: frame by color, the prompt about the graveyard and the community score', () => {
  assert.equal(view.frameOf('{2}{U}'), 'U');
  assert.equal(view.frameOf('{1}{W}{U}'), 'M');
  assert.equal(view.frameOf('{3}'), 'C');
  const cards = ['bots', 'ritmo', 'visual'].map(op.aspectById);
  assert.equal(view.notePrompt(cards, [{ aspecto: 'bots', zona: 'campo' }]), 'Tem algo que você gostaria de ver na mesa?');
  assert.equal(view.notePrompt(cards, [{ aspecto: 'ritmo', zona: 'cemiterio' }]), 'O que tiraria Ritmo da Partida do cemitério?');
  assert.equal(view.notePrompt(cards, [{ aspecto: 'ritmo', zona: 'cemiterio' }, { aspecto: 'bots', zona: 'cemiterio' }]), 'O que tiraria estas cartas do cemitério?');
  const sort = view.sortHTML(cards, [{ aspecto: 'bots', zona: 'campo' }]);
  assert.match(sort, /2 de 3/);
  assert.match(sort, /data-aspect="ritmo"/);
  assert.match(sort, /aria-label="Campo: gostei \(1\)"/);
  const picks = [{ aspecto: 'bots', zona: 'campo' }, { aspecto: 'ritmo', zona: 'cemiterio' }];
  const done = view.doneHTML(cards, picks, { status: 'sent', placar: { bots: { campo: 6, cemiterio: 2, exilio: 2 } } });
  assert.match(done, /<b>60% gostaram<\/b> · 20% não gostaram · 20% não usaram · 10 votos/);
  assert.match(done, /Você: Campo/);
  assert.match(done, /Poucos votos ainda/, 'ritmo sem votos suficientes');
  assert.match(view.doneHTML(cards, picks, { status: 'queued' }), /ficou guardada neste aparelho/);
  assert.doesNotMatch(sort + done, /ponte/i);
});

test('the admin tab puts the least approved cards first, sorts versions by number and escapes the notes', () => {
  assert.deepEqual(admin.sortVersions(['0.99.0', '0.280.0', '0.277.1']), ['0.280.0', '0.277.1', '0.99.0']);
  const rows = admin.aspectRows({ bots: { campo: 1, cemiterio: 3, exilio: 0 }, ritmo: { campo: 9, cemiterio: 1, exilio: 0 } });
  assert.equal(rows[0].a.id, 'bots');
  assert.equal(rows[1].a.id, 'ritmo');
  const data = {
    total: 1, placar: { bots: { campo: 1, cemiterio: 3, exilio: 0 } }, versoes: { '0.277.0': { bots: { campo: 1, cemiterio: 3, exilio: 0 } } },
    respostas: [{ id: 'abc', quando: '2026-12-04T15:00:00Z', versao: '0.277.0', origem: 'partida', formato: 'commander', bots: true, toque: false, cartas: [{ aspecto: 'bots', zona: 'cemiterio' }], nota: '<b>lento</b>\nmuito' }],
  };
  const html = admin.opinionsHTML(data, { version: '', onlyNotes: false });
  assert.match(html, /&lt;b&gt;lento&lt;\/b&gt;<br>muito/);
  assert.match(html, /25%/);
  assert.match(html, /fim da partida · Commander · com bots/);
  assert.match(admin.opinionsHTML({ ...data, total: 0, respostas: [] }, { version: '', onlyNotes: false }), /Nenhuma resposta ainda/);
});
