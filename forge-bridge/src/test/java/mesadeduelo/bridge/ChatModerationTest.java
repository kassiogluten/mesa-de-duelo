package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

import org.junit.Test;

/** Silenciados por conta, a contagem de quem foi silenciado e o bloqueio do admin, gravados em disco. */
public class ChatModerationTest {
    private static final String ANA = "a".repeat(64), BIA = "b".repeat(64), CAIO = "c".repeat(64), DORA = "d".repeat(64);
    private static final long DAY = 86_400_000L;

    @Test public void mutesSurviveARestartAndCanBeUndone() throws Exception {
        Path dir = Files.createTempDirectory("chat");
        AtomicLong now = new AtomicLong(1_000);
        ChatModeration m = new ChatModeration(dir.resolve("chat-moderacao.json"), now::get);
        m.mute(ANA, BIA, "Bia", true);
        m.mute(ANA, ANA, "Ana", true);
        assertTrue(m.isMuted(ANA, BIA));
        assertFalse("Silenciar não é dos dois lados", m.isMuted(BIA, ANA));
        assertEquals("Ninguém silencia a si mesmo", java.util.Set.of(BIA), m.mutedBy(ANA));

        ChatModeration again = new ChatModeration(dir.resolve("chat-moderacao.json"), now::get);
        assertTrue(again.isMuted(ANA, BIA));
        JsonArray list = again.listOf(ANA).getAsJsonArray("silenciados");
        assertEquals(1, list.size());
        assertEquals("Bia", list.get(0).getAsJsonObject().get("nome").getAsString());
        assertEquals(BIA, list.get(0).getAsJsonObject().get("id").getAsString());

        again.mute(ANA, BIA, null, false);
        assertFalse(again.isMuted(ANA, BIA));
        assertEquals(0, again.listOf(ANA).getAsJsonArray("silenciados").size());
        // A marca fica: o admin continua vendo que a Bia já foi silenciada.
        JsonObject bia = again.adminJson(id -> null).getAsJsonArray("contas").get(0).getAsJsonObject();
        assertEquals(BIA, bia.get("conta").getAsString());
        assertEquals(1, bia.get("contas").getAsInt());
        assertEquals(0, bia.get("ativos").getAsInt());
    }

    @Test public void adminCountsDistinctAccountsAndRecentOnesFirst() throws Exception {
        AtomicLong now = new AtomicLong(100 * DAY);
        ChatModeration m = new ChatModeration(Files.createTempDirectory("chat").resolve("chat-moderacao.json"), now::get);
        m.mute(ANA, CAIO, "Caio", true);
        m.mute(BIA, CAIO, "Caio", true);
        m.mute(DORA, CAIO, "Caio", true);
        m.mute(ANA, CAIO, "Caio", true);
        now.set(140 * DAY);
        m.mute(ANA, DORA, "Dora", true);
        m.block(BIA, true);

        JsonArray contas = m.adminJson(id -> id.equals(DORA) ? "Dora" : null).getAsJsonArray("contas");
        assertEquals(3, contas.size());
        JsonObject first = contas.get(0).getAsJsonObject(), second = contas.get(1).getAsJsonObject(), third = contas.get(2).getAsJsonObject();
        assertEquals("Silenciada nos últimos 30 dias vem primeiro", DORA, first.get("conta").getAsString());
        assertEquals("Dora", first.get("apelido").getAsString());
        assertEquals(1, first.get("contas30").getAsInt());
        assertEquals(CAIO, second.get("conta").getAsString());
        assertEquals("Contas diferentes, não silenciamentos", 3, second.get("contas").getAsInt());
        assertEquals(0, second.get("contas30").getAsInt());
        assertEquals(3, second.get("ativos").getAsInt());
        assertEquals(BIA, third.get("conta").getAsString());
        assertTrue(third.get("bloqueado").getAsBoolean());
        assertTrue(m.blocked(BIA));
        m.block(BIA, false);
        assertFalse(m.blocked(BIA));
    }

    @Test public void forgettingAnAccountRemovesItFromBothSides() throws Exception {
        AtomicLong now = new AtomicLong(1_000);
        Path file = Files.createTempDirectory("chat").resolve("chat-moderacao.json");
        ChatModeration m = new ChatModeration(file, now::get);
        m.mute(ANA, BIA, "Bia", true);
        m.mute(BIA, ANA, "Ana", true);
        m.mute(CAIO, ANA, "Ana", true);
        m.block(ANA, true);
        m.forget(ANA);
        ChatModeration again = new ChatModeration(file, now::get);
        assertFalse(again.isMuted(BIA, ANA));
        assertFalse(again.blocked(ANA));
        assertTrue(again.mutedBy(ANA).isEmpty());
        assertFalse(Files.readString(file).contains(ANA));
    }
}
