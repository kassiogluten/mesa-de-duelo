package mesadeduelo.bridge;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.LongSupplier;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import io.netty.buffer.ByteBufUtil;
import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.ChannelInboundHandlerAdapter;
import io.netty.handler.codec.http.FullHttpRequest;
import io.netty.handler.codec.http.HttpMethod;
import io.netty.handler.codec.http.QueryStringDecoder;

/**
 * Pacote de opinião (src/opinion.ts): o jogador manda cartas, cada uma uma parte da mesa, para o Campo (gostei), o
 * Cemitério (não gostei) ou o Exílio (não usei), com um lembrete opcional em texto.
 *
 *   POST /api/opinioes   guarda a resposta e devolve {placar}: os votos das cartas dela nos últimos 90 dias, de todos
 *   GET  /api/opinioes   {placar} de todas as cartas, nos últimos 90 dias
 *
 * As cartas válidas vêm de shared/opinion-aspects.json (o mesmo da mesa). A resposta é refeita só com os campos
 * conhecidos ({@link #normalize}) e não identifica ninguém: nada de conta, IP nem user-agent. O IP serve só, como resumo
 * em memória, para limitar quem manda sem parar. Cada resposta é uma linha de {@code opinioes.jsonl}; as
 * {@link #MAX_MEMORY} mais novas ficam em memória para o placar e a área de admin (GET e DELETE opinioes, em {@link Admin}).
 */
final class Opinions {
    static final String PATH = "/api/opinioes";
    static final int MAX_BODY = 8 * 1024;
    static final int MAX_NOTE = 600;
    static final int MAX_CARDS = 8;
    static final int MAX_TEXT = 40;
    static final int MAX_MEMORY = 20_000;
    /** As respostas mais novas que a área de admin lista uma a uma. */
    static final int ADMIN_RECENT = 300;
    static final long SCORE_WINDOW = 90L * 86_400_000L;
    static final List<String> ZONES = List.of("campo", "cemiterio", "exilio");
    static final List<String> ORIGINS = List.of("partida", "menu");
    /** Por IP: um pacote ou outro seguido, nada além disso. */
    static final int MAX_PER_WINDOW = 6;
    static final long WINDOW = 60 * 60_000L;

    private final Path file;
    private final LongSupplier clock;
    private final Set<String> aspects;
    private final FeedbackRateLimit limit = new FeedbackRateLimit(MAX_PER_WINDOW, WINDOW);
    private final SecureRandom random = new SecureRandom();
    /** Do mais novo (primeiro) ao mais antigo. */
    private final ArrayDeque<JsonObject> answers = new ArrayDeque<>();

    Opinions(Path file, LongSupplier clock, Set<String> aspects) {
        this.file = file;
        this.clock = clock;
        this.aspects = aspects;
        load();
    }

    /** Ao lado do funil, dos relatos e do histórico de partidas, com as cartas de shared/opinion-aspects.json. */
    static Opinions inDir(Path dir) { return new Opinions(dir.resolve("opinioes.jsonl"), System::currentTimeMillis, bundledAspects()); }

    /** O id de cada carta do Pacote de opinião, na ordem do arquivo. */
    static Set<String> bundledAspects() {
        try (InputStream in = Opinions.class.getResourceAsStream("/opinion-aspects.json")) {
            if (in == null) throw new IllegalStateException("opinion-aspects.json fora do pacote");
            Set<String> ids = new LinkedHashSet<>();
            for (JsonElement e : JsonParser.parseReader(new InputStreamReader(in, StandardCharsets.UTF_8)).getAsJsonObject().getAsJsonArray("aspectos"))
                ids.add(e.getAsJsonObject().get("id").getAsString());
            return ids;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private synchronized void load() {
        if (!Files.isRegularFile(file)) return;
        try {
            List<String> lines = Files.readAllLines(file, StandardCharsets.UTF_8);
            for (int i = lines.size() - 1; i >= 0 && answers.size() < MAX_MEMORY; i--) {
                String line = lines.get(i).strip();
                if (line.isEmpty()) continue;
                try {
                    JsonObject o = JsonParser.parseString(line).getAsJsonObject();
                    if (o.has("id") && o.has("cartas")) answers.addLast(o);
                } catch (RuntimeException e) { /* uma linha cortada não derruba as outras */ }
            }
        } catch (IOException | RuntimeException e) {
            Log.bridge().error("Opiniões: não li " + file + ": " + e);
        }
    }

    /** 200 com {placar}; 400 corpo inválido; 413 corpo grande demais; 429 IP mandando demais. */
    Admin.Response post(byte[] body, String ip) {
        if (body.length > MAX_BODY) return Admin.Response.error(413, "Resposta grande demais.");
        JsonObject answer;
        try { answer = normalize(JsonParser.parseString(new String(body, StandardCharsets.UTF_8)), aspects); }
        catch (RuntimeException e) { return Admin.Response.error(400, "Resposta inválida."); }
        long now = clock.getAsLong();
        String key = limit.key(ip);
        if (limit.exceeded(key, now)) return Admin.Response.error(429, "Respostas demais. Tente de novo daqui a pouco.");
        limit.record(key, now);
        add(answer, now);
        List<String> mine = new ArrayList<>();
        answer.getAsJsonArray("cartas").forEach(c -> mine.add(c.getAsJsonObject().get("aspecto").getAsString()));
        JsonObject out = new JsonObject();
        out.add("placar", scoreboard(now, mine));
        return Admin.Response.json(200, out);
    }

    /** Guarda uma resposta já normalizada, com id e data, numa linha nova do arquivo. */
    synchronized void add(JsonObject answer, long now) {
        JsonObject o = new JsonObject();
        o.addProperty("id", newId());
        o.addProperty("quando", Instant.ofEpochMilli(now).toString());
        answer.entrySet().forEach(e -> o.add(e.getKey(), e.getValue()));
        answers.addFirst(o);
        while (answers.size() > MAX_MEMORY) answers.removeLast();
        try {
            Files.createDirectories(file.getParent());
            Files.writeString(file, o + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException | RuntimeException e) {
            Log.bridge().error("Opiniões: não gravei em " + file + ": " + e);
        }
    }

    /** Apaga uma resposta (um lembrete ofensivo, um teste); false se não havia. Reescreve o arquivo sem ela. */
    synchronized boolean delete(String id) {
        boolean removed = answers.removeIf(o -> id.equals(o.get("id").getAsString()));
        if (!removed) return false;
        try {
            List<String> kept = new ArrayList<>();
            if (Files.isRegularFile(file))
                for (String line : Files.readAllLines(file, StandardCharsets.UTF_8))
                    if (!line.isBlank() && !line.contains("\"id\":\"" + id + "\"")) kept.add(line);
            Path tmp = file.resolveSibling(file.getFileName() + ".tmp");
            Files.write(tmp, kept, StandardCharsets.UTF_8);
            Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException | RuntimeException e) {
            Log.bridge().error("Opiniões: não reescrevi " + file + ": " + e);
        }
        return true;
    }

    synchronized int size() { return answers.size(); }

    private String newId() {
        byte[] raw = new byte[5];
        while (true) {
            random.nextBytes(raw);
            String id = HexFormat.of().formatHex(raw);
            if (answers.stream().noneMatch(o -> o.get("id").getAsString().equals(id))) return id;
        }
    }

    private static JsonObject emptyCounts() {
        JsonObject c = new JsonObject();
        ZONES.forEach(z -> c.addProperty(z, 0));
        return c;
    }

    private static void count(JsonObject board, JsonObject answer, Collection<String> only) {
        for (JsonElement e : answer.getAsJsonArray("cartas")) {
            JsonObject card = e.getAsJsonObject();
            String aspect = card.get("aspecto").getAsString(), zone = card.get("zona").getAsString();
            if (only != null && !only.contains(aspect)) continue;
            if (!board.has(aspect)) board.add(aspect, emptyCounts());
            JsonObject c = board.getAsJsonObject(aspect);
            c.addProperty(zone, c.get(zone).getAsInt() + 1);
        }
    }

    /** {aspecto: {campo, cemiterio, exilio}} nos últimos 90 dias; {@code only} null conta todas as cartas. */
    synchronized JsonObject scoreboard(long now, Collection<String> only) {
        JsonObject board = new JsonObject();
        for (JsonObject a : answers) {
            if (now - Instant.parse(a.get("quando").getAsString()).toEpochMilli() > SCORE_WINDOW) break;
            count(board, a, only);
        }
        return board;
    }

    /**
     * Para a área de admin: {total, placar (desde o começo), versoes: {versao: placar}, respostas: as
     * {@link #ADMIN_RECENT} mais novas}. As respostas contam só as que estão em memória (as {@link #MAX_MEMORY} mais novas).
     */
    synchronized JsonObject adminJson() {
        JsonObject all = new JsonObject();
        Map<String, JsonObject> byVersion = new LinkedHashMap<>();
        JsonArray recent = new JsonArray();
        for (JsonObject a : answers) {
            count(all, a, null);
            String version = a.has("versao") && !a.get("versao").isJsonNull() ? a.get("versao").getAsString() : "?";
            count(byVersion.computeIfAbsent(version, v -> new JsonObject()), a, null);
            if (recent.size() < ADMIN_RECENT) recent.add(a.deepCopy());
        }
        JsonObject versions = new JsonObject();
        byVersion.forEach(versions::add);
        JsonObject o = new JsonObject();
        o.addProperty("total", answers.size());
        o.add("placar", all);
        o.add("versoes", versions);
        o.add("respostas", recent);
        return o;
    }

    // ---------- validação ----------

    /** Refaz a resposta só com os campos conhecidos; IllegalArgumentException se algo não cabe. */
    static JsonObject normalize(JsonElement json, Set<String> aspects) {
        if (json == null || !json.isJsonObject()) throw new IllegalArgumentException("Mande um objeto.");
        JsonObject in = json.getAsJsonObject(), out = new JsonObject();
        String origin = text(in, "origem", MAX_TEXT);
        if (origin == null || !ORIGINS.contains(origin)) throw new IllegalArgumentException("Origem desconhecida.");
        JsonElement list = in.get("cartas");
        if (list == null || !list.isJsonArray() || list.getAsJsonArray().isEmpty() || list.getAsJsonArray().size() > MAX_CARDS)
            throw new IllegalArgumentException("Cartas inválidas.");
        JsonArray cards = new JsonArray();
        Set<String> seen = new LinkedHashSet<>();
        for (JsonElement e : list.getAsJsonArray()) {
            if (!e.isJsonObject()) throw new IllegalArgumentException("Carta inválida.");
            String aspect = text(e.getAsJsonObject(), "aspecto", MAX_TEXT), zone = text(e.getAsJsonObject(), "zona", MAX_TEXT);
            if (aspect == null || !aspects.contains(aspect) || !seen.add(aspect)) throw new IllegalArgumentException("Carta desconhecida ou repetida.");
            if (zone == null || !ZONES.contains(zone)) throw new IllegalArgumentException("Zona desconhecida.");
            JsonObject c = new JsonObject();
            c.addProperty("aspecto", aspect);
            c.addProperty("zona", zone);
            cards.add(c);
        }
        String version = text(in, "versao", MAX_TEXT);
        if (version != null) out.addProperty("versao", version);
        out.addProperty("origem", origin);
        String format = text(in, "formato", MAX_TEXT);
        if (format != null) out.addProperty("formato", format);
        Boolean bots = bool(in, "bots");
        if (bots != null) out.addProperty("bots", bots);
        Boolean touch = bool(in, "toque");
        out.addProperty("toque", touch != null && touch);
        out.add("cartas", cards);
        String note = text(in, "nota", MAX_NOTE);
        if (note != null) out.addProperty("nota", note);
        return out;
    }

    private static Boolean bool(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return null;
        if (!e.isJsonPrimitive() || !e.getAsJsonPrimitive().isBoolean()) throw new IllegalArgumentException(key + " deve ser verdadeiro ou falso.");
        return e.getAsBoolean();
    }

    /** Texto sem caracteres de controle (a nota guarda as quebras de linha) e sem espaços nas pontas, cortado em max; null se ausente ou vazio. */
    private static String text(JsonObject o, String key, int max) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return null;
        if (!e.isJsonPrimitive() || !e.getAsJsonPrimitive().isString()) throw new IllegalArgumentException(key + " deve ser texto.");
        String s = e.getAsString().replaceAll("[\\p{Cntrl}&&[^\\n]]", " ").strip();
        if (s.isEmpty()) return null;
        return s.length() > max ? s.substring(0, max) : s;
    }

    /** Depois do agregador de 64 KB: OPTIONS (CORS), GET e POST em /api/opinioes, respondidos na hora. */
    final class Handler extends ChannelInboundHandlerAdapter {
        @Override public void channelRead(ChannelHandlerContext ctx, Object msg) {
            if (!(msg instanceof FullHttpRequest req) || !PATH.equals(new QueryStringDecoder(req.uri()).path())) {
                ctx.fireChannelRead(msg);
                return;
            }
            try {
                if (req.method() == HttpMethod.OPTIONS) { Admin.respond(ctx, new Admin.Response(204, null, new byte[0])); return; }
                if (req.method() == HttpMethod.GET) {
                    JsonObject out = new JsonObject();
                    out.add("placar", scoreboard(clock.getAsLong(), null));
                    Admin.respond(ctx, Admin.Response.json(200, out));
                    return;
                }
                if (req.method() != HttpMethod.POST) { Admin.respond(ctx, Admin.Response.error(405, "Use GET ou POST.")); return; }
                String ip = req.headers().get("X-Real-IP");
                if (ip == null || ip.isBlank())
                    ip = ctx.channel().remoteAddress() instanceof InetSocketAddress a && a.getAddress() != null ? a.getAddress().getHostAddress() : "?";
                Admin.respond(ctx, post(ByteBufUtil.getBytes(req.content()), ip));
            } finally {
                req.release();
            }
        }
    }
}
