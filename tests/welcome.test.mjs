import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { WELCOME_DECKS, welcomeDecks } = await import('../src/ui/welcomeView.ts');
const { welcomeHTML } = await import('../src/ui/saguaoView.ts');

const starters = JSON.parse(readFileSync(new URL('../shared/starter-decks.json', import.meta.url), 'utf8'));
const all = Array.isArray(starters) ? starters : Object.values(starters).flat();

test('the welcome decks are ready Commander decks, each with its one-line plan', () => {
  assert.equal(WELCOME_DECKS.length, 4);
  for (const { id, plan } of WELCOME_DECKS) {
    const deck = all.find(d => d.id === id);
    assert.ok(deck, `${id} existe nos decks prontos`);
    assert.equal(deck.format, 'commander', `${id} é de Commander`);
    assert.match(plan, /^[A-ZÀ-Ú].+\.$/, `${id} tem uma frase`);
  }
  assert.deepEqual(welcomeDecks(all).map(w => w.deck.id), WELCOME_DECKS.map(w => w.id));
  assert.deepEqual(welcomeDecks([]), [], 'sem os decks, a faixa não tem o que mostrar');
});

test('the welcome card marks the chosen deck and plays with bots in one tap', () => {
  const html = welcomeHTML(welcomeDecks(all), WELCOME_DECKS[1].id);
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
  assert.match(html, new RegExp(`data-welcome-deck="${WELCOME_DECKS[1].id}" aria-pressed="true"`));
  assert.ok(html.includes(WELCOME_DECKS[1].plan), 'a frase do deck escolhido');
  assert.match(html, /data-lobby="welcome-play"/);
});
