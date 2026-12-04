package mesadeduelo.bridge;

import static org.junit.Assert.*;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import io.netty.channel.embedded.EmbeddedChannel;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import org.junit.BeforeClass;
import org.junit.Test;

/** Lugares de bot nas salas (item 158): quem cria a sala põe bots nos lugares, alguém pode tomar o lugar de um bot, e ao começar os bots viram os computadores. */
public class RoomBotsTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    /** Mais de dois lugares só no Commander: dois decks prontos de Commander, pelo id. */
    private static final java.util.List<String> COMMANDER = Decks.LISTS.entrySet().stream()
        .filter(e -> "commander".equals(e.getValue().has("format") ? e.getValue().get("format").getAsString() : "")).map(java.util.Map.Entry::getKey).sorted().limit(2).toList();
    private static final String RED = "\"" + COMMANDER.get(0) + "\"", GREEN = "\"" + COMMANDER.get(1) + "\"";
    private static final String READY = "{\"type\":\"room-ready\",\"on\":true}";
    private static final String BOT = "{\"kind\":\"bot\"}", PERSON = "{\"kind\":\"person\"}";

    private static String config(int players) { return "{\"format\":\"commander\",\"matchLength\":\"bo1\",\"playerCount\":" + players + "}"; }

    /** Mensagens que chegaram até agora, do tipo pedido; a última sala recebida fica em {@link #lastRoom}. */
    private static JsonObject last(EmbeddedChannel ch, String type) {
        JsonObject last = null;
        Object message;
        while ((message = ch.readOutbound()) != null) if (message instanceof TextWebSocketFrame frame) {
            try {
                JsonObject json = JsonParser.parseString(frame.text()).getAsJsonObject();
                if (type.equals(json.get("type").getAsString())) last = json;
            } finally { frame.release(); }
        }
        return last;
    }

    private static JsonObject lastRoom(EmbeddedChannel ch) {
        JsonObject m = last(ch, "room");
        assertNotNull("A ponte não mandou a sala", m);
        return m.getAsJsonObject("room");
    }

    private static JsonArray list(Rooms rooms, EmbeddedChannel ch) {
        rooms.onMessage(ch, "{\"type\":\"list-rooms\",\"requestId\":\"r\"}");
        JsonObject response = last(ch, "room-list");
        assertNotNull(response);
        return response.getAsJsonArray("rooms");
    }

    private static JsonObject host(Rooms rooms, EmbeddedChannel ch, int players, String seats) {
        rooms.onMessage(ch, "{\"type\":\"host\",\"name\":\"Ana\",\"deck\":" + RED + ",\"config\":" + config(players)
            + ",\"visibility\":\"public\"" + (seats == null ? "" : ",\"seats\":" + seats) + "}");
        return lastRoom(ch);
    }

    private static void close(Rooms rooms, EmbeddedChannel... channels) {
        for (EmbeddedChannel ch : channels) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
    }

    @Test public void roomOnlyWithBotsStartsWhenTheHostIsReady() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            JsonObject room = host(rooms, ana, 3, "[" + BOT + ",{\"kind\":\"bot\",\"style\":\"agressivo\",\"deck\":" + GREEN + "}]");
            JsonArray bots = room.getAsJsonArray("bots");
            assertEquals(2, bots.size());
            assertEquals(1, bots.get(0).getAsJsonObject().get("seat").getAsInt());
            assertEquals("agressivo", bots.get(1).getAsJsonObject().get("style").getAsString());
            assertTrue("o deck escolhido aparece no lugar do bot", bots.get(1).getAsJsonObject().has("commander"));

            // Igual às outras salas: pública, ela aparece na lista com os lugares de bot à vista.
            JsonArray listed = list(rooms, visitor);
            assertEquals(1, listed.size());
            JsonArray seats = listed.get(0).getAsJsonObject().getAsJsonArray("seats");
            assertEquals(3, seats.size());
            assertTrue(seats.get(1).getAsJsonObject().get("ai").getAsBoolean());
            assertFalse(listed.get(0).getAsJsonObject().get("started").getAsBoolean());

            // O Começar de quem criou a sala é o Pronto dele: sem mais ninguém para esperar, a partida começa.
            rooms.onMessage(ana, READY);
            JsonObject started = list(rooms, visitor).get(0).getAsJsonObject();
            assertTrue(started.get("started").getAsBoolean());
            int ai = 0;
            for (var e : started.getAsJsonArray("seats")) if (e.getAsJsonObject().has("ai")) {
                ai++;
                assertTrue(e.getAsJsonObject().get("name").getAsString().startsWith("Bot "));
            }
            assertEquals("os dois bots viram computadores", 2, ai);
        } finally { close(rooms, ana, visitor); }
    }

    @Test public void peopleTakeVacantSeatsFirstThenTheLastBot() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), caio = new EmbeddedChannel(), dora = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, 3, "[" + PERSON + "," + BOT + "]").get("code").getAsString();
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            JsonObject room = lastRoom(bia);
            assertEquals("Bia senta no lugar vago, não no do bot", 1, room.get("seat").getAsInt());
            assertEquals(1, room.getAsJsonArray("bots").size());

            rooms.onMessage(caio, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Caio\",\"deck\":" + GREEN + "}");
            room = lastRoom(caio);
            assertEquals("Caio toma o lugar do bot", 2, room.get("seat").getAsInt());
            assertEquals(0, room.getAsJsonArray("bots").size());

            // Sem lugar vago nem bot, a sala está cheia.
            rooms.onMessage(dora, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Dora\",\"deck\":" + GREEN + "}");
            JsonObject error = last(dora, "error");
            assertNotNull(error);
            assertTrue(error.get("text").getAsString().contains("cheia"));
        } finally { close(rooms, ana, bia, caio, dora); }
    }

    @Test public void onlyTheHostChangesSeatsAndTakenSeatsStay() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel();
        try {
            JsonObject created = host(rooms, ana, 4, null);
            String code = created.get("code").getAsString();
            assertEquals("sem seats, todos os lugares são de pessoas, como antes", 0, created.getAsJsonArray("bots").size());

            // Completar com bots: os três lugares vagos ganham bots, e a partida não começa sozinha (Ana não tocou em Começar).
            rooms.onMessage(ana, "{\"type\":\"room-bots\"}");
            JsonObject room = lastRoom(ana);
            assertEquals(3, room.getAsJsonArray("bots").size());
            assertFalse(room.get("started").getAsBoolean());

            // Um lugar volta a ser de pessoa, e Bia entra nele.
            rooms.onMessage(ana, "{\"type\":\"room-seat\",\"seat\":2,\"kind\":\"person\"}");
            assertEquals(2, lastRoom(ana).getAsJsonArray("bots").size());
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            assertEquals(2, lastRoom(bia).get("seat").getAsInt());

            // Bia não muda os lugares; Ana não põe bot no lugar de Bia.
            rooms.onMessage(bia, "{\"type\":\"room-seat\",\"seat\":1,\"kind\":\"person\"}");
            assertTrue(last(bia, "error").get("text").getAsString().contains("Só quem criou"));
            rooms.onMessage(ana, "{\"type\":\"room-seat\",\"seat\":2,\"kind\":\"bot\"}");
            assertTrue(last(ana, "error").get("text").getAsString().contains("Bia"));

            // Com todos prontos, a partida começa com Ana, Bia e os dois bots.
            rooms.onMessage(bia, READY);
            rooms.onMessage(ana, READY);
            JsonObject started = list(rooms, bia).get(0).getAsJsonObject();
            assertTrue(started.get("started").getAsBoolean());
            assertEquals(4, started.getAsJsonArray("seats").size());
        } finally { close(rooms, ana, bia); }
    }

    @Test public void hostRemovesAPersonOrABotAndTheSeatGoes() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, 4, "[" + BOT + "," + PERSON + "," + BOT + "]").get("code").getAsString();
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            assertEquals("Bia senta no lugar vago", 2, lastRoom(bia).get("seat").getAsInt());

            // Só quem criou tira alguém; lugar vago não tem quem tirar.
            rooms.onMessage(bia, "{\"type\":\"room-remove\",\"seat\":1}");
            assertTrue(last(bia, "error").get("text").getAsString().contains("Só quem criou"));

            // Tirar o bot do lugar 2: o lugar some, e Bia sobe para o 2 (índice 1).
            rooms.onMessage(ana, "{\"type\":\"room-remove\",\"seat\":1}");
            JsonObject room = lastRoom(ana);
            assertEquals(3, room.get("capacity").getAsInt());
            assertEquals(1, room.getAsJsonArray("bots").size());
            assertEquals(2, room.getAsJsonArray("bots").get(0).getAsJsonObject().get("seat").getAsInt());
            assertEquals(1, lastRoom(bia).get("seat").getAsInt());

            // Tirar Bia: ela volta ao início com o aviso, e a mesa fica com Ana e o bot.
            rooms.onMessage(ana, "{\"type\":\"room-remove\",\"seat\":1}");
            assertEquals("removido-sala", last(bia, "idle-closed").get("reason").getAsString());
            room = lastRoom(ana);
            assertEquals(2, room.get("capacity").getAsInt());
            assertEquals(1, room.getAsJsonArray("players").size());

            // Com o código, Bia volta (no lugar do bot); com dois lugares, tirá-la deixa o lugar vago.
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            assertEquals(1, lastRoom(bia).get("seat").getAsInt());
            rooms.onMessage(ana, "{\"type\":\"room-remove\",\"seat\":1}");
            assertEquals("removido-sala", last(bia, "idle-closed").get("reason").getAsString());
            room = lastRoom(ana);
            assertEquals(2, room.get("capacity").getAsInt());
            assertEquals(0, room.getAsJsonArray("bots").size());
            assertEquals(1, room.getAsJsonArray("players").size());
            rooms.onMessage(ana, "{\"type\":\"room-remove\",\"seat\":1}");
            assertTrue(last(ana, "error").get("text").getAsString().contains("vago"));
        } finally { close(rooms, ana, bia); }
    }

    @Test public void hostChangesTheTableBeforeStarting() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, 4, "[" + BOT + "," + BOT + "," + BOT + "]").get("code").getAsString();
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            assertEquals("Bia toma o lugar do último bot", 3, lastRoom(bia).get("seat").getAsInt());

            // Três lugares: o lugar 4 some, e Bia passa para o primeiro lugar de bot que fica.
            rooms.onMessage(ana, "{\"type\":\"room-config\",\"config\":" + config(3) + ",\"visibility\":\"private\"}");
            JsonObject room = lastRoom(bia);
            assertEquals(3, room.get("capacity").getAsInt());
            assertEquals(1, room.get("seat").getAsInt());
            assertEquals(1, room.getAsJsonArray("bots").size());
            assertFalse(room.get("public").getAsBoolean());
            assertEquals("privada, a sala sai da lista", 0, list(rooms, visitor).size());

            // Cada um troca o próprio nome antes de começar.
            rooms.onMessage(bia, "{\"type\":\"room-name\",\"name\":\"Beatriz\"}");
            assertTrue(lastRoom(ana).getAsJsonArray("players").toString().contains("Beatriz"));

            // Com duas pessoas, a mesa não fica com menos de dois lugares; e só quem criou muda a mesa.
            rooms.onMessage(bia, "{\"type\":\"room-config\",\"config\":" + config(4) + "}");
            assertTrue(last(bia, "error").get("text").getAsString().contains("Só quem criou"));
            rooms.onMessage(ana, "{\"type\":\"room-config\",\"config\":" + config(4) + "}");
            room = lastRoom(ana);
            assertEquals(4, room.get("capacity").getAsInt());
            assertEquals("o lugar novo chega com bot", 2, room.getAsJsonArray("bots").size());
        } finally { close(rooms, ana, bia, visitor); }
    }
}
