// Ranking (/ranking): o pódio e a lista do que GET /api/ranking devolve, em HTML. Sem DOM, para os testes.
import { LOCK_HTML, lockedAttrs } from '../ui/loginGate';
import { esc, pip } from '../ui/cardtext';

/** Uma linha do ranking, como a ponte manda (PublicRanking.java). */
export interface Linha {
  posicao: number; nome: string; vitorias: number; partidas: number; derrotas: number; empates: number;
  /** Vitórias sobre as partidas com resultado, de 0 a 100. */
  taxa: number;
  /** O comandante mais usado; fora do Commander, só as cores. */
  comandante?: string; cores?: string;
}
export interface Listas { rede: Linha[]; ia: Linha[] }
export interface Resposta { mes: string; atualizadoEm?: string; mesAtual: Listas; tudo: Listas }
export type Periodo = 'mes' | 'tudo';
export type Modo = keyof Listas;

/** A arte e o nome em português de uma carta, do que já está guardado no aparelho. */
export type Arte = (carta: string) => { url?: string; nome: string };
const semArte: Arte = carta => ({ nome: carta });

/** "dezembro de 2026". */
export const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Dupla de comandantes ("A + B"): a arte é a do primeiro. */
export const primeiroComandante = (comandante: string) => (comandante.split(' + ')[0] ?? comandante).trim();

const CORES: Record<string, string> = { W: '#e9dfb8', U: '#3f86d4', B: '#5d4a73', R: '#d2553a', G: '#3c9a5b', C: '#8b94a8' };
/** O fundo de quem não tem comandante: as cores do deck, em faixas suaves. */
export function fundoDasCores(cores?: string) {
  const lista = [...(cores || 'C')].map(c => CORES[c]).filter(Boolean);
  if (lista.length === 1) lista.push(lista[0]);
  return `linear-gradient(135deg, ${lista.map((c, i) => `${c} ${Math.round(100 * i / (lista.length - 1))}%`).join(', ')})`;
}

const coresHTML = (cores?: string) => cores ? `<span class="rk-cores">${[...cores].map(c => pip(c)).join('')}</span>` : '';
const vitorias = (n: number) => `${n} ${n === 1 ? 'vitória' : 'vitórias'}`;
const partidas = (n: number) => `${n} ${n === 1 ? 'partida' : 'partidas'}`;

/** O comandante (ou a dupla) com o nome em português, quando a carta já está guardada. */
const nomeDoComandante = (comandante: string, arte: Arte) => comandante.split(' + ').map(c => arte(c.trim()).nome).join(' + ');

/** A coroa do primeiro lugar. */
const COROA = '<svg class="rk-coroa" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 3.6L12 4.5l4.5 7.1L21 8l-1.8 10.5H4.8z"/><path class="rk-coroa-base" d="M4.8 20.5h14.4"/></svg>';

/** Um lugar do pódio; sem ninguém, a vaga aberta. */
function lugarHTML(posicao: 1 | 2 | 3, linha: Linha | undefined, arte: Arte) {
  const classe = `rk-lugar rk-p${posicao}`;
  const degrau = `<div class="rk-degrau" aria-hidden="true"><span>${posicao}º</span></div>`;
  if (!linha) {
    return `<li class="${classe} rk-vaga"><div class="rk-retrato"><span class="rk-medalha" aria-hidden="true">${posicao}</span></div>`
      + `<div class="rk-info"><strong class="rk-nome">Vaga aberta</strong><span class="rk-dica">A próxima vitória pode ser sua</span></div>${degrau}</li>`;
  }
  const carta = linha.comandante ? arte(primeiroComandante(linha.comandante)) : null;
  const fundo = carta?.url ? `--rk-arte: url(&quot;${esc(carta.url)}&quot;)` : `--rk-arte: ${fundoDasCores(linha.cores)}`;
  const deck = linha.comandante
    ? `${coresHTML(linha.cores)}<span>${esc(nomeDoComandante(linha.comandante, arte))}</span>`
    : coresHTML(linha.cores);
  return `<li class="${classe}${carta?.url ? ' rk-com-arte' : ''}" aria-label="${posicao}º lugar: ${esc(linha.nome)}, ${vitorias(linha.vitorias)}">`
    + `<div class="rk-retrato" style="${fundo}">${posicao === 1 ? COROA : ''}${carta?.url ? '' : `<span class="rk-marca" aria-hidden="true">${coresHTML(linha.cores || 'C')}</span>`}<span class="rk-medalha" aria-hidden="true">${posicao}</span></div>`
    + `<div class="rk-info"><strong class="rk-nome" title="${esc(linha.nome)}">${esc(linha.nome)}</strong>`
    + `<span class="rk-vitorias"><b>${linha.vitorias}</b> ${linha.vitorias === 1 ? 'vitória' : 'vitórias'}</span>`
    + `<span class="rk-taxa">${linha.taxa}% · ${partidas(linha.partidas)}</span>`
    + (deck ? `<span class="rk-deck">${deck}</span>` : '')
    + `</div>${degrau}</li>`;
}

/** Os três primeiros no pódio (na tela, 2º, 1º e 3º; na leitura, em ordem) e do 4º em diante numa lista. */
export function rankingHTML(linhas: Linha[], arte: Arte = semArte) {
  const podio = ([1, 2, 3] as const).map(p => lugarHTML(p, linhas[p - 1], arte)).join('');
  const resto = linhas.slice(3).map(l => `<li><span class="rk-pos">${l.posicao}º</span><strong class="rk-nome">${esc(l.nome)}</strong>`
    + `<span class="rk-resto-deck">${coresHTML(l.cores)}${l.comandante ? `<span>${esc(nomeDoComandante(l.comandante, arte))}</span>` : ''}</span>`
    + `<span class="rk-resto-num"><b>${vitorias(l.vitorias)}</b> · ${l.taxa}%</span></li>`).join('');
  return `<ol class="rk-podio">${podio}</ol>${resto ? `<ol class="rk-resto" start="4">${resto}</ol>` : ''}`;
}

const MODOS: Record<Modo, { titulo: string; sub: string; vazio: string }> = {
  rede: { titulo: 'Em rede', sub: 'Contra outras pessoas, nas salas.', vazio: 'Ninguém venceu uma partida em rede' },
  ia: { titulo: 'Contra bots', sub: 'Partidas contra a IA, em qualquer estilo.', vazio: 'Ninguém venceu os bots' },
};

/** Um pódio (em rede ou contra o computador) do período. */
export function secaoHTML(modo: Modo, linhas: Linha[], periodo: Periodo, arte: Arte = semArte) {
  const m = MODOS[modo];
  const vazio = linhas.length ? '' : `<p class="rk-vazio">${m.vazio}${periodo === 'mes' ? ' neste mês' : ''} ainda. A primeira vitória já leva ao pódio.</p>`;
  return `<section class="rk-secao rk-${modo}" aria-labelledby="rk-titulo-${modo}">`
    + `<header class="rk-secao-topo"><h2 id="rk-titulo-${modo}">${m.titulo}</h2><p>${m.sub}</p></header>`
    + rankingHTML(linhas, arte) + vazio + `</section>`;
}

/** As abas do período: o mês atual e desde o começo. */
export function abasHTML(periodo: Periodo, mes: string) {
  const aba = (valor: Periodo, rotulo: string) => `<button type="button" role="tab" class="vis-tab" data-periodo="${valor}" aria-selected="${periodo === valor}" aria-controls="rk-listas"${periodo === valor ? '' : ' tabindex="-1"'}>${rotulo}</button>`;
  const nome = nomeDoMes(mes);
  return `<div class="vis-tabs rk-abas" role="tablist" aria-label="Período">${aba('mes', `Em ${nome.split(' de ')[0]}`)}${aba('tudo', 'Desde o começo')}</div>`;
}

/** O que a conta de quem vê tem a ver com o ranking: entrar, aparecer ou se esconder. */
export type SuaConta = { tipo: 'sem-conta' } | { tipo: 'carregando' } | { tipo: 'visivel' | 'oculta'; nome: string; ocupado?: boolean; erro?: string };
export function suaContaHTML(c: SuaConta) {
  if (c.tipo === 'carregando') return '';
  if (c.tipo === 'sem-conta') return `<p>Quer aparecer aqui? <strong>Entre com a conta</strong> e jogue: as vitórias com a conta conectada passam a contar.</p><button type="button" class="arena-btn secondary"${lockedAttrs('ranking')}>${LOCK_HTML}Aparecer no ranking</button>`;
  const botao = (rotulo: string) => `<button type="button" class="arena-btn secondary" data-rk-oculto="${c.tipo === 'visivel'}"${c.ocupado ? ' disabled' : ''}>${rotulo}</button>`
    + (c.erro ? `<p class="rk-conta-erro" role="alert">${esc(c.erro)}</p>` : '');
  return c.tipo === 'visivel'
    ? `<p>Suas vitórias com a conta contam aqui, com o nome <strong>${esc(c.nome)}</strong> (o seu nome na mesa).</p>${botao('Esconder meu nome')}`
    : `<p>Seu nome está escondido do ranking: suas vitórias não aparecem aqui, e o lugar fica para o próximo.</p>${botao('Voltar ao ranking')}`;
}
