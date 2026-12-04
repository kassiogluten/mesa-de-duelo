import test from 'node:test';
import assert from 'node:assert/strict';
const { levelsHTML, ACCOUNT_FEATURES } = await import('../src/ui/levelsDialog.ts');
const { nivelAtual } = await import('../src/conta/session.ts');
const { nivelLinhaHTML } = await import('../src/ui/contaMenu.ts');

const session = (nivel, nivelAte) => ({ token: 't', expiresAt: '2099-01-01T00:00:00Z', conta: { id: 'x', nivel, nivelAte } });

test('without an account the player is Bronze; an expired Gold is Silver; an old server without the field is Silver', () => {
  assert.equal(nivelAtual(null), 'bronze');
  assert.equal(nivelAtual(session('prata')), 'prata');
  assert.equal(nivelAtual(session('ouro')), 'ouro');
  assert.equal(nivelAtual(session('ouro', Date.now() + 86_400_000)), 'ouro');
  assert.equal(nivelAtual(session('ouro', Date.now() - 1)), 'prata');
  assert.equal(nivelAtual(session(undefined)), 'prata');
});

test('the levels window marks your level, invites Bronze to log in and lists what the account brings', () => {
  const bronze = levelsHTML(null);
  assert.match(bronze, /n-bronze atual/);
  assert.match(bronze, /Você joga como Bronze\. Entre com o Google para virar Prata\./);
  assert.match(bronze, /data-nivel-google/);
  for (const f of ACCOUNT_FEATURES) assert.ok(bronze.includes(f), f);
  assert.match(bronze, /Como chegar/);

  const gold = levelsHTML(session('ouro', Date.parse('2027-03-31T23:59:59')));
  assert.match(gold, /n-ouro atual/);
  assert.match(gold, /Você joga como Ouro, até 31\/03\/2027\./);
  assert.doesNotMatch(gold, /data-nivel-google/);
  assert.match(gold, /em breve/);
});

test('the level line in the account menu opens the levels window', () => {
  assert.match(nivelLinhaHTML(session('prata')), /data-conta="niveis".*Nível Prata <span>· conta conectada/);
  assert.match(nivelLinhaHTML(session('ouro')), /Nível Ouro<\/button>/);
});
