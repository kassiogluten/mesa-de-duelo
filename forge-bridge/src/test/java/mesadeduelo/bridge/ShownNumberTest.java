package mesadeduelo.bridge;

import static org.junit.Assert.*;
import forge.game.zone.ZoneType;
import org.junit.BeforeClass;
import org.junit.Test;

/** O que a mesa recebe para em 999.999.999, mas o Forge continua com o valor real. */
public class ShownNumberTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    @Test public void capKeepsSmallNumbersAndStopsHugeOnes() {
        assertEquals(196608, ShownNumber.cap(196608));
        assertEquals(-3, ShownNumber.cap(-3));
        assertEquals(ShownNumber.MAX, ShownNumber.cap(Integer.MAX_VALUE));
        assertEquals(-ShownNumber.MAX, ShownNumber.cap(Integer.MIN_VALUE));
    }

    @Test public void hugeLifeAndPowerAreCappedOnlyInTheState() {
        var game = ExilePermissionsTest.game(); var me = game.getPlayers().get(0);
        var card = ExilePermissionsTest.add(game, "Grizzly Bears", me, ZoneType.Battlefield);
        card.addPTBoost(1_610_612_733, 1_610_612_733, game.getNextTimestamp(), 0);
        card.updatePTforView();
        me.setLife(2_000_000_000, null);
        var json = StateJson.card(card.getView(), game);
        assertEquals(ShownNumber.MAX, json.get("power").getAsInt());
        assertEquals(ShownNumber.MAX, json.get("toughness").getAsInt());
        assertEquals(1_610_612_735, card.getNetPower());
        assertEquals(ShownNumber.MAX, StateJson.player(me.getView(), true, game).get("life").getAsInt());
        assertEquals(2_000_000_000, me.getLife());
    }
}
