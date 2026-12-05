// A enquete: as opções da página são as mesmas que o servidor aceita, e o voto vai e fica guardado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import './register.mjs';

const root = new URL('../', import.meta.url);

test('the page options are the ones the server accepts, in the same order', async () => {
  const { POLL_OPTIONS } = await import('../src/poll.ts');
  const java = await readFile(new URL('forge-bridge/src/main/java/mesadeduelo/bridge/Poll.java', root), 'utf8');
  const list = /OPTIONS = List\.of\(([^)]*)\)/.exec(java)[1].match(/"([^"]+)"/g).map(s => s.slice(1, -1));
  assert.deepEqual(POLL_OPTIONS.map(o => o.id), list);
});

test('only an account votes; the vote comes from the server and changing it replaces the copy', async () => {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const login = id => store.set('mesa:conta:v1', JSON.stringify({ token: `tk-${id}`, expiresAt: new Date(Date.now() + 3600_000).toISOString(), conta: { id } }));
  const { sendVote, myVote, loadMyVote } = await import('../src/poll.ts');
  const sent = [];
  const ok = async (url, init) => { sent.push(init); return { ok: true }; };
  assert.equal(await sendVote({ opcoes: ['bots'] }, ok), 'Entre na sua conta para votar.');
  assert.equal(sent.length, 0, 'sem conta, nada vai ao servidor');

  login('a');
  // O voto feito em outro aparelho vem do servidor.
  const server = async (url, init) => ({ ok: true, json: async () => ({ voto: { opcoes: ['celular'], quando: 'x' } }) });
  assert.deepEqual((await loadMyVote(server)).opcoes, ['celular']);
  assert.equal(await sendVote({ opcoes: ['bots', 'outro'], outro: ' Draft ', recurso: 'ignorado' }, ok), null);
  const body = JSON.parse(sent[0].body);
  assert.equal(sent[0].headers.Authorization, 'Bearer tk-a');
  assert.equal(body.outro, 'Draft');
  assert.equal(body.recurso, undefined, 'texto do recurso sem a opção marcada não vai');
  assert.deepEqual(myVote().opcoes, ['bots', 'outro']);
  const refused = async () => ({ ok: false, json: async () => ({ error: 'Votos demais.' }) });
  assert.equal(await sendVote({ opcoes: ['celular'] }, refused), 'Votos demais.');
  assert.deepEqual(myVote().opcoes, ['bots', 'outro'], 'voto recusado não troca a cópia');

  login('b');
  assert.equal(myVote(), null, 'outra conta no mesmo aparelho não vê o voto da primeira');
});
