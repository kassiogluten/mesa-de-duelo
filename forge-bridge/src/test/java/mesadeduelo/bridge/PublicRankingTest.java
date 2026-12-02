package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class PublicRankingTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();

    private static JsonObject match(String mode, String end, Integer winner, String... players) {
        StringBuilder sb = new StringBuilder("{\"endedAt\":\"2026-12-01T10:00:00Z\",\"format\":\"commander\",\"mode\":\"" + mode + "\",\"end\":\"" + end + "\",\"winner\":" + winner + ",\"players\":[");
        for (int i = 0; i < players.length; i++) sb.append(i > 0 ? "," : "").append(players[i]);
        return JsonParser.parseString(sb.append("]}").toString()).getAsJsonObject();
    }
    private static String seat(String account, String commander, String colors) {
        return "{\"name\":\"apelido da sala\",\"ai\":false" + (account == null ? "" : ",\"account\":\"" + account + "\"")
            + ",\"deck\":\"Nome livre do deck\",\"colors\":\"" + colors + "\"" + (commander == null ? "" : ",\"commander\":\"" + commander + "\"") + "}";
    }
    private static final String AI = "{\"ai\":true,\"deck\":\"Burn\",\"colors\":\"R\"}";
    private static final Map<String, String> NAMES = Map.of("ana", "Ana", "bia", "Bia", "caio", "Caio");
    private static final PublicRanking.Names SHOWN = NAMES::get;

    @Test public void onlyAccountsThatWonWithTheCurrentNameAndTheFavoriteCommander() {
        List<JsonObject> matches = List.of(
            match("rede", "concluida", 0, seat("ana", "Atraxa, Praetors' Voice", "WUBG"), seat("bia", "Krenko, Mob Boss", "R")),
            match("rede", "concluida", 0, seat("ana", "Atraxa, Praetors' Voice", "WUBG"), seat(null, null, "G")),
            match("rede", "concedida", 1, seat("ana", "Edgar Markov", "WBR"), seat("bia", "Krenko, Mob Boss", "R")),
            match("rede", "queda", null, seat("bia", "Krenko, Mob Boss", "R"), seat("caio", null, "U")),
            match("rede", "concluida", null, seat("caio", null, "U"), seat("ana", "Atraxa, Praetors' Voice", "WUBG")),
            match("ia", "concluida", 0, seat("caio", null, "U"), AI));
        JsonArray rede = PublicRanking.top(matches, "rede", SHOWN);
        assertEquals("Caio não venceu em rede; quem jogou sem conta não entra", 2, rede.size());
        JsonObject ana = rede.get(0).getAsJsonObject();
        assertEquals(1, ana.get("posicao").getAsInt());
        assertEquals("o nome da conta, não o da sala", "Ana", ana.get("nome").getAsString());
        assertEquals(2, ana.get("vitorias").getAsInt()); assertEquals(4, ana.get("partidas").getAsInt());
        assertEquals(1, ana.get("derrotas").getAsInt()); assertEquals(1, ana.get("empates").getAsInt());
        assertEquals(50, ana.get("taxa").getAsInt());
        assertEquals("Atraxa, Praetors' Voice", ana.get("comandante").getAsString());
        assertEquals("WUBG", ana.get("cores").getAsString());
        assertFalse("nem o código da conta nem o nome do deck saem", ana.toString().contains("\"ana\"") || ana.toString().contains("Nome livre"));
        JsonObject bia = rede.get(1).getAsJsonObject();
        assertEquals("a queda fica de fora", 2, bia.get("partidas").getAsInt());

        JsonArray ia = PublicRanking.top(matches, "ia", SHOWN);
        assertEquals(1, ia.size());
        assertEquals("Caio", ia.get(0).getAsJsonObject().get("nome").getAsString());
        assertFalse("fora do Commander, só as cores", ia.get(0).getAsJsonObject().has("comandante"));
        assertEquals("U", ia.get(0).getAsJsonObject().get("cores").getAsString());
    }

    @Test public void hiddenAccountsLeaveTheirPlaceToTheNext() {
        List<JsonObject> matches = List.of(
            match("rede", "concluida", 0, seat("ana", null, "G"), seat("bia", null, "R")),
            match("rede", "concluida", 0, seat("ana", null, "G"), seat("bia", null, "R")),
            match("rede", "concluida", 0, seat("bia", null, "R"), seat("caio", null, "U")));
        JsonArray rede = PublicRanking.top(matches, "rede", account -> account.equals("ana") ? null : NAMES.get(account));
        assertEquals(1, rede.size());
        assertEquals("Bia", rede.get(0).getAsJsonObject().get("nome").getAsString());
        assertEquals(1, rede.get(0).getAsJsonObject().get("posicao").getAsInt());
    }

    @Test public void tiesGoToTheBetterRate() {
        List<JsonObject> matches = List.of(
            match("rede", "concluida", 0, seat("ana", null, "G"), seat("bia", null, "R")),
            match("rede", "concluida", 0, seat("bia", null, "R"), seat("caio", null, "U")),
            match("rede", "concluida", 0, seat("caio", null, "U"), seat("ana", null, "G")));
        JsonArray rede = PublicRanking.top(matches, "rede", SHOWN);
        assertEquals(3, rede.size());
        List<JsonObject> more = new java.util.ArrayList<>(matches);
        more.add(match("rede", "concluida", 1, seat("ana", null, "G"), seat("bia", null, "R")));
        JsonArray after = PublicRanking.top(more, "rede", SHOWN);
        assertEquals("duas vitórias", "Bia", after.get(0).getAsJsonObject().get("nome").getAsString());
        assertEquals("uma vitória em duas partidas vence uma em três", "Caio", after.get(1).getAsJsonObject().get("nome").getAsString());
    }

    @Test public void currentMonthAndAllTimeFromTheHistoryWithCache() throws Exception {
        MatchHistory history = new MatchHistory(tmp.newFolder("partidas").toPath());
        Files.writeString(history.dir().resolve("2026-11.jsonl"), match("rede", "concluida", 0, seat("ana", null, "G"), seat("bia", null, "R")) + "\n", StandardCharsets.UTF_8);
        Files.writeString(history.dir().resolve("2026-12.jsonl"), match("rede", "concluida", 1, seat("ana", null, "G"), seat("bia", null, "R")) + "\n", StandardCharsets.UTF_8);
        AtomicLong now = new AtomicLong(java.time.Instant.parse("2026-12-02T12:00:00Z").toEpochMilli());
        String[] hidden = {null};
        PublicRanking ranking = new PublicRanking(history, a -> a.equals(hidden[0]) ? null : NAMES.get(a), now::get);
        JsonObject o = ranking.json();
        assertEquals("2026-12", o.get("mes").getAsString());
        assertEquals("Bia", o.getAsJsonObject("mesAtual").getAsJsonArray("rede").get(0).getAsJsonObject().get("nome").getAsString());
        assertEquals(1, o.getAsJsonObject("mesAtual").getAsJsonArray("rede").size());
        assertEquals(2, o.getAsJsonObject("tudo").getAsJsonArray("rede").size());
        assertEquals(0, o.getAsJsonObject("tudo").getAsJsonArray("ia").size());

        hidden[0] = "bia";
        assertSame("guardado por alguns minutos", o, ranking.json());
        ranking.invalidate();
        assertEquals("quem se escondeu sai na hora", 0, ranking.json().getAsJsonObject("mesAtual").getAsJsonArray("rede").size());
    }
}
