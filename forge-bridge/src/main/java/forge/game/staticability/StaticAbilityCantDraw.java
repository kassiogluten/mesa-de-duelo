/*
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Compatibility override of Card-Forge StaticAbilityCantDraw, revision
 * a2643644cd1a4bf06d06813d82e89533fbebd7ec (Forge Team).
 * Upstream: https://github.com/Card-Forge/forge/blob/a2643644cd1a4bf06d06813d82e89533fbebd7ec/forge-game/src/main/java/forge/game/staticability/StaticAbilityCantDraw.java
 * Same rules; tells mesadeduelo.bridge.Impediments which card blocked the action.
 * The bridge classes/jar MUST precede Forge dependencies on the runtime classpath.
 */
package forge.game.staticability;

import forge.game.Game;
import forge.game.card.Card;
import forge.game.player.Player;
import forge.game.zone.ZoneType;

public class StaticAbilityCantDraw {

    public static boolean canDrawThisAmount(final Player player, int startAmount) {
        if (startAmount <= 0) {
            return true;
        }
        return startAmount <= canDrawAmount(player, startAmount);
    }
    public static int canDrawAmount(final Player player, int startAmount) {
        int amount = startAmount;
        if (startAmount <= 0)
            return 0;
        final Game game = player.getGame();
        for (final Card ca : game.getCardsIn(ZoneType.STATIC_ABILITIES_SOURCE_ZONES)) {
            for (final StaticAbility stAb : ca.getStaticAbilities()) {
                if (!stAb.checkConditions(StaticAbilityMode.CantDraw)) {
                    continue;
                }
                int before = amount;
                amount = applyCantDrawAmountAbility(stAb, player, amount);
                if (amount < before) {
                    mesadeduelo.bridge.Impediments.draw(game, stAb, player);
                }
            }
        }
        return amount;
    }

    public static int applyCantDrawAmountAbility(final StaticAbility stAb, final Player player, int amount) {
        if (!stAb.matchesValidParam("ValidPlayer", player)) {
            return amount;
        }
        int limit = Integer.parseInt(stAb.getParamOrDefault("DrawLimit", "0"));
        int drawn = player.getNumDrawnThisTurn();
        return Math.min(Math.max(limit - drawn, 0), amount);
    }
}
