/*
 * SPDX-License-Identifier: GPL-3.0-or-later
 * Compatibility override of Card-Forge StaticAbilityCantPutCounter, revision
 * a2643644cd1a4bf06d06813d82e89533fbebd7ec (Forge Team).
 * Upstream: https://github.com/Card-Forge/forge/blob/a2643644cd1a4bf06d06813d82e89533fbebd7ec/forge-game/src/main/java/forge/game/staticability/StaticAbilityCantPutCounter.java
 * Same rules; tells mesadeduelo.bridge.Impediments which card blocked the action.
 * The bridge classes/jar MUST precede Forge dependencies on the runtime classpath.
 */
package forge.game.staticability;

import forge.game.Game;
import forge.game.ability.AbilityKey;
import forge.game.card.Card;
import forge.game.card.CardZoneTable;
import forge.game.card.CounterType;
import forge.game.player.Player;
import forge.game.zone.ZoneType;

import java.util.Map;

public class StaticAbilityCantPutCounter {

    public static boolean anyCantPutCounter(final Card card, final CounterType type, final Map<AbilityKey, Object> params) {
        final Game game = card.getGame();
        for (final Card ca : game.getCardsIn(ZoneType.STATIC_ABILITIES_SOURCE_ZONES)) {
            for (final StaticAbility stAb : ca.getStaticAbilities()) {
                if (!stAb.checkConditions(StaticAbilityMode.CantPutCounter)) {
                    continue;
                }
                if (stAb.getHostCard().isInPlay() && params != null && params.get(AbilityKey.InternalTriggerTable) instanceof CardZoneTable czt
                        && !czt.getLastStateBattlefield().contains(stAb.getHostCard())) {
                    continue;
                }
                if (applyCantPutCounter(stAb, card, type)) {
                    mesadeduelo.bridge.Impediments.counter(game, stAb, card, type.toString());
                    return true;
                }
            }
        }
        return false;
    }

    public static boolean anyCantPutCounter(final Player player, final CounterType type) {
        final Game game = player.getGame();
        for (final Card ca : game.getCardsIn(ZoneType.STATIC_ABILITIES_SOURCE_ZONES)) {
            for (final StaticAbility stAb : ca.getStaticAbilities()) {
                if (!stAb.checkConditions(StaticAbilityMode.CantPutCounter)) {
                    continue;
                }
                if (applyCantPutCounter(stAb, player, type)) {
                    mesadeduelo.bridge.Impediments.counter(game, stAb, player, type.toString());
                    return true;
                }
            }
        }
        return false;
    }

    public static boolean applyCantPutCounter(final StaticAbility stAb, final Card card, final CounterType type) {
        if (stAb.hasParam("CounterType")) {
            CounterType t = CounterType.getType(stAb.getParam("CounterType"));
            if (t != null && !type.equals(t)) {
                return false;
            }
        }

        // for the other part
        if (!stAb.matchesValidParam("ValidCard", card)) {
            return false;
        } else if (stAb.hasParam("ValidPlayer")) {
            // for the other part
            return false;
        }
        return true;
    }

    public static boolean applyCantPutCounter(final StaticAbility stAb, final Player player, final CounterType type) {
        if (stAb.hasParam("CounterType")) {
            CounterType t = CounterType.getType(stAb.getParam("CounterType"));
            if (t != null && !type.equals(t)) {
                return false;
            }
        }

        // for the other part
        if (!stAb.matchesValidParam("ValidPlayer", player)) {
            return false;
        } else if (stAb.hasParam("ValidCard")) {
            // for the other part
            return false;
        }
        return true;
    }
}
