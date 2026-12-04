import test from 'node:test';
import assert from 'node:assert/strict';
const salas = await import('../src/salas/view.ts');
const { voteDialog } = await import('../src/ui/voteDialog.ts');
const { sleeveClass } = await import('../src/ui/sleeves.ts');

const room = (over = {}) => ({ code: 'WXYZ', host: 'Ana', config: { format: 'pauper', matchLength: 'bo1' }, capacity: 2, players: 1, started: false, ...over });
const rooms = [room(), room({ code: 'KLMN', host: 'Bia', config: { format: 'commander', matchLength: 'bo1', playerCount: 4 }, capacity: 4, players: 2, brackets: [3, 3] }),
  room({ code: 'LIVE', host: 'Caio', started: true, players: 2, spectators: 2 }), room({ code: 'ABCDEFGH', host: 'Duda', computer: true, started: true, players: 2 }),
  room({ code: 'FULL', players: 2 })];

test('the rooms page counts rooms waiting and matches to watch', () => {
  assert.equal(salas.contagemTexto(rooms), '2 salas esperando · 2 partidas para assistir');
  assert.equal(salas.contagemTexto([room()]), '1 sala esperando');
  assert.equal(salas.contagemTexto([]), '');
});

test('the rooms page lists waiting rooms as cards with their seats, and live matches to watch', () => {
  const html = salas.listaHTML(rooms, { formato: '', situacao: '' });
  assert.match(html, /Esperando jogadores <small>2<\/small>/);
  assert.match(html, /Em andamento <small>2<\/small>/);
  assert.match(html, /Sala de Bia<\/strong>[\s\S]*>Commander<\/span><span class="sl-selo bracket">Bracket 3<\/span>/);
  assert.match(html, /Sala de Ana<\/strong>[\s\S]*>Pauper<\/span><span class="sl-selo">Partida única<\/span>/);
  assert.match(html, /Duda contra o computador<\/strong><small>Pauper · Partida única<\/small>/);
  assert.match(html, /Sala de Caio<\/strong><small>Pauper · Partida única · 2 jogadores<\/small>[\s\S]*title="2 pessoas assistindo"/);
  assert.match(html, /href="\/\?sala=WXYZ"[^>]*>Entrar</);
  assert.match(html, /href="\/\?sala=ABCDEFGH"[^>]*aria-label="Assistir: Duda contra o computador/);
  assert.doesNotMatch(html, /FULL/, 'a full room that has not started is neither joinable nor watchable');
  // Bia tem 2 de 4 lugares: dois ocupados e dois livres, mesmo com um servidor antigo que não manda quem sentou.
  const bia = html.slice(html.indexOf('Sala de Bia'));
  assert.equal((bia.slice(0, bia.indexOf('</ul>')).match(/sl-lugar ocupado/g) ?? []).length, 2);
  assert.equal((bia.slice(0, bia.indexOf('</ul>')).match(/sl-lugar livre/g) ?? []).length, 2);
  assert.match(bia, /Faltam 2/);
});

test('a waiting room shows who sat down, with the commander art and how long it has been open', () => {
  const arte = carta => carta === "Atraxa, Grand Unifier" ? { url: 'https://img/atraxa.jpg', nome: 'Atraxa, Grande Unificadora' } : { nome: carta };
  const sala = room({ code: 'SEAT', host: 'Marina', config: { format: 'commander', matchLength: 'bo1', playerCount: 4 }, capacity: 4, players: 2, brackets: [3], openSeconds: 150,
    seats: [{ seat: 0, name: 'Marina', commander: 'Atraxa, Grand Unifier', cover: 'Atraxa, Grand Unifier', bracket: 3 }, { seat: 1, name: 'Rafa' }] });
  const html = salas.listaHTML([sala], { formato: '', situacao: '' }, arte);
  assert.match(html, /sl-sala esperando com-capa[\s\S]*background-image:url\('https:\/\/img\/atraxa\.jpg'\)/);
  assert.match(html, /<small class="sl-comandante">Atraxa, Grande Unificadora<\/small>/);
  assert.match(html, /Esperando há 2 min/);
  assert.match(html, /title="Marina · Atraxa, Grande Unificadora"/);
  assert.match(html, /title="Rafa · escolhendo o deck">R</);
  assert.match(html, /aria-label="Entrar: Sala de Marina\. Commander, Bracket 3\. 2 de 4 jogadores\. Marina com Atraxa, Grande Unificadora, Rafa escolhendo o deck"/);
  assert.deepEqual(salas.cartasDasSalas([sala]), ['Atraxa, Grand Unifier']);
  assert.equal(salas.esperaTexto(room({ openSeconds: 20 })), 'Aberta agora');
  assert.equal(salas.esperaTexto(room({ openSeconds: 3700 })), 'Esperando há 1 h');
  assert.equal(salas.esperaTexto(room()), '');
});

test('a live match shows the commanders of who plays, the turn and whose turn it is', () => {
  const arte = carta => ({ 'Atraxa, Grand Unifier': { url: 'https://img/atraxa.jpg', nome: 'Atraxa, Grande Unificadora' }, 'Krenko, Mob Boss': { url: 'https://img/krenko.jpg', nome: 'Krenko, Chefe da Gangue' } })[carta] ?? { nome: carta };
  const viva = room({ code: 'ABCDEFGH', host: 'Marina', computer: true, started: true, players: 2, turn: 7, config: { format: 'commander', matchLength: 'bo1', playerCount: 2 },
    seats: [{ seat: 0, name: 'Marina', commander: 'Atraxa, Grand Unifier', cover: 'Atraxa, Grand Unifier' }, { seat: 1, name: 'Oponente', ai: true, commander: 'Krenko, Mob Boss', cover: 'Krenko, Mob Boss', active: true }] });
  const html = salas.listaHTML([viva], { formato: '', situacao: '' }, arte);
  assert.match(html, /sl-rosto com-arte" title="Marina · Atraxa, Grande Unificadora" style="background-image:url\('https:\/\/img\/atraxa\.jpg'\)"/);
  assert.match(html, /sl-rosto com-arte na-vez" title="Computador · Krenko, Chefe da Gangue"/);
  assert.match(html, /<small class="sl-andamento">Turno 7 · vez de computador<\/small>/);
  assert.match(html, /aria-label="Assistir: Marina contra o computador\. Commander\. Turno 7 · vez de computador\. Marina com Atraxa, Grande Unificadora, computador com Krenko, Chefe da Gangue"/);
  assert.deepEqual(salas.cartasDasSalas([viva]), ['Atraxa, Grand Unifier', 'Krenko, Mob Boss']);
  // Servidor antigo, sem os lugares nem o turno: a linha fica como antes.
  assert.doesNotMatch(salas.listaHTML([room({ code: 'LIVE', started: true, players: 2 })], { formato: '', situacao: '' }), /sl-rostos|sl-andamento/);
  // Cinco lugares: três artes e o "+2" no quarto canto.
  const cheia = room({ code: 'FIVE', started: true, players: 5, capacity: 5, seats: ['A', 'B', 'C', 'D', 'E'].map((name, seat) => ({ seat, name })) });
  assert.match(salas.listaHTML([cheia], { formato: '', situacao: '' }), /sl-rosto mais">\+2</);
});

test('the home block shows the room closest to starting, and nothing without one waiting', () => {
  const quase = room({ code: 'QUAS', host: 'Lia', capacity: 4, players: 3, openSeconds: 200, config: { format: 'commander', matchLength: 'bo1', playerCount: 4 }, brackets: [2, 2, 2] });
  assert.equal(salas.salaEmDestaque([rooms[1], rooms[0]]).code, 'WXYZ', 'the room missing the fewest players comes first');
  assert.equal(salas.salaEmDestaque([room({ code: 'NOVA', openSeconds: 10 }), room({ code: 'VELH', openSeconds: 300 })]).code, 'VELH', 'on a tie, the one open the longest');
  const html = salas.atalhoSalasHTML([...rooms, quase]);
  assert.match(html, /Esperando jogadores<\/span><small>3<\/small>/);
  assert.match(html, /Sala de Lia<\/strong><small>Commander · Bracket 2 · falta 1<\/small>/);
  assert.match(html, /data-home-room="QUAS"/);
  assert.match(html, /href="\/salas">Ver todas ›/);
  assert.equal(salas.atalhoSalasHTML([rooms[2], rooms[3]]), '', 'only live matches: no block');
});

test('the rooms page filters by format and by situation, and offers to create a room when empty', () => {
  assert.doesNotMatch(salas.listaHTML(rooms, { formato: 'commander', situacao: '' }), /Sala de Ana/);
  const live = salas.listaHTML(rooms, { formato: '', situacao: 'andamento' });
  assert.doesNotMatch(live, /Esperando jogadores/);
  assert.match(live, /Sala de Caio/);
  assert.match(salas.listaHTML([], { formato: '', situacao: '' }), /Nenhuma sala aberta agora\.[\s\S]*href="\/\?criar-sala=1"/);
  assert.match(salas.listaHTML(rooms, { formato: 'standard', situacao: '' }), /Nenhuma sala com esses filtros\./);
  assert.match(salas.filtrosHTML(rooms, { formato: 'pauper', situacao: 'esperando' }), /<option value="pauper" selected>Pauper<\/option>/);
  assert.match(salas.filtrosHTML(rooms, { formato: '', situacao: 'esperando' }), /data-situacao="esperando" aria-pressed="true"/);
});

const request = (over = {}) => ({ name: 'Ana', step: { action: 'cast', turn: 3, text: 'conjurar Raio' }, mine: false, canVote: true, waiting: ['Você'], ...over });

test('the vote the table waits for opens in the middle, until you vote', () => {
  const undoVote = voteDialog({ undo: { pending: false, request: request() } });
  assert.equal(undoVote.kind, 'undo');
  assert.match(undoVote.html, /Ana pediu para desfazer[\s\S]*Conjurar Raio[\s\S]*data-undo="no">Recusar[\s\S]*data-undo="yes" data-vote-start>Aceitar/);
  assert.equal(voteDialog({ undo: { pending: false, request: request({ vote: 'yes' }) } }), null, 'after voting, the bar on top shows who is left');
  assert.equal(voteDialog({ undo: { pending: false, request: request({ mine: true }) } }), null, 'whoever asked waits on the bar');
  assert.equal(voteDialog({ undo: { pending: false, request: request() }, spectating: true }), null);
  const skip = voteDialog({ skip: { skipping: [], vote: { target: 7, name: 'Bia', yes: 1, no: 0, voters: 3, needed: 2, canVote: true } } });
  assert.equal(skip.kind, 'skip');
  assert.match(skip.html, /Pular o turno de Bia\?[\s\S]*data-skip-vote="7" data-value="true" data-vote-start>Sim, pular/);
  assert.equal(voteDialog({ skip: { skipping: [], vote: { target: 7, name: 'Bia', yes: 1, no: 0, voters: 3, needed: 2, canVote: true, mine: 'no' } } }), null);
});

test('each player sleeve is a class from the eight colors, and nothing without one', () => {
  assert.equal(sleeveClass(3), ' sleeve-3');
  assert.equal(sleeveClass(undefined), '');
  assert.equal(sleeveClass(9), '');
});
