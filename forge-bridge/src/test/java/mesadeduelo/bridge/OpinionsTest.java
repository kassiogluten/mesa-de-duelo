package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class OpinionsTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private final AtomicLong now = new AtomicLong(Instant.parse("2026-12-04T15:00:00Z").toEpochMilli());
    private static final Set<String> ASPECTS = Set.of("bots", "ritmo", "visual");

    private static final String VALID = """
        {"v":1,"versao":"0.277.0","origem":"partida","formato":"commander","bots":true,"toque":false,"segredo":"fora",
         "cartas":[{"aspecto":"bots","zona":"campo","x":1},{"aspecto":"ritmo","zona":"cemiterio"},{"aspecto":"visual","zona":"exilio"}],
         "nota":"  O computador demora\\u0007 para passar a vez.\\nMas joga bem.  "}
        """;

    private static byte[] body(String json) { return json.getBytes(StandardCharsets.UTF_8); }
    private Path file() { return tmp.getRoot().toPath().resolve("opinioes.jsonl"); }
    private Opinions opinions() { return new Opinions(file(), now::get, ASPECTS); }
    private static JsonObject json(Admin.Response r) { return JsonParser.parseString(new String(r.body(), StandardCharsets.UTF_8)).getAsJsonObject(); }

    @Test public void keepsOnlyTheKnownFieldsAndAnswersWithTheScoreOfItsCards() {
        Opinions o = opinions();
        Admin.Response r = o.post(body(VALID), "1.1.1.1");
        assertEquals(200, r.status());
        JsonObject board = json(r).getAsJsonObject("placar");
        assertEquals(1, board.getAsJsonObject("bots").get("campo").getAsInt());
        assertEquals(1, board.getAsJsonObject("ritmo").get("cemiterio").getAsInt());
        assertEquals(0, board.getAsJsonObject("ritmo").get("campo").getAsInt());

        JsonObject saved = o.adminJson().getAsJsonArray("respostas").get(0).getAsJsonObject();
        assertTrue(saved.get("id").getAsString().length() >= 8);
        assertEquals("2026-12-04T15:00:00Z", saved.get("quando").getAsString());
        assertEquals("commander", saved.get("formato").getAsString());
        assertTrue(saved.get("bots").getAsBoolean());
        assertFalse("campo desconhecido sai", saved.has("segredo"));
        assertFalse("nada da carta além de aspecto e zona", saved.getAsJsonArray("cartas").get(0).getAsJsonObject().has("x"));
        assertEquals("caractere de controle vira espaço, a quebra de linha fica", "O computador demora  para passar a vez.\nMas joga bem.", saved.get("nota").getAsString());
        assertFalse("nada que identifique quem respondeu", saved.has("conta"));
    }

    @Test public void refusesUnknownCardsRepeatedCardsAndUnknownZones() {
        Opinions o = opinions();
        assertEquals(400, o.post(body("{\"origem\":\"menu\",\"cartas\":[{\"aspecto\":\"inventada\",\"zona\":\"campo\"}]}"), "1").status());
        assertEquals(400, o.post(body("{\"origem\":\"menu\",\"cartas\":[{\"aspecto\":\"bots\",\"zona\":\"campo\"},{\"aspecto\":\"bots\",\"zona\":\"exilio\"}]}"), "1").status());
        assertEquals(400, o.post(body("{\"origem\":\"menu\",\"cartas\":[{\"aspecto\":\"bots\",\"zona\":\"mao\"}]}"), "1").status());
        assertEquals(400, o.post(body("{\"origem\":\"menu\",\"cartas\":[]}"), "1").status());
        assertEquals(400, o.post(body("{\"origem\":\"praia\",\"cartas\":[{\"aspecto\":\"bots\",\"zona\":\"campo\"}]}"), "1").status());
        assertEquals(400, o.post(body("não é json"), "1").status());
        assertEquals(413, o.post(new byte[Opinions.MAX_BODY + 1], "1").status());
        assertEquals(0, o.size());
    }

    @Test public void limitsAnswersPerIp() {
        Opinions o = opinions();
        for (int i = 0; i < Opinions.MAX_PER_WINDOW; i++) assertEquals(200, o.post(body(VALID), "9.9.9.9").status());
        assertEquals(429, o.post(body(VALID), "9.9.9.9").status());
        assertEquals(200, o.post(body(VALID), "8.8.8.8").status());
        now.addAndGet(Opinions.WINDOW + 1);
        assertEquals(200, o.post(body(VALID), "9.9.9.9").status());
    }

    @Test public void thePublicScoreCountsOnlyTheLast90DaysAndTheAdminSeesEveryVersion() {
        Opinions o = opinions();
        o.post(body(VALID), "1");
        now.addAndGet(Opinions.SCORE_WINDOW + 86_400_000L);
        o.post(body(VALID.replace("0.277.0", "0.280.0").replace("\"aspecto\":\"bots\",\"zona\":\"campo\"", "\"aspecto\":\"bots\",\"zona\":\"cemiterio\"")), "2");
        JsonObject board = o.scoreboard(now.get(), null);
        assertEquals(0, board.getAsJsonObject("bots").get("campo").getAsInt());
        assertEquals(1, board.getAsJsonObject("bots").get("cemiterio").getAsInt());
        JsonObject admin = o.adminJson();
        assertEquals(2, admin.get("total").getAsInt());
        assertEquals(1, admin.getAsJsonObject("placar").getAsJsonObject("bots").get("campo").getAsInt());
        assertEquals(1, admin.getAsJsonObject("versoes").getAsJsonObject("0.277.0").getAsJsonObject("bots").get("campo").getAsInt());
        assertEquals(1, admin.getAsJsonObject("versoes").getAsJsonObject("0.280.0").getAsJsonObject("bots").get("cemiterio").getAsInt());
    }

    @Test public void answersSurviveARestartAndDeletingRewritesTheFile() throws Exception {
        Opinions o = opinions();
        o.post(body(VALID), "1");
        o.post(body(VALID), "2");
        assertEquals(2, Files.readAllLines(file()).size());
        String first = o.adminJson().getAsJsonArray("respostas").get(1).getAsJsonObject().get("id").getAsString();

        Opinions again = opinions();
        assertEquals(2, again.size());
        assertTrue(again.delete(first));
        assertFalse(again.delete(first));
        assertEquals(1, Files.readAllLines(file()).size());
        assertEquals(1, opinions().size());
    }

    @Test public void theBundledCardsAreTheSameTheTableDraws() {
        Set<String> ids = Opinions.bundledAspects();
        assertTrue(ids.contains("bots"));
        assertTrue(ids.contains("celular"));
        assertTrue(ids.size() >= 10);
    }
}
