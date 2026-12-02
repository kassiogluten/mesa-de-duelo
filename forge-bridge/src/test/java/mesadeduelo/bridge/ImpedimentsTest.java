package mesadeduelo.bridge;

import static org.junit.Assert.*;
import java.util.List;
import com.google.gson.JsonObject;
import forge.game.Game;
import forge.game.card.Card;
import forge.game.card.CounterEnumType;
import forge.game.player.Player;
import forge.game.zone.ZoneType;
import org.junit.BeforeClass;
import org.junit.Test;

public class ImpedimentsTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    private static List<JsonObject> blocked(VisibleEvents events) {
        return events.json(0).asList().stream().map(e -> e.getAsJsonObject()).filter(e -> "blocked".equals(e.get("type").getAsString())).toList();
    }
    private static void cast(Game game, Player p, Card card, Object target) {
        var sa = card.getSpells().stream().filter(s -> s.isSpell()).findFirst().orElseThrow();
        sa.setActivatingPlayer(p);
        if (target instanceof Card c) sa.getTargets().add(c);
        if (target instanceof Player t) sa.getTargets().add(t);
        game.getStack().add(sa); game.getStack().resolveStack();
    }
    private static void library(Game game, Player p, int n) { for (int i = 0; i < n; i++) ExilePermissionsTest.add(game, "Forest", p, ZoneType.Library); }

    @Test public void solemnityBlocksTheCounterAndNamesItself() {
        Game game = ExilePermissionsTest.game(); Player a = game.getPlayers().get(0), b = game.getPlayers().get(1);
        Card solemnity = ExilePermissionsTest.add(game, "Solemnity", b, ZoneType.Battlefield);
        Card bears = ExilePermissionsTest.add(game, "Grizzly Bears", a, ZoneType.Battlefield);
        VisibleEvents events = new VisibleEvents(() -> {}, () -> 1); events.attach(game);
        cast(game, a, ExilePermissionsTest.add(game, "Battlegrowth", a, ZoneType.Hand), bears);
        assertEquals(0, bears.getCounters(CounterEnumType.P1P1));
        List<JsonObject> all = blocked(events);
        assertEquals(1, all.size());
        JsonObject e = all.get(0);
        assertEquals("counters", e.get("blocked").getAsString());
        assertEquals("P1P1", e.get("counter").getAsString());
        assertEquals(solemnity.getId(), e.get("sourceId").getAsInt());
        assertEquals(a.getId(), e.get("actor").getAsInt());
        assertEquals(bears.getId(), e.getAsJsonObject("targets").getAsJsonArray("cards").get(0).getAsInt());
        assertEquals("Grizzly Bears", e.getAsJsonArray("affected").get(0).getAsString());
        assertTrue(e.has("stackId"));
    }

    @Test public void askingWhetherACounterFitsIsNotABlock() {
        Game game = ExilePermissionsTest.game(); Player a = game.getPlayers().get(0), b = game.getPlayers().get(1);
        ExilePermissionsTest.add(game, "Solemnity", b, ZoneType.Battlefield);
        Card bears = ExilePermissionsTest.add(game, "Grizzly Bears", a, ZoneType.Battlefield);
        VisibleEvents events = new VisibleEvents(() -> {}, () -> 1); events.attach(game);
        assertFalse(bears.canReceiveCounters(CounterEnumType.P1P1));
        assertTrue(blocked(events).isEmpty());
    }

    @Test public void torporOrbBlocksTheEnteringTrigger() {
        Game game = ExilePermissionsTest.game(); Player a = game.getPlayers().get(0), b = game.getPlayers().get(1);
        game.setAge(forge.game.GameStage.Play); // gatilhos só rodam numa partida começada
        Card orb = ExilePermissionsTest.add(game, "Torpor Orb", b, ZoneType.Battlefield);
        library(game, a, 3);
        VisibleEvents events = new VisibleEvents(() -> {}, () -> 1); events.attach(game);
        game.getAction().checkStaticAbilities();
        Card mulldrifter = game.getAction().moveToPlay(ExilePermissionsTest.add(game, "Mulldrifter", a, ZoneType.Hand), null, null);
        game.getTriggerHandler().runWaitingTriggers();
        game.getStack().addAllTriggeredAbilitiesToStack();
        assertTrue(game.getStack().isEmpty());
        assertTrue(mulldrifter.isInPlay());
        JsonObject e = blocked(events).stream().filter(x -> "trigger".equals(x.get("blocked").getAsString())).findFirst().orElseThrow();
        assertEquals(orb.getId(), e.get("sourceId").getAsInt());
        assertEquals("Mulldrifter", e.getAsJsonArray("affected").get(0).getAsString());
        assertEquals(a.getId(), e.get("actor").getAsInt());
    }

    @Test public void erebosBlocksTheLifeGain() {
        Game game = ExilePermissionsTest.game(); Player a = game.getPlayers().get(0), b = game.getPlayers().get(1);
        Card erebos = ExilePermissionsTest.add(game, "Erebos, God of the Dead", b, ZoneType.Battlefield);
        int life = a.getLife();
        VisibleEvents events = new VisibleEvents(() -> {}, () -> 1); events.attach(game);
        cast(game, a, ExilePermissionsTest.add(game, "Heal the Scars", a, ZoneType.Hand), ExilePermissionsTest.add(game, "Grizzly Bears", a, ZoneType.Battlefield));
        assertEquals(life, a.getLife());
        JsonObject e = blocked(events).stream().filter(x -> "life".equals(x.get("blocked").getAsString())).findFirst().orElseThrow();
        assertEquals(erebos.getId(), e.get("sourceId").getAsInt());
        assertEquals(a.getId(), e.getAsJsonObject("targets").getAsJsonArray("players").get(0).getAsInt());
    }

    @Test public void spiritOfTheLabyrinthBlocksTheSecondDraw() {
        Game game = ExilePermissionsTest.game(); Player a = game.getPlayers().get(0), b = game.getPlayers().get(1);
        Card spirit = ExilePermissionsTest.add(game, "Spirit of the Labyrinth", b, ZoneType.Battlefield);
        game.setAge(forge.game.GameStage.Play);
        library(game, a, 4);
        a.drawCards(1);
        VisibleEvents events = new VisibleEvents(() -> {}, () -> 1); events.attach(game);
        cast(game, a, ExilePermissionsTest.add(game, "Divination", a, ZoneType.Hand), null);
        List<JsonObject> draws = blocked(events).stream().filter(x -> "draw".equals(x.get("blocked").getAsString())).toList();
        assertEquals(1, draws.size());
        assertEquals(spirit.getId(), draws.get(0).get("sourceId").getAsInt());
    }

    @Test public void strangleholdBlocksTheSearch() {
        Game game = ExilePermissionsTest.game(); Player a = game.getPlayers().get(0), b = game.getPlayers().get(1);
        Card hold = ExilePermissionsTest.add(game, "Stranglehold", b, ZoneType.Battlefield);
        library(game, a, 3);
        VisibleEvents events = new VisibleEvents(() -> {}, () -> 1); events.attach(game);
        cast(game, a, ExilePermissionsTest.add(game, "Rampant Growth", a, ZoneType.Hand), null);
        JsonObject e = blocked(events).stream().filter(x -> "search".equals(x.get("blocked").getAsString())).findFirst().orElseThrow();
        assertEquals(hold.getId(), e.get("sourceId").getAsInt());
        assertEquals(a.getId(), e.get("actor").getAsInt());
    }
}
