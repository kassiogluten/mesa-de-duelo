import test from 'node:test';
import assert from 'node:assert/strict';
const view = await import('../src/ranking/view.ts');

const linha = (posicao, nome, extra = {}) => ({ posicao, nome, vitorias: 10 - posicao, partidas: 20, derrotas: 8, empates: 1, taxa: 55, cores: 'WUBG', ...extra });
const arte = carta => carta === 'Atraxa, Praetors\' Voice' ? { url: 'https://exemplo/atraxa.jpg', nome: 'Atraxa, Voz dos Pretores' } : { nome: carta };

test('o pódio põe os três primeiros em ordem de leitura, com a arte e o nome em português do comandante', () => {
  const html = view.rankingHTML([
    linha(1, 'Ana', { comandante: 'Atraxa, Praetors\' Voice' }), linha(2, 'Bia', { comandante: 'Krenko, Mob Boss', cores: 'R' }), linha(3, 'Caio', { cores: 'U' }),
  ], arte);
  const ordem = [...html.matchAll(/rk-lugar rk-p(\d)/g)].map(m => m[1]);
  assert.deepEqual(ordem, ['1', '2', '3'], 'a ordem visual 2-1-3 é do CSS; a leitura segue 1, 2, 3');
  assert.match(html, /rk-p1 rk-com-arte/);
  assert.match(html, /--rk-arte: url\(&quot;https:\/\/exemplo\/atraxa\.jpg&quot;\)/);
  assert.match(html, /Atraxa, Voz dos Pretores/);
  assert.match(html, /class="rk-coroa"/, 'a coroa do primeiro');
  assert.equal((html.match(/rk-coroa"/g) ?? []).length, 1);
  assert.match(html, /aria-label="1º lugar: Ana, 9 vitórias"/);
  assert.match(html, /<b>9<\/b> vitórias/);
  assert.match(html, /55% · 20 partidas/);
  assert.match(html, /Krenko, Mob Boss/, 'sem a carta guardada, o nome original');
  assert.match(html, /rk-p3"[^>]*><div class="rk-retrato" style="--rk-arte: linear-gradient/, 'sem comandante, o fundo das cores');
  assert.doesNotMatch(html, /rk-resto/, 'só três: sem a lista');
});

test('menos de três: as vagas abertas; mais de três: a lista começa no 4º', () => {
  const um = view.rankingHTML([linha(1, 'Ana')]);
  assert.equal((um.match(/rk-vaga/g) ?? []).length, 2);
  assert.match(um, /Vaga aberta/);
  const dez = view.rankingHTML(Array.from({ length: 10 }, (_, i) => linha(i + 1, `J${i + 1}`)));
  assert.match(dez, /<ol class="rk-resto" start="4">/);
  assert.equal((dez.match(/<span class="rk-pos">/g) ?? []).length, 7);
  assert.match(dez, /<span class="rk-pos">10º<\/span><strong class="rk-nome">J10<\/strong>/);
});

test('o nome do jogador e do comandante saem escapados', () => {
  const html = view.rankingHTML([linha(1, '<img src=x>', { comandante: 'A <b> + Kraum' })]);
  assert.doesNotMatch(html, /<img src=x>|<b> \+/);
  assert.match(html, /&lt;img src=x&gt;/);
});

test('cada seção diz o modo e, vazia, chama para a primeira vitória', () => {
  const rede = view.secaoHTML('rede', [], 'mes');
  assert.match(rede, /<h2 id="rk-titulo-rede">Em rede<\/h2>/);
  assert.match(rede, /Ninguém venceu uma partida em rede neste mês ainda\./);
  assert.match(view.secaoHTML('ia', [], 'tudo'), /Ninguém venceu os bots ainda\./);
});

test('as abas do período e o fundo das cores', () => {
  const abas = view.abasHTML('tudo', '2026-12');
  assert.match(abas, />Em dezembro</);
  assert.match(abas, /data-periodo="tudo" aria-selected="true"/);
  assert.match(abas, /data-periodo="mes" aria-selected="false"[^>]*tabindex="-1"/);
  assert.equal(view.nomeDoMes('2026-01'), 'janeiro de 2026');
  assert.equal(view.primeiroComandante('Kraum + Tymna'), 'Kraum');
  assert.match(view.fundoDasCores('R'), /#d2553a 0%, #d2553a 100%/);
  assert.match(view.fundoDasCores(undefined), /#8b94a8/);
});

test('a caixa da conta: entrar, esconder o nome ou voltar', () => {
  assert.match(view.suaContaHTML({ tipo: 'sem-conta' }), /Entre com a conta/);
  assert.match(view.suaContaHTML({ tipo: 'sem-conta' }), /data-login-gate="ranking" aria-disabled="true"[^>]*>.*Aparecer no ranking/);
  assert.equal(view.suaContaHTML({ tipo: 'carregando' }), '');
  const visivel = view.suaContaHTML({ tipo: 'visivel', nome: 'Ana' });
  assert.match(visivel, /com o nome <strong>Ana<\/strong>/);
  assert.match(visivel, /data-rk-oculto="true"[^>]*>Esconder meu nome/);
  const oculta = view.suaContaHTML({ tipo: 'oculta', nome: 'Ana', ocupado: true, erro: 'Falhou.' });
  assert.match(oculta, /data-rk-oculto="false" disabled>Voltar ao ranking/);
  assert.match(oculta, /role="alert">Falhou\./);
});
