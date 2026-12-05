package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonObject;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class PollTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private final AtomicLong now = new AtomicLong(Instant.parse("2026-12-04T15:00:00Z").toEpochMilli());
    /** Duas sessões de conta; qualquer outro token não vale. */
    private static final Map<String, String> SESSIONS = Map.of("token-a", "conta-a", "token-b", "conta-b");
    private static final String A = "Bearer token-a", B = "Bearer token-b";

    private Poll poll(Path file) {
        Poll p = new Poll(file, now::get);
        p.accounts(SESSIONS::get);
        return p;
    }

    private static byte[] body(String json) { return json.getBytes(StandardCharsets.UTF_8); }

    @Test public void onlyAccountsVoteAndChangingTheVoteReplacesIt() throws Exception {
        Path file = tmp.getRoot().toPath().resolve("enquete.json");
        Poll poll = poll(file);
        assertEquals("sem conta", 401, poll.handle(body("{\"opcoes\":[\"bots\"]}"), "1.1.1.1", null));
        assertEquals("sessão que não vale", 401, poll.handle(body("{\"opcoes\":[\"bots\"]}"), "1.1.1.1", "Bearer outro"));
        assertNull(poll.mine(null));
        assertTrue(poll.mine(A).get("voto").isJsonNull());

        assertEquals(204, poll.handle(body("{\"opcoes\":[\"desempenho\",\"outro\",\"bots\",\"nada\"],\"outro\":\"  Modo draft  \"}"), "1.1.1.1", A));
        assertEquals(204, poll.handle(body("{\"opcoes\":[\"desempenho\",\"recurso\"],\"recurso\":\"Espectador\"}"), "2.2.2.2", B));
        now.addAndGet(60_000);
        // A mesma conta muda o voto, de outro aparelho: o antigo some.
        assertEquals(204, poll.handle(body("{\"opcoes\":[\"celular\",\"outro\"],\"outro\":\"Chat por voz\"}"), "3.3.3.3", A));

        JsonObject mine = poll.mine(A).getAsJsonObject("voto");
        assertEquals("[\"celular\",\"outro\"]", mine.get("opcoes").toString());
        assertEquals("Chat por voz", mine.get("outro").getAsString());

        JsonObject json = poll(file).adminJson();
        assertEquals(2, json.get("votos").getAsInt());
        JsonObject count = json.getAsJsonObject("contagem");
        assertEquals(1, count.get("desempenho").getAsInt());
        assertEquals(0, count.get("bots").getAsInt());
        assertEquals(1, count.get("celular").getAsInt());
        assertEquals(1, count.get("outro").getAsInt());
        assertEquals(1, count.get("recurso").getAsInt());
        var texts = json.getAsJsonArray("textos");
        assertEquals(2, texts.size());
        assertEquals("o mais novo primeiro", "Chat por voz", texts.get(0).getAsJsonObject().get("outro").getAsString());
        assertEquals("Espectador", texts.get(1).getAsJsonObject().get("recurso").getAsString());
        String saved = Files.readString(file);
        assertFalse("sem IP no arquivo", saved.contains("1.1.1.1"));
        assertFalse("sem o id da conta no arquivo", saved.contains("conta-a"));

        assertTrue(poll.delete(Poll.voteId("conta-b")));
        assertEquals(1, poll.adminJson().get("votos").getAsInt());
        assertTrue(poll.mine(B).get("voto").isJsonNull());
    }

    @Test public void refusesEmptyOrInvalidVotes() {
        Poll poll = poll(tmp.getRoot().toPath().resolve("enquete.json"));
        assertEquals("Outro sem texto não conta", 400, poll.handle(body("{\"opcoes\":[\"outro\"],\"outro\":\"  \"}"), "1.1.1.1", A));
        assertEquals(400, poll.handle(body("{\"opcoes\":[]}"), "1.1.1.1", A));
        assertEquals(400, poll.handle(body("nada"), "1.1.1.1", A));
        assertEquals(0, poll.adminJson().get("votos").getAsInt());
    }

    @Test public void limitsVotesPerIp() {
        Poll poll = poll(tmp.getRoot().toPath().resolve("enquete.json"));
        for (int i = 0; i < Poll.MAX_PER_WINDOW; i++)
            assertEquals(204, poll.handle(body("{\"opcoes\":[\"bots\"]}"), "1.1.1.1", A));
        assertEquals(429, poll.handle(body("{\"opcoes\":[\"bots\"]}"), "1.1.1.1", A));
        assertEquals(204, poll.handle(body("{\"opcoes\":[\"bots\"]}"), "2.2.2.2", B));
    }
}
