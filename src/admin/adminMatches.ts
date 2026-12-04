import { esc } from '../ui/cardtext';
import { FORMATS, when } from './adminShared';
import { STOP_STEPS } from '../ui/opponentStops';

/** A aba Partidas: as partidas vivas na ponte e o histórico do mês, como HTML a partir do que a ponte devolve. */
export interface LiveMatch {
  code: string; room: boolean; public?: boolean; watchable?: boolean; format: string; matchLength: string; playerCount: number; createdAt: string; startedAt?: string; matchId: string;
  state: string; gameNumber: number; turn?: number; phase?: string; activePlayer?: string; spectators?: number;
  players: { name: string; ai: boolean; seat?: number; connected?: boolean; conceded?: boolean; deck?: string; commander?: string; bracket?: number; life?: number; lost?: boolean; active?: boolean }[];
}
/** A arte recortada de uma carta, se já está no aparelho. */
export type LiveArt = (card: string) => string | undefined;
/** O nome da carta em português, se já está no aparelho (senão o nome em inglês). */
export type CardName = (card: string) => string;
const sameName: CardName = card => card;
/** "Atraxa, Grande Unificadora + Thrasios": cada parceiro com o nome em português. */
const commanderLabel = (commander: string | undefined, name: CardName) => commander?.split(' + ').map(name).join(' + ');
const ago = (iso: string) => {
  const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min`;
};
const PHASES: Record<string, string> = { UNTAP: 'Desvirar', CLEANUP: 'Limpeza', COMBAT_FIRST_STRIKE_DAMAGE: 'Dano de iniciativa', ...Object.fromEntries(STOP_STEPS.map(([step, label]) => [step, label])) };
type LivePlayer = LiveMatch['players'][number];
const firstCommander = (p: LivePlayer) => p.commander?.split(' + ')[0];
/** Os comandantes das partidas vivas, para buscar as artes que faltam. */
export const liveCommanders = (matches: LiveMatch[]) => [...new Set(matches.flatMap(m => m.players.flatMap(p => p.commander?.split(' + ') ?? [])))];
const GROUPS: [string, string, (m: LiveMatch) => boolean][] = [
  ['Esperando jogadores', 'aguardando', m => m.state === 'aguardando'],
  ['Jogando', 'jogando', m => m.state !== 'aguardando' && m.state !== 'encerrada'],
  ['Encerrando', 'encerrada', m => m.state === 'encerrada'],
];

function livePlayerHTML(m: LiveMatch, p: LivePlayer, art: LiveArt, name: CardName) {
  const card = firstCommander(p), url = card ? art(card) : undefined, commander = commanderLabel(p.commander, name);
  const out = p.lost || p.conceded;
  const state = p.ai ? 'Computador' : p.connected ? 'Conectado' : 'Desconectado';
  const life = p.life === undefined ? '' : `<span class="adm-life${p.life <= 5 && !out ? ' low' : ''}" title="Vida">${p.life}</span>`;
  const detail = [commander ?? p.deck ?? (m.state === 'aguardando' ? 'escolhendo o deck' : ''), p.bracket ? `B${p.bracket}` : ''].filter(Boolean).join(' · ');
  const initial = esc([...p.name.trim()][0]?.toUpperCase() ?? '?');
  return `<li class="${out ? 'out' : ''}${p.active ? ' active' : ''}">
    <span class="adm-face${url ? ' art' : ''}"${url ? ` style="background-image:url('${esc(url)}')"` : ''} title="${esc(commander ?? p.deck ?? '')}">${url ? '' : initial}<span class="adm-dot ${p.ai ? 'ai' : p.connected ? 'on' : 'off'}" title="${state}"></span></span>
    <span class="adm-who"><strong>${esc(p.name)}${p.ai ? ' <em>IA</em>' : ''}${p.active ? ' <em class="turn">vez</em>' : ''}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}</span>
    ${p.lost ? '<span class="adm-out">perdeu</span>' : p.conceded ? '<span class="adm-out">desistiu</span>' : life}
  </li>`;
}

function liveCardHTML(m: LiveMatch, art: LiveArt, name: CardName) {
  const humans = m.players.filter(p => !p.ai), host = humans[0];
  const banner = m.players.map(firstCommander).map(c => c && art(c)).find(Boolean);
  const title = m.room ? `Sala ${m.code}` : `${host?.name ?? 'Jogador'} contra o computador`;
  const kind = m.room ? (m.public ? 'sala pública' : 'sala privada') : 'contra a IA';
  const chips = [FORMATS[m.format] ?? m.format, m.matchLength === 'bo3' ? `Melhor de três · jogo ${m.gameNumber}` : '', m.room ? `${humans.length}/${m.playerCount} pessoas` : '',
    m.turn ? `Turno ${m.turn}` : '', m.phase ? PHASES[m.phase] ?? m.phase : ''].filter(Boolean);
  const status = m.state === 'jogando' ? 'resolvido' : m.state === 'aguardando' ? 'novo' : 'visto';
  return `<li class="adm-card adm-live${banner ? ' has-art' : ''}">
    <div class="adm-live-top"${banner ? ` style="background-image:url('${esc(banner)}')"` : ''}>
      <div class="adm-live-title"><strong>${esc(title)}</strong><small>${esc(kind)}</small></div>
      <span class="adm-status s-${status}">${esc(m.state)}</span>
      <time>${m.startedAt ? `há ${ago(m.startedAt)}` : `criada há ${ago(m.createdAt)}`}</time>
    </div>
    <div class="adm-live-chips">${chips.map(c => `<span>${esc(c)}</span>`).join('')}${m.spectators ? `<span class="watchers">${m.spectators} assistindo</span>` : ''}</div>
    <ul class="adm-live-players">${m.players.map(p => livePlayerHTML(m, p, art, name)).join('')}</ul>
    <div class="adm-live-foot"><span class="adm-muted adm-id">partida ${esc(m.matchId.slice(0, 8))}${m.room ? '' : ` · código ${esc(m.code)}`}</span>${m.watchable ? `<a class="adm-watch" href="./?sala=${encodeURIComponent(m.code)}" target="_blank" rel="noopener">Assistir</a>` : ''}</div>
  </li>`;
}

/** As partidas vivas, separadas em esperando, jogando e encerrando, com quantos jogam e quantos estão conectados. */
export function liveMatchesHTML(matches: LiveMatch[], contas?: { total: number; aparelhos: number }, art: LiveArt = () => undefined, name: CardName = sameName) {
  const playing = matches.filter(m => m.state === 'jogando').length, waiting = matches.filter(m => m.state === 'aguardando').length;
  const online = matches.reduce((n, m) => n + m.players.filter(p => !p.ai && p.connected).length, 0);
  const watching = matches.reduce((n, m) => n + (m.spectators ?? 0), 0);
  const rede = matches.filter(m => m.room).length;
  const tile = (label: string, value: number, detail = '') => `<div class="adm-card adm-tile"><span>${label}</span><strong>${value}</strong>${detail ? `<small>${detail}</small>` : ''}</div>`;
  const groups = GROUPS.map(([label, key, test]) => {
    const list = matches.filter(test).sort((a, b) => Number(b.room) - Number(a.room) || Date.parse(a.createdAt) - Date.parse(b.createdAt));
    return list.length ? `<h2 class="adm-live-group g-${key}">${label} <small>${list.length}</small></h2><ul class="adm-matches">${list.map(m => liveCardHTML(m, art, name)).join('')}</ul>` : '';
  }).join('');
  return `<div class="adm-head"><h1>Partidas</h1><p class="adm-muted">atualizado às ${new Date().toLocaleTimeString('pt-BR')}</p>
        <button class="adm-ghost" data-act="matches">Atualizar</button></div>
      <div class="adm-tiles">
        ${tile('Jogando', playing, `${rede} em rede · ${matches.length - rede} contra a IA`)}
        ${tile('Esperando jogadores', waiting, matches.length > playing + waiting ? `${matches.length - playing - waiting} entre jogos ou encerrando` : '')}
        ${tile('Jogadores conectados', online, watching ? `${watching} assistindo` : '')}
        ${contas ? tile('Contas conectadas', contas.total, `${contas.aparelhos} ${contas.aparelhos === 1 ? 'aparelho' : 'aparelhos'}`) : ''}
      </div>
      ${matches.length ? groups : '<p class="adm-empty">Nenhuma partida na ponte agora.</p>'}`;
}

/** Uma partida gravada, como a ponte grava (veja MatchHistory.java): os índices apontam para players. */
export interface PastMatch {
  id: string; startedAt: string; endedAt: string; ms: number; format: string; length: string; mode: 'ia' | 'rede'; public?: boolean;
  /** Como acabou; as linhas gravadas antes do campo existir são todas concluídas. */
  end?: End;
  winner: number | null;
  players: { name?: string; ai: boolean; deck: string; colors: string; commander?: string; wins: number }[];
  games: { winner: number | null; turns: number; ms?: number; end?: string; result: string[]; mull: number[] }[];
}
const LOSS: Record<string, string> = { LifeReachedZero: 'vida', Conceded: 'desistência', Milled: 'grimório vazio', Poisoned: 'veneno', CommanderDamage: 'dano de comandante', SpellEffect: 'efeito de carta', OpponentWon: 'vitória de outro' };
export type End = 'concluida' | 'concedida' | 'queda';
const ENDS: Record<End, [string, string]> = { concluida: ['Concluídas', 'concluída'], concedida: ['Concedidas', 'concedida'], queda: ['Quedas', 'queda'] };
const endOf = (m: PastMatch): End => m.end ?? 'concluida';
const minutes = (ms: number) => ms < 60000 ? `${Math.round(ms / 1000)} s` : ms < 3600000 ? `${Math.round(ms / 60000)} min` : `${Math.floor(ms / 3600000)} h ${Math.round(ms / 60000) % 60} min`;
const monthName = (month: string) => new Date(`${month}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const playerName = (p: PastMatch['players'][number] | undefined, i: number) => p?.name ?? (p?.ai ? 'IA' : i === 0 ? 'Jogador' : `Jogador ${i + 1}`);
const average = (values: number[]) => values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

export interface HistoryState { month: string; months: string[]; end: End | ''; past: PastMatch[] }
/** O histórico do mês: totais (seguindo o filtro de como acabou), os decks mais jogados e cada partida. `thumbs`: as miniaturas dos comandantes. */
export function historyHTML({ month: historyMonth, months, end: historyEnd, past }: HistoryState, commanderThumbs: (commander?: string) => string, name: CardName = sameName) {
  // Os totais seguem o filtro de como a partida acabou.
  const shown = historyEnd ? past.filter(m => endOf(m) === historyEnd) : past;
  const count = (test: (m: PastMatch) => boolean) => shown.filter(test).length;
  const formats = Object.entries(FORMATS).map(([key, label]) => [label, count(m => m.format === key)] as const).filter(([, n]) => n);
  const games = shown.flatMap(m => m.games);
  // Decks humanos e da IA juntos: quantas partidas cada um jogou e quantas venceu.
  const decks = new Map<string, { played: number; won: number }>();
  for (const m of shown) m.players.forEach((p, i) => {
    const d = decks.get(p.deck) ?? { played: 0, won: 0 };
    d.played++; if (m.winner === i) d.won++;
    decks.set(p.deck, d);
  });
  const topDecks = [...decks].sort((a, b) => b[1].played - a[1].played || b[1].won - a[1].won).slice(0, 5);
  const tile = (label: string, value: string, detail = '') => `<div class="adm-card adm-tile${value.length > 12 ? ' long' : ''}"><span>${esc(label)}</span><strong>${esc(value)}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}</div>`;
  const ending = (m: PastMatch, g: PastMatch['games'][number]) => {
    const losses = g.result.map((r, i) => LOSS[r] ? `${playerName(m.players[i], i)} por ${LOSS[r]}` : null).filter(Boolean).join(', ');
    if (g.end === 'Interrupted') return losses ? `interrompido (${losses})` : 'interrompido';
    return losses || (g.winner === null ? 'empate' : '');
  };
  const total = (end: End | '') => end ? past.filter(m => endOf(m) === end).length : past.length;
  return `<div class="adm-head"><h2>Histórico</h2><p class="adm-muted">${historyMonth ? `${shown.length} ${shown.length === 1 ? 'partida' : 'partidas'} em ${esc(monthName(historyMonth))}` : 'Nenhuma partida gravada ainda.'}</p>
      ${months.length ? `<label class="adm-month">Mês<select data-history-month>${months.map(m => `<option value="${m}"${m === historyMonth ? ' selected' : ''}>${esc(monthName(m))}</option>`).join('')}</select></label>` : ''}
      ${historyMonth ? `<label class="adm-month">Fim<select data-history-end>${(['', 'concluida', 'concedida', 'queda'] as const).map(e => `<option value="${e}"${e === historyEnd ? ' selected' : ''}>${e ? ENDS[e][0] : 'Todas'} (${total(e)})</option>`).join('')}</select></label>` : ''}
      <button class="adm-ghost" data-act="history">Atualizar</button>${historyMonth ? '<button class="adm-ghost" data-act="history-download">Baixar .jsonl</button>' : ''}</div>
    ${shown.length ? `<div class="adm-tiles">
      ${tile('Partidas', String(shown.length), `${count(m => m.mode === 'ia')} contra a IA · ${count(m => m.mode === 'rede')} em rede`)}
      ${tile('Formatos', formats.map(([label, n]) => `${label} ${n}`).join(' · '))}
      ${tile('Duração média', minutes(average(shown.map(m => m.ms))), `${games.length} ${games.length === 1 ? 'jogo' : 'jogos'} no total`)}
      ${tile('Turnos por jogo', average(games.map(g => g.turns)).toFixed(1).replace('.', ','), `${games.flatMap(g => g.mull).reduce((a, b) => a + b, 0)} mulligans`)}
      <div class="adm-card adm-tile adm-decks"><span>Decks mais jogados</span><ol>${topDecks.map(([deck, d]) => `<li><strong>${esc(deck)}</strong> <small>${d.played} ${d.played === 1 ? 'partida' : 'partidas'} · ${Math.round(100 * d.won / d.played)}% de vitórias</small></li>`).join('')}</ol></div>
    </div>
    <ul class="adm-past">${shown.map(m => `<li class="adm-card adm-past-row">
      <div class="adm-row-top"><strong>${esc([FORMATS[m.format] ?? m.format, m.length === 'bo3' ? 'melhor de três' : null].filter(Boolean).join(' · '))}</strong>
        <span class="adm-status">${m.mode === 'ia' ? 'contra a IA' : m.public ? 'sala pública' : 'sala privada'}</span>${endOf(m) !== 'concluida' ? `<span class="adm-status e-${endOf(m)}">${ENDS[endOf(m)][1]}</span>` : ''}<time>${when(m.endedAt)}</time></div>
      <ul class="adm-players">${m.players.map((p, i) => `<li class="${m.winner === i ? 'won' : ''}"><span class="adm-dot ${p.ai ? 'ai' : 'on'}"></span>${commanderThumbs(p.commander)}<strong>${esc(playerName(p, i))}</strong>
        <span class="adm-muted"> · ${esc(commanderLabel(p.commander, name) ?? p.deck)} (${esc(p.colors)})</span>${m.length === 'bo3' ? ` · ${p.wins} ${p.wins === 1 ? 'vitória' : 'vitórias'}` : ''}${m.winner === i ? ' · venceu' : ''}</li>`).join('')}</ul>
      <p class="adm-muted">${esc([minutes(m.ms), ...m.games.map((g, n) => `${m.games.length > 1 ? `jogo ${n + 1}: ` : ''}${g.turns} turnos${ending(m, g) ? `, ${ending(m, g)}` : ''}`)].join(' · '))}</p></li>`).join('')}</ul>`
    : historyMonth ? `<p class="adm-empty">${historyEnd ? `Nenhuma partida ${ENDS[historyEnd][1]} neste mês.` : 'Nenhuma partida neste mês.'}</p>` : ''}`;
;
}
