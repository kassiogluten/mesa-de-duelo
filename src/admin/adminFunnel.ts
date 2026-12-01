// Os blocos "De onde vêm as visitas" e "Começar a jogar" da aba Partidas: visitas por origem e quantos passam por cada passo, por semana (item 109).
import { esc } from '../ui/cardtext';
import { VISIT_SOURCES, type VisitSource } from '../funnel';

/** Uma semana como a ponte devolve em GET /api/admin/funil (veja Funnel.java): a segunda-feira e cada contador. */
export type FunnelWeek = { semana: string; jogar: number; deck: number; 'partida-ia': number; 'partida-sala': number } & Partial<Record<`visita-${VisitSource}`, number>>;

const SOURCE_LABEL: Record<VisitSource, string> = {
  instagram: 'Instagram', tiktok: 'TikTok', busca: 'Busca (Google e outros)', whatsapp: 'WhatsApp', youtube: 'YouTube (e Shorts)', outro: 'Outros sites', direto: 'Direto',
};

const STEPS: ['jogar' | 'deck' | 'partida-ia' | 'partida-sala', string][] = [
  ['jogar', 'Jogar na /sobre'], ['deck', 'Deck escolhido'], ['partida-ia', 'Partida contra o computador'], ['partida-sala', 'Partida em sala'],
];
const weekLabel = (monday: string) => {
  const start = new Date(`${monday}T12:00:00Z`), end = new Date(start.getTime() + 6 * 86_400_000);
  const day = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
  return `${day(start)} a ${day(end)}`;
};

/**
 * De onde vêm as visitas, por semana: a primeira página da mesa que cada aba abriu, pela origem (o `?origem=` do link,
 * o navegador do Instagram ou o site de onde veio), com a parte do Instagram no total.
 */
function sourcesHTML(weeks: FunnelWeek[]) {
  const count = (w: FunnelWeek, s: VisitSource) => w[`visita-${s}`] ?? 0;
  const total = (w: FunnelWeek) => VISIT_SOURCES.reduce((sum, s) => sum + count(w, s), 0);
  const head = `<div class="adm-head"><h2>De onde vêm as visitas</h2><p class="adm-muted">Abas que abriram a mesa, por semana e pela origem: o link marcado (?origem=instagram, ?origem=tiktok, ?origem=shorts ou a marca que a própria rede põe), o navegador de dentro do Instagram ou do TikTok ou o site de onde vieram. Direto é quem digitou, usou um favorito, o app instalado ou um app que não diz a origem (o WhatsApp costuma não dizer).</p></div>`;
  const counted = weeks.filter(w => total(w) > 0);
  if (!counted.length) return `${head}<p class="adm-empty">Nenhuma visita contada ainda.</p>`;
  const share = (w: FunnelWeek) => `${Math.round(100 * count(w, 'instagram') / total(w))}%`;
  return `${head}<div class="adm-card adm-funnel-wrap"><table class="adm-funnel">
    <thead><tr><th>Semana</th><th>Visitas</th>${VISIT_SOURCES.map(s => `<th>${esc(SOURCE_LABEL[s])}</th>`).join('')}<th title="Parte das visitas que veio do Instagram">Instagram no total</th></tr></thead>
    <tbody>${counted.map(w => `<tr><th scope="row">${esc(weekLabel(w.semana))}</th><td>${total(w)}</td>${VISIT_SOURCES.map(s => `<td>${count(w, s)}</td>`).join('')}<td>${share(w)}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

/** As visitas por origem e a tabela dos passos (a semana mais recente em cima), com a parte de quem escolheu deck que chegou a jogar. */
export function funnelHTML(weeks: FunnelWeek[]) {
  return sourcesHTML(weeks) + stepsHTML(weeks);
}

function stepsHTML(weeks: FunnelWeek[]) {
  const head = `<div class="adm-head"><h2>Começar a jogar</h2><p class="adm-muted">Visitas (uma por aba) que passaram por cada passo, por semana. Só números, sem nada do jogador.</p>
    <button class="adm-ghost" data-act="funnel">Atualizar</button></div>`;
  if (!weeks.length) return `${head}<p class="adm-empty">Nenhum visitante contado ainda.</p>`;
  const rate = (w: FunnelWeek) => w.deck ? `${Math.round(100 * (w['partida-ia'] + w['partida-sala']) / w.deck)}%` : '–';
  return `${head}<div class="adm-card adm-funnel-wrap"><table class="adm-funnel">
    <thead><tr><th>Semana</th>${STEPS.map(([, label]) => `<th>${esc(label)}</th>`).join('')}<th title="Partidas começadas para cada deck escolhido">Deck → partida</th></tr></thead>
    <tbody>${weeks.map(w => `<tr><th scope="row">${esc(weekLabel(w.semana))}</th>${STEPS.map(([key]) => `<td>${w[key] ?? 0}</td>`).join('')}<td>${rate(w)}</td></tr>`).join('')}</tbody>
  </table></div>`;
}
