package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import com.google.gson.JsonParser;

import forge.game.Game;
import forge.game.player.Player;
import io.netty.channel.embedded.EmbeddedChannel;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import org.junit.BeforeClass;
import org.junit.Test;

/** A vez de pensar dos bots: um limite para o servidor inteiro, sem travar decisões do mesmo jogo nem simulações. */
public class BotThinkingTest {
    @BeforeClass public static void engine() { TestGames.engine(); }

    /** Começa uma decisão longa em outra thread e devolve o trinco que a termina. */
    private static CountDownLatch busy(BotThinking turns, Game game, CountDownLatch inside) {
        CountDownLatch finish = new CountDownLatch(1);
        Thread t = new Thread(() -> turns.think(game, () -> {
            inside.countDown();
            try { finish.await(10, TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
        }));
        t.setDaemon(true);
        t.start();
        return finish;
    }

    private static boolean waitFor(java.util.function.BooleanSupplier test) throws InterruptedException {
        for (long end = System.currentTimeMillis() + 5_000; System.currentTimeMillis() < end; ) {
            if (test.getAsBoolean()) return true;
            Thread.sleep(10);
        }
        return test.getAsBoolean();
    }

    @Test public void anotherGameWaitsForTheTurnAndGoesWhenItIsFree() throws Exception {
        BotThinking turns = new BotThinking(1, 10_000);
        Game a = TestGames.empty(), b = TestGames.empty();
        CountDownLatch inside = new CountDownLatch(1);
        CountDownLatch finish = busy(turns, a, inside);
        assertTrue(inside.await(5, TimeUnit.SECONDS));

        AtomicBoolean ran = new AtomicBoolean();
        Thread other = new Thread(() -> turns.think(b, () -> ran.set(true)));
        other.start();
        assertTrue("o outro jogo espera a vez", waitFor(() -> turns.waiting(b)));
        assertFalse(ran.get());
        finish.countDown();
        other.join(5_000);
        assertTrue("com a vez livre, ele pensa", ran.get());
        assertFalse(turns.waiting(b));
        assertEquals("nada fica aberto", 0, turns.open());
    }

    @Test public void aDecisionInsideAnotherOfTheSameGameDoesNotWaitEvenFromAnotherThread() throws Exception {
        BotThinking turns = new BotThinking(1, 10_000);
        Game a = TestGames.empty();
        CountDownLatch inside = new CountDownLatch(1);
        CountDownLatch finish = busy(turns, a, inside);
        assertTrue(inside.await(5, TimeUnit.SECONDS));
        // A avaliação das jogadas roda numa thread criada pela do jogo: a vez já é do jogo.
        AtomicBoolean ran = new AtomicBoolean();
        Thread eval = new Thread(() -> turns.think(a, () -> ran.set(true)));
        eval.start();
        eval.join(2_000);
        assertTrue(ran.get());
        finish.countDown();
        assertTrue(waitFor(() -> turns.open() == 0));
    }

    @Test public void simulationCopiesNeverAskForTheTurn() throws Exception {
        BotThinking turns = new BotThinking(1, 10_000);
        Game a = TestGames.empty(), copy = TestGames.empty();
        copy.markAsSimulationCopy();
        CountDownLatch inside = new CountDownLatch(1);
        CountDownLatch finish = busy(turns, a, inside);
        assertTrue(inside.await(5, TimeUnit.SECONDS));
        AtomicBoolean ran = new AtomicBoolean();
        Thread sim = new Thread(() -> turns.think(copy, () -> ran.set(true)));
        sim.start();
        sim.join(2_000);
        assertTrue("a simulação roda dentro de uma decisão que já tem a vez", ran.get());
        finish.countDown();
    }

    @Test public void waitingForAPersonGivesTheTurnBack() throws Exception {
        BotThinking turns = new BotThinking(1, 10_000);
        Game a = TestGames.empty(), b = TestGames.empty();
        CountDownLatch inside = new CountDownLatch(1);
        CountDownLatch finish = busy(turns, a, inside);
        assertTrue(inside.await(5, TimeUnit.SECONDS));
        turns.yieldTurn(a);
        AtomicBoolean ran = new AtomicBoolean();
        Thread other = new Thread(() -> turns.think(b, () -> ran.set(true)));
        other.start();
        other.join(2_000);
        assertTrue("a vez devolvida serve ao outro jogo", ran.get());
        finish.countDown();
        assertTrue(waitFor(() -> turns.open() == 0));
        // A vez devolvida não é devolvida de novo ao fim da decisão: continua havendo uma só.
        assertEquals(1, turns.permits());
        AtomicBoolean again = new AtomicBoolean();
        turns.think(b, () -> again.set(true));
        assertTrue(again.get());
    }

    @Test public void waitingTooLongThinksWithoutTheTurn() throws Exception {
        BotThinking turns = new BotThinking(1, 100);
        Game a = TestGames.empty(), b = TestGames.empty();
        CountDownLatch inside = new CountDownLatch(1);
        CountDownLatch finish = busy(turns, a, inside);
        assertTrue(inside.await(5, TimeUnit.SECONDS));
        AtomicBoolean ran = new AtomicBoolean();
        turns.think(b, () -> ran.set(true));
        assertTrue(ran.get());
        finish.countDown();
    }

    @Test public void matchBotsAskForTheTurn() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ch = new EmbeddedChannel();
        try {
            rooms.onMessage(ch, "{\"type\":\"start\",\"config\":{\"format\":\"free\",\"matchLength\":\"bo1\"},\"you\":\"pauper-brasa\",\"opponent\":\"pauper-floresta\"}");
            String code = null;
            for (long end = System.currentTimeMillis() + 15_000; code == null && System.currentTimeMillis() < end; ) {
                Object message = ch.readOutbound();
                if (message == null) { Thread.sleep(20); continue; }
                if (message instanceof TextWebSocketFrame frame) {
                    try {
                        var json = JsonParser.parseString(frame.text()).getAsJsonObject();
                        if (json.has("session")) code = json.getAsJsonObject("session").get("code").getAsString();
                    } finally { frame.release(); }
                }
            }
            assertNotNull("a partida começa", code);
            Session s = rooms.session(code);
            assertTrue(waitFor(() -> s.match != null && s.match.getGame() != null));
            Game game = s.match.getGame();
            Player bot = game.getPlayers().stream().filter(p -> p.getController().isAI()).findFirst().orElseThrow();
            assertTrue(bot.getController() instanceof BotPlayer.Controller);
        } finally {
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            ch.finishAndReleaseAll();
        }
    }
}
