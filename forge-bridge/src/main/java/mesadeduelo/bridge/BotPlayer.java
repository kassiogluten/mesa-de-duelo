package mesadeduelo.bridge;

import java.util.List;

import forge.ai.LobbyPlayerAi;
import forge.ai.PlayerControllerAi;
import forge.game.Game;
import forge.game.combat.Combat;
import forge.game.player.Player;
import forge.game.player.PlayerController;
import forge.game.spellability.SpellAbility;
import forge.player.GamePlayerUtil;

/**
 * O computador das partidas da mesa: o jogador de IA do Forge, igual em tudo, mas que pede a vez de pensar
 * ({@link BotThinking}) nas três decisões que gastam CPU: a jogada com prioridade, o ataque e o bloqueio.
 */
final class BotPlayer extends LobbyPlayerAi {
    private BotPlayer(String name) { super(name, null); }

    /** O jogador de IA com o perfil do estilo, montado como o Forge monta ({@code GamePlayerUtil}). */
    static BotPlayer of(String name, String profile) {
        LobbyPlayerAi base = (LobbyPlayerAi) GamePlayerUtil.createAiPlayer(name, profile);
        BotPlayer bot = new BotPlayer(name);
        bot.setAiProfile(base.getAiProfile());
        bot.setAvatarIndex(base.getAvatarIndex());
        bot.setSleeveIndex(base.getSleeveIndex());
        return bot;
    }

    @Override public Player createIngamePlayer(Game game, int id) {
        Player ai = new Player(getName(), game, id);
        ai.setFirstController(new Controller(game, ai, this));
        return ai;
    }

    @Override public PlayerController createMindSlaveController(Player master, Player slave) {
        return new Controller(slave.getGame(), slave, this);
    }

    /** O controlador de IA do Forge com a vez de pensar em volta das decisões pesadas. */
    static final class Controller extends PlayerControllerAi {
        private final Game game;

        Controller(Game game, Player player, BotPlayer lobby) {
            super(game, player, lobby);
            this.game = game;
            getAi().setUseSimulation(null);
        }

        @Override public List<SpellAbility> chooseSpellAbilityToPlay() {
            return BotThinking.SHARED.think(game, super::chooseSpellAbilityToPlay);
        }

        @Override public void declareAttackers(Player attacker, Combat combat) {
            BotThinking.SHARED.think(game, () -> super.declareAttackers(attacker, combat));
        }

        @Override public void declareBlockers(Player defender, Combat combat) {
            BotThinking.SHARED.think(game, () -> super.declareBlockers(defender, combat));
        }
    }
}
