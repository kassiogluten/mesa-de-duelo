// HTML do painel de avisos: a faixa do estado do servidor, a barra dos melhores horários, as publicações e o bloco da tela inicial.
import type { BoardData, BoardHours, BoardPost, BoardStatus, BotWeight, PostKind, StatusLevel } from './noticeBoard';
import { esc } from './cardtext';
import { ICON_PIN } from './icons';
import { clockTime, countdown, noticeAlive, noticeText } from './serverNotice';

/** Os textos de cada nível: o nome, a frase da faixa e a explicação do painel. */
export const LEVEL_TEXT: Record<StatusLevel, { name: string; line: string; long: string }> = {
  tranquilo: {
    name: 'Tranquilo',
    line: 'servidor folgado, boa hora para jogar.',
    long: 'O servidor está folgado: as partidas devem andar no ritmo normal.',
  },
  movimentado: {
    name: 'Movimentado',
    line: 'muita gente jogando; as partidas podem ficar um pouco mais lentas.',
    long: 'Tem muita gente jogando agora. As partidas continuam, mas o computador pode demorar um pouco mais para jogar.',
  },
  cheio: {
    name: 'Cheio',
    line: 'o servidor está no limite e as partidas podem ficar lentas. Estamos trabalhando nisso.',
    long: 'O servidor está no limite: as partidas podem ficar lentas, principalmente contra o computador. Já estamos trabalhando para ele aguentar mais gente; enquanto isso, os horários mais tranquilos estão logo abaixo.',
  },
};

/** Quando o computador pensa menos para aliviar o servidor: a frase da faixa e a do painel. Pesado (o normal) não diz nada. */
export const BOTS_TEXT: Record<Exclude<BotWeight, 'pesado'>, { line: string; long: string }> = {
  medio: {
    line: 'O computador está um pouco mais rápido e mais fraco.',
    long: 'Servidor movimentado: o computador pensa um pouco mais rápido, e fica um pouco mais fraco, até o movimento baixar.',
  },
  leve: {
    line: 'O computador está mais rápido e um pouco mais fraco.',
    long: 'Servidor cheio: o computador pensa mais rápido, e fica um pouco mais fraco, até o movimento baixar.',
  },
};

const botsText = (status: BoardStatus) => status.bots && status.bots !== 'pesado' ? BOTS_TEXT[status.bots] : null;

export const KIND_LABEL: Record<PostKind, string> = { aviso: 'Aviso', comunicado: 'Comunicado', noticia: 'Notícia', informacao: 'Informação' };

/** A linha da faixa da tela inicial: bolinha, nível, frase e "Saiba mais" (que abre o painel). */
export function stripHTML(status: BoardStatus) {
  const t = LEVEL_TEXT[status.level], bots = botsText(status);
  return `<span class="status-dot" aria-hidden="true"></span><span class="status-text"><b>${t.name}<span class="status-colon">:</span></b> <span class="status-line">${esc(t.line)}${bots ? ` <span class="status-bots">${esc(bots.line)}</span>` : ''}</span></span>`
    + `<button type="button" class="status-more" data-avisos-open>Saiba mais</button>`;
}

/** Texto de uma publicação: sem HTML, com as quebras de linha e os endereços https:// virando links. */
export function postTextHTML(text: string) {
  return text.split(/\n{2,}/).map(p => `<p>${esc(p.trim())
    .replace(/https:\/\/[^\s<>"']+[^\s<>"'.,;:!?)]/g, url => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url.replace(/^https:\/\//, '')}</a>`)
    .replace(/\n/g, '<br>')}</p>`).join('');
}

/** "3 de dez." no horário do aparelho. */
export function postDate(at: number) {
  return new Date(at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
}

export function postHTML(post: BoardPost, unread: boolean) {
  return `<article class="aviso-post${post.pinned ? ' pinned' : ''}${unread ? ' unread' : ''}" data-kind="${post.kind}">
    <p class="aviso-meta"><span class="aviso-kind">${KIND_LABEL[post.kind]}</span>${post.pinned ? `<span class="aviso-pin" title="Fixado">${ICON_PIN}<span class="sr-only">Fixado</span></span>` : ''}<time datetime="${new Date(post.startsAt).toISOString()}">${postDate(post.startsAt)}</time></p>
    <h3>${esc(post.title)}</h3>${postTextHTML(post.text)}
  </article>`;
}

/** "das 22h às 12h" vira "Mais tranquilo das 22h às 12h". */
export function quietSentence(hours: BoardHours) {
  if (!hours.quiet) return 'O movimento está parecido o dia todo.';
  return hours.quiet === 'o dia todo' ? 'Tranquilo o dia todo.' : `Mais tranquilo ${hours.quiet}.`;
}

/** As 24 horas coloridas pelo movimento (horário de Brasília), com a hora de agora marcada. */
export function hoursBarHTML(hours: BoardHours, nowHour: number) {
  const cells = hours.load.map((v, h) => {
    const step = v >= 0.7 ? 3 : v >= 0.35 ? 2 : v >= 0.12 ? 1 : 0;
    return `<span class="hora" data-step="${step}"${h === nowHour ? ' data-now' : ''} title="${h}h: ${Math.round(v * 100)}% do pico"></span>`;
  }).join('');
  return `<div class="horas" role="img" aria-label="Movimento de cada hora na última semana. ${esc(quietSentence(hours))}">${cells}</div>
    <div class="horas-eixo" aria-hidden="true"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div>`;
}

/** A hora de agora em Brasília, a mesma dos horários que o servidor calcula. */
export function brasiliaHour(now: number) {
  return Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(now)) % 24;
}

/** O conteúdo do painel: o aviso do servidor (manutenção), o estado agora, os melhores horários e as publicações em vigor. */
export function panelHTML(data: BoardData, read: readonly string[], now: number) {
  const parts: string[] = [];
  if (data.notice && noticeAlive(data.notice, now)) {
    const at = data.notice.at;
    parts.push(`<section class="avisos-servidor"><article class="aviso-post" data-kind="aviso">
      <p class="aviso-meta"><span class="aviso-kind">Aviso do servidor</span>${at ? `<span>${esc(clockTime(at))}, ${esc(countdown(at, now))}</span>` : ''}</p>
      ${postTextHTML(noticeText(data.notice))}</article></section>`);
  }
  if (data.status) {
    const t = LEVEL_TEXT[data.status.level];
    parts.push(`<section class="avisos-status" data-level="${data.status.level}">
      <h3><span class="status-dot" aria-hidden="true"></span>Servidor agora: ${t.name}</h3><p>${esc(t.long)}</p>${botsText(data.status) ? `<p class="avisos-bots">${esc(botsText(data.status)!.long)}</p>` : ''}
    </section>`);
  }
  parts.push(`<section class="avisos-horas"><h3>Melhores horários para jogar</h3>${data.hours
    ? `${hoursBarHTML(data.hours, brasiliaHour(now))}<p>${esc(quietSentence(data.hours))} <small>Horário de Brasília, pela última semana.</small></p>`
    : '<p>Ainda juntando dados: os horários aparecem depois de alguns dias de partidas.</p>'}</section>`);
  parts.push(data.posts.length
    ? `<section class="avisos-posts" aria-label="Avisos">${data.posts.map(p => postHTML(p, !read.includes(p.id))).join('')}</section>`
    : '<p class="avisos-vazio">Nenhum aviso agora.</p>');
  return parts.join('');
}

/** O bloco de Avisos da tela inicial: a publicação mais importante ou, sem nenhuma, o estado e os horários. */
export function shortcutHTML(data: BoardData, read: readonly string[]) {
  const top = data.posts[0];
  if (top) {
    const others = data.posts.slice(1).filter(p => !read.includes(p.id)).length;
    return `<p class="atalho-eyebrow"><span>${KIND_LABEL[top.kind]}</span>${top.pinned ? ICON_PIN : ''}</p>
      <h2 class="atalho-title">${esc(top.title)}</h2><p class="atalho-text">${esc(top.text)}</p>
      <p class="atalho-foot">${others ? `<span class="atalho-more">+${others} ${others === 1 ? 'aviso' : 'avisos'}</span>` : ''}<button type="button" class="atalho-link" data-avisos-open>Ver todos ›</button></p>`;
  }
  if (!data.status) return '';
  const t = LEVEL_TEXT[data.status.level];
  return `<p class="atalho-eyebrow"><span>Avisos</span></p>
    <h2 class="atalho-title" data-level="${data.status.level}"><span class="status-dot" aria-hidden="true"></span>Servidor ${t.name.toLowerCase()}</h2>
    <p class="atalho-text">${esc(data.hours ? quietSentence(data.hours) : 'Nenhum aviso agora.')}</p>
    <p class="atalho-foot"><button type="button" class="atalho-link" data-avisos-open>Ver avisos ›</button></p>`;
}
