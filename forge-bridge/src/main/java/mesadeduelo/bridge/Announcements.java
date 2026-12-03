package mesadeduelo.bridge;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Iterator;
import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.LongSupplier;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * Publicações do painel de avisos (aviso, comunicado, notícia, informação), escritas pelo admin e guardadas em
 * {@code <dir>/avisos.json}; as que passam do fim, ou que o admin tira do ar, vão para {@code avisos-antigos.jsonl}.
 *
 * Só texto: a mesa escapa tudo e transforma em link só os endereços https. Uma publicação vale de {@code startsAt}
 * até {@code endsAt} (0: até ser tirada do ar); a lista sai com as fixadas primeiro e depois da mais nova para a mais
 * antiga. Spec em docs/spec-painel-avisos.md.
 */
final class Announcements {
    static final Set<String> KINDS = Set.of("aviso", "comunicado", "noticia", "informacao");
    static final int MAX_TITLE = 80;
    static final int MAX_TEXT = 1_000;
    /** Publicações em vigor ou agendadas ao mesmo tempo. */
    static final int MAX_POSTS = 50;
    /** Quantas antigas a área de admin mostra. */
    static final int OLD_SHOWN = 50;
    /** Até quando dá para agendar o começo. */
    static final long MAX_AHEAD_MS = 90 * 86_400_000L;

    record Post(String id, String kind, String title, String text, long startsAt, long endsAt, boolean pinned,
                long createdAt, long updatedAt) {
        boolean inForce(long now) { return startsAt <= now && (endsAt == 0 || endsAt > now); }
        boolean expired(long now) { return endsAt > 0 && endsAt <= now; }

        JsonObject json() {
            JsonObject o = new JsonObject();
            o.addProperty("id", id);
            o.addProperty("kind", kind);
            o.addProperty("title", title);
            o.addProperty("text", text);
            o.addProperty("startsAt", startsAt);
            if (endsAt > 0) o.addProperty("endsAt", endsAt);
            if (pinned) o.addProperty("pinned", true);
            return o;
        }

        /** O que fica no arquivo: o mesmo da mesa, mais as datas de criação e de edição. */
        JsonObject stored() {
            JsonObject o = json();
            o.addProperty("createdAt", createdAt);
            o.addProperty("updatedAt", updatedAt);
            return o;
        }

        static Post from(JsonObject o) {
            return new Post(o.get("id").getAsString(), o.get("kind").getAsString(), o.get("title").getAsString(),
                o.get("text").getAsString(), o.get("startsAt").getAsLong(), o.has("endsAt") ? o.get("endsAt").getAsLong() : 0,
                o.has("pinned") && o.get("pinned").getAsBoolean(), o.has("createdAt") ? o.get("createdAt").getAsLong() : 0,
                o.has("updatedAt") ? o.get("updatedAt").getAsLong() : 0);
        }
    }

    private static final Comparator<Post> ORDER = Comparator.comparing((Post p) -> !p.pinned())
        .thenComparing(Comparator.comparingLong(Post::startsAt).reversed());

    private final Path file;
    private final Path archive;
    private final LongSupplier clock;
    private final List<Post> posts = new ArrayList<>();
    private final AtomicLong ids = new AtomicLong();

    Announcements(Path dir, LongSupplier clock) throws IOException {
        Files.createDirectories(dir);
        this.file = dir.resolve("avisos.json");
        this.archive = dir.resolve("avisos-antigos.jsonl");
        this.clock = clock;
        load();
    }

    static Announcements inDir(Path dir) throws IOException { return new Announcements(dir, System::currentTimeMillis); }

    /** As publicações em vigor agora, na ordem da mesa; as vencidas vão para o arquivo das antigas. */
    synchronized List<Post> inForce() {
        long now = clock.getAsLong();
        archiveExpired(now);
        return posts.stream().filter(p -> p.inForce(now)).sorted(ORDER).toList();
    }

    /** A lista da rota pública. */
    JsonArray publicJson() {
        JsonArray a = new JsonArray();
        for (Post p : inForce()) a.add(p.json());
        return a;
    }

    /** {publicacoes: em vigor e agendadas, antigas: as últimas que saíram do ar, da mais nova para a mais antiga}. */
    synchronized JsonObject adminJson() {
        long now = clock.getAsLong();
        archiveExpired(now);
        JsonObject o = new JsonObject();
        JsonArray current = new JsonArray();
        posts.stream().sorted(ORDER).forEach(p -> {
            JsonObject j = p.stored();
            j.addProperty("state", p.inForce(now) ? "no-ar" : "agendada");
            current.add(j);
        });
        o.add("publicacoes", current);
        o.add("antigas", oldPosts());
        return o;
    }

    /** POST publicacoes: cria a publicação. */
    synchronized Post create(JsonObject body) {
        if (posts.size() >= MAX_POSTS) throw new IllegalArgumentException("Há publicações demais no ar ou agendadas: tire alguma do ar antes.");
        long now = clock.getAsLong();
        Post p = parse(body, Long.toString(now, 36) + "-" + ids.incrementAndGet(), now, now);
        posts.add(p);
        save();
        Log.bridge().info("Avisos: publicação %s criada (%s): %s", p.id(), p.kind(), p.title());
        return p;
    }

    /** PUT publicacoes/{id}: troca tudo da publicação, mantendo a data de criação. */
    synchronized Post update(String id, JsonObject body) {
        int i = indexOf(id);
        if (i < 0) return null;
        Post old = posts.get(i);
        Post p = parse(body, id, old.createdAt(), clock.getAsLong());
        posts.set(i, p);
        save();
        Log.bridge().info("Avisos: publicação %s editada", id);
        return p;
    }

    /** DELETE publicacoes/{id}: tira do ar agora; ela continua na lista das antigas. */
    synchronized boolean remove(String id) {
        int i = indexOf(id);
        if (i < 0) return false;
        Post p = posts.remove(i);
        long now = clock.getAsLong();
        append(new Post(p.id(), p.kind(), p.title(), p.text(), p.startsAt(), Math.min(p.endsAt() == 0 ? now : p.endsAt(), now), p.pinned(), p.createdAt(), now));
        save();
        Log.bridge().info("Avisos: publicação %s tirada do ar", id);
        return true;
    }

    /** As rotas da área de admin: {@code rest} é "" (lista e criar) ou "/{id}" (editar e tirar do ar). */
    Admin.Response handle(String method, String rest, byte[] body) {
        if (rest.isEmpty()) {
            return switch (method) {
                case "GET" -> Admin.Response.json(200, adminJson());
                case "POST" -> Admin.Response.json(200, create(object(body)).stored());
                default -> Admin.Response.error(405, "Use GET ou POST.");
            };
        }
        String id = rest.substring(1);
        return switch (method) {
            case "PUT" -> {
                Post p = update(id, object(body));
                yield p == null ? Admin.Response.error(404, "Publicação " + id + " não encontrada.") : Admin.Response.json(200, p.stored());
            }
            case "DELETE" -> remove(id) ? Admin.Response.json(200, adminJson()) : Admin.Response.error(404, "Publicação " + id + " não encontrada.");
            default -> Admin.Response.error(405, "Use PUT ou DELETE.");
        };
    }

    private static JsonObject object(byte[] body) {
        try {
            JsonElement e = JsonParser.parseString(new String(body, StandardCharsets.UTF_8));
            if (e.isJsonObject()) return e.getAsJsonObject();
        } catch (RuntimeException ignored) { /* cai na mensagem abaixo */ }
        throw new IllegalArgumentException("Mande {kind, title, text, startsAt?, endsAt?, pinned?}.");
    }

    /** Confere e limpa o que o admin mandou; recusa com a mensagem que a área de admin mostra. */
    private Post parse(JsonObject o, String id, long createdAt, long now) {
        String kind = string(o, "kind");
        if (!KINDS.contains(kind)) throw new IllegalArgumentException("Escolha o tipo: aviso, comunicado, notícia ou informação.");
        String title = clean(string(o, "title"), false);
        if (title.isEmpty()) throw new IllegalArgumentException("Escreva o título.");
        if (title.length() > MAX_TITLE) throw new IllegalArgumentException("O título pode ter até " + MAX_TITLE + " caracteres.");
        String text = clean(string(o, "text"), true);
        if (text.isEmpty()) throw new IllegalArgumentException("Escreva o texto.");
        if (text.length() > MAX_TEXT) throw new IllegalArgumentException("O texto pode ter até " + MAX_TEXT + " caracteres.");
        long startsAt = number(o, "startsAt");
        if (startsAt <= 0) startsAt = now;
        if (startsAt > now + MAX_AHEAD_MS) throw new IllegalArgumentException("O começo pode ser marcado até 90 dias à frente.");
        long endsAt = number(o, "endsAt");
        if (endsAt < 0) endsAt = 0;
        if (endsAt > 0 && endsAt <= Math.max(startsAt, now)) throw new IllegalArgumentException("O fim precisa ser depois do começo e de agora.");
        boolean pinned = o.has("pinned") && o.get("pinned").isJsonPrimitive() && o.get("pinned").getAsBoolean();
        return new Post(id, kind, title, text, startsAt, endsAt, pinned, createdAt, now);
    }

    private static String string(JsonObject o, String key) {
        JsonElement e = o.get(key);
        return e != null && e.isJsonPrimitive() ? e.getAsString() : "";
    }

    private static long number(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return 0;
        try { return e.getAsLong(); }
        catch (RuntimeException ex) { throw new IllegalArgumentException("Data inválida em " + key + "."); }
    }

    /** Tira caracteres de controle (o texto guarda as quebras de linha; o título, não) e espaços nas pontas. */
    static String clean(String s, boolean keepLines) {
        StringBuilder b = new StringBuilder(s.length());
        s.replace("\r\n", "\n").codePoints().forEach(c -> {
            if (c == '\n' && keepLines) b.append('\n');
            else if (c == '\t' || c == '\n') b.append(' ');
            else if (!Character.isISOControl(c)) b.appendCodePoint(c);
        });
        return b.toString().replaceAll("\n{3,}", "\n\n").strip();
    }

    private int indexOf(String id) {
        for (int i = 0; i < posts.size(); i++) if (posts.get(i).id().equals(id)) return i;
        return -1;
    }

    private void archiveExpired(long now) {
        boolean changed = false;
        for (Iterator<Post> it = posts.iterator(); it.hasNext(); ) {
            Post p = it.next();
            if (p.expired(now)) { it.remove(); append(p); changed = true; }
        }
        if (changed) save();
    }

    /** As últimas antigas, da mais nova para a mais antiga. */
    private JsonArray oldPosts() {
        JsonArray a = new JsonArray();
        if (!Files.exists(archive)) return a;
        try {
            List<String> lines = Files.readAllLines(archive, StandardCharsets.UTF_8);
            for (int i = lines.size() - 1; i >= 0 && a.size() < OLD_SHOWN; i--) {
                if (lines.get(i).isBlank()) continue;
                try { a.add(JsonParser.parseString(lines.get(i)).getAsJsonObject()); }
                catch (RuntimeException ignored) { /* linha cortada por uma queda no meio da gravação */ }
            }
        } catch (IOException e) {
            Log.bridge().warn("Avisos: não deu para ler as publicações antigas: " + e);
        }
        return a;
    }

    private void append(Post p) {
        try {
            Files.writeString(archive, p.stored() + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException e) {
            Log.bridge().warn("Avisos: não deu para guardar a publicação antiga " + p.id() + ": " + e);
        }
    }

    private void load() throws IOException {
        if (!Files.exists(file)) return;
        JsonElement all;
        try { all = JsonParser.parseString(Files.readString(file, StandardCharsets.UTF_8)); }
        catch (RuntimeException e) { Log.bridge().warn("Avisos: arquivo ilegível, começando vazio: " + e); return; }
        if (!all.isJsonObject() || !all.getAsJsonObject().has("publicacoes")) return;
        for (JsonElement e : all.getAsJsonObject().getAsJsonArray("publicacoes")) {
            try { posts.add(Post.from(e.getAsJsonObject())); }
            catch (RuntimeException ex) { Log.bridge().warn("Avisos: publicação ilegível ignorada: " + ex); }
        }
    }

    /** Grava num temporário e renomeia; uma falha fica no log e as publicações seguem valendo na memória. */
    private void save() {
        JsonObject all = new JsonObject();
        JsonArray a = new JsonArray();
        for (Post p : posts) a.add(p.stored());
        all.add("publicacoes", a);
        try {
            Path tmp = Files.createTempFile(file.getParent(), ".gravando-", ".tmp");
            try {
                Files.writeString(tmp, all.toString(), StandardCharsets.UTF_8);
                Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } finally {
                Files.deleteIfExists(tmp);
            }
        } catch (IOException e) {
            Log.bridge().warn("Avisos: não deu para gravar as publicações: " + e);
        }
    }
}
