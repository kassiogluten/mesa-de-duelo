package mesadeduelo.bridge;

import static org.junit.Assert.*;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import forge.game.Game;
import io.netty.channel.embedded.EmbeddedChannel;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import org.junit.BeforeClass;
import org.junit.Test;

/**
 * Partida fechada não pode deixar o jogo do Forge rodando: no Commander contra 3 computadores, depois que a pessoa
 * desiste, só os computadores jogam, e o pedido de parar (lido quando o jogo espera uma pessoa) nunca era lido. O jogo
 * seguia sozinho, gastando CPU, depois de a partida sumir (produção, 04/12/2026).
 */
public class GhostGameTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    private static JsonObject session(EmbeddedChannel ch) throws InterruptedException {
        long until = System.currentTimeMillis() + 20_000;
        while (System.currentTimeMillis() < until) {
            Object message;
            while ((message = ch.readOutbound()) != null) if (message instanceof TextWebSocketFrame frame) {
                try {
                    JsonObject json = JsonParser.parseString(frame.text()).getAsJsonObject();
                    if (json.has("session")) return json.getAsJsonObject("session");
                } finally { frame.release(); }
            }
            Thread.sleep(20);
        }
        throw new AssertionError("A partida não publicou o estado");
    }

    private static boolean waitFor(java.util.function.BooleanSupplier test, long ms) throws InterruptedException {
        long until = System.currentTimeMillis() + ms;
        while (System.currentTimeMillis() < until) { if (test.getAsBoolean()) return true; Thread.sleep(50); }
        return test.getAsBoolean();
    }

    @Test public void leavingAfterConcedingStopsTheComputersGame() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ch = new EmbeddedChannel();
        try {
            rooms.onMessage(ch, "{\"type\":\"start\",\"config\":{\"format\":\"commander\",\"matchLength\":\"bo1\",\"playerCount\":4},\"you\":\"commander-zumbis\"}");
            String code = session(ch).get("code").getAsString();
            Session s = rooms.session(code);
            assertNotNull(s);
            assertTrue("o jogo do Forge começa", waitFor(() -> s.match != null && s.match.getGame() != null, 20_000));
            Game game = s.match.getGame();
            rooms.onMessage(ch, "{\"type\":\"concede\"}");
            assertTrue("a pessoa sai do jogo", waitFor(() -> game.getRegisteredPlayers().get(0).hasLost(), 20_000)); // o Forge põe as pessoas antes dos computadores
            assertFalse("com 3 computadores, o jogo continua entre eles", game.isGameOver());

            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            assertNull("a partida fecha", rooms.session(code));
            assertTrue("o jogo do Forge termina junto com a partida", waitFor(game::isGameOver, 15_000));
        } finally {
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            ch.finishAndReleaseAll();
        }
    }
}
