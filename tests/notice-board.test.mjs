import test from 'node:test';
import assert from 'node:assert/strict';

// Armazenamento falso: as publicações lidas ficam no localStorage.
const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
});

const { parseBoard, unreadCount, markRead, readIds } = await import('../src/ui/noticeBoard.ts');
const { stripHTML, postTextHTML, quietSentence, hoursBarHTML, panelHTML, shortcutHTML, brasiliaHour } = await import('../src/ui/announcementsView.ts');
const { toLocalInput, fromLocalInput } = await import('../src/admin/adminPosts.ts');

const post = (id, extra = {}) => ({ id, kind: 'aviso', title: `Título ${id}`, text: `Texto ${id}`, startsAt: 1_796_000_000_000, ...extra });
const load = Array.from({ length: 24 }, (_, h) => (h >= 14 && h <= 20 ? 1 : 0.1));

test('the board response is checked field by field, dropping what is malformed', () => {
  const board = parseBoard({
    status: { level: 'cheio', since: 5 },
    notice: { id: 'n', text: 'Manutenção' },
    posts: [post('a'), { id: 'b', kind: 'propaganda', title: 'x', text: 'y' }, null, post('c', { kind: 'noticia' })],
    hours: { load, quiet: 'das 2h às 10h' },
  });
  assert.deepEqual(board.status, { level: 'cheio', since: 5 });
  assert.equal(board.notice?.id, 'n');
  assert.deepEqual(board.posts.map(p => p.id), ['a', 'c']);
  assert.equal(board.hours?.quiet, 'das 2h às 10h');

  const broken = parseBoard({ status: { level: 'lotado' }, hours: { load: [1, 2] }, posts: 'nada' });
  assert.equal(broken.status, null);
  assert.equal(broken.hours, null);
  assert.deepEqual(broken.posts, []);
  assert.equal(parseBoard({ status: { level: 'cheio', since: 1, bots: 'leve' } }).status?.bots, 'leve');
  assert.equal(parseBoard({ status: { level: 'cheio', since: 1, bots: 'turbo' } }).status?.bots, undefined);
  assert.deepEqual(parseBoard(null), { status: null, notice: null, posts: [], hours: null });
});

test('opening the panel marks the posts shown as read, keeping the last 100', () => {
  store.clear();
  const posts = [post('a'), post('b')];
  assert.equal(unreadCount(posts), 2);
  markRead(posts);
  assert.equal(unreadCount(posts), 0);
  assert.equal(unreadCount([...posts, post('c')]), 1);
  markRead(Array.from({ length: 120 }, (_, i) => post(`p${i}`)));
  const ids = readIds();
  assert.equal(ids.length, 100);
  assert.equal(ids.at(-1), 'p119');
});

test('the strip says the level and opens the panel', () => {
  const html = stripHTML({ level: 'movimentado', since: 0 });
  assert.match(html, /Movimentado/);
  assert.match(html, /mais lentas/);
  assert.match(html, /data-avisos-open/);
});

test('post text is escaped, with paragraphs, line breaks and https links', () => {
  const html = postTextHTML('Olá <b>todos</b>\nlinha 2\n\nVeja https://mesadeduelo.com.br/torneios.');
  assert.match(html, /&lt;b&gt;todos/);
  assert.match(html, /linha 2/);
  assert.equal((html.match(/<p>/g) ?? []).length, 2);
  assert.match(html, /<br>/);
  assert.match(html, /<a href="https:\/\/mesadeduelo\.com\.br\/torneios" target="_blank" rel="noopener noreferrer">mesadeduelo\.com\.br\/torneios<\/a>\./);
  assert.doesNotMatch(postTextHTML('javascript:alert(1) http://x.com'), /<a /);
});

test('the best hours bar marks the current hour and says the quiet stretch', () => {
  const html = hoursBarHTML({ load, quiet: 'das 2h às 10h' }, 15);
  assert.equal((html.match(/class="hora"/g) ?? []).length, 24);
  assert.equal((html.match(/data-now/g) ?? []).length, 1);
  assert.match(html, /15h: 100% do pico" data-now|data-now title="15h/);
  assert.equal(quietSentence({ load, quiet: 'das 2h às 10h' }), 'Mais tranquilo das 2h às 10h.');
  assert.equal(quietSentence({ load, quiet: 'o dia todo' }), 'Tranquilo o dia todo.');
  assert.equal(quietSentence({ load }), 'O movimento está parecido o dia todo.');
  assert.equal(brasiliaHour(Date.UTC(2026, 11, 3, 15, 30)), 12);
});

test('a lighter computer gets a sentence in the strip and in the panel; the normal weight says nothing', () => {
  assert.match(stripHTML({ level: 'cheio', since: 0, bots: 'leve' }), /O computador está mais rápido e um pouco mais fraco/);
  assert.match(stripHTML({ level: 'movimentado', since: 0, bots: 'medio' }), /um pouco mais rápido e mais fraco/);
  assert.doesNotMatch(stripHTML({ level: 'tranquilo', since: 0, bots: 'pesado' }), /computador/);
  const panel = panelHTML({ status: { level: 'cheio', since: 0, bots: 'leve' }, notice: null, posts: [], hours: null }, [], 0);
  assert.match(panel, /Servidor cheio: o computador pensa mais rápido, e fica um pouco mais fraco, até o movimento baixar\./);
  assert.doesNotMatch(panelHTML({ status: { level: 'cheio', since: 0 }, notice: null, posts: [], hours: null }, [], 0), /avisos-bots/);
});

test('the panel shows status, hours and posts, or says there is nothing', () => {
  const empty = panelHTML({ status: null, notice: null, posts: [], hours: null }, [], 0);
  assert.match(empty, /Ainda juntando dados/);
  assert.match(empty, /Nenhum aviso agora/);
  assert.doesNotMatch(empty, /Servidor agora/);
  const full = panelHTML({ status: { level: 'cheio', since: 0 }, notice: null, posts: [post('a', { pinned: true }), post('b')], hours: { load } }, ['b'], 0);
  assert.match(full, /Servidor agora: Cheio/);
  assert.equal((full.match(/class="aviso-post/g) ?? []).length, 2);
  assert.match(full, /aviso-post pinned unread/);
  assert.match(full, /aviso-post" data-kind/);
  const notice = panelHTML({ status: null, notice: { id: 'n', text: 'Reinício às {hora}.', at: 10 * 60_000 }, posts: [], hours: null }, [], 0);
  assert.match(notice, /Aviso do servidor/);
  assert.doesNotMatch(notice, /\{hora\}/);
  assert.doesNotMatch(panelHTML({ status: null, notice: { id: 'n', text: 'Antigo', at: 1 }, posts: [], hours: null }, [], 60 * 60_000), /Aviso do servidor/);
});

test('the home block shows the top post, the other unread ones, or the status without posts', () => {
  const withPosts = shortcutHTML({ status: null, notice: null, posts: [post('a', { kind: 'comunicado' }), post('b'), post('c')], hours: null }, ['c']);
  assert.match(withPosts, /Comunicado/);
  assert.match(withPosts, /Título a/);
  assert.match(withPosts, /\+1 aviso</);
  const statusOnly = shortcutHTML({ status: { level: 'tranquilo', since: 0 }, notice: null, posts: [], hours: { load, quiet: 'das 2h às 10h' } }, []);
  assert.match(statusOnly, /Servidor tranquilo/);
  assert.match(statusOnly, /Mais tranquilo das 2h às 10h/);
  assert.equal(shortcutHTML({ status: null, notice: null, posts: [], hours: null }, []), '');
});

test('the admin date fields round-trip through datetime-local', () => {
  const at = new Date(2026, 11, 3, 14, 30).getTime();
  assert.equal(toLocalInput(at), '2026-12-03T14:30');
  assert.equal(fromLocalInput('2026-12-03T14:30'), at);
  assert.equal(toLocalInput(0), '');
  assert.equal(fromLocalInput(''), 0);
  assert.equal(fromLocalInput('bobagem'), 0);
});
