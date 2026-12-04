// Rodapé da tela inicial (a Taverna): a marca sob a luz do lampião, as cores de mana, os caminhos da mesa, o contato e o aviso da Wizards.
import './siteFooter.css';
import { pcPlatform } from '../baixar/platform';
import { ICON_INSTAGRAM } from './icons';

/** WhatsApp para contato, no formato do wa.me (país + DDD + número). */
export const WHATSAPP = { label: '(33) 92000-1670', link: 'https://wa.me/5533920001670' };
/** Instagram da mesa, que ensina a jogar com comandantes: a dica da tela inicial e o contato do rodapé. */
export const INSTAGRAM = { handle: '@mesao.online', link: 'https://www.instagram.com/mesao.online/' };

/** Balão de conversa: o WhatsApp do rodapé. */
const ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4A8 8 0 1 1 8 18.8Z"/><path d="M9 9.6c.3 2 2.2 4.1 4.5 4.7l1.1-1.1 1.7.8c-.2 1.2-1.1 1.9-2.3 1.8-3-.3-5.8-3.1-6-6.2 0-1.1.7-2 1.8-2.2l.8 1.7Z"/></svg>';

/** As cinco cores de mana, as mesmas dos símbolos das cartas: não mudam com o tema da mesa. */
const MANA = ['#f7f0d2', '#67a5d7', '#a493a6', '#e87c61', '#79af80'];

const ext = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;

/**
 * Rodapé da tela inicial, que continua a ilustração do Monte sua mesa: a marca, os caminhos da mesa (no Windows e no
 * Linux, também a Mesa no PC, que nos outros aparelhos não serviria para nada), o contato (WhatsApp e Instagram), os
 * créditos de quem faz o jogo funcionar e o aviso da Política de Conteúdo de Fãs da Wizards (texto pedido pela
 * política, traduzido, inteiro também no celular).
 */
export function siteFooterHTML(pc = pcPlatform() !== null) {
  return `<footer class="site-footer">
    <a class="site-brand" href="/" aria-label="Mesa de Duelo — início"><span class="brand-mark" aria-hidden="true"></span><span>Mesa de Duelo</span></a>
    <p class="site-tag">Puxe uma cadeira: a próxima partida começa quando você quiser.</p>
    <span class="site-pips" aria-hidden="true">${MANA.map(c => `<i style="--pip:${c}"></i>`).join('')}</span>
    <nav class="site-links" aria-label="Páginas da mesa"><a href="/salas">Salas</a><a href="/ranking">Ranking</a><a href="/torneios">Torneios</a><a href="/partidas#gravadas">Rever partidas</a><a href="/novidades">Novidades</a>${pc ? '<a href="/baixar" data-mesa-pc>Mesa no PC</a>' : ''}<button type="button" data-footer-tour>Como jogar</button><a href="/sobre">Sobre</a><a href="/privacidade">Privacidade</a></nav>
    <p class="site-contact"><a class="site-social" href="${WHATSAPP.link}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ${WHATSAPP.label} (abre numa aba nova)">${ICON_CHAT}<span>WhatsApp ${WHATSAPP.label}</span></a><a class="site-social" href="${INSTAGRAM.link}" target="_blank" rel="noopener noreferrer" aria-label="Instagram ${INSTAGRAM.handle}, como jogar com comandantes (abre numa aba nova)">${ICON_INSTAGRAM}<span>${INSTAGRAM.handle}</span></a></p>
    <p class="site-legal">Imagens e dados das cartas: ${ext('https://scryfall.com', 'Scryfall')} · Importação de decks: ${ext('https://moxfield.com', 'Moxfield')} e ${ext('https://archidekt.com', 'Archidekt')} · Fontes Inter e Outfit, pelo ${ext('https://fonts.google.com', 'Google Fonts')}. As ilustrações pertencem aos seus artistas.
      Mesa de Duelo é conteúdo de fã não oficial, gratuito, permitido pela ${ext('https://company.wizards.com/pt-br/legal/fancontentpolicy', 'Política de Conteúdo de Fãs')}.
      Não é aprovado nem endossado pela Wizards of the Coast e não tem nenhum vínculo com ela. Partes dos materiais usados são propriedade da Wizards of the Coast.
      Magic: The Gathering e seus logotipos são marcas da Wizards of the Coast LLC. ©Wizards of the Coast LLC.</p>
  </footer>`;
}
