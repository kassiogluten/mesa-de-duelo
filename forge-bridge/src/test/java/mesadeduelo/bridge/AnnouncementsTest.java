package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** Publicações do painel de avisos: o admin cria, edita e tira do ar; valem pelas datas e ficam guardadas. */
public class AnnouncementsTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private final AtomicLong now = new AtomicLong(1_800_000_000_000L);
    private static final long HOUR = 3_600_000L;

    private Announcements board() throws IOException { return new Announcements(tmp.getRoot().toPath(), now::get); }

    private static JsonObject post(String kind, String title, String text) {
        JsonObject o = new JsonObject();
        o.addProperty("kind", kind); o.addProperty("title", title); o.addProperty("text", text);
        return o;
    }

    private static JsonObject json(Admin.Response r) { return JsonParser.parseString(new String(r.body(), StandardCharsets.UTF_8)).getAsJsonObject(); }

    @Test public void pinnedFirstThenNewestAndOnlyWhileInForce() throws IOException {
        Announcements a = board();
        a.create(post("noticia", "Torneio sábado", "Às 15h."));
        now.addAndGet(1000);
        JsonObject pinned = post("comunicado", "Estamos melhorando o servidor", "Obrigado pela paciência!");
        pinned.addProperty("pinned", true);
        a.create(pinned);
        now.addAndGet(1000);
        a.create(post("informacao", "Regras do chat", "Seja gentil."));
        JsonObject later = post("aviso", "Manutenção", "Amanhã às 6h.");
        later.addProperty("startsAt", now.get() + HOUR);
        a.create(later);

        List<String> titles = a.inForce().stream().map(Announcements.Post::title).toList();
        assertEquals(List.of("Estamos melhorando o servidor", "Regras do chat", "Torneio sábado"), titles);
        now.addAndGet(HOUR);
        assertEquals("a agendada entra no horário", 4, a.inForce().size());
    }

    @Test public void expiredAndRemovedGoToTheOldListAndSurviveARestart() throws IOException {
        Announcements a = board();
        JsonObject soon = post("aviso", "Reinício", "Às 22h.");
        soon.addProperty("endsAt", now.get() + HOUR);
        Announcements.Post p = a.create(soon);
        Announcements.Post q = a.create(post("noticia", "Coleção nova", "Decks prontos."));
        assertTrue(a.remove(q.id()));
        assertFalse(a.remove("nao-existe"));

        Announcements reopened = board();
        assertEquals(1, reopened.inForce().size());
        now.addAndGet(HOUR);
        assertTrue(reopened.inForce().isEmpty());
        JsonObject admin = reopened.adminJson();
        assertEquals(0, admin.getAsJsonArray("publicacoes").size());
        assertEquals(2, admin.getAsJsonArray("antigas").size());
        assertEquals("a mais nova primeiro", p.id(), admin.getAsJsonArray("antigas").get(0).getAsJsonObject().get("id").getAsString());
    }

    @Test public void refusesWhatTheAdminScreenCannotShow() throws IOException {
        Announcements a = board();
        assertThrows(IllegalArgumentException.class, () -> a.create(post("propaganda", "T", "x")));
        assertThrows(IllegalArgumentException.class, () -> a.create(post("aviso", "   ", "x")));
        assertThrows(IllegalArgumentException.class, () -> a.create(post("aviso", "T", "")));
        assertThrows(IllegalArgumentException.class, () -> a.create(post("aviso", "x".repeat(Announcements.MAX_TITLE + 1), "x")));
        assertThrows(IllegalArgumentException.class, () -> a.create(post("aviso", "T", "x".repeat(Announcements.MAX_TEXT + 1))));
        JsonObject past = post("aviso", "T", "x");
        past.addProperty("endsAt", now.get() - 1);
        assertThrows(IllegalArgumentException.class, () -> a.create(past));
        JsonObject far = post("aviso", "T", "x");
        far.addProperty("startsAt", now.get() + Announcements.MAX_AHEAD_MS + 1);
        assertThrows(IllegalArgumentException.class, () -> a.create(far));
        assertTrue(a.inForce().isEmpty());
    }

    @Test public void textKeepsLineBreaksButNotControlCharacters() {
        assertEquals("Linha um\nLinha dois", Announcements.clean("  Linha um\r\nLinha dois\u0007 ", true));
        assertEquals("Título com quebra", Announcements.clean("Título\ncom\tquebra", false).replace("  ", " "));
        assertEquals("a\n\nb", Announcements.clean("a\n\n\n\n\nb", true));
    }

    @Test public void adminRoutesCreateEditAndRemove() throws IOException {
        Announcements a = board();
        Admin.Response created = a.handle("POST", "", "{\"kind\":\"comunicado\",\"title\":\"Oi\",\"text\":\"Texto\"}".getBytes(StandardCharsets.UTF_8));
        assertEquals(200, created.status());
        String id = json(created).get("id").getAsString();
        Admin.Response edited = a.handle("PUT", "/" + id, "{\"kind\":\"comunicado\",\"title\":\"Olá\",\"text\":\"Texto\",\"pinned\":true}".getBytes(StandardCharsets.UTF_8));
        assertEquals(200, edited.status());
        assertTrue(json(edited).get("pinned").getAsBoolean());
        assertEquals(404, a.handle("PUT", "/outro", "{\"kind\":\"aviso\",\"title\":\"x\",\"text\":\"y\"}".getBytes(StandardCharsets.UTF_8)).status());
        JsonObject list = json(a.handle("GET", "", new byte[0]));
        assertEquals("no-ar", list.getAsJsonArray("publicacoes").get(0).getAsJsonObject().get("state").getAsString());
        assertEquals(200, a.handle("DELETE", "/" + id, new byte[0]).status());
        assertTrue(a.inForce().isEmpty());
    }
}
