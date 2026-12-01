// A casca da mesa: todos os elementos fixos (barra do topo, menu, Opções, gavetas, campos, mão, caixa de ação e janelas),
// desenhada uma vez quando a mesa é criada. O conteúdo de cada parte vem depois, a cada desenho da forgeTable.ts.
import { esc } from './cardtext';
import { VERSION } from './changelog';
import { canFullscreen } from './landscape';
import { UNDO_ICON } from './undo';
import { SOUND_PACKS } from './audio';
import { PASS_LEVELS, PASS_LEVEL_ALWAYS, passLevelInfo } from './passLevel';
import { screenWake } from './screenWake';
import { temaOptionsHTML, temasDisponiveis } from './temas';
import { REMOVAL_WINDOW_MODES } from './removalNotice';
import { loopEffectsHTML } from './loopEffects';
import { ICON_BALLOON, ICON_EYE, ICON_FLAG, ICON_FLASK, ICON_HOME, ICON_REFRESH, ICON_REPLAY } from './icons';

// Ícones que só o menu da partida usa.
const ICON_LIST = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/** Histórico da partida, no topo ao lado do relógio: um relógio com a seta voltando. */
const ICON_HISTORY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4.5v4.2h4.2M12 8v4.3l2.8 1.7"/></svg>';
const ICON_WARNING = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 2.5 20h19zM12 10v4.5M12 17.5h.01" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
/** Tela cheia no menu: no celular deitado com vários jogadores, o botão da barra do topo dá lugar a este item (phoneTable.css). */
const ICON_FULLSCREEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="fs-enter" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke-linecap="round"/><path class="fs-exit" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke-linecap="round"/></svg>';
/** O texto de um item do menu, ao lado do ícone; matchMenu.ts troca só o texto. */
const label = (text: string) => `<span class="game-menu-label">${text}</span>`;

/** feedback: há "Enviar sugestão ou erro"; download: "Baixar gravação" (desenvolvimento); buzz: o aparelho vibra. */
export function tableShellHTML(o: { feedback: boolean; download: boolean; buzz: boolean }) {
  return `
  <div class="arena forge">
    <div class="mat" aria-hidden="true"></div>
    <div class="topbar">
      <button class="icon-btn game-menu-trigger" data-ui="menu" aria-label="Menu" aria-expanded="false" aria-controls="fMenu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span class="menu-label">Menu</span></button>
      <button class="icon-btn fs-btn" data-ui="fullscreen" aria-label="Tela cheia" title="Tela cheia"${canFullscreen() ? '' : ' hidden'}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="fs-enter" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path class="fs-exit" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>
      </button>
      <button class="icon-btn undo-btn" id="fUndo" data-ui="undo" hidden>${UNDO_ICON}<span class="undo-label">Desfazer</span></button>
      <button class="icon-btn lab-restart-btn" id="fLabRestart" data-ui="lab-restart" aria-label="Reiniciar cenário" title="Reiniciar o cenário: a partida volta à mesa montada, para os dois lados" hidden>${ICON_REFRESH}<span class="lab-restart-label">Reiniciar cenário</span></button>
      <button class="icon-btn log-btn" data-ui="log" aria-label="Histórico da partida" title="Histórico da partida" aria-expanded="false" aria-controls="fLogDrawer">${ICON_HISTORY}</button>
      <button class="icon-btn chat-btn" id="fChatBtn" data-ui="chat" aria-label="Chat da partida" title="Chat da partida" aria-expanded="false" aria-controls="fChat" hidden>${ICON_BALLOON}<b class="chat-unread" id="fChatUnread" aria-hidden="true" hidden></b></button>
      <div class="turn-info" id="fTurnInfo"></div>
      <ul class="match-bar" id="fMatchBar" aria-label="Partida"></ul>
    </div>
    <div class="skip-bar" id="fSkipBar" aria-live="polite" hidden></div>
    <nav class="menu game-menu" id="fMenu" aria-label="Menu da partida" hidden>
      <div class="game-menu-meta"><span class="format-tag" id="fFormatTag" hidden></span><span class="room-tag" id="fRoomTag" hidden></span><span class="series-score" id="fSeries" hidden></span></div>
      <p class="game-menu-audience" id="fAudience" hidden></p>
      <button class="btn" data-ui="log" aria-expanded="false" aria-controls="fLogDrawer">${ICON_LIST}${label('Registro')}</button>
      <button class="btn" data-ui="errors" aria-expanded="false" aria-controls="fErrorsDrawer">${ICON_WARNING}${label('Erros da partida')}<span class="menu-count" id="fErrorsCount" hidden></span></button>
      <button class="btn" data-ui="feedback" aria-haspopup="dialog"${o.feedback ? '' : ' hidden'}>${ICON_BALLOON}${label('Enviar sugestão ou erro')}</button>
      <button class="btn game-menu-fullscreen" data-ui="menu-fullscreen"${canFullscreen() ? '' : ' hidden'}>${ICON_FULLSCREEN}<span class="game-menu-label"><span class="fs-enter">Tela cheia</span><span class="fs-exit">Sair da tela cheia</span></span></button>
      <button class="btn" data-ui="settings" aria-haspopup="dialog" aria-expanded="false" aria-controls="fSettings">${ICON_GEAR}${label('Opções')}</button>
      <div class="game-menu-divider" aria-hidden="true"></div>
      <button class="btn" data-ui="rematch" id="fMenuRematch">${ICON_REFRESH}${label('Recomeçar partida')}</button>
      <button class="btn" data-ui="watchable" id="fMenuWatchable" hidden>${ICON_EYE}${label('')}</button>
      <button class="btn" data-ui="lab-restart" id="fMenuLabRestart" hidden>${ICON_REFRESH}${label('Reiniciar o cenário')}</button>
      <button class="btn" data-ui="lab-close" id="fMenuLab" hidden>${ICON_FLASK}${label('Fechar a sala e voltar ao Laboratório')}</button>
      <button class="btn menu-danger" data-ui="concede" id="fMenuConcede" aria-haspopup="dialog" hidden>${ICON_FLAG}${label('Conceder')}</button>
      <button class="btn" data-ui="exit" id="fMenuExit" hidden>${ICON_HOME}${label('Sair da partida')}</button>
      <button type="button" class="game-menu-version" data-ui="version" aria-pressed="false" title="Toque para ver as versões das regras e do motor">Mesa de Duelo ${esc(VERSION)}</button>
    </nav>
    <div class="overlay game-options-overlay" id="fSettings" hidden>
      <section class="game-options" role="dialog" aria-modal="true" aria-labelledby="fSettingsTitle">
        <header class="game-options-heading"><h2 id="fSettingsTitle">Opções</h2><button class="icon-btn game-options-close" data-ui="settings-close" aria-label="Fechar opções"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>
        <details class="game-option-group" data-options-group="sound">
          <summary><svg class="game-option-group-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><span class="game-option-group-title">Som</span><span class="game-option-group-value" id="fSoundSummary"></span></summary>
          <div class="game-option-row"><span id="fSoundLabel">Efeitos sonoros</span><button class="sound-switch" id="fMute" data-ui="mute" role="switch" aria-checked="false" aria-labelledby="fSoundLabel"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fSoundState" aria-hidden="true">Desligados</span></button></div>
          <div class="game-option-volume"><div class="game-option-row"><label for="fVolume">Volume</label><output id="fVolumeValue" for="fVolume">35%</output></div><input id="fVolume" type="range" min="0" max="100" step="5" value="35" aria-valuetext="35%">
          <div class="game-option-pace"><label for="fSoundPack">Pacote de sons</label><select id="fSoundPack" aria-describedby="fSoundPackHint">${SOUND_PACKS.map(pack => `<option value="${pack.id}">${pack.name}</option>`).join('')}</select><p id="fSoundPackHint">Ao trocar, toca uma amostra do pacote escolhido.</p></div></div>
        </details>
        <details class="game-option-group" data-options-group="play">
          <summary><svg class="game-option-group-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><span class="game-option-group-title">Jogo</span><span class="game-option-group-value" id="fPlaySummary"></span></summary>
          <div class="game-option-pace game-option-auto-pass"><label for="fPassLevel">Passar automaticamente</label><select id="fPassLevel" aria-describedby="fPassLevelHint fPassLevelAlways fPassLevelStatus" disabled>${PASS_LEVELS.map(level => `<option value="${level.id}">${level.name}</option>`).join('')}</select><p id="fPassLevelHint">${passLevelInfo('acoes').hint}</p><p id="fPassLevelAlways">${PASS_LEVEL_ALWAYS} Para trocar durante a partida, toque no botão pequeno ao lado do botão principal.</p><p id="fPassLevelStatus" role="status">Aguardando conexão com o servidor.</p></div>
          <div class="game-option-auto-pass"><div class="game-option-row"><span id="fTurnNoticeLabel">Notificar quando for seu turno</span><button class="sound-switch" id="fTurnNotice" data-ui="turn-notice" role="switch" aria-checked="false" aria-labelledby="fTurnNoticeLabel" aria-describedby="fTurnNoticeHint fTurnNoticeStatus"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fTurnNoticeState" aria-hidden="true">Desligado</span></button></div><p id="fTurnNoticeHint">Com a mesa em outra aba ou minimizada, o título da aba pisca quando o seu turno começa. Ligado, aparece também um aviso do sistema.</p><p id="fTurnNoticeStatus" role="status" hidden></p></div>
          ${screenWake.supported ? `<div class="game-option-auto-pass"><div class="game-option-row"><span id="fAwakeLabel">Manter a tela acesa</span><button class="sound-switch" id="fAwake" data-ui="awake" role="switch" aria-checked="true" aria-labelledby="fAwakeLabel" aria-describedby="fAwakeHint"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fAwakeState" aria-hidden="true">Ligado</span></button></div><p id="fAwakeHint">Durante a partida, a tela do aparelho não apaga sozinha enquanto os outros jogam.</p></div>` : ''}
          ${o.buzz ? `<div class="game-option-auto-pass"><div class="game-option-row"><span id="fBuzzLabel">Vibrar na sua vez</span><button class="sound-switch" id="fBuzz" data-ui="buzz" role="switch" aria-checked="true" aria-labelledby="fBuzzLabel" aria-describedby="fBuzzHint"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fBuzzState" aria-hidden="true">Ligado</span></button></div><p id="fBuzzHint">O celular vibra quando o seu turno começa, quando você precisa bloquear e quando chega uma decisão sua no turno de outro jogador.</p></div>` : ''}
          <div class="game-option-auto-pass game-option-auto-triggers" id="fAutoTriggers" hidden><span id="fAutoTriggersLabel">Gatilhos com resposta guardada</span><p>Respondidos com Sempre sim ou Sempre não nesta partida: valem para todas as cartas com o mesmo gatilho.</p><ul aria-labelledby="fAutoTriggersLabel" id="fAutoTriggerList"></ul></div>
          <div class="game-option-pace"><label for="fPace">Ritmo das jogadas</label><select id="fPace" aria-describedby="fPaceHint"><option value="normal">Normal</option><option value="fast">Rápido sem resposta</option></select><p id="fPaceHint">Acelere as animações quando não houver uma decisão sua. Suas respostas continuam disponíveis imediatamente.</p></div>
          <div class="game-option-pace"><label for="fRemovalWindow">Janela de remoção</label><select id="fRemovalWindow" aria-describedby="fRemovalWindowHint">${REMOVAL_WINDOW_MODES.map(m => `<option value="${m.id}">${m.name}</option>`).join('')}</select><p id="fRemovalWindowHint">Quando um oponente tira cartas do campo. No Misto, a janela só abre sozinha quando uma remoção em massa leva permanentes suas, ou quando a mesa não chegou a mostrar a sua carta saindo; o resto fica numa faixa no canto, que abre com um toque. As cartas que um oponente revela ficam sempre nessa faixa.</p></div>
        </details>
        <details class="game-option-group" data-options-group="look">
          <summary><svg class="game-option-group-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><span class="game-option-group-title">Aparência</span><span class="game-option-group-value" id="fLookSummary"></span></summary>
          <div class="game-option-pace"><label for="fCardStyle">Estilo das cartas</label><select id="fCardStyle" aria-describedby="fCardStyleHint"><option value="full">Imagem completa</option><option value="art">Arte e texto</option><option value="arena">Arena</option></select><p id="fCardStyleHint">Arte e texto mostra a arte da carta com nome, custo e texto em letras da mesa, mais fáceis de ler em telas pequenas. Arena deixa as permanentes no campo só com a arte e os atributos num rodapé. O texto inteiro continua no inspetor.</p></div>
          <div class="game-option-pace"><label for="fEffects">Efeitos</label><select id="fEffects" aria-describedby="fEffectsHint"><option value="auto">Automático</option><option value="full">Completos</option><option value="light">Leves</option></select><p id="fEffectsHint">Completos mostra faíscas, rastros e ondas de luz nos golpes e nas cartas que chegam ou se quebram. Leves usa efeitos mais simples, para aparelhos mais fracos. Automático começa nos completos e alivia sozinho quando a mesa fica lenta (menos faíscas, depois a mesa parada e sem aproximar a câmera, por fim os leves), voltando quando ela se firma.</p></div>
          <details class="game-option-loops" id="fLoops"><summary><svg class="game-option-group-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg><span class="game-option-loops-title">Animações no campo</span><span class="game-option-loops-value" id="fLoopsSummary"></span></summary><p>As animações que ficam rodando com a mesa parada. Desligada, a animação para e o desenho fica parado na carta. Para ver quanto cada uma pesa no seu aparelho, ligue Mostrar FPS e ping e compare. No Automático, a mesa também para essas animações sozinha quando fica lenta.</p><ul>${loopEffectsHTML()}</ul><button type="button" class="arena-btn secondary" data-loop-effect="all">Ligar todas</button></details>
          <div class="game-option-auto-pass"><div class="game-option-row"><span id="fPerfMeterLabel">Mostrar FPS e ping</span><button class="sound-switch" id="fPerfMeter" data-ui="perf-meter" role="switch" aria-checked="false" aria-labelledby="fPerfMeterLabel" aria-describedby="fPerfMeterHint"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fPerfMeterState" aria-hidden="true">Desligado</span></button></div><p id="fPerfMeterHint">No canto de cima, quantos quadros por segundo a mesa desenha e quanto a conexão com o servidor demora para responder. Verde está bom, âmbar razoável e vermelho ruim.</p></div>
          <div class="game-option-auto-pass"><div class="game-option-row"><span id="fPlaymatLabel">Tapete com a arte do deck</span><button class="sound-switch" id="fPlaymat" data-ui="playmat" role="switch" aria-checked="true" aria-labelledby="fPlaymatLabel" aria-describedby="fPlaymatHint"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fPlaymatState" aria-hidden="true">Ligado</span></button></div><p id="fPlaymatHint">Atrás do campo de cada jogador, a arte de capa do deck dele, escura e desfocada.</p></div>
          <div class="game-option-auto-pass"><div class="game-option-row"><span id="fOwnArtLabel">Cartas da mesa</span><button class="sound-switch" id="fOwnArt" data-ui="own-art" role="switch" aria-checked="true" aria-labelledby="fOwnArtLabel" aria-describedby="fOwnArtHint"><span class="sound-switch-track" aria-hidden="true"><span></span></span><span id="fOwnArtState" aria-hidden="true">Ligado</span></button></div><p id="fOwnArtHint">Terrenos e staples com a arte feita para a mesa. Desligado, voltam à imagem padrão: os terrenos básicos usam a série Nyx, e as staples, a imagem normal da carta. Vale em todas as telas.</p><button type="button" class="arena-btn secondary game-option-gallery" data-ui="own-art-gallery" aria-haspopup="dialog">Ver a série</button></div>
          <div class="game-option-pace"${temasDisponiveis() ? '' : ' hidden'}><label for="fTema">Tema da mesa</label><select id="fTema" aria-describedby="fTemaHint">${temaOptionsHTML()}</select><p id="fTemaHint">Muda a cor do fundo da mesa. Vale também na tela inicial e acompanha a sua conta.</p></div>
        </details>
        <footer><button type="button" class="game-options-shortcuts" data-ui="shortcuts" aria-haspopup="dialog" aria-keyshortcuts="Shift+?">Atalhos de teclado <kbd>?</kbd></button><button class="arena-btn secondary" data-ui="settings-close">Voltar à partida</button></footer>
      </section>
    </div>
    <aside class="log-drawer errors-drawer" id="fErrorsDrawer" hidden aria-labelledby="fErrorsTitle"><div class="stack-heading"><h2 id="fErrorsTitle">Erros da partida</h2><button class="icon-btn" data-ui="errors" aria-label="Fechar erros da partida">Fechar</button></div>
      <p class="errors-hint">Avisos de erro, ações que o servidor ignorou, quedas de conexão e falhas da mesa. Relate o erro para mandar a partida junto, ou copie o relatório.</p>
      <ul id="fErrors"></ul>
      <div class="errors-actions"><button class="ghost-btn" data-ui="errors-report" aria-haspopup="dialog"${o.feedback ? '' : ' hidden'}>Relatar este erro</button><button class="ghost-btn" data-ui="errors-copy">Copiar relatório</button><button class="ghost-btn" data-ui="errors-download"${o.download ? '' : ' hidden'}>Baixar gravação</button><button class="ghost-btn" data-ui="errors-clear">Limpar</button></div>
      <p class="errors-status" id="fErrorsStatus" role="status" aria-live="polite"></p></aside>
    <aside class="chat-panel" id="fChat" aria-labelledby="fChatTitle" hidden></aside>
    <aside class="log-drawer" id="fLogDrawer" hidden><div class="stack-heading"><h2>Histórico da partida</h2><button class="icon-btn" data-ui="log" aria-label="Fechar histórico">Fechar</button></div><ul id="fLog"></ul></aside>
    <div class="replay-banner" id="fReplay" role="status" hidden>${ICON_REPLAY}<span class="replay-text"></span><button class="btn" data-ui="replay-stop">Parar</button></div>

    <div class="opp-hand" id="fOppHand"></div>
    <div class="avatar-slot opp" id="fOppAvatar"></div>
    <div class="piles opp" id="fOppPiles"></div>

    <section class="field opp" aria-label="Campo do oponente">
      <div class="playmat" id="fOppMat" aria-hidden="true" hidden></div>
      <div class="row lands" id="fOppLands"></div>
      <div class="row creatures" id="fOppCreatures"></div>
    </section>
    <section class="commander-opponents" id="fOpponents" aria-label="Campos dos oponentes" hidden></section>
    <section class="own-command" id="fCommand" aria-label="Sua zona de comando" hidden></section>
    <div class="divider" aria-hidden="true"></div>
    <svg class="combat-arrows" id="fArrows" aria-hidden="true"></svg>
    <section class="field me" aria-label="Seu campo">
      <div class="playmat" id="fMeMat" aria-hidden="true" hidden></div>
      <div class="row creatures" id="fMeCreatures"></div>
      <div class="row lands" id="fMeLands"></div>
    </section>

    <div class="avatar-slot me" id="fMeAvatar"></div>
    <div class="piles me" id="fMePiles"></div>
    <div class="hand" id="fHand"></div>
    <button type="button" class="phase-hand" id="fHandAuto" data-ui="hand-auto" aria-pressed="false" aria-label="Mão automática" title="Mão automática: recolhida, sobe ao passar o mouse"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V5.5a1.5 1.5 0 0 1 3 0V11M10 10V4a1.5 1.5 0 0 1 3 0v6M13 10V5a1.5 1.5 0 0 1 3 0v6M16 11V8a1.5 1.5 0 0 1 3 0v6.5A6.5 6.5 0 0 1 12.5 21h-.7a6.5 6.5 0 0 1-5.1-2.5L3.6 14.6a1.6 1.6 0 0 1 2.4-2.1L7 13.6"/></svg><b class="phase-hand-count" hidden></b></button>
    <div class="hand-mode" id="fHandMode">
      <button type="button" class="hand-toggle" id="fHandToggle" data-ui="hand-toggle" aria-label="Esconder a mão" title="Esconder a mão"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    </div>
    <section class="exile-shelf" id="fExileShelf" aria-label="Cartas que dá para jogar do grimório, do cemitério e do exílio" hidden></section>
    <section class="focus-view" id="fFocus" role="dialog" aria-modal="true" aria-labelledby="fFocusTitle" hidden></section>

    <aside class="stack-panel" id="fStack" aria-label="Mágicas e habilidades na pilha" hidden></aside>
    <svg class="target-arrows" id="fTargets" aria-hidden="true"></svg>
    <nav class="phase-rail phase-trail" id="fPhases" aria-label="Fases do turno"></nav>
    <div class="stop-menu" id="fStopMenu" role="dialog" aria-labelledby="fStopMenuTitle" hidden></div>
    <div class="stop-menu pass-menu" id="fPassMenu" role="dialog" aria-labelledby="fPassMenuTitle" hidden></div>
    <div class="action" id="fAction"></div><div class="sr-only" id="fAnnouncement" aria-live="polite" aria-atomic="true"></div>
    <div class="await-callout" id="fAwait" hidden><span class="await-eyebrow" aria-hidden="true">Sua decisão</span><strong class="await-text"></strong></div>
    <div class="banner" id="fBanner" hidden></div><div class="sr-only" id="fTurnAnnouncement" aria-live="polite" aria-atomic="true"></div>
    <div class="toasts" id="fToasts" aria-live="polite"></div>
    <div class="overlay" id="fQuestion" hidden></div>
    <div class="overlay" id="fOverlay" hidden></div>
    <div class="overlay" id="fZone" hidden></div>
    <div class="overlay stack-gallery-overlay" id="fStackGallery" hidden></div>
    <div class="removal-strip-slot" id="fRemovalStrip" hidden></div>
    <div class="overlay" id="fRemoval" hidden></div>
    <div class="overlay" id="fReveal" hidden></div>
    <div class="overlay vote-overlay" id="fVote" hidden></div>
  </div>`;
}
