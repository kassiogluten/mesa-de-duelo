// Pacote de opinião: quando oferecer no fim da partida, quais cartas vêm no pacote, o envio ao servidor (POST /api/opinioes) e o placar da comunidade.
import aspectsFile from '../shared/opinion-aspects.json' with { type: 'json' };
import { KEYS, loadJSON, saveJSON } from './storage';
import { bridgeHttpUrl } from './forge/client';

/**
 * O jogador abre um pacote com {@link PACK_SIZE} cartas, cada uma uma parte da mesa (shared/opinion-aspects.json), e
 * manda cada carta para uma zona: Campo (gostei), Cemitério (não gostei) ou Exílio (não usei). No fim, um lembrete
 * opcional em texto. O servidor guarda a resposta e devolve o placar da comunidade das cartas que vieram no pacote.
 *
 * O convite aparece na janela do fim do jogo a partir da {@link FIRST_OFFER}ª partida, depois a cada
 * {@link OFFER_EVERY}, e nunca menos de {@link ANSWER_COOLDOWN_DAYS} dias depois de uma resposta. Pelo menu ⋯ dá para
 * abrir quando quiser.
 */
export type Zone = 'campo' | 'cemiterio' | 'exilio';
export type AspectContext = 'bots' | 'commander' | 'toque';
export interface Aspect { id: string; nome: string; custo: string; tipo: string; pergunta: string; arte: string; contexto?: AspectContext }

export const ASPECTS: readonly Aspect[] = (aspectsFile as { aspectos: Aspect[] }).aspectos;
export const aspectById = (id: string) => ASPECTS.find(a => a.id === id);

/** Ordem em que as zonas aparecem na mesa (da esquerda para a direita) e o atalho de teclado de cada uma (1, 2, 3). */
export const ZONE_ORDER: readonly Zone[] = ['campo', 'cemiterio', 'exilio'];
export const ZONES: Record<Zone, { nome: string; sentido: string }> = {
  campo: { nome: 'Campo', sentido: 'Gostei' },
  cemiterio: { nome: 'Cemitério', sentido: 'Não gostei' },
  exilio: { nome: 'Exílio', sentido: 'Não usei' },
};

export const PACK_SIZE = 5;
export const NOTE_LIMIT = 600;
export const FIRST_OFFER = 3;
export const OFFER_EVERY = 5;
export const ANSWER_COOLDOWN_DAYS = 7;
/** Abaixo disso, o placar de uma carta mostra "poucos votos ainda" em vez das porcentagens. */
export const MIN_VOTES = 5;
const DAY = 86_400_000;

export interface PackContext {
  from: 'partida' | 'menu';
  format?: string;
  /** A partida teve algum bot. */
  bots?: boolean;
  players?: number;
  /** Aparelho de toque: só nele vem a carta da mesa no celular. */
  touch: boolean;
}

export interface CardPick { aspecto: string; zona: Zone }

/** O que vai ao servidor (veja Opinions.java): nada identifica o jogador nem o aparelho. */
export interface OpinionPayload {
  v: 1;
  versao: string;
  origem: PackContext['from'];
  formato?: string;
  bots?: boolean;
  toque: boolean;
  cartas: CardPick[];
  nota?: string;
}

export type Counts = Record<Zone, number>;
/** Votos de cada carta nos últimos 90 dias, de todos os jogadores. */
export type Scoreboard = Record<string, Counts>;

interface Saved {
  /** Jogos terminados nesta mesa (sem contar os assistidos e os do Laboratório). */
  partidas: number;
  /** Jogos desde o último convite. */
  desdeConvite: number;
  ofertas: number;
  respondidoEm?: number;
  /** Quando cada carta foi respondida pela última vez, para o próximo pacote trazer as outras. */
  aspectos: Record<string, number>;
  /** A resposta que não chegou ao servidor, para mandar de novo. */
  pendente?: OpinionPayload;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const read = (storage?: Store): Saved => {
  const s = loadJSON<Partial<Saved>>(KEYS.opiniao, {}, storage);
  return { partidas: s.partidas ?? 0, desdeConvite: s.desdeConvite ?? 0, ofertas: s.ofertas ?? 0, respondidoEm: s.respondidoEm, aspectos: s.aspectos ?? {}, pendente: s.pendente };
};
const write = (s: Saved, storage?: Store) => saveJSON(KEYS.opiniao, s, storage);

/** Se o convite cabe agora, pelas partidas contadas e pela última resposta. */
export function shouldOffer(s: Pick<Saved, 'partidas' | 'desdeConvite' | 'ofertas' | 'respondidoEm'>, now: number) {
  if (s.partidas < FIRST_OFFER) return false;
  if (s.ofertas > 0 && s.desdeConvite < OFFER_EVERY) return false;
  return !s.respondidoEm || now - s.respondidoEm >= ANSWER_COOLDOWN_DAYS * DAY;
}

const decided = new Map<string, boolean>();

/**
 * Chamada a cada vez que a janela do fim do jogo se desenha: na primeira vez de cada jogo (`key`), conta o jogo e
 * decide se o convite aparece; nas seguintes, repete a decisão. Mostrar o convite já conta como oferecido, mesmo
 * que o jogador não abra.
 */
export function resultInvite(key: string, now = Date.now(), storage?: Store): boolean {
  const known = decided.get(key);
  if (known !== undefined) return known;
  const s = read(storage);
  s.partidas++; s.desdeConvite++;
  const offer = shouldOffer(s, now);
  if (offer) { s.desdeConvite = 0; s.ofertas++; }
  write(s, storage);
  decided.set(key, offer);
  return offer;
}

/** O convite já foi aberto: some da janela do fim do jogo nos próximos desenhos. */
export function consumeInvites() { for (const [key, offer] of decided) if (offer) decided.set(key, false); }

/** Esquece as decisões já tomadas (só para os testes). */
export const forgetInvites = () => decided.clear();

/**
 * As cartas do pacote: as que combinam com a partida que acabou (bots, Commander com 3 ou mais) vêm primeiro; depois,
 * as que o jogador respondeu há mais tempo (ou nunca), com um pouco de sorte para não vir sempre o mesmo pacote. A
 * carta da mesa no celular só vem em aparelho de toque.
 */
export function pickAspects(ctx: PackContext, now = Date.now(), storage?: Store, random = Math.random): Aspect[] {
  const answered = read(storage).aspectos;
  const fits = (a: Aspect) => a.contexto === 'bots' ? !!ctx.bots : a.contexto === 'commander' ? ctx.format === 'commander' && (ctx.players ?? 0) >= 3 : a.contexto === 'toque' ? ctx.touch : false;
  const score = (a: Aspect) => {
    const days = answered[a.id] ? Math.min(60, (now - answered[a.id]!) / DAY) : 60;
    return days + (ctx.from === 'partida' && fits(a) ? 100 : 0) + random() * 20;
  };
  return ASPECTS.filter(a => a.contexto !== 'toque' || ctx.touch)
    .map(a => ({ a, s: score(a) })).sort((x, y) => y.s - x.s).slice(0, PACK_SIZE).map(x => x.a);
}

export function buildPayload(ctx: PackContext, cartas: CardPick[], nota: string, version: string): OpinionPayload {
  const text = nota.trim().slice(0, NOTE_LIMIT);
  return {
    v: 1, versao: version, origem: ctx.from, toque: ctx.touch, cartas,
    ...(ctx.format ? { formato: ctx.format } : {}), ...(ctx.bots !== undefined ? { bots: ctx.bots } : {}), ...(text ? { nota: text } : {}),
  };
}

/** Guarda que o jogador respondeu, e quando saiu cada carta. */
export function rememberAnswer(cartas: CardPick[], now = Date.now(), storage?: Store) {
  const s = read(storage);
  s.respondidoEm = now;
  for (const c of cartas) s.aspectos[c.aspecto] = now;
  write(s, storage);
}

export const opinionUrl = () => bridgeHttpUrl('/api/opinioes');

export type SendResult = { status: 'sent'; placar: Scoreboard } | { status: 'queued' } | { status: 'rejected'; text: string };

async function post(payload: OpinionPayload, send: typeof fetch): Promise<SendResult> {
  try {
    // text/plain não pede a confirmação prévia do CORS no `npm run dev`, em que o servidor fica em outra porta.
    const response = await send(opinionUrl(), { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain' } });
    if (response.ok) return { status: 'sent', placar: ((await response.json()) as { placar?: Scoreboard }).placar ?? {} };
    if (response.status === 400 || response.status === 413) {
      const body = await response.json().catch(() => ({})) as { error?: string };
      return { status: 'rejected', text: body.error ?? 'O servidor não aceitou a resposta.' };
    }
    return { status: 'queued' };
  } catch { return { status: 'queued' }; }
}

/**
 * Manda a resposta. Sem rede, com o servidor fora ou com limite batido, ela fica guardada no aparelho e vai de novo
 * no próximo pacote ({@link sendPending}). Nunca lança.
 */
export async function sendOpinion(payload: OpinionPayload, send: typeof fetch = fetch, storage?: Store): Promise<SendResult> {
  const result = await post(payload, send);
  if (result.status === 'queued') { const s = read(storage); s.pendente = payload; write(s, storage); }
  return result;
}

/** A resposta guardada que não tinha chegado ao servidor, mandada de novo; some do aparelho se chegou ou foi recusada. */
export async function sendPending(send: typeof fetch = fetch, storage?: Store): Promise<boolean> {
  const pending = read(storage).pendente;
  if (!pending) return false;
  const result = await post(pending, send);
  if (result.status === 'queued') return false;
  const s = read(storage); delete s.pendente; write(s, storage);
  return result.status === 'sent';
}

/** O placar de uma carta para o jogador: a parte de cada zona (em %, somando 100) ou null com poucos votos. */
export function shares(c: Counts | undefined): (Counts & { total: number }) | null {
  const total = c ? c.campo + c.cemiterio + c.exilio : 0;
  if (!c || total < MIN_VOTES) return null;
  const campo = Math.round(c.campo * 100 / total), cemiterio = Math.round(c.cemiterio * 100 / total);
  return { campo, cemiterio, exilio: Math.max(0, 100 - campo - cemiterio), total };
}

/** Quanto gostou entre quem usou (Campo sobre Campo + Cemitério), em %; null se ninguém usou. */
export function approval(c: Counts | undefined): number | null {
  const used = c ? c.campo + c.cemiterio : 0;
  return used ? Math.round(c!.campo * 100 / used) : null;
}
