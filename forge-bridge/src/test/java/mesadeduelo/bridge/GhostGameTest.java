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
 * Nenhum jogo do Forge fica rodando sem pessoa: no Commander contra 3 computadores, depois que a pessoa desistia, só os
 * computadores jogavam, e o pedido de parar (lido quando o jogo espera uma pessoa) nunca era lido. O jogo seguia sozinho,
 * gastando CPU, mesmo depois de a partida fechar (produção, 04/12/2026).
 */
public class GhostGameTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    private static final String START = "{\"type\":\"start\",\"config\":{\"format\":\"commander\",\"matchLength\":\"bo1\",\"playerCount\":4},\"you\":\"commander-zumbis\"}";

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

    /** Começa o Commander contra 3 computadores e devolve a sessão, com o jogo do Forge já criado. */
    private static Session start(Rooms rooms, EmbeddedChannel ch) throws InterruptedException {
        rooms.onMessage(ch, START);
        Session s = rooms.session(session(ch).get("code").getAsString());
        assertNotNull(s);
        assertTrue("o jogo do Forge começa", waitFor(() -> s.match != null && s.match.getGame() != null, 20_000));
        return s;
    }

    @Test public void whenNoPersonIsLeftTheGameEndsWithTheComputersWinning() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ch = new EmbeddedChannel();
        try {
            Session s = start(rooms, ch);
            Game game = s.match.getGame();
            rooms.onMessage(ch, "{\"type\":\"concede\"}");
            assertTrue("sem pessoa no jogo, ele termina sem esperar os computadores", waitFor(game::isGameOver, 15_000));
            var winner = game.getOutcome().getWinningPlayer();
            assertNotNull("vence um computador, não é empate", winner);
            assertNotSame(s.seats[0].registered, winner);
            assertTrue("a série acaba e a mesa vai para o resultado", waitFor(s::matchOver, 10_000));
        } finally {
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            ch.finishAndReleaseAll();
        }
    }

    @Test public void closingTheMatchEndsTheForgeGame() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ch = new EmbeddedChannel();
        try {
            Session s = start(rooms, ch);
            Game game = s.match.getGame();
            String code = s.code;
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            assertNull("a partida fecha", rooms.session(code));
            assertTrue("o jogo do Forge termina junto com a partida", waitFor(game::isGameOver, 15_000));
        } finally {
            rooms.onMessage(ch, "{\"type\":\"leave\"}");
            ch.finishAndReleaseAll();
        }
    }
}
