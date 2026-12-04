package mesadeduelo.bridge;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.function.LongSupplier;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * Quem silenciou quem no chat da partida, a contagem de cada conta silenciada e as contas com o chat bloqueado pelo
 * admin, num arquivo só ({@code <dir>/chat-moderacao.json}):
 *
 * <pre>
 * {"silencios": {conta que silenciou: {conta silenciada: {em, nome}}},
 *  "marcas":    {conta silenciada: {conta que silenciou: última vez em ms}},
 *  "bloqueados": {conta: desde quando em ms}}
 * </pre>
 *
 * Os silêncios valem até a pessoa desfazer (em Silenciados, no menu da conta); as marcas ficam mesmo depois de desfeito,
 * para a área de admin ver quem já foi silenciado por muitas contas diferentes. Apagar a conta apaga tudo dela.
 */
final class ChatModeration {
    static final long RECENT_MILLIS = 30 * 86_400_000L;
    /** Uma conta não guarda mais que isso de silenciados: o mais antigo sai. */
    static final int MAX_MUTES = 500;

    private record Mute(long at, String name) { }

    private final Path file;
    private final LongSupplier clock;
    private final Map<String, Map<String, Mute>> mutes = new HashMap<>();
    private final Map<String, Map<String, Long>> marks = new HashMap<>();
    private final Map<String, Long> blocked = new HashMap<>();

    ChatModeration(Path file, LongSupplier clock) throws IOException {
        this.file = file; this.clock = clock;
        load();
    }

    static ChatModeration inDir(Path dir) throws IOException {
        Files.createDirectories(dir);
        return new ChatModeration(dir.resolve("chat-moderacao.json"), System::currentTimeMillis);
    }

    /** As contas que {@code muter} silenciou. */
    synchronized Set<String> mutedBy(String muter) {
        Map<String, Mute> m = muter == null ? null : mutes.get(muter);
        return m == null ? Set.of() : Set.copyOf(m.keySet());
    }

    synchronized boolean isMuted(String muter, String muted) {
        Map<String, Mute> m = muter == null ? null : mutes.get(muter);
        return m != null && m.containsKey(muted);
    }

    /** Silencia (ou desfaz); {@code name} é o nome que a pessoa usava na mesa, para a lista de Silenciados. */
    synchronized void mute(String muter, String muted, String name, boolean on) {
        if (muter == null || muted == null || muter.equals(muted)) return;
        long now = clock.getAsLong();
        if (on) {
            Map<String, Mute> mine = mutes.computeIfAbsent(muter, k -> new LinkedHashMap<>());
            mine.remove(muted);
            mine.put(muted, new Mute(now, name == null ? "" : name));
            while (mine.size() > MAX_MUTES) mine.remove(mine.keySet().iterator().next());
            marks.computeIfAbsent(muted, k -> new HashMap<>()).put(muter, now);
        } else {
            Map<String, Mute> mine = mutes.get(muter);
            if (mine == null || mine.remove(muted) == null) return;
            if (mine.isEmpty()) mutes.remove(muter);
        }
        save();
    }

    synchronized boolean blocked(String account) { return account != null && blocked.containsKey(account); }

    /** O admin bloqueia (ou libera) o chat da conta. */
    synchronized void block(String account, boolean on) {
        if (on ? blocked.putIfAbsent(account, clock.getAsLong()) == null : blocked.remove(account) != null) save();
    }

    /** {silenciados: [{id, nome, em}]}: a lista do menu da conta, os mais recentes primeiro. */
    synchronized JsonObject listOf(String muter) {
        JsonArray list = new JsonArray();
        Map<String, Mute> mine = mutes.getOrDefault(muter, Map.of());
        mine.entrySet().stream().sorted((a, b) -> Long.compare(b.getValue().at(), a.getValue().at())).forEach(e -> {
            JsonObject o = new JsonObject();
            o.addProperty("id", e.getKey()); o.addProperty("nome", e.getValue().name()); o.addProperty("em", e.getValue().at());
            list.add(o);
        });
        JsonObject out = new JsonObject();
        out.add("silenciados", list);
        return out;
    }

    /**
     * {contas: [...]}: as contas já silenciadas ou bloqueadas, com por quantas contas diferentes (desde o começo e nos
     * últimos 30 dias), quantas ainda silenciam agora, a última vez e o bloqueio. Ordem: as dos últimos 30 dias primeiro.
     */
    synchronized JsonObject adminJson(Function<String, String> nickname) {
        long now = clock.getAsLong();
        Set<String> all = new HashSet<>(marks.keySet());
        all.addAll(blocked.keySet());
        Map<String, Integer> active = new HashMap<>();
        mutes.values().forEach(m -> m.keySet().forEach(muted -> active.merge(muted, 1, Integer::sum)));
        JsonArray list = new JsonArray();
        all.stream().map(account -> {
            Map<String, Long> by = marks.getOrDefault(account, Map.of());
            JsonObject o = new JsonObject();
            o.addProperty("conta", account);
            String nick = nickname.apply(account);
            if (nick != null) o.addProperty("apelido", nick);
            o.addProperty("contas", by.size());
            o.addProperty("contas30", (int) by.values().stream().filter(t -> now - t <= RECENT_MILLIS).count());
            o.addProperty("ativos", active.getOrDefault(account, 0));
            by.values().stream().mapToLong(Long::longValue).max().ifPresent(t -> o.addProperty("ultimo", t));
            Long since = blocked.get(account);
            o.addProperty("bloqueado", since != null);
            if (since != null) o.addProperty("bloqueadoEm", since);
            return o;
        }).sorted((a, b) -> {
            int c = Integer.compare(b.get("contas30").getAsInt(), a.get("contas30").getAsInt());
            if (c != 0) return c;
            c = Integer.compare(b.get("contas").getAsInt(), a.get("contas").getAsInt());
            return c != 0 ? c : Long.compare(b.has("ultimo") ? b.get("ultimo").getAsLong() : 0, a.has("ultimo") ? a.get("ultimo").getAsLong() : 0);
        }).forEach(list::add);
        JsonObject out = new JsonObject();
        out.add("contas", list);
        return out;
    }

    /** A conta foi apagada: some dos dois lados e do bloqueio. */
    synchronized void forget(String account) {
        boolean changed = mutes.remove(account) != null | marks.remove(account) != null | blocked.remove(account) != null;
        for (Map<String, Mute> m : mutes.values()) changed |= m.remove(account) != null;
        for (Map<String, Long> m : marks.values()) changed |= m.remove(account) != null;
        mutes.values().removeIf(Map::isEmpty);
        marks.values().removeIf(Map::isEmpty);
        if (changed) save();
    }

    // ---------- Disco ----------

    private void load() throws IOException {
        if (!Files.isRegularFile(file)) return;
        JsonObject all = JsonParser.parseString(Files.readString(file)).getAsJsonObject();
        for (Map.Entry<String, JsonElement> e : object(all, "silencios").entrySet()) {
            Map<String, Mute> mine = new LinkedHashMap<>();
            object(e.getValue(), null).entrySet().stream()
                .sorted((a, b) -> Long.compare(a.getValue().getAsJsonObject().get("em").getAsLong(), b.getValue().getAsJsonObject().get("em").getAsLong()))
                .forEach(m -> {
                    JsonObject o = m.getValue().getAsJsonObject();
                    mine.put(m.getKey(), new Mute(o.get("em").getAsLong(), o.has("nome") ? o.get("nome").getAsString() : ""));
                });
            if (!mine.isEmpty()) mutes.put(e.getKey(), mine);
        }
        for (Map.Entry<String, JsonElement> e : object(all, "marcas").entrySet()) {
            Map<String, Long> by = new HashMap<>();
            object(e.getValue(), null).entrySet().forEach(m -> by.put(m.getKey(), m.getValue().getAsLong()));
            if (!by.isEmpty()) marks.put(e.getKey(), by);
        }
        object(all, "bloqueados").entrySet().forEach(e -> blocked.put(e.getKey(), e.getValue().getAsLong()));
    }

    private static JsonObject object(JsonElement parent, String key) {
        JsonElement e = key == null ? parent : parent.getAsJsonObject().get(key);
        return e != null && e.isJsonObject() ? e.getAsJsonObject() : new JsonObject();
    }

    /** Grava num temporário e renomeia; uma falha fica no log e a moderação segue valendo na memória. */
    private void save() {
        JsonObject all = new JsonObject();
        JsonObject m = new JsonObject();
        mutes.forEach((muter, list) -> {
            JsonObject o = new JsonObject();
            list.forEach((muted, mute) -> { JsonObject x = new JsonObject(); x.addProperty("em", mute.at()); x.addProperty("nome", mute.name()); o.add(muted, x); });
            m.add(muter, o);
        });
        all.add("silencios", m);
        JsonObject k = new JsonObject();
        marks.forEach((muted, by) -> { JsonObject o = new JsonObject(); by.forEach(o::addProperty); k.add(muted, o); });
        all.add("marcas", k);
        JsonObject b = new JsonObject();
        blocked.forEach(b::addProperty);
        all.add("bloqueados", b);
        try {
            Path tmp = Files.createTempFile(file.getParent(), ".gravando-", ".tmp");
            try {
                Files.writeString(tmp, all.toString());
                Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } finally {
                Files.deleteIfExists(tmp);
            }
        } catch (IOException e) {
            Log.bridge().warn("Chat: não deu para gravar a moderação: " + e);
        }
    }

    /** GET silenciados e DELETE silenciados/{id}. */
    static Admin.Response mutedRoute(ChatModeration c, String method, String account, String[] parts) {
        if (parts.length == 1 && "GET".equals(method)) {
            if (c != null) return Admin.Response.json(200, c.listOf(account));
            JsonObject empty = new JsonObject(); empty.add("silenciados", new com.google.gson.JsonArray());
            return Admin.Response.json(200, empty);
        }
        if (parts.length == 2 && "DELETE".equals(method)) {
            if (!parts[1].matches("[0-9a-f]{64}")) return Admin.Response.error(400, "Conta inválida.");
            if (c != null) c.mute(account, parts[1], null, false);
            return Admin.Response.json(200, new JsonObject());
        }
        return Admin.Response.error(405, "Use GET ou DELETE.");
    }
}
