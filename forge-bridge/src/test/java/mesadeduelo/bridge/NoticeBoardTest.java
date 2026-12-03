package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** GET /api/avisos junta o estado do servidor, o aviso, as publicações e os horários; a área de admin mexe nelas. */
public class NoticeBoardTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private final AtomicLong now = new AtomicLong(1_800_000_000_000L);

    private static JsonObject json(Admin.Response r) { return JsonParser.parseString(new String(r.body(), StandardCharsets.UTF_8)).getAsJsonObject(); }
    private static byte[] body(String s) { return s.getBytes(StandardCharsets.UTF_8); }

    private NoticeBoard board(ServerNotice notice) throws IOException {
        ServerStatus status = new ServerStatus(() -> 0.1, () -> 0, () -> 10, now::get);
        Announcements posts = new Announcements(tmp.newFolder("avisos").toPath(), now::get);
        MatchHistory history = new MatchHistory(tmp.newFolder("partidas").toPath());
        return new NoticeBoard(posts, status, notice, history, now::get);
    }

    @Test public void theHomeScreenGetsEverythingInOneAnswer() throws IOException {
        ServerNotice notice = new ServerNotice(now::get);
        NoticeBoard b = board(notice);
        JsonObject empty = b.json();
        assertEquals("tranquilo", empty.getAsJsonObject("status").get("level").getAsString());
        assertTrue(empty.get("notice").isJsonNull());
        assertEquals(0, empty.getAsJsonArray("posts").size());
        b.refreshHours();
        assertTrue("sem histórico, sem horários", b.json().get("hours").isJsonNull());

        notice.set("Reinício hoje à noite.", 0);
        JsonObject post = new JsonObject();
        post.addProperty("kind", "comunicado"); post.addProperty("title", "Estamos melhorando o servidor"); post.addProperty("text", "Obrigado!");
        b.posts().create(post);
        JsonObject full = b.json();
        assertEquals("Reinício hoje à noite.", full.getAsJsonObject("notice").get("text").getAsString());
        JsonObject first = full.getAsJsonArray("posts").get(0).getAsJsonObject();
        assertEquals("Estamos melhorando o servidor", first.get("title").getAsString());
        assertFalse("a mesa não recebe as datas internas", first.has("createdAt"));
    }

    @Test public void adminRoutesNeedLoginAndReachThePostsAndTheStatus() throws IOException {
        Admin admin = new Admin(new FeedbackStore(tmp.newFolder("relatos").toPath(), 1L << 30, java.time.Duration.ofDays(90), 0), "abre-te", now::get);
        String auth = "Bearer " + json(admin.handle("POST", "login", null, body("{\"password\":\"abre-te\"}"), "ip")).get("token").getAsString();
        assertEquals("sem o painel ligado", 404, admin.handle("GET", "publicacoes", auth, new byte[0], "ip").status());
        admin.board(board(null));
        assertEquals(401, admin.handle("GET", "publicacoes", null, new byte[0], "ip").status());
        Admin.Response created = admin.handle("POST", "publicacoes", auth, body("{\"kind\":\"noticia\",\"title\":\"Torneio\",\"text\":\"Sábado.\"}"), "ip");
        assertEquals(200, created.status());
        String id = json(created).get("id").getAsString();
        assertEquals(1, json(admin.handle("GET", "publicacoes", auth, new byte[0], "ip")).getAsJsonArray("publicacoes").size());
        assertEquals(400, admin.handle("POST", "publicacoes", auth, body("{\"kind\":\"noticia\"}"), "ip").status());
        assertEquals(200, admin.handle("DELETE", "publicacoes/" + id, auth, new byte[0], "ip").status());
        JsonObject status = json(admin.handle("GET", "status", auth, new byte[0], "ip"));
        assertEquals("tranquilo", status.get("level").getAsString());
        assertEquals(10, status.get("limit").getAsInt());
    }
}
