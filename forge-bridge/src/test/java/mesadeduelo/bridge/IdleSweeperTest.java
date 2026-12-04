package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.util.function.Predicate;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import io.netty.channel.embedded.EmbeddedChannel;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import org.junit.After;
import org.junit.BeforeClass;
import org.junit.Test;

/** Vagas paradas: o "Ainda está aí?", a resposta que zera o relógio e o fechamento, com prazos de milissegundos. */
public class IdleSweeperTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    private static final long FINAL = IdleSweeper.FINAL_MS, WARN = IdleSweeper.WARN_MS, AI = IdleSweeper.AI_MS;

    @After public void restore() { IdleSweeper.deadlines(FINAL, WARN, AI); }

    /** Lê as mensagens até achar uma que passe no teste; null se o tempo acabar. */
    private static JsonObject until(EmbeddedChannel ch, Predicate<JsonObject> test, long ms) throws InterruptedException {
        long end = System.currentTimeMillis() + ms;
        while (System.currentTimeMillis() < end) {
            Object message;
            while ((message = ch.readOutbound()) != null) if (message instanceof TextWebSocketFrame frame) {
                try {
                    JsonObject json = JsonParser.parseString(frame.text()).getAsJsonObject();
                    if (test.test(json)) return json;
                } finally { frame.release(); }
            }
            Thread.sleep(20);
        }
        return null;
    }

    private static boolean state(JsonObject j) { return j.has("session") && j.has("players"); }

    private static final String START = "{\"type\":\"start\",\"config\":{\"format\":\"free\",\"matchLength\":\"bo1\"},\"you\":\"pauper-brasa\",\"opponent\":\"pauper-floresta\"}";

    @Test public void stuckGameAgainstTheComputerWarnsThenAnyMessageResetsThenItCloses() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ch = new EmbeddedChannel();
        try {
            rooms.onMessage(ch, START);
            assertNotNull("a partida começa", until(ch, IdleSweeperTest::state, 15_000));
            IdleSweeper.deadlines(FINAL, 300, 60_000);
            Thread.sleep(400); // a mesa espera a decisão de abertura (mulligan ou quem começa)
            rooms.sweepIdle();
            JsonObject warned = until(ch, j -> state(j) && j.has("idle"), 3_000);
            assertNotNull("o estado traz o \"Ainda está aí?\"", warned);
            long left = warned.getAsJsonObject("idle").get("closesInMs").getAsLong();
            assertTrue("falta menos que o prazo inteiro: " + left, left > 0 && left < 60_000);

            rooms.onMessage(ch, "{\"type\":\"idle-ack\"}");
            assertNotNull("a resposta tira o aviso", until(ch, j -> state(j) && !j.has("idle"), 3_000));
            rooms.sweepIdle();
            assertNull("logo depois da resposta, o aviso não volta", until(ch, j -> state(j) && j.has("idle"), 200));

            IdleSweeper.deadlines(FINAL, 100, 300);
            Thread.sleep(400);
            rooms.sweepIdle();
            JsonObject closed = until(ch, j -> "idle-closed".equals(j.has("type") ? j.get("type").getAsString() : ""), 3_000);
            assertNotNull("a partida fecha", closed);
            assertEquals("ia-sem-jogada", closed.get("reason").getAsString());
            assertTrue(Metrics.scrape().contains("mesa_idle_closed_total{application=\"mesa-de-duelo\",reason=\"ia-sem-jogada\"}"));
        } finally {
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            ch.finishAndReleaseAll();
        }
    }

    @Test public void theMedidorPingIsNotAPersonBeingThere() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ch = new EmbeddedChannel();
        try {
            rooms.onMessage(ch, START);
            assertNotNull(until(ch, IdleSweeperTest::state, 15_000));
            IdleSweeper.deadlines(FINAL, 200, 60_000);
            Thread.sleep(300);
            rooms.onMessage(ch, "{\"type\":\"ping\",\"requestId\":\"p\"}");
            rooms.onMessage(ch, "{\"type\":\"preferences\",\"passResponses\":true}");
            rooms.sweepIdle();
            assertNotNull("o ping e as preferências não respondem o aviso", until(ch, j -> state(j) && j.has("idle"), 3_000));
        } finally {
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            ch.finishAndReleaseAll();
        }
    }

    @Test public void forgottenFinalScreenCloses() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ch = new EmbeddedChannel();
        try {
            rooms.onMessage(ch, START);
            assertNotNull(until(ch, IdleSweeperTest::state, 15_000));
            rooms.onMessage(ch, "{\"type\":\"concede\"}");
            assertNotNull("a série acaba", until(ch, j -> state(j) && j.has("match") && j.getAsJsonObject("match").get("over").getAsBoolean(), 15_000));
            IdleSweeper.deadlines(60_000, WARN, AI);
            rooms.sweepIdle();
            assertNull("dentro do prazo, a tela final fica", until(ch, j -> j.has("type") && "idle-closed".equals(j.get("type").getAsString()), 200));
            IdleSweeper.deadlines(100, WARN, AI);
            Thread.sleep(200);
            rooms.sweepIdle();
            JsonObject closed = until(ch, j -> j.has("type") && "idle-closed".equals(j.get("type").getAsString()), 3_000);
            assertNotNull("a tela final parada fecha", closed);
            assertEquals("tela-final", closed.get("reason").getAsString());
        } finally {
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            ch.finishAndReleaseAll();
        }
    }
}
