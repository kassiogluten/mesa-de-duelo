// Opinião sobre a partida, no fim do jogo: o voto (Campo, Cemitério ou Exílio) e o comentário opcional, enviados ao servidor (POST /api/opinioes).
import { bridgeHttpUrl } from './forge/client';

/**
 * O voto vai assim que o jogador toca numa zona; o comentário, se ele escrever, vai depois, preso ao voto pelo id que o
 * servidor devolveu. Nada identifica o jogador nem o aparelho (veja Opinions.java). A versão completa, o Pacote de
 * opinião, está guardada na branch pacote-de-opiniao-completo (item 167 do ROADMAP).
 */
export type Zone = 'campo' | 'cemiterio' | 'exilio';
export const ZONE_ORDER: readonly Zone[] = ['campo', 'cemiterio', 'exilio'];
export const ZONES: Record<Zone, { nome: string; sentido: string }> = {
  campo: { nome: 'Campo', sentido: 'Gostei' },
  cemiterio: { nome: 'Cemitério', sentido: 'Não gostei' },
  exilio: { nome: 'Exílio', sentido: 'Mais ou menos' },
};
export const NOTE_LIMIT = 600;

export interface VotePayload {
  v: 1;
  versao: string;
  zona: Zone;
  formato?: string;
  jogadores?: number;
  bots?: boolean;
  resultado?: 'vitoria' | 'derrota' | 'empate';
  toque: boolean;
}

export const opinionUrl = () => bridgeHttpUrl('/api/opinioes');

// text/plain não pede a confirmação prévia do CORS no `npm run dev`, em que o servidor fica em outra porta.
const post = (body: unknown, send: typeof fetch) => send(opinionUrl(), { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'text/plain' } });

/** Manda o voto; devolve o id dele, ou null sem rede, com o servidor fora ou com recusa. Nunca lança. */
export async function sendVote(payload: VotePayload, send: typeof fetch = fetch): Promise<string | null> {
  try {
    const response = await post(payload, send);
    return response.ok ? ((await response.json()) as { id?: string }).id ?? null : null;
  } catch { return null; }
}

/** Junta o comentário ao voto; true se o servidor guardou. Nunca lança. */
export async function sendNote(id: string, nota: string, send: typeof fetch = fetch): Promise<boolean> {
  const text = nota.trim().slice(0, NOTE_LIMIT);
  if (!text) return false;
  try { return (await post({ id, nota: text }, send)).ok; } catch { return false; }
}
