import type { PublicRoom, PublicRoomSeat } from '../forge/client';
import { esc } from '../ui/cardtext';
import { bracketsLabel } from '../ui/publicRooms';
import { ICON_ROBOT } from '../ui/icons';

/*
 * Página Salas (/salas, item 87): as salas públicas esperando jogadores, em cartões com a arte do comandante de quem
 * criou e os lugares da mesa, e as partidas em andamento numa grade compacta para assistir, com filtros por formato e
 * por situação. Entrar e assistir abrem a mesa pelo link da sala (?sala=CÓDIGO), o mesmo caminho do convite: entra
 * direto, com o deck lembrado se ele serve; senão sem deck, para escolher dentro da sala.
 */

export type Situacao = '' | 'esperando' | 'andamento';
export interface FiltrosSalas { formato: string; situacao: Situacao }
/** A arte (recorte) e o nome em português de uma carta, quando já estão no aparelho. */
export type Arte = (carta: string) => { url?: string; nome: string };
const semArte: Arte = carta => ({ nome: carta });

const FORMATO: Record<string, string> = { standard: 'Standard', pauper: 'Pauper', sacola50: 'Sacola 50', commander: 'Commander', oathbreaker: 'Oathbreaker', precon: 'Commander Precon', free: 'Livre' };
export const nomeDoFormato = (f: string) => FORMATO[f] ?? f;

export const esperando = (r: PublicRoom) => !r.started && r.players < r.capacity;
export const emAndamento = (r: PublicRoom) => r.started;

/** "2 salas esperando · 3 partidas para assistir"; vazio sem nenhuma. */
export function contagemTexto(rooms: PublicRoom[]): string {
  const abertas = rooms.filter(esperando).length, vivas = rooms.filter(emAndamento).length;
  return [abertas ? `${abertas} ${abertas === 1 ? 'sala esperando' : 'salas esperando'}` : '', vivas ? `${vivas} ${vivas === 1 ? 'partida para assistir' : 'partidas para assistir'}` : ''].filter(Boolean).join(' · ');
}

export function filtrar(rooms: PublicRoom[], f: FiltrosSalas): PublicRoom[] {
  return rooms.filter(r => (esperando(r) || emAndamento(r))
    && (!f.formato || r.config.format === f.formato)
    && (f.situacao === 'esperando' ? esperando(r) : f.situacao === 'andamento' ? emAndamento(r) : true));
}

const linkSala = (code: string) => `/?sala=${encodeURIComponent(code)}`;
const semPartidas = (r: PublicRoom) => r.config.format === 'commander' || r.config.format === 'oathbreaker' || r.config.format === 'precon';
const duracao = (r: PublicRoom) => semPartidas(r) ? '' : r.config.matchLength === 'bo3' ? 'Melhor de três' : 'Partida única';
const inicial = (nome: string) => esc([...nome.trim()][0]?.toUpperCase() ?? '?');

/** Lugares de bot da sala que ainda não começou (item 158): quem entra pode tomar um deles. */
const botsEsperando = (r: PublicRoom) => r.started ? 0 : (r.seats ?? []).filter(p => p.ai).length;

/** "Falta 1" / "Faltam 3", só os lugares vazios; sem nenhum, mas com bot, dá para entrar no lugar dele. */
export function faltaTexto(r: PublicRoom) {
  const n = Math.max(0, r.capacity - r.players - botsEsperando(r));
  if (!n && botsEsperando(r)) return 'Entre no lugar de um bot';
  return n === 1 ? 'Falta 1' : `Faltam ${n}`;
}

/** "Aberta agora", "Esperando há 4 min", "Esperando há 1 h"; vazio se o servidor não mandou. */
export function esperaTexto(r: PublicRoom) {
  const s = r.openSeconds;
  if (s == null) return '';
  if (s < 60) return 'Aberta agora';
  const min = Math.floor(s / 60);
  return min < 60 ? `Esperando há ${min} min` : `Esperando há ${Math.floor(min / 60)} h`;
}

/** A carta que representa um lugar: o primeiro comandante, ou a capa do deck. */
const cartaDoLugar = (p: PublicRoomSeat | undefined) => p?.cover ?? p?.commander?.split(' + ')[0];
/** Todas as cartas de capa da lista (das salas esperando e das partidas em andamento), para buscar as artes que faltam. */
export function cartasDasSalas(rooms: PublicRoom[]): string[] {
  return [...new Set(rooms.filter(r => esperando(r) || emAndamento(r)).flatMap(r => (r.seats ?? []).map(cartaDoLugar)).filter((c): c is string => !!c))];
}
const anfitriao = (r: PublicRoom) => r.seats?.find(p => p.seat === 0) ?? r.seats?.[0];
const nomeDoComandante = (p: PublicRoomSeat, arte: Arte) => p.commander?.split(' + ').map(c => arte(c).nome).join(' + ');

/** Os lugares da mesa: os ocupados com a arte do deck (ou a inicial), os vagos tracejados. */
function lugaresHTML(r: PublicRoom, arte: Arte) {
  const sentados = r.seats ?? [];
  const lugares = Array.from({ length: r.capacity }, (_, i) => {
    // Pelo número do lugar: com bots, os lugares das pessoas e dos bots se intercalam.
    const p = sentados.some(s => s.ai) ? sentados.find(s => s.seat === i) : sentados[i];
    if (p?.ai) {
      const carta = cartaDoLugar(p), url = carta ? arte(carta).url : undefined, comandante = nomeDoComandante(p, arte);
      return `<li class="sl-lugar bot${url ? ' com-arte' : ''}" title="${esc(['Bot', comandante].filter(Boolean).join(' · '))}"${url ? ` style="background-image:url('${esc(url)}')"` : ''}>${url ? '' : ICON_ROBOT}</li>`;
    }
    if (!p) return i < r.players ? '<li class="sl-lugar ocupado"></li>' : '<li class="sl-lugar livre" aria-hidden="true"><span>+</span></li>';
    const carta = cartaDoLugar(p), url = carta ? arte(carta).url : undefined, comandante = nomeDoComandante(p, arte);
    const titulo = [p.name, comandante || (p.cover || p.commander ? '' : 'escolhendo o deck')].filter(Boolean).join(' · ');
    return `<li class="sl-lugar ocupado${url ? ' com-arte' : ''}" title="${esc(titulo)}"${url ? ` style="background-image:url('${esc(url)}')"` : ''}>${url ? '' : inicial(p.name)}</li>`;
  });
  return `<ul class="sl-lugares" aria-hidden="true">${lugares.join('')}</ul>`;
}

/** Quem já sentou, para o leitor de tela: "Marina com Atraxa, Rafa escolhendo o deck". */
function sentadosTexto(r: PublicRoom, arte: Arte) {
  return (r.seats ?? []).map(p => { const c = nomeDoComandante(p, arte); const n = p.ai ? 'bot' : p.name; return c ? `${n} com ${c}` : p.ai ? 'bot com deck aleatório' : p.cover || p.commander ? n : `${n} escolhendo o deck`; }).join(', ');
}

function cartaoEsperando(r: PublicRoom, arte: Arte): string {
  const titulo = `Sala de ${r.host}`, host = anfitriao(r), carta = cartaDoLugar(host), capa = carta ? arte(carta).url : undefined;
  const comandante = host ? nomeDoComandante(host, arte) : '';
  const selos = [nomeDoFormato(r.config.format), duracao(r)].filter(Boolean), bracket = bracketsLabel(r), espera = esperaTexto(r);
  const rotulo = [`Entrar: ${titulo}`, [...selos, bracket].filter(Boolean).join(', '), `${r.players} de ${r.capacity} jogadores`, sentadosTexto(r, arte)].filter(Boolean).join('. ');
  return `<li class="sl-sala esperando${capa ? ' com-capa' : ''}">
    <div class="sl-capa"${capa ? ` style="background-image:url('${esc(capa)}')"` : ''}>
      <span class="sl-av" aria-hidden="true">${inicial(r.host)}</span>
      <div class="sl-texto"><strong>${esc(titulo)}</strong>${comandante ? `<small class="sl-comandante">${esc(comandante)}</small>` : ''}</div>
      ${espera ? `<span class="sl-espera"><i class="sl-pulso" aria-hidden="true"></i>${esc(espera)}</span>` : ''}
    </div>
    <div class="sl-corpo">
      <div class="sl-selos">${selos.map(s => `<span class="sl-selo">${esc(s)}</span>`).join('')}${bracket ? `<span class="sl-selo bracket">${esc(bracket)}</span>` : ''}</div>
      <div class="sl-mesa">${lugaresHTML(r, arte)}<span class="sl-falta">${faltaTexto(r)}</span></div>
      <a class="arena-btn primary sl-acao" href="${linkSala(r.code)}" aria-label="${esc(rotulo)}">Entrar</a>
    </div>
  </li>`;
}

/** "Turno 7 · vez de Chris"; vazio se o servidor não mandou o andamento. */
export function andamentoTexto(r: PublicRoom) {
  const vez = r.seats?.find(p => p.active);
  return [r.turn ? `Turno ${r.turn}` : '', vez ? `vez de ${vez.ai ? 'computador' : vez.name}` : ''].filter(Boolean).join(' · ');
}

/** As artes dos comandantes de quem joga, num quadrado 2×2 como os lugares da mesa (no duelo, na diagonal); quem está na vez com o contorno dourado. */
function rostosHTML(r: PublicRoom, arte: Arte) {
  const lugares = r.seats ?? [];
  if (!lugares.length) return '';
  const visiveis = lugares.slice(0, lugares.length > 4 ? 3 : 4);
  return `<span class="sl-rostos${lugares.length <= 2 ? ' duelo' : ''}" aria-hidden="true">${visiveis.map(p => {
    const carta = cartaDoLugar(p), url = carta ? arte(carta).url : undefined, comandante = nomeDoComandante(p, arte);
    const titulo = [p.ai ? 'Computador' : p.name, comandante].filter(Boolean).join(' · ');
    return `<span class="sl-rosto${url ? ' com-arte' : ''}${p.active ? ' na-vez' : ''}" title="${esc(titulo)}"${url ? ` style="background-image:url('${esc(url)}')"` : ''}>${url ? '' : inicial(p.name)}</span>`;
  }).join('')}${lugares.length > visiveis.length ? `<span class="sl-rosto mais">+${lugares.length - visiveis.length}</span>` : ''}</span>`;
}

function cartaoAoVivo(r: PublicRoom, arte: Arte): string {
  const titulo = r.computer ? `${r.host} contra o computador` : `Sala de ${r.host}`;
  const detalhes = [nomeDoFormato(r.config.format), bracketsLabel(r), duracao(r), r.computer ? '' : `${r.players} jogadores`].filter(Boolean);
  const assistindo = r.spectators ? `${r.spectators} ${r.spectators === 1 ? 'pessoa assistindo' : 'pessoas assistindo'}` : '';
  const andamento = andamentoTexto(r);
  const quem = (r.seats ?? []).map(p => { const c = nomeDoComandante(p, arte); const n = p.ai ? 'computador' : p.name; return c ? `${n} com ${c}` : n; }).join(', ');
  const rotulo = [`Assistir: ${titulo}`, detalhes.join(', '), andamento, quem, assistindo].filter(Boolean).join('. ');
  return `<li><a class="sl-vivo sl-acao" href="${linkSala(r.code)}" aria-label="${esc(rotulo)}">
    ${rostosHTML(r, arte)}
    <span class="sl-texto"><strong>${esc(titulo)}</strong><small>${esc(detalhes.join(' · '))}</small>${andamento ? `<small class="sl-andamento">${esc(andamento)}</small>` : ''}</span>
    <span class="sl-vivo-lado">${r.spectators ? `<span class="sl-olhos" title="${esc(assistindo)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.3 1.5 12c1.2 2.7 5 7 10.5 7s9.3-4.3 10.5-7C21.3 9.3 17.5 5 12 5Zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9Zm0-2.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg>${r.spectators}</span>` : ''}<span class="sl-assistir">Assistir</span></span>
  </a></li>`;
}

/** Os filtros: formato (só os que aparecem na lista, mais o escolhido) e situação. */
export function filtrosHTML(rooms: PublicRoom[], f: FiltrosSalas): string {
  const formatos = [...new Set([...rooms.map(r => r.config.format), ...(f.formato ? [f.formato] : [])])].sort((a, b) => nomeDoFormato(a).localeCompare(nomeDoFormato(b)));
  const situacoes: [Situacao, string][] = [['', 'Todas'], ['esperando', 'Esperando jogadores'], ['andamento', 'Em andamento']];
  return `<label class="sl-filtro">Formato<select class="input-field" data-filtro="formato"><option value="">Todos</option>${formatos.map(x => `<option value="${esc(x)}"${x === f.formato ? ' selected' : ''}>${esc(nomeDoFormato(x))}</option>`).join('')}</select></label>
    <div class="sl-situacao" role="group" aria-label="Situação">${situacoes.map(([v, t]) => `<button type="button" data-situacao="${v}" aria-pressed="${f.situacao === v}">${t}</button>`).join('')}</div>`;
}

/** A lista filtrada; sem nada, o aviso com o atalho para criar uma sala. */
export function listaHTML(rooms: PublicRoom[], f: FiltrosSalas, arte: Arte = semArte): string {
  const vistas = filtrar(rooms, f);
  if (!vistas.length) {
    const algum = rooms.some(r => esperando(r) || emAndamento(r));
    return `<div class="sl-vazio"><p><strong>${algum ? 'Nenhuma sala com esses filtros.' : 'Nenhuma sala aberta agora.'}</strong></p>
      <p>${algum ? 'Mude os filtros, ou crie uma sala pública para outros entrarem.' : 'Crie uma sala pública: ela aparece aqui para outros jogadores entrarem.'}</p>
      <a class="arena-btn primary" href="/?criar-sala=1">Criar uma sala</a></div>`;
  }
  const abertas = vistas.filter(esperando), vivas = vistas.filter(emAndamento);
  return [abertas.length ? `<h2 class="sl-titulo"><i class="sl-pulso" aria-hidden="true"></i>Esperando jogadores <small>${abertas.length}</small></h2><ul class="sl-grade">${abertas.map(r => cartaoEsperando(r, arte)).join('')}</ul>` : '',
    vivas.length ? `<h2 class="sl-titulo"><span class="sl-ao-vivo"><i aria-hidden="true"></i>Ao vivo</span>Em andamento <small>${vivas.length}</small></h2><ul class="sl-vivos">${vivas.map(r => cartaoAoVivo(r, arte)).join('')}</ul>` : ''].join('');
}

/** A sala mais perto de começar (a que falta menos gente; no empate, a aberta há mais tempo), para a tela inicial. */
export function salaEmDestaque(rooms: PublicRoom[]): PublicRoom | undefined {
  return rooms.filter(esperando).sort((a, b) => (a.capacity - a.players) - (b.capacity - b.players) || (b.openSeconds ?? 0) - (a.openSeconds ?? 0))[0];
}

/** O bloco da tela inicial quando há sala esperando jogadores; vazio sem nenhuma. Entrar usa o mesmo caminho da lista. */
export function atalhoSalasHTML(rooms: PublicRoom[], arte: Arte = semArte): string {
  const sala = salaEmDestaque(rooms);
  if (!sala) return '';
  const total = rooms.filter(esperando).length, carta = cartaDoLugar(anfitriao(sala)), url = carta ? arte(carta).url : undefined;
  const detalhes = [nomeDoFormato(sala.config.format), bracketsLabel(sala), faltaTexto(sala).toLowerCase()].filter(Boolean).join(' · ');
  return `<p class="atalho-eyebrow"><i class="atalho-pulso" aria-hidden="true"></i><span>Esperando jogadores</span><small>${total}</small></p>
    <div class="atalho-sala"><span class="atalho-av${url ? ' com-arte' : ''}" aria-hidden="true"${url ? ` style="background-image:url('${esc(url)}')"` : ''}>${url ? '' : inicial(sala.host)}</span>
      <span class="atalho-sala-texto"><strong>Sala de ${esc(sala.host)}</strong><small>${esc(detalhes)}</small></span></div>
    <p class="atalho-foot"><button type="button" class="arena-btn primary atalho-entrar" data-home-room="${esc(sala.code)}" aria-label="${esc(`Entrar na sala de ${sala.host}: ${detalhes}`)}">Entrar</button><a class="atalho-link" href="/salas">${total > 1 ? 'Ver todas' : 'Ver salas'} ›</a></p>`;
}
