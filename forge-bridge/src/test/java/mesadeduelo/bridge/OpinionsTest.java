package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class OpinionsTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private final AtomicLong now = new AtomicLong(Instant.parse("2026-12-04T15:00:00Z").toEpochMilli());

    private static final String VOTE = """
        {"v":1,"versao":"0.277.0","zona":"cemiterio","formato":"commander","jogadores":4,"bots":true,"resultado":"derrota","toque":false,"segredo":"fora"}
        """;

    private static byte[] body(String json) { return json.getBytes(StandardCharsets.UTF_8); }
    private Path file() { return tmp.getRoot().toPath().resolve("opinioes.jsonl"); }
    private Opinions opinions() { return new Opinions(file(), now::get); }
    private static JsonObject json(Admin.Response r) { return JsonParser.parseString(new String(r.body(), StandardCharsets.UTF_8)).getAsJsonObject(); }
    private static JsonObject newest(Opinions o) { return o.adminJson().getAsJsonArray("respostas").get(0).getAsJsonObject(); }
    private String vote(Opinions o, String ip) { Admin.Response r = o.post(body(VOTE), ip); assertEquals(200, r.status()); return json(r).get("id").getAsString(); }
    private static String note(String id, String text) { return "{\"id\":\"" + id + "\",\"nota\":\"" + text + "\"}"; }

    @Test public void keepsOnlyTheKnownFieldsAndAnswersWithTheId() {
        Opinions o = opinions();
        String id = vote(o, "1");
        JsonObject saved = newest(o);
        assertEquals(id, saved.get("id").getAsString());
        assertEquals("2026-12-04T15:00:00Z", saved.get("quando").getAsString());
        assertEquals("cemiterio", saved.get("zona").getAsString());
        assertEquals(4, saved.get("jogadores").getAsInt());
        assertEquals("derrota", saved.get("resultado").getAsString());
        assertFalse("campo desconhecido sai", saved.has("segredo"));
    }

    @Test public void refusesUnknownZonesResultsAndPlayerCounts() {
        Opinions o = opinions();
        assertEquals(400, o.post(body("{\"zona\":\"mao\"}"), "1").status());
        assertEquals(400, o.post(body("{\"zona\":\"campo\",\"resultado\":\"talvez\"}"), "1").status());
        assertEquals(400, o.post(body("{\"zona\":\"campo\",\"jogadores\":40}"), "1").status());
        assertEquals(400, o.post(body("{}"), "1").status());
        assertEquals(400, o.post(body("não é json"), "1").status());
        assertEquals(413, o.post(new byte[Opinions.MAX_BODY + 1], "1").status());
        assertEquals(0, o.size());
    }

    @Test public void theCommentJoinsTheVoteOnceAndOnlyForAWhile() {
        Opinions o = opinions();
        String id = vote(o, "1");
        assertEquals(400, o.post(body(note(id, "   ")), "1").status());
        assertEquals(200, o.post(body(note(id, "Os bots demoram\\u0007 demais.\\nMas foi legal.")), "1").status());
        assertEquals("Os bots demoram  demais.\nMas foi legal.", newest(o).get("nota").getAsString());
        assertEquals(409, o.post(body(note(id, "de novo")), "1").status());
        assertEquals(404, o.post(body(note("inventado", "oi")), "1").status());
        String late = vote(o, "1");
        now.addAndGet(Opinions.NOTE_WINDOW + 1);
        assertEquals(404, o.post(body(note(late, "tarde")), "1").status());
    }

    @Test public void limitsPerIp() {
        Opinions o = opinions();
        for (int i = 0; i < Opinions.MAX_PER_WINDOW; i++) vote(o, "9.9.9.9");
        assertEquals(429, o.post(body(VOTE), "9.9.9.9").status());
        vote(o, "8.8.8.8");
        now.addAndGet(Opinions.WINDOW + 1);
        vote(o, "9.9.9.9");
    }

    @Test public void theAdminCountsEachVersionAndTheNewestComeFirst() {
        Opinions o = opinions();
        vote(o, "1");
        o.post(body(VOTE.replace("0.277.0", "0.280.0").replace("cemiterio", "campo")), "1");
        JsonObject admin = o.adminJson();
        assertEquals(2, admin.get("total").getAsInt());
        assertEquals(1, admin.getAsJsonObject("versoes").getAsJsonObject("0.277.0").get("cemiterio").getAsInt());
        assertEquals(1, admin.getAsJsonObject("versoes").getAsJsonObject("0.280.0").get("campo").getAsInt());
        assertEquals("0.280.0", admin.getAsJsonArray("respostas").get(0).getAsJsonObject().get("versao").getAsString());
    }

    @Test public void votesAndCommentsSurviveARestartAndDeletingRewritesTheFile() throws Exception {
        Opinions o = opinions();
        String first = vote(o, "1");
        o.post(body(note(first, "comentário")), "1");
        vote(o, "2");
        assertEquals("o voto comentado ganha uma linha nova", 3, Files.readAllLines(file()).size());

        Opinions again = opinions();
        assertEquals(2, again.size());
        assertEquals("comentário", again.adminJson().getAsJsonArray("respostas").get(1).getAsJsonObject().get("nota").getAsString());
        assertTrue(again.delete(first));
        assertFalse(again.delete(first));
        assertEquals(1, Files.readAllLines(file()).size());
        assertEquals(1, opinions().size());
    }
}
