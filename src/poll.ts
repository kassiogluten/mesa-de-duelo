// A enquete "O que devemos melhorar?": as opções, o voto da conta (guardado no servidor, Poll.java) e o envio.
import { bridgeHttpUrl, FORGE_URL } from './forge/client';
import { contaSessao } from './conta/session';
import { KEYS } from './storage';

export type PollOption = 'desempenho' | 'recurso' | 'bots' | 'decks' | 'formatos' | 'celular' | 'visual' | 'regras' | 'torneios' | 'pc' | 'outro';

/** Na ordem da página; as chaves são as mesmas do Poll.OPTIONS do servidor (tests/poll.test.mjs confere). */
export const POLL_OPTIONS: { id: PollOption; label: string; hint: string }[] = [
  { id: 'desempenho', label: 'Desempenho', hint: 'Mesa mais leve e rápida, sem travar' },
  { id: 'recurso', label: 'Recurso novo', hint: 'Algo que a mesa ainda não faz' },
  { id: 'bots', label: 'Bots mais espertos', hint: 'Jogam melhor e mais rápido' },
  { id: 'decks', label: 'Mais decks prontos', hint: 'Para jogar sem montar' },
  { id: 'formatos', label: 'Mais formatos', hint: 'Modern, Pioneer, Draft…' },
  { id: 'celular', label: 'Jogar no celular', hint: 'Mesa mais confortável na tela pequena' },
  { id: 'visual', label: 'Visual e efeitos', hint: 'Mesa mais bonita e animada' },
  { id: 'regras', label: 'Corrigir regras e cartas', hint: 'Cartas que não funcionam como deveriam' },
  { id: 'torneios', label: 'Torneios e ranking', hint: 'Mais jeitos de competir' },
  { id: 'pc', label: 'Mesa no PC', hint: 'O app para jogar no computador' },
  { id: 'outro', label: 'Outro', hint: 'Escreva o que é' },
];

export const POLL_MAX_TEXT = 500;

export interface PollVote { opcoes: PollOption[]; recurso?: string; outro?: string; quando: string }
/** A cópia do voto neste navegador, da conta que votou (outra conta no mesmo aparelho não a vê). */
interface Cached { conta: string; voto: PollVote | null }

/** O voto da conta conectada que este navegador já conhece; null sem conta, sem voto ou sem ter perguntado ainda. */
export function myVote(): PollVote | null {
  const conta = contaSessao()?.conta.id;
  if (!conta) return null;
  try {
    const c = JSON.parse(localStorage.getItem(KEYS.enquete) ?? 'null') as Cached | null;
    const v = c?.conta === conta ? c.voto : null;
    return v && Array.isArray(v.opcoes) && v.opcoes.length ? v : null;
  } catch { return null; }
}

function remember(voto: PollVote | null) {
  const conta = contaSessao()?.conta.id;
  if (!conta) return;
  try { localStorage.setItem(KEYS.enquete, JSON.stringify({ conta, voto } satisfies Cached)); } catch { /* sem armazenamento: pergunta de novo da próxima vez */ }
}

/** O endereço do servidor que a tela inicial usa (o campo avançado de Outra pessoa), ou o padrão. */
function server() {
  try { return localStorage.getItem(KEYS.forgeUrl)?.trim() || FORGE_URL; } catch { return FORGE_URL; }
}

const auth = (): Record<string, string> => { const s = contaSessao(); return s ? { Authorization: `Bearer ${s.token}` } : {}; };

/** Pergunta ao servidor o voto da conta (vale em qualquer aparelho) e guarda a cópia. Sem conta ou sem rede: o que já se sabia. */
export async function loadMyVote(get: typeof fetch = fetch): Promise<PollVote | null> {
  if (!contaSessao()) return null;
  try {
    const response = await get(bridgeHttpUrl('/api/enquete', server()), { headers: auth(), cache: 'no-store' });
    if (!response.ok) return myVote();
    const voto = (await response.json() as { voto: PollVote | null }).voto;
    remember(voto);
    return myVote();
  } catch { return myVote(); }
}

/** Manda o voto da conta; guarda a cópia quando o servidor aceita. Devolve a mensagem de erro, ou null. */
export async function sendVote(choice: { opcoes: PollOption[]; recurso?: string; outro?: string }, post: typeof fetch = fetch): Promise<string | null> {
  if (!contaSessao()) return 'Entre na sua conta para votar.';
  const recurso = choice.opcoes.includes('recurso') ? choice.recurso?.trim().slice(0, POLL_MAX_TEXT) || undefined : undefined;
  const outro = choice.opcoes.includes('outro') ? choice.outro?.trim().slice(0, POLL_MAX_TEXT) || undefined : undefined;
  const vote: PollVote = { opcoes: choice.opcoes, recurso, outro, quando: new Date().toISOString() };
  try {
    // text/plain: o Authorization já pede a confirmação prévia do CORS, que o servidor responde.
    const response = await post(bridgeHttpUrl('/api/enquete', server()), { method: 'POST', body: JSON.stringify(vote), headers: { 'Content-Type': 'text/plain', ...auth() } });
    if (!response.ok) {
      const body = await response.json().catch(() => null) as { error?: string } | null;
      return body?.error || 'O servidor não aceitou o voto agora. Tente de novo daqui a pouco.';
    }
  } catch { return 'Não deu para falar com o servidor. Confira a internet e tente de novo.'; }
  remember(vote);
  return null;
}
