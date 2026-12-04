import '../../src/style.css';
import { openOpinionPack } from '../../src/ui/opinionPack';
import { opinionUrl, type PackContext, type Scoreboard, type Zone } from '../../src/opinion';
import { KEYS } from '../../src/storage';

/*
 * O Pacote de opinião sem o servidor: a rota /api/opinioes é respondida aqui mesmo, com um placar inventado somado à
 * resposta. Pelo console, window.fixture muda a cena: open(ctx?) abre o pacote, tear() rasga, pick('campo' |
 * 'cemiterio' | 'exilio') manda a carta da vez, to('sort' | 'note' | 'done') vai direto a um passo (com as cartas
 * espalhadas pelas três zonas), offline(true) derruba o servidor e reset() esquece o que foi respondido. O pacote vem
 * sempre igual (sorte fixa). Com ?passo=sort|note|done a página já abre nele.
 */
const BASE: Scoreboard = {
  bots: { campo: 41, cemiterio: 19, exilio: 6 }, commander: { campo: 37, cemiterio: 8, exilio: 21 }, ritmo: { campo: 22, cemiterio: 31, exilio: 4 },
  visual: { campo: 58, cemiterio: 5, exilio: 2 }, salas: { campo: 18, cemiterio: 6, exilio: 30 }, construtor: { campo: 12, cemiterio: 9, exilio: 25 },
  regras: { campo: 44, cemiterio: 12, exilio: 3 }, fluidez: { campo: 35, cemiterio: 17, exilio: 1 }, saguao: { campo: 2, cemiterio: 1, exilio: 0 },
};
let down = false;
const realFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input instanceof Request ? input.url : input);
  if (!url.startsWith(opinionUrl())) return realFetch(input, init);
  if (down) throw new TypeError('offline');
  await new Promise(r => setTimeout(r, 350));
  const body = JSON.parse(String(init?.body ?? '{}')) as { cartas: { aspecto: string; zona: Zone }[] };
  const placar: Scoreboard = {};
  for (const c of body.cartas ?? []) {
    const n = { ...(BASE[c.aspecto] ?? { campo: 0, cemiterio: 0, exilio: 0 }) };
    n[c.zona]++;
    placar[c.aspecto] = n;
  }
  return new Response(JSON.stringify({ placar }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

document.body.style.cssText = 'min-height:100dvh;margin:0;background:#060912 url(/saguao/mesa-taverna.webp) center/cover';
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const SPREAD: Zone[] = ['campo', 'cemiterio', 'campo', 'exilio', 'campo'];
const CTX: PackContext = { from: 'partida', format: 'commander', bots: true, players: 4, touch: false };

const fixture = {
  open(ctx: Partial<PackContext> = {}) {
    const random = Math.random;
    Math.random = () => 0.5;
    try { return openOpinionPack({ ...CTX, ...ctx }); } finally { Math.random = random; }
  },
  async tear() { $('.op-booster')?.click(); await wait(700); },
  async pick(zone: Zone) { $(`.op-zone[data-zone="${zone}"]`)?.click(); await wait(600); },
  async to(step: 'sort' | 'note' | 'done', picks = step === 'sort' ? 2 : 5) {
    if (!$('.op-overlay')) fixture.open();
    if ($('.op-overlay')?.dataset.step === 'sealed') await fixture.tear();
    for (let i = 0; i < picks; i++) await fixture.pick(SPREAD[i]!);
    if (step === 'sort') return;
    const note = $<HTMLTextAreaElement>('#opNote');
    if (note) note.value = 'Com quatro jogadores, fica difícil ver quem está atacando quem.';
    if (step === 'done') { $('[data-op="send"]')?.click(); await wait(900); }
  },
  offline(on = true) { down = on; },
  reset() { localStorage.removeItem(KEYS.opiniao); },
};
(window as unknown as { fixture: typeof fixture }).fixture = fixture;

fixture.reset();
const step = new URLSearchParams(location.search).get('passo');
if (step === 'sort' || step === 'note' || step === 'done') void fixture.to(step);
else fixture.open();
