import test from 'node:test';
import assert from 'node:assert/strict';
const { lockedAttrs, LOCK_HTML, loginLocked } = await import('../src/ui/loginGate.ts');

test('a locked feature looks disabled, keeps its key for the login window and says why', () => {
  const attrs = lockedAttrs('share');
  assert.match(attrs, /data-login-gate="share"/);
  assert.match(attrs, /aria-disabled="true"/);
  assert.match(attrs, /title="Entre com a sua conta para usar"/);
  assert.match(LOCK_HTML, /class="login-lock"/);
});

test('without accounts on the server nothing is locked (the features stay hidden, as before)', () => {
  assert.equal(loginLocked(), false);
});
