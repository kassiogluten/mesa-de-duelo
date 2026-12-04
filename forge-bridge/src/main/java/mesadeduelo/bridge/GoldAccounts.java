package mesadeduelo.bridge;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import mesadeduelo.bridge.Admin.Response;

/**
 * A aba Contas Ouro da área de admin (item 162): só o admin faz uma conta virar Ouro, com data de fim opcional.
 *
 *   GET contas                      {ouro: [...], recentes: [...]}: as contas Ouro (vencidas também) e as que jogaram
 *                                   por último (do histórico do mês mais recente)
 *   GET contas?busca=texto          {contas: [...]}: as contas com o texto no apelido, no nome ou no começo do id
 *   PUT contas/{id}/nivel {nivel, ate?, nota?}   nivel "ouro" (ate em ms desde 1970; sem ate, vale até tirar) ou
 *                                   "prata" (tira o Ouro); devolve a conta
 *
 * Cada conta vem como {id, apelido, nome, nivel, nivelAte?, nivelEm?, nivelNota?, vencido?}.
 */
final class GoldAccounts {
    static final int MAX_RESULTS = 30;
    static final int NOTE_MAX = 200;

    private final Accounts accounts;
    /** Histórico das partidas, para as contas que jogaram por último; null sem ele. */
    private final MatchHistory history;

    GoldAccounts(Accounts accounts, MatchHistory history) { this.accounts = accounts; this.history = history; }

    /** {@code rest} é o que vem depois de "contas" ("" ou "/{id}/nivel"). */
    Response handle(String method, String rest, Map<String, String> query, byte[] body) throws IOException {
        if (!accounts.enabled()) return Response.error(404, "Contas desligadas: defina MESA_GOOGLE_CLIENT_ID no servidor.");
        if (rest.isEmpty()) {
            if (!"GET".equals(method)) return Response.error(405, "Use GET.");
            String search = query.getOrDefault("busca", "").strip();
            return Response.json(200, search.isEmpty() ? overview() : search(search));
        }
        String[] parts = rest.substring(1).split("/");
        if (parts.length != 2 || !parts[1].equals("nivel")) return Response.error(404, "Rota desconhecida das contas.");
        if (!"PUT".equals(method)) return Response.error(405, "Use PUT.");
        if (!parts[0].matches("[0-9a-f]{64}")) return Response.error(400, "Conta inválida.");
        JsonObject in;
        try { in = JsonParser.parseString(new String(body, StandardCharsets.UTF_8)).getAsJsonObject(); }
        catch (RuntimeException e) { return Response.error(400, "Mande {nivel, ate?, nota?}."); }
        AccountLevel level = AccountLevel.parse(text(in, "nivel"));
        if (level != AccountLevel.OURO && level != AccountLevel.PRATA) return Response.error(400, "O nível é ouro ou prata.");
        long now = accounts.now(), until;
        try { until = in.has("ate") && !in.get("ate").isJsonNull() ? in.get("ate").getAsLong() : 0; }
        catch (RuntimeException e) { return Response.error(400, "Data de fim inválida."); }
        if (level == AccountLevel.OURO && until != 0 && until <= now) return Response.error(400, "A data de fim já passou.");
        String note = text(in, "nota");
        if (note != null && note.length() > NOTE_MAX) return Response.error(400, "A nota passou de " + NOTE_MAX + " caracteres.");
        String id = parts[0];
        JsonObject saved = accounts.edit(id, a -> { AccountLevel.set(a, level, until, note, now); return summary(id, a, now); });
        if (saved == null) return Response.error(404, "Conta não encontrada.");
        Log.bridge().info("Admin: uma conta " + (level == AccountLevel.OURO ? "virou Ouro" : "deixou de ser Ouro"));
        return Response.json(200, saved);
    }

    private JsonObject overview() throws IOException {
        long now = accounts.now();
        List<JsonObject> gold = new ArrayList<>();
        accounts.forEachAccount((id, a) -> { if ("ouro".equals(text(a, "nivel"))) gold.add(summary(id, a, now)); });
        gold.sort((x, y) -> Long.compare(y.has("nivelEm") ? y.get("nivelEm").getAsLong() : 0, x.has("nivelEm") ? x.get("nivelEm").getAsLong() : 0));
        JsonObject o = new JsonObject();
        o.add("ouro", array(gold));
        o.add("recentes", array(recent(now)));
        return o;
    }

    /** As contas que jogaram por último, da partida mais recente para trás, sem repetir. */
    private List<JsonObject> recent(long now) throws IOException {
        MatchHistory h = history;
        Map<String, Boolean> seen = new LinkedHashMap<>();
        if (h != null) {
            for (String month : h.months()) {
                for (JsonElement m : h.read(month)) {
                    if (!m.isJsonObject() || !m.getAsJsonObject().has("players")) continue;
                    for (JsonElement p : m.getAsJsonObject().getAsJsonArray("players")) {
                        String account = p.isJsonObject() ? text(p.getAsJsonObject(), "account") : null;
                        if (account != null) seen.putIfAbsent(account, true);
                    }
                    if (seen.size() >= MAX_RESULTS) break;
                }
                if (seen.size() >= MAX_RESULTS) break;
            }
        }
        List<JsonObject> out = new ArrayList<>();
        Map<String, JsonObject> byId = new LinkedHashMap<>();
        if (!seen.isEmpty()) accounts.forEachAccount((id, a) -> { if (seen.containsKey(id)) byId.put(id, summary(id, a, now)); });
        for (String id : seen.keySet()) if (byId.containsKey(id)) out.add(byId.get(id));
        return out;
    }

    private JsonObject search(String text) throws IOException {
        long now = accounts.now();
        String needle = text.toLowerCase(Locale.ROOT);
        List<JsonObject> found = new ArrayList<>();
        accounts.forEachAccount((id, a) -> {
            if (found.size() >= MAX_RESULTS) return;
            JsonObject s = summary(id, a, now);
            if (id.startsWith(needle) || contains(s, "apelido", needle) || contains(s, "nome", needle)) found.add(s);
        });
        JsonObject o = new JsonObject();
        o.add("contas", array(found));
        return o;
    }

    static JsonObject summary(String id, JsonObject a, long now) {
        JsonObject s = new JsonObject();
        s.addProperty("id", id);
        String nickname = Accounts.nickname(a);
        if (nickname != null) s.addProperty("apelido", nickname);
        JsonObject profile = a.has("perfil") && a.get("perfil").isJsonObject() ? a.getAsJsonObject("perfil") : new JsonObject();
        String name = text(profile, "nome");
        if (name != null) s.addProperty("nome", name);
        AccountLevel level = AccountLevel.of(a, now);
        s.addProperty("nivel", level.key());
        if ("ouro".equals(text(a, "nivel"))) {
            long until = AccountLevel.until(a);
            if (until > 0) s.addProperty("nivelAte", until);
            if (a.has("nivelEm")) s.add("nivelEm", a.get("nivelEm"));
            if (a.has("nivelNota")) s.add("nivelNota", a.get("nivelNota"));
            if (level != AccountLevel.OURO) s.addProperty("vencido", true);
        }
        return s;
    }

    private static boolean contains(JsonObject s, String key, String needle) {
        String v = text(s, key);
        return v != null && v.toLowerCase(Locale.ROOT).contains(needle);
    }

    private static JsonArray array(List<JsonObject> list) { JsonArray a = new JsonArray(); list.forEach(a::add); return a; }

    private static String text(JsonObject o, String key) {
        try { return o.has(key) && o.get(key).isJsonPrimitive() ? o.get(key).getAsString() : null; }
        catch (RuntimeException e) { return null; }
    }
}
