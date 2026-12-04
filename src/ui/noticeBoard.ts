// Dados do painel de avisos: pergunta ao servidor (GET /api/avisos) de tempos em tempos e avisa quem mostra o estado, os avisos e os horários.
import { bridgeHttpUrl, type ServerNoticeData } from '../forge/client';
import { KEYS, loadJSON, saveJSON } from '../storage';
import { serverNotice } from './serverNotice';

export type StatusLevel = 'tranquilo' | 'movimentado' | 'cheio';
/** O peso do pensamento do computador pela carga do servidor: pesado é o normal; médio e leve pensam menos. */
export type BotWeight = 'pesado' | 'medio' | 'leve';
export interface BoardStatus { level: StatusLevel; since: number; bots?: BotWeight }
export type PostKind = 'aviso' | 'comunicado' | 'noticia' | 'informacao';
export interface BoardPost { id: string; kind: PostKind; title: string; text: string; startsAt: number; endsAt?: number; pinned?: boolean }
/** load: as 24 horas de 0 a 1 (1 é a hora mais cheia da última semana); quiet: "das 22h às 12h". */
export interface BoardHours { load: number[]; quiet?: string }
export interface BoardData { status: BoardStatus | null; notice: ServerNoticeData | null; posts: BoardPost[]; hours: BoardHours | null }

/** De quanto em quanto tempo a tela pergunta ao servidor (o nginx guarda a resposta por 30 s). */
const POLL_MS = 2 * 60_000;
/** Quantos ids de publicações lidas o aparelho guarda. */
const MAX_READ = 100;
const LEVELS: readonly StatusLevel[] = ['tranquilo', 'movimentado', 'cheio'];
const WEIGHTS: readonly BotWeight[] = ['pesado', 'medio', 'leve'];
const KINDS: readonly PostKind[] = ['aviso', 'comunicado', 'noticia', 'informacao'];

export const EMPTY_BOARD: BoardData = { status: null, notice: null, posts: [], hours: null };

/** Confere a resposta do servidor campo a campo: o que vier torto fica de fora, sem quebrar a tela inicial. */
export function parseBoard(body: unknown): BoardData {
  const o = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const s = o.status as Partial<BoardStatus> | null | undefined;
  const status: BoardStatus | null = s && LEVELS.includes(s.level as StatusLevel) ? { level: s.level as StatusLevel, since: Number(s.since) || 0 } : null;
  if (status && WEIGHTS.includes(s?.bots as BotWeight)) status.bots = s!.bots;
  const n = o.notice as ServerNoticeData | null | undefined;
  const notice = n && typeof n.id === 'string' && typeof n.text === 'string' ? n : null;
  const posts = (Array.isArray(o.posts) ? o.posts : []).filter((p): p is BoardPost =>
    !!p && typeof p.id === 'string' && KINDS.includes(p.kind) && typeof p.title === 'string' && typeof p.text === 'string');
  const h = o.hours as Partial<BoardHours> | null | undefined;
  const hours = h && Array.isArray(h.load) && h.load.length === 24 && h.load.every(v => typeof v === 'number')
    ? { load: h.load, quiet: typeof h.quiet === 'string' ? h.quiet : undefined } : null;
  return { status, notice, posts, hours };
}

/** Os ids das publicações que o jogador já viu no painel. */
export function readIds(): string[] {
  const ids = loadJSON<unknown>(KEYS.avisosLidos, []);
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
}

/** Quantas publicações em vigor o jogador ainda não viu. */
export function unreadCount(posts: readonly BoardPost[], read: readonly string[] = readIds()) {
  return posts.filter(p => !read.includes(p.id)).length;
}

/** Marca como vistas as publicações mostradas (as mais novas ficam no fim da lista guardada). */
export function markRead(posts: readonly BoardPost[]) {
  const read = readIds();
  const fresh = posts.map(p => p.id).filter(id => !read.includes(id));
  if (!fresh.length) return;
  saveJSON(KEYS.avisosLidos, [...read, ...fresh].slice(-MAX_READ));
}

function createNoticeBoard() {
  let data: BoardData = EMPTY_BOARD;
  const listeners = new Set<(d: BoardData) => void>();
  let watching = false;

  function set(next: BoardData) {
    data = next;
    serverNotice.set(next.notice);
    for (const fn of listeners) fn(data);
  }

  async function poll() {
    if (document.hidden) return;
    try {
      const response = await fetch(bridgeHttpUrl('/api/avisos'), { cache: 'no-store' });
      if (response.ok) { set(parseBoard(await response.json())); return; }
      // Servidor de antes do painel: só o aviso do servidor, pela rota antiga.
      if (response.status !== 404) return;
      const old = await fetch(bridgeHttpUrl('/api/aviso'), { cache: 'no-store' });
      if (old.ok) set({ ...EMPTY_BOARD, notice: parseBoard(await old.json()).notice });
    } catch { /* servidor fora do ar: fica o que havia */ }
  }

  return {
    current: () => data,
    /** Chama já com o que houver e de novo a cada resposta; devolve o cancelamento. */
    subscribe(fn: (d: BoardData) => void) { listeners.add(fn); fn(data); return () => { listeners.delete(fn); }; },
    /** Avisa de novo quem está ouvindo (as lidas mudaram, por exemplo). */
    refresh() { for (const fn of listeners) fn(data); },
    /** Começa a perguntar ao servidor (uma vez por página). */
    watch() {
      if (watching) return;
      watching = true;
      void poll();
      window.setInterval(() => void poll(), POLL_MS);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) void poll(); });
    },
    set,
  };
}

export const noticeBoard = createNoticeBoard();
