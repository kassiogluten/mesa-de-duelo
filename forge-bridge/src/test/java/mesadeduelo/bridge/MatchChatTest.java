package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import io.netty.channel.embedded.EmbeddedChannel;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import org.junit.BeforeClass;
import org.junit.Test;

/** O chat da partida numa sala de dois: só entre quem joga com conta, com silenciar, bloqueio, ritmo e as regras do texto. */
public class MatchChatTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    private static final String CONFIG = "{\"format\":\"free\",\"matchLength\":\"bo1\"}";
    private static final String DECK = "{\"name\":\"Vermelho\",\"cards\":[{\"name\":\"Mountain\",\"count\":60}]}";
    private static final String READY = "{\"type\":\"room-ready\",\"on\":true}";
    private static final String ANA = "a".repeat(64), BIA = "b".repeat(64);
    private static final Map<String, String> TOKENS = Map.of("t-ana", ANA, "t-bia", BIA);

    private static List<JsonObject> drain(EmbeddedChannel ch) {
        List<JsonObject> out = new ArrayList<>();
        Object message;
        while ((message = ch.readOutbound()) != null) if (message instanceof TextWebSocketFrame frame) {
            try { out.add(JsonParser.parseString(frame.text()).getAsJsonObject()); } finally { frame.release(); }
        }
        return out;
    }

    private static List<JsonObject> of(EmbeddedChannel ch, String type) {
        return drain(ch).stream().filter(j -> type.equals(j.get("type").getAsString())).toList();
    }

    private static JsonObject one(EmbeddedChannel ch, String type) {
        List<JsonObject> list = of(ch, type);
        assertEquals("Uma mensagem " + type, 1, list.size());
        return list.get(0);
    }

    private static void waitStarted(EmbeddedChannel ch) throws InterruptedException {
        long until = System.currentTimeMillis() + 15_000;
        while (System.currentTimeMillis() < until) {
            if (drain(ch).stream().anyMatch(j -> "state".equals(j.get("type").getAsString()))) return;
            Thread.sleep(20);
        }
        throw new AssertionError("A partida não começou");
    }

    private record Table(Rooms rooms, ChatModeration moderation, AtomicLong now, EmbeddedChannel ana, EmbeddedChannel bia) { }

    /** Sala da Ana (com conta) e da Bia (com ou sem conta). */
    private static Table table(boolean biaAccount) throws Exception {
        Rooms rooms = new Rooms();
        rooms.accounts(TOKENS::get);
        AtomicLong now = new AtomicLong(1_000_000);
        ChatModeration moderation = new ChatModeration(Files.createTempDirectory("chat").resolve("chat-moderacao.json"), now::get);
        rooms.chat.moderation(moderation);
        rooms.chat.clock(now::get);
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel();
        rooms.onMessage(ana, "{\"type\":\"host\",\"name\":\"Ana\",\"deck\":" + DECK + ",\"config\":" + CONFIG + ",\"conta\":\"t-ana\"}");
        String code = of(ana, "room").get(0).getAsJsonObject("room").get("code").getAsString();
        rooms.onMessage(ana, READY);
        // O chat já vale na sala de espera, para quem está com a conta.
        rooms.onMessage(ana, "{\"type\":\"chat-state\"}");
        assertTrue(one(ana, "chat-state").get("on").getAsBoolean());
        rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + DECK + (biaAccount ? ",\"conta\":\"t-bia\"" : "") + "}");
        rooms.onMessage(bia, READY);
        waitStarted(ana); waitStarted(bia);
        return new Table(rooms, moderation, now, ana, bia);
    }

    private static void close(Table t) {
        for (EmbeddedChannel ch : new EmbeddedChannel[]{t.ana(), t.bia()}) { t.rooms().onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
    }

    @Test public void bothWithAnAccountChat() throws Exception {
        Table t = table(true);
        try {
            t.rooms().onMessage(t.ana(), "{\"type\":\"chat-state\"}");
            JsonObject state = one(t.ana(), "chat-state");
            assertTrue(state.get("on").getAsBoolean());
            assertFalse(state.get("blocked").getAsBoolean());
            assertEquals("[0,1]", state.get("seats").toString());

            t.rooms().onMessage(t.ana(), "{\"type\":\"chat\",\"text\":\"Boa sorte, que porra!\"}");
            JsonObject received = one(t.bia(), "chat");
            assertEquals(0, received.get("seat").getAsInt());
            assertEquals("Boa sorte, que *****!", received.get("text").getAsString());
            assertTrue(received.get("masked").getAsBoolean());
            assertEquals("Quem mandou também recebe", received.get("id"), one(t.ana(), "chat").get("id"));
        } finally { close(t); }
    }

    @Test public void theWaitingRoomChatsWithTheSameRules() throws Exception {
        Rooms rooms = new Rooms();
        rooms.accounts(TOKENS::get);
        AtomicLong now = new AtomicLong(1_000_000);
        rooms.chat.moderation(new ChatModeration(Files.createTempDirectory("chat").resolve("chat-moderacao.json"), now::get));
        rooms.chat.clock(now::get);
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), caio = new EmbeddedChannel();
        try {
            rooms.onMessage(ana, "{\"type\":\"host\",\"name\":\"Ana\",\"deck\":null,\"config\":{\"format\":\"commander\",\"matchLength\":\"bo1\",\"playerCount\":3},\"conta\":\"t-ana\"}");
            String code = of(ana, "room").get(0).getAsJsonObject("room").get("code").getAsString();
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":null,\"conta\":\"t-bia\"}");
            rooms.onMessage(caio, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Caio\",\"deck\":null}");
            drain(ana); drain(bia); drain(caio);

            // Ninguém começou: Ana e Bia (com conta) conversam, e o filtro vale como na partida.
            rooms.onMessage(ana, "{\"type\":\"chat\",\"text\":\"Bora, que porra!\"}");
            assertEquals("Bora, que *****!", one(bia, "chat").get("text").getAsString());
            assertTrue("Caio, sem conta, não lê", of(caio, "chat").isEmpty());
            rooms.onMessage(caio, "{\"type\":\"chat\",\"text\":\"oi\"}");
            assertTrue(one(caio, "chat-error").get("text").getAsString().contains("conta"));
            // O ritmo também: outra logo em seguida é recusada.
            rooms.onMessage(ana, "{\"type\":\"chat\",\"text\":\"de novo\"}");
            assertTrue(one(ana, "chat-error").get("text").getAsString().contains("Calma"));
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, caio}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void withoutAnAccountThereIsNoChat() throws Exception {
        Table t = table(false);
        try {
            t.rooms().onMessage(t.ana(), "{\"type\":\"chat-state\"}");
            assertEquals("Só os assentos com conta", "[0]", one(t.ana(), "chat-state").get("seats").toString());
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat-state\"}");
            assertFalse(one(t.bia(), "chat-state").get("on").getAsBoolean());

            t.rooms().onMessage(t.ana(), "{\"type\":\"chat\",\"phrase\":\"gl\"}");
            assertTrue("Sem conta, não lê", of(t.bia(), "chat").isEmpty());
            assertEquals("Quem mandou recebe de volta", 1, of(t.ana(), "chat").size());
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"phrase\":\"gg\"}");
            assertTrue(one(t.bia(), "chat-error").get("text").getAsString().contains("conta"));
            assertTrue(of(t.ana(), "chat").isEmpty());
            t.rooms().onMessage(t.ana(), "{\"type\":\"chat-mute\",\"seat\":1,\"on\":true}");
            assertEquals("Sem conta, não há o que silenciar", "[]", one(t.ana(), "chat-state").get("muted").toString());
        } finally { close(t); }
    }

    @Test public void phrasesReactionsAndPace() throws Exception {
        Table t = table(true);
        try {
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"phrase\":\"gg\"}");
            assertEquals("gg", one(t.ana(), "chat").get("phrase").getAsString());
            // Rápido demais: recusada só para quem mandou.
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"reaction\":\"fire\"}");
            assertTrue(one(t.bia(), "chat-error").get("text").getAsString().contains("espere"));
            assertTrue(of(t.ana(), "chat").isEmpty());
            t.now().addAndGet(1_000);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"reaction\":\"fire\"}");
            assertEquals("fire", one(t.ana(), "chat").get("reaction").getAsString());

            // Frase ou reação fora da lista não passa.
            t.now().addAndGet(1_000);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"reaction\":\"<img>\"}");
            assertFalse(of(t.bia(), "error").isEmpty());

            // O mesmo texto em seguida é recusado.
            t.now().addAndGet(1_000);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"text\":\"Minha vez\"}");
            t.now().addAndGet(1_000);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"text\":\"minha   VEZ\"}");
            assertTrue(one(t.bia(), "chat-error").get("text").getAsString().contains("acabou de mandar"));
            assertEquals(1, of(t.ana(), "chat").size());

            // Links e telefones não passam.
            t.now().addAndGet(30_000);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"text\":\"me chama no 11 98765-4321\"}");
            assertEquals(ChatFilter.CONTACT, one(t.bia(), "chat-error").get("text").getAsString());
        } finally { close(t); }
    }

    @Test public void offensesPauseTheChat() throws Exception {
        Table t = table(true);
        try {
            for (int i = 0; i < MatchChat.STRIKES; i++) {
                t.now().addAndGet(1_000);
                t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"text\":\"seu viado " + i + "\"}");
                assertEquals(ChatFilter.OFFENSIVE, one(t.bia(), "chat-error").get("text").getAsString());
            }
            t.now().addAndGet(1_000);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"phrase\":\"gg\"}");
            assertTrue(one(t.bia(), "chat-error").get("text").getAsString().contains("pausado"));
            t.now().addAndGet(MatchChat.PAUSE_MS);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"phrase\":\"gg\"}");
            assertEquals(1, of(t.ana(), "chat").size());
        } finally { close(t); }
    }

    @Test public void mutingHidesTheAccountAndIsCounted() throws Exception {
        Table t = table(true);
        try {
            t.rooms().onMessage(t.ana(), "{\"type\":\"chat-mute\",\"seat\":1,\"on\":true}");
            assertEquals("[1]", one(t.ana(), "chat-state").get("muted").toString());
            assertTrue(t.moderation().isMuted(ANA, BIA));

            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"phrase\":\"gl\"}");
            assertTrue("Quem silenciou não recebe", of(t.ana(), "chat").isEmpty());
            assertEquals("Quem foi silenciado não fica sabendo", 1, of(t.bia(), "chat").size());

            t.rooms().onMessage(t.ana(), "{\"type\":\"chat-mute\",\"seat\":1,\"on\":false}");
            assertEquals("[]", one(t.ana(), "chat-state").get("muted").toString());
            assertEquals("A marca fica para o admin", 1,
                t.moderation().adminJson(id -> null).getAsJsonArray("contas").get(0).getAsJsonObject().get("contas").getAsInt());
        } finally { close(t); }
    }

    @Test public void blockedAccountsCannotChat() throws Exception {
        Table t = table(true);
        try {
            t.moderation().block(BIA, true);
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat-state\"}");
            assertTrue(one(t.bia(), "chat-state").get("blocked").getAsBoolean());
            t.rooms().onMessage(t.bia(), "{\"type\":\"chat\",\"phrase\":\"gg\"}");
            assertTrue(one(t.bia(), "chat-error").get("text").getAsString().contains("bloqueado"));
            assertTrue(of(t.ana(), "chat").isEmpty());
        } finally { close(t); }
    }
}
