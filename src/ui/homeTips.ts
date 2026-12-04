// Carrossel de dicas da tela inicial: recursos da mesa que o jogador talvez não conheça, em ordem sorteada, girando sozinho e navegável.
import { esc } from './cardtext';
import { shotSrc } from './changelog';
import { INSTAGRAM } from './siteFooter';
import { pcPlatform, type PcPlatform } from '../baixar/platform';
import { ICON_BALLOON, ICON_BRUSH, ICON_CHART, ICON_FLASK, ICON_GAUGE, ICON_INSTAGRAM, ICON_MONITOR, ICON_PODIUM, ICON_REPLAY } from './icons';
import './homeTips.css';

/** O que um botão de dica faz quando não é um link: abrir o relato, o Laboratório ou o deck escolhido numa aba da tela de detalhes. */
export type TipAction = 'feedback' | 'deck-art' | 'deck-analysis' | 'lab';

export interface Tip {
  id: string;
  icon: string;
  eyebrow: string;
  title: string;
  text: string;
  /**
   * A imagem da faixa: print de uma novidade já publicada (`<versão>/<arquivo>.webp`) ou uma feita para a dica, em
   * `public/dicas/` (`/dicas/<arquivo>.webp`); sem ela, a faixa colorida com o ícone.
   */
  img?: string;
  /** Parte do print que aparece na faixa (object-position). */
  imgPos?: string;
  cta: { label: string; href?: string; external?: boolean; action?: TipAction };
  /** Um segundo link, menor, ao lado do principal. */
  extra?: { label: string; href: string };
}

/** As dicas, sem ordem: a de baixar a mesa no PC só aparece no Windows e no Linux. */
export function homeTips(pc: PcPlatform | null = pcPlatform()): Tip[] {
  const tips: Tip[] = [
    { id: 'desempenho', icon: ICON_GAUGE, eyebrow: 'Teste de desempenho', title: 'Seu aparelho aguenta a mesa?',
      text: 'Uma partida simulada dá uma nota de 0 a 100 e mostra onde a mesa precisa ficar mais leve.',
      img: '0.259.0/resultado.webp', imgPos: '0 8%', cta: { label: 'Fazer o teste', href: '/desempenho' } },
    { id: 'instagram', icon: ICON_INSTAGRAM, eyebrow: 'Instagram', title: 'Aprenda a jogar com comandantes',
      text: `Dicas, jogadas e novidades da mesa no ${INSTAGRAM.handle}.`,
      cta: { label: 'Seguir', href: INSTAGRAM.link, external: true } },
    { id: 'relatar', icon: ICON_BALLOON, eyebrow: 'Ajude a melhorar', title: 'Achou um erro? Conte pra gente',
      text: 'Mande um relato ou uma sugestão: a resposta chega em Meus relatos, no menu ⋯.',
      img: '0.167.0/relato-enviado.webp', imgPos: '0 30%', cta: { label: 'Enviar relato', action: 'feedback' } },
    { id: 'arte', icon: ICON_BRUSH, eyebrow: 'Seus decks', title: 'Escolha a arte de cada carta',
      text: 'No deck, toque em Arte numa carta: na partida, todos veem a arte que você escolheu.',
      img: '/dicas/arte-anel-solar.webp', imgPos: '50% 45%', cta: { label: 'Abrir meu deck', action: 'deck-art' } },
    { id: 'analise', icon: ICON_CHART, eyebrow: 'Análise do deck', title: 'Seu deck está equilibrado?',
      text: 'Terrenos, mão inicial, ramp, compra e remoção, com o aviso do que falta.',
      img: '0.248.0/analise.webp', imgPos: '0 12%', cta: { label: 'Ver a análise', action: 'deck-analysis' } },
    { id: 'laboratorio', icon: ICON_FLASK, eyebrow: 'Laboratório', title: 'Teste qualquer jogada',
      text: 'Monte a mesa com as cartas que quiser ou abra um cenário pronto e jogue na hora.',
      img: '0.166.0/cenarios.webp', imgPos: '50% 18%', cta: { label: 'Abrir o Laboratório', action: 'lab' } },
    { id: 'rever', icon: ICON_REPLAY, eyebrow: 'Rever partidas', title: 'Assista de novo às suas partidas',
      text: 'Suas últimas partidas ficam gravadas neste aparelho, para rever lance a lance.',
      img: '0.140.0/rever.webp', imgPos: '50% 100%', cta: { label: 'Ver as gravadas', href: '/partidas#gravadas' } },
    { id: 'ranking', icon: ICON_PODIUM, eyebrow: 'Ranking e torneios', title: 'Suba no ranking da mesa',
      text: 'Suas vitórias com a conta conectada entram no ranking. E há torneios presenciais no sistema suíço.',
      img: '0.264.0/ranking-podio.webp', imgPos: '50% 25%', cta: { label: 'Ver o ranking', href: '/ranking' }, extra: { label: 'Torneios', href: '/torneios' } },
  ];
  if (pc) tips.unshift({ id: 'pc', icon: ICON_MONITOR, eyebrow: 'Mesa no PC', title: 'Jogue no aplicativo para PC',
    text: `As mesmas partidas, conta e decks, com efeitos feitos para o PC. De graça, para ${pc === 'linux' ? 'Linux' : 'Windows'}.`,
    img: pc === 'linux' ? '0.240.0/pagina-linux.webp' : '0.239.0/pagina.webp', imgPos: '0 72%', cta: { label: 'Baixar', href: '/baixar' } });
  return tips;
}

/** Embaralha (Fisher–Yates) sem mexer na lista original: cada visita começa por uma dica diferente. */
export function shuffled<T>(list: readonly T[], random = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function tipHTML(tip: Tip, i: number, total: number) {
  const art = tip.img
    ? `<img class="dica-img" src="${esc(shotSrc(tip.img))}" alt="" loading="lazy" decoding="async"${tip.imgPos ? ` style="object-position:${esc(tip.imgPos)}"` : ''}>`
    : `<span class="dica-img dica-img-icone">${tip.icon}</span>`;
  const { cta } = tip;
  const label = `${esc(cta.label)} ›`;
  const button = cta.href
    ? `<a class="atalho-link dica-cta" href="${esc(cta.href)}"${cta.external ? ` target="_blank" rel="noopener noreferrer" aria-label="${esc(cta.label)} (abre numa aba nova)"` : ''}>${label}</a>`
    : `<button type="button" class="atalho-link dica-cta" data-dica-acao="${cta.action}">${label}</button>`;
  const extra = tip.extra ? `<a class="dica-extra" href="${esc(tip.extra.href)}">${esc(tip.extra.label)}</a>` : '';
  return `<article class="dica" data-dica="${tip.id}" role="group" aria-roledescription="dica" aria-label="${i + 1} de ${total}: ${esc(tip.eyebrow)}">
    <div class="dica-arte">${art}</div>
    <div class="dica-corpo"><p class="atalho-eyebrow">${tip.icon}<span>${esc(tip.eyebrow)}</span></p>
    <h2 class="atalho-title">${esc(tip.title)}</h2>
    <p class="dica-texto">${esc(tip.text)}</p>
    <p class="dica-foot">${extra}${button}</p></div>
  </article>`;
}

/** Tempo de cada dica girando sozinha. */
export const TIP_MS = 8000;

export interface HomeTipsOptions {
  tips?: Tip[];
  onAction(action: TipAction): void;
}

/**
 * O bloco das dicas: troca sozinho a cada `TIP_MS` (menos com movimento reduzido), para enquanto o mouse está em cima,
 * o foco está dentro ou a aba está escondida, e navega pelas setas, pelas bolinhas, pelo teclado e arrastando no celular.
 */
export function mountHomeTips(opts: HomeTipsOptions) {
  const tips = opts.tips ?? shuffled(homeTips());
  const el = document.createElement('section');
  el.className = 'atalho dicas';
  el.setAttribute('aria-roledescription', 'carrossel');
  el.setAttribute('aria-label', 'Recursos da mesa');
  el.innerHTML = `<div class="dicas-trilho" aria-live="off">${tips.map((t, i) => tipHTML(t, i, tips.length)).join('')}</div>
    <div class="dicas-nav">
      <button type="button" class="dicas-seta" data-dica-ir="-1" aria-label="Dica anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg></button>
      <div class="dicas-pontos">${tips.map((t, i) => `<button type="button" class="dicas-ponto" data-dica-ponto="${i}" aria-label="Dica ${i + 1}: ${esc(t.eyebrow)}"></button>`).join('')}</div>
      <button type="button" class="dicas-seta" data-dica-ir="1" aria-label="Próxima dica"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>
    </div>`;
  const trilho = el.querySelector<HTMLElement>('.dicas-trilho')!;
  const slides = [...el.querySelectorAll<HTMLElement>('.dica')];
  const dots = [...el.querySelectorAll<HTMLElement>('.dicas-ponto')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0, timer = 0, hovering = false, focused = false;

  function show(next: number, dir: 1 | -1, byUser: boolean) {
    index = (next + slides.length) % slides.length;
    // Quem navega ouve a dica nova no leitor de tela; a troca sozinha fica calada, para não interromper.
    trilho.setAttribute('aria-live', byUser ? 'polite' : 'off');
    el.style.setProperty('--dica-dir', String(dir));
    slides.forEach((s, i) => {
      const on = i === index;
      s.classList.toggle('atual', on);
      s.setAttribute('aria-hidden', String(!on));
      s.inert = !on;
    });
    dots.forEach((d, i) => d.setAttribute('aria-current', String(i === index)));
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (reduced || hovering || focused || document.hidden || slides.length < 2) return;
    timer = window.setTimeout(() => show(index + 1, 1, false), TIP_MS);
  }
  const go = (delta: number) => show(index + delta, delta < 0 ? -1 : 1, true);

  el.addEventListener('click', e => {
    const target = e.target as Element;
    const step = target.closest<HTMLElement>('[data-dica-ir]')?.dataset.dicaIr;
    if (step) { go(Number(step)); return; }
    const dot = target.closest<HTMLElement>('[data-dica-ponto]')?.dataset.dicaPonto;
    if (dot) { const n = Number(dot); if (n !== index) show(n, n < index ? -1 : 1, true); return; }
    const action = target.closest<HTMLElement>('[data-dica-acao]')?.dataset.dicaAcao as TipAction | undefined;
    if (action) {
      // O relato e os painéis fecham com clique fora: este clique não pode chegar lá.
      e.stopPropagation();
      opts.onAction(action);
    }
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(e.key === 'ArrowLeft' ? -1 : 1);
  });
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovering = true; schedule(); } });
  el.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  el.addEventListener('focusin', () => { focused = true; schedule(); });
  el.addEventListener('focusout', e => { if (!el.contains(e.relatedTarget as Node | null)) { focused = false; schedule(); } });
  document.addEventListener('visibilitychange', schedule);
  // Arrastar para o lado troca a dica; arrastar para cima e para baixo continua rolando a página (touch-action: pan-y).
  let startX = 0, startY = 0, dragging = false;
  trilho.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { dragging = true; startX = e.clientX; startY = e.clientY; } });
  trilho.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  });
  trilho.addEventListener('pointercancel', () => { dragging = false; });
  show(0, 1, false);
  return { el, tips, show: (i: number) => show(i, 1, true), get index() { return index; } };
}
