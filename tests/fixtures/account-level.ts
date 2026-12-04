import '../../src/style.css';
import '../../src/ui/contaMenu.css';
import type { ContaSessao, Nivel } from '../../src/conta/session';
import { nivelLinhaHTML } from '../../src/ui/contaMenu';
import { faixaContaHTML } from '../../src/ui/contaAviso';
import { levelsHTML } from '../../src/ui/levelsDialog';
import '../../src/ui/levelsDialog.css';

/*
 * O nível da conta sem o Google nem o servidor: a foto com o anel e o menu da conta aberto (Prata, Ouro com data e
 * Ouro sem data) e a faixa de Meus decks para quem joga como Bronze. Pelo console:
 * fixture.nivel('ouro', Date.parse('2027-03-31')) troca o nível da foto e do menu; fixture.niveis('bronze') abre a
 * janela dos níveis como quem joga sem conta (ou 'prata', 'ouro').
 */
const cena = document.querySelector<HTMLElement>('#cena')!;
cena.style.cssText = 'display:flex;flex-wrap:wrap;gap:24px;padding:24px;align-items:flex-start';

function sessao(nivel: Nivel, nivelAte?: number): ContaSessao {
  return { token: 't', expiresAt: '2099-01-01T00:00:00Z', conta: { id: 'x', apelido: 'Kassio', nivel, nivelAte } };
}

function contaHTML(nivel: 'prata' | 'ouro', ate?: number) {
  const s = sessao(nivel, ate);
  return `<div class="conta" data-nivel="${nivel}" style="width:260px;min-height:300px;justify-content:flex-end;align-items:flex-start">
    <button type="button" class="conta-foto nivel-${nivel}" aria-expanded="true"><span>K</span></button>
    <div class="conta-menu" role="menu" style="top:52px"><p class="conta-nome">Conectado como <strong>Kassio</strong><span class="conta-sync s-ok">Decks e preferências sincronizados</span></p>
    ${nivelLinhaHTML(s)}<a role="menuitem" href="#">Minhas partidas</a><a role="menuitem" href="#">Meus torneios</a><button type="button" role="menuitem">Lixeira</button></div></div>`;
}

function render(only?: { nivel: 'prata' | 'ouro'; ate?: number }) {
  cena.innerHTML = only ? contaHTML(only.nivel, only.ate)
    : contaHTML('prata') + contaHTML('ouro', Date.parse('2027-03-31T23:59:59')) + contaHTML('ouro')
      + `<div class="bronze" style="width:720px">${faixaContaHTML()}</div>`;
}
render();

/** A janela dos níveis como ela abre na mesa, para o nível pedido (o botão do Google não aparece sem o client ID). */
function niveis(nivel: Nivel, ate?: number) {
  document.querySelector('dialog')?.remove();
  const dlg = document.createElement('dialog');
  dlg.className = 'conta-dialogo niveis-dialogo';
  dlg.innerHTML = levelsHTML(nivel === 'bronze' ? null : sessao(nivel, ate));
  document.body.append(dlg);
  dlg.showModal();
}
if (new URLSearchParams(location.search).has('niveis')) niveis((new URLSearchParams(location.search).get('niveis') || 'prata') as Nivel);

(window as unknown as { fixture: unknown }).fixture = {
  niveis,
  nivel: (nivel: 'prata' | 'ouro', ate?: number) => render({ nivel, ate }),
  todos: () => render(),
};
