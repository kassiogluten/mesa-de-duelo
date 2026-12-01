// Conta no servidor quantos visitantes chegam (e de onde vêm) e quantos começam a jogar (item 109): só o nome do evento, uma vez por aba.
import { bridgeHttpUrl } from './forge/client';
import { KEYS } from './storage';

/**
 * Os passos de quem chega até a primeira partida: Jogar na /sobre, deck escolhido e partida começada (contra o
 * computador ou numa sala). Vai só o nome do evento, sem nada do jogador e sem cookie; o servidor soma por semana
 * (Funnel.java) e a área de admin mostra. Cada evento conta no máximo uma vez por aba (sessionStorage), para os
 * números falarem de visitas, não de cliques.
 */
export type FunnelEvent = 'jogar' | 'deck' | 'partida-ia' | 'partida-sala' | `visita-${VisitSource}`;

/** De onde a visita veio, só a categoria: o endereço de origem e o link não vão para o servidor. */
export type VisitSource = 'instagram' | 'tiktok' | 'youtube' | 'busca' | 'whatsapp' | 'outro' | 'direto';
export const VISIT_SOURCES: VisitSource[] = ['instagram', 'tiktok', 'youtube', 'busca', 'whatsapp', 'outro', 'direto'];

export function funnelUrl() { return bridgeHttpUrl('/api/funil'); }

function alreadySent(): FunnelEvent[] {
  try { return JSON.parse(sessionStorage.getItem(KEYS.funil) ?? '[]') as FunnelEvent[]; } catch { return []; }
}

/** Conta o evento, se esta aba ainda não contou. Sai mesmo com a página indo para outro endereço (Jogar na /sobre). */
export function countFunnel(event: FunnelEvent, send: (url: string, body: string) => void = beacon) {
  const sent = alreadySent();
  if (sent.includes(event)) return false;
  try { sessionStorage.setItem(KEYS.funil, JSON.stringify([...sent, event])); } catch { /* sem armazenamento: conta assim mesmo */ }
  try { send(funnelUrl(), JSON.stringify({ evento: event })); } catch { /* sem rede: o número só fica menor */ }
  return true;
}

function beacon(url: string, body: string) {
  // text/plain não pede a confirmação prévia do CORS no `npm run dev`, em que o servidor fica em outra porta.
  if (typeof navigator !== 'undefined' && navigator.sendBeacon?.(url, new Blob([body], { type: 'text/plain' }))) return;
  void fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
}

/**
 * A marca do link (`?origem=` ou `utm_source`): o nome da rede por extenso ou abreviado, como as próprias redes mandam
 * (o Instagram põe `utm_source=ig` no link da bio).
 */
const fromTag = (tag: string): VisitSource =>
  /^(ig|insta)|instagram/.test(tag) ? 'instagram' : /^(tt|tk)$|tiktok/.test(tag) ? 'tiktok' : /^yt|youtu|shorts/.test(tag) ? 'youtube'
    : /whats|wpp|zap|^wa$/.test(tag) ? 'whatsapp' : /google|busca|bing/.test(tag) ? 'busca' : 'outro';
const SITES: [RegExp, VisitSource][] = [
  [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)tiktok\.com$/, 'tiktok'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'],
  [/(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|search\.brave\.com)$/, 'busca'],
];
/** Os navegadores de dentro dos apps se apresentam pelo nome (o do TikTok, pelo da empresa ou pelo nome antigo do app). */
const IN_APP: [RegExp, VisitSource][] = [[/\bInstagram\b/, 'instagram'], [/BytedanceWebview|musical_ly|\bTikTok\b|\btrill_/i, 'tiktok']];
/** Marcas de origem que as redes põem no link: saem do endereço depois de contadas. */
const TRACKING = /^(origem|utm_[a-z]+|fbclid|igsh|igshid|ttclid|si)$/;

/**
 * A origem da visita: a marca do link, como a da bio do Instagram ou do TikTok; senão o navegador de dentro do app;
 * senão o site de onde a pessoa veio; sem nada disso, direto (digitou, favorito, app instalado ou um app que não diz
 * de onde veio, como o WhatsApp). `null` quando veio de outra página da própria mesa: não é visita nova.
 */
export function visitSource(url: string, referrer: string, userAgent: string): VisitSource | null {
  const here = new URL(url);
  const tag = (here.searchParams.get('origem') ?? here.searchParams.get('utm_source') ?? '').trim().toLowerCase();
  if (tag) return fromTag(tag);
  const app = IN_APP.find(([re]) => re.test(userAgent));
  if (app) return app[1];
  let host = '';
  try { host = new URL(referrer).hostname.toLowerCase(); } catch { /* sem origem */ }
  if (!host) return 'direto';
  if (host === here.hostname) return null;
  return SITES.find(([re]) => re.test(host))?.[1] ?? 'outro';
}

/**
 * Conta a visita uma vez por aba, pela origem, na primeira página da mesa que a aba abre (a tela inicial ou a /sobre).
 * Tira do endereço as marcas de origem (`?origem=`, `utm_...`, `fbclid`...), para quem copiar o link não levá-las adiante.
 */
export function countVisit(send: (url: string, body: string) => void = beacon) {
  // A origem sai do endereço ainda com as marcas; só depois elas são tiradas.
  const counted = alreadySent().some(e => e.startsWith('visita-'));
  const source = counted ? null : visitSource(location.href, document.referrer, navigator.userAgent);
  const here = new URL(location.href);
  const marks = [...here.searchParams.keys()].filter(key => TRACKING.test(key));
  if (marks.length) {
    for (const key of marks) here.searchParams.delete(key);
    try { history.replaceState(history.state, '', here.pathname + here.search + here.hash); } catch { /* fica com as marcas */ }
  }
  return source ? countFunnel(`visita-${source}`, send) : false;
}
