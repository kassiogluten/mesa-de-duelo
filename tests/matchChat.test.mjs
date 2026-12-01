// Chat da partida na mesa: o texto de cada mensagem, quando o botão aparece, o silenciar e a recusa antes de mandar.
import test from 'node:test';
import assert from 'node:assert/strict';

const { chatText, chatVisible, CHAT_PHRASES, CHAT_REACTIONS, CHAT_MAX } = await import('../src/ui/matchChat.ts');
const protocol = await import('node:fs').then(fs => fs.readFileSync(new URL('../src/forge/protocol.ts', import.meta.url), 'utf8'));
const filter = await import('node:fs').then(fs => fs.readFileSync(new URL('../forge-bridge/src/main/java/mesadeduelo/bridge/ChatFilter.java', import.meta.url), 'utf8'));
const server = await import('node:fs').then(fs => fs.readFileSync(new URL('../forge-bridge/src/main/java/mesadeduelo/bridge/MatchChat.java', import.meta.url), 'utf8'));

test('frases e reações são as mesmas do protocolo e do servidor', () => {
  const keys = (re, text) => [...text.match(re)[1].matchAll(/'([a-z]+)'|"([a-z]+)"/g)].map(m => m[1] ?? m[2]).sort();
  assert.deepEqual(CHAT_PHRASES.map(([k]) => k).sort(), keys(/ChatPhrase = ([^;]+);/, protocol));
  assert.deepEqual(CHAT_REACTIONS.map(([k]) => k).sort(), keys(/ChatReaction = ([^;]+);/, protocol));
  assert.deepEqual(CHAT_PHRASES.map(([k]) => k).sort(), keys(/PHRASES = Set\.of\(([^)]+)\)/, server));
  assert.deepEqual(CHAT_REACTIONS.map(([k]) => k).sort(), keys(/REACTIONS = Set\.of\(([^)]+)\)/, server));
  assert.ok(filter.includes(`MAX_CHARS = ${CHAT_MAX};`), 'o campo e o servidor aceitam o mesmo tamanho');
});

test('o texto mostrado: reação vira emoji, frase vira o texto em português', () => {
  assert.equal(chatText({ reaction: 'fire' }), '🔥');
  assert.equal(chatText({ phrase: 'gg' }), 'Bom jogo!');
  assert.equal(chatText({ text: 'oi' }), 'oi');
  assert.equal(chatText({ phrase: 'inventada' }), '');
});

test('o botão aparece com o chat ligado, ou sem conta para chamar a entrar', () => {
  const s = { you: 1, watching: false, players: [{ id: 1, ai: false }, { id: 2, ai: false }] };
  const off = { on: false, blocked: false, seats: [], muted: [] };
  assert.equal(chatVisible({ ...off, on: true, seats: [0, 1] }, s, true, true), true);
  assert.equal(chatVisible(null, s, true, true), false, 'antes do estado do chat');
  assert.equal(chatVisible(off, s, false, true), true, 'sem conta: o painel explica como entrar');
  assert.equal(chatVisible(off, s, true, true), false, 'com conta e chat desligado (laboratório)');
  assert.equal(chatVisible(off, s, false, false), false, 'site sem contas');
  assert.equal(chatVisible(off, { ...s, players: [{ id: 1, ai: false }, { id: 2, ai: true }] }, false, true), false, 'contra o computador');
  assert.equal(chatVisible({ ...off, on: true }, { ...s, watching: true }, true, true), false, 'quem assiste');
});
