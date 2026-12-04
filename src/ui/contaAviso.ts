import { KEYS, load, save } from '../storage';
import { contaSessao, contasLigadas } from '../conta/session';
import { desenharBotao } from '../conta/google';
import { openLevels } from './levelsDialog';
import './contaMenu.css';

/**
 * Faixa em Meus decks para quem tem decks e ainda não entrou (o nível Bronze): os decks ficam só neste navegador, e
 * entrar faz virar Prata. O × esconde a faixa neste aparelho; entrar também a tira (a tela se redesenha quando a conta muda).
 */
const DISMISSED = KEYS.contaAvisoFechado;
const dismissed = () => load(DISMISSED) === '1';

export function avisoContaHTML(hasDecks: boolean): string {
  if (!hasDecks || !contasLigadas() || contaSessao() || dismissed()) return '';
  return faixaContaHTML();
}

/** A faixa em si, sem as condições (a página de teste do menu da conta a mostra direto). */
export function faixaContaHTML(): string {
  return `<aside class="conta-faixa" aria-label="Guardar os decks na conta">`
    + `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/></svg>`
    + `<p><strong>Você joga como <button type="button" class="nivel-bronze" data-niveis title="Ver os níveis da conta">Bronze</button>: seus decks ficam só neste navegador.</strong> Entre com Google e vire <span class="nivel-prata">Prata</span>: decks em qualquer aparelho, chat e torneios.</p>`
    + `<div class="conta-faixa-google" data-conta-faixa-google></div>`
    + `<button type="button" class="conta-faixa-fechar" data-conta-faixa-fechar aria-label="Esconder este aviso">×</button></aside>`;
}

/** Depois de pôr o HTML na página: desenha o botão do Google e liga o ×. */
export function montarAvisoConta(root: ParentNode) {
  const faixa = root.querySelector<HTMLElement>('.conta-faixa');
  if (!faixa) return;
  void desenharBotao(faixa.querySelector<HTMLElement>('[data-conta-faixa-google]')!, false);
  faixa.querySelector('[data-niveis]')?.addEventListener('click', () => openLevels());
  faixa.querySelector('[data-conta-faixa-fechar]')!.addEventListener('click', () => {
    save(DISMISSED, '1'); // sem armazenamento, some só agora
    faixa.remove();
  });
}
