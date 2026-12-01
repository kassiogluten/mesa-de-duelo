import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { countFunnel, funnelUrl } = await import('../src/funnel.ts');
const { funnelHTML } = await import('../src/admin/adminFunnel.ts');

test('each step of starting to play is counted once per tab, with only its name', () => {
  store.clear();
  const sent = [];
  const send = (url, body) => sent.push([url, JSON.parse(body)]);
  assert.equal(countFunnel('deck', send), true);
  assert.equal(countFunnel('deck', send), false, 'a second deck in the same tab does not count');
  assert.equal(countFunnel('partida-ia', send), true);
  assert.deepEqual(sent.map(([, body]) => body), [{ evento: 'deck' }, { evento: 'partida-ia' }]);
  assert.match(sent[0][0], /\/api\/funil$/);
  assert.equal(funnelUrl(), sent[0][0]);
});

test('a failing network does not break the page', () => {
  store.clear();
  assert.equal(countFunnel('jogar', () => { throw new Error('offline'); }), true);
});

test('the admin table shows each week with the share of chosen decks that became a match', () => {
  const html = funnelHTML([{ semana: '2026-11-02', jogar: 10, deck: 8, 'partida-ia': 5, 'partida-sala': 1 }]);
  assert.match(html, /02\/11 a 08\/11/);
  assert.match(html, /75%/);
  assert.match(funnelHTML([]), /Nenhum visitante/);
});

test('the origin of a visit is only its category: the link tag, the Instagram browser or the site it came from', async () => {
  const { visitSource } = await import('../src/funnel.ts');
  const ua = 'Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile Safari/537.36';
  const site = 'https://mesa.exemplo/';
  assert.equal(visitSource(`${site}?origem=instagram`, '', ua), 'instagram');
  assert.equal(visitSource(`${site}?utm_source=ig_bio_insta`, '', ua), 'instagram');
  assert.equal(visitSource(`${site}?origem=zap`, '', ua), 'whatsapp');
  assert.equal(visitSource(`${site}?origem=panfleto`, '', ua), 'outro');
  // O link da bio do Instagram, como ele chega de verdade.
  assert.equal(visitSource(`${site}?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=PAZXh0bgNhZW0`, '', ua), 'instagram');
  assert.equal(visitSource(`${site}?origem=tiktok`, '', ua), 'tiktok');
  assert.equal(visitSource(`${site}?origem=shorts`, '', ua), 'youtube');
  assert.equal(visitSource(`${site}?utm_source=yt`, '', ua), 'youtube');
  assert.equal(visitSource(site, '', `${ua} musical_ly_2023800030 BytedanceWebview/d8a21c6`), 'tiktok', 'navegador de dentro do TikTok');
  assert.equal(visitSource(site, 'https://www.tiktok.com/', ua), 'tiktok');
  assert.equal(visitSource(site, '', `${ua} Instagram 312.0.0.0 Android`), 'instagram', 'navegador de dentro do Instagram');
  assert.equal(visitSource(site, 'https://l.instagram.com/', ua), 'instagram');
  assert.equal(visitSource(site, 'https://www.google.com.br/', ua), 'busca');
  assert.equal(visitSource(site, 'https://duckduckgo.com/', ua), 'busca');
  assert.equal(visitSource(site, 'https://m.youtube.com/watch', ua), 'youtube');
  assert.equal(visitSource(site, 'https://web.whatsapp.com/', ua), 'whatsapp');
  assert.equal(visitSource(site, 'https://www.reddit.com/r/magicbrasil', ua), 'outro');
  assert.equal(visitSource(site, '', ua), 'direto');
  assert.equal(visitSource(site, 'https://mesa.exemplo/sobre', ua), null, 'de outra página da mesa não é visita nova');
});

test('a tab counts one visit, by its origin, and the link loses the tag', async () => {
  const { countVisit } = await import('../src/funnel.ts');
  store.clear();
  let replaced = null;
  globalThis.location = { href: 'https://mesa.exemplo/?sala=ABC&utm_source=ig&utm_medium=social&fbclid=xyz#x' };
  globalThis.document = { referrer: '' };
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0' }, configurable: true });
  // Como no navegador: o endereço muda na hora em que as marcas saem.
  globalThis.history = { state: null, replaceState: (_s, _t, url) => { replaced = url; globalThis.location = { href: `https://mesa.exemplo${url}` }; } };
  const sent = [];
  const send = (url, body) => sent.push(JSON.parse(body));
  assert.equal(countVisit(send), true);
  assert.equal(replaced, '/?sala=ABC#x', 'as marcas das redes saem; o resto do endereço fica');
  globalThis.location = { href: 'https://mesa.exemplo/' };
  globalThis.document = { referrer: 'https://www.google.com/' };
  assert.equal(countVisit(send), false, 'a mesma aba não conta outra visita');
  assert.deepEqual(sent, [{ evento: 'visita-instagram' }]);
});

test('the admin area shows the visits of each week by origin, with the Instagram share', () => {
  const html = funnelHTML([{ semana: '2026-11-30', jogar: 0, deck: 0, 'partida-ia': 0, 'partida-sala': 0, 'visita-instagram': 3, 'visita-direto': 9 }]);
  assert.match(html, /De onde vêm as visitas/);
  assert.match(html, /<td>12<\/td>/);
  assert.match(html, /25%/);
  assert.match(funnelHTML([]), /Nenhuma visita contada/);
});
