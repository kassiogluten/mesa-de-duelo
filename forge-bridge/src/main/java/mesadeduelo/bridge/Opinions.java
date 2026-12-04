package mesadeduelo.bridge;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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
 * Opinião sobre a partida, na janela do fim do jogo (src/ui/matchOpinion.ts): "Como foi esta partida?", com Campo
 * (gostei), Cemitério (não gostei) ou Exílio (mais ou menos) e um comentário opcional.
 *
 *   POST /api/opinioes {zona, versao, formato, jogadores, bots, resultado, toque}   guarda o voto e devolve {id}
 *   POST /api/opinioes {id, nota}                                                  junta o comentário ao voto, uma vez, até
 *                                                                                  {@link #NOTE_WINDOW} depois dele
 *
 * O voto é refeito só com os campos conhecidos ({@link #normalize}) e não identifica ninguém: nada de conta, IP nem
 * user-agent. O IP serve só, como resumo em memória, para limitar quem manda sem parar. Cada voto (e cada voto que ganhou
 * comentário, de novo, inteiro) é uma linha de {@code opinioes.jsonl}; ao ler, a última linha de cada id vale. Os
 * {@link #MAX_MEMORY} mais novos ficam em memória para a área de admin (GET e DELETE opinioes, em {@link Admin}).
 * A versão completa, com o Pacote de opinião, está guardada na branch pacote-de-opiniao-completo (item 167 do ROADMAP).
 */
final class Opinions {
    static final String PATH = "/api/opinioes";
    static final int MAX_BODY = 8 * 1024;
    static final int MAX_NOTE = 600;
    static final int MAX_TEXT = 40;
    static final int MAX_MEMORY = 20_000;
    /** Os votos mais novos que a área de admin lista um a um. */
    static final int ADMIN_RECENT = 300;
    static final long NOTE_WINDOW = 60 * 60_000L;
    static final List<String> ZONES = List.of("campo", "cemiterio", "exilio");
    static final List<String> RESULTS = List.of("vitoria", "derrota", "empate");
    /** Por IP: voto e comentário de algumas partidas seguidas, nada além disso. */
    static final int MAX_PER_WINDOW = 12;
    static final long WINDOW = 60 * 60_000L;

    private final Path file;
    private final LongSupplier clock;
    private final FeedbackRateLimit limit = new FeedbackRateLimit(MAX_PER_WINDOW, WINDOW);
    private final SecureRandom random = new SecureRandom();
    /** Por id, do mais antigo ao mais novo. */
    private final LinkedHashMap<String, JsonObject> votes = new LinkedHashMap<>();

    Opinions(Path file, LongSupplier clock) {
        this.file = file;
        this.clock = clock;
        load();
    }

    /** Ao lado do funil, dos relatos e do histórico de partidas. */
    static Opinions inDir(Path dir) { return new Opinions(dir.resolve("opinioes.jsonl"), System::currentTimeMillis); }

    private synchronized void load() {
        if (!Files.isRegularFile(file)) return;
        try {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                if (line.isBlank()) continue;
                try {
                    JsonObject o = JsonParser.parseString(line).getAsJsonObject();
                    if (o.has("id") && o.has("zona")) votes.put(o.get("id").getAsString(), o);
                } catch (RuntimeException e) { /* uma linha cortada não derruba as outras */ }
            }
            trim();
        } catch (IOException | RuntimeException e) {
            Log.bridge().error("Opiniões: não li " + file + ": " + e);
        }
    }

    private void trim() {
        var it = votes.keySet().iterator();
        while (votes.size() > MAX_MEMORY && it.hasNext()) { it.next(); it.remove(); }
    }

    /** 200 ({id} do voto, ou {} do comentário); 400 inválido; 404 voto que não existe ou passou do prazo; 409 já comentado; 413; 429. */
    Admin.Response post(byte[] body, String ip) {
        if (body.length > MAX_BODY) return Admin.Response.error(413, "Opinião grande demais.");
        JsonObject in;
        try { in = JsonParser.parseString(new String(body, StandardCharsets.UTF_8)).getAsJsonObject(); }
        catch (RuntimeException e) { return Admin.Response.error(400, "Opinião inválida."); }
        long now = clock.getAsLong();
        String key = limit.key(ip);
        if (limit.exceeded(key, now)) return Admin.Response.error(429, "Opiniões demais. Tente de novo daqui a pouco.");
        try {
            if (in.has("id")) {
                String note = text(in, "nota", MAX_NOTE);
                if (note == null) throw new IllegalArgumentException("Comentário vazio.");
                limit.record(key, now);
                return note(text(in, "id", MAX_TEXT), note, now);
            }
            JsonObject vote = normalize(in);
            limit.record(key, now);
            JsonObject out = new JsonObject();
            out.addProperty("id", add(vote, now));
            return Admin.Response.json(200, out);
        } catch (IllegalArgumentException e) {
            return Admin.Response.error(400, "Opinião inválida.");
        }
    }

    /** Guarda um voto já normalizado, com id e data, numa linha nova do arquivo; devolve o id. */
    synchronized String add(JsonObject vote, long now) {
        JsonObject o = new JsonObject();
        String id = newId();
        o.addProperty("id", id);
        o.addProperty("quando", Instant.ofEpochMilli(now).toString());
        vote.entrySet().forEach(e -> o.add(e.getKey(), e.getValue()));
        votes.put(id, o);
        trim();
        append(o);
        return id;
    }

    private synchronized Admin.Response note(String id, String note, long now) {
        JsonObject o = id == null ? null : votes.get(id);
        if (o == null || now - Instant.parse(o.get("quando").getAsString()).toEpochMilli() > NOTE_WINDOW)
            return Admin.Response.error(404, "Não achei a sua opinião: vote de novo no fim da próxima partida.");
        if (o.has("nota")) return Admin.Response.error(409, "Esta opinião já tem comentário.");
        o.addProperty("nota", note);
        append(o);
        return Admin.Response.json(200, new JsonObject());
    }

    private void append(JsonObject o) {
        try {
            Files.createDirectories(file.getParent());
            Files.writeString(file, o + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException | RuntimeException e) {
            Log.bridge().error("Opiniões: não gravei em " + file + ": " + e);
        }
    }

    /** Apaga um voto (um comentário ofensivo, um teste); false se não havia. Reescreve o arquivo sem ele. */
    synchronized boolean delete(String id) {
        if (votes.remove(id) == null) return false;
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

    synchronized int size() { return votes.size(); }

    private String newId() {
        byte[] raw = new byte[5];
        while (true) {
            random.nextBytes(raw);
            String id = HexFormat.of().formatHex(raw);
            if (!votes.containsKey(id)) return id;
        }
    }

    /** Para a área de admin: {total, versoes: {versao: {campo, cemiterio, exilio}}, respostas: os {@link #ADMIN_RECENT} votos mais novos}. */
    synchronized JsonObject adminJson() {
        Map<String, JsonObject> byVersion = new LinkedHashMap<>();
        List<JsonObject> all = new ArrayList<>(votes.values());
        JsonArray recent = new JsonArray();
        for (int i = all.size() - 1; i >= 0; i--) {
            JsonObject v = all.get(i);
            String version = v.has("versao") ? v.get("versao").getAsString() : "?";
            JsonObject c = byVersion.computeIfAbsent(version, k -> { JsonObject z = new JsonObject(); ZONES.forEach(n -> z.addProperty(n, 0)); return z; });
            String zone = v.get("zona").getAsString();
            c.addProperty(zone, c.get(zone).getAsInt() + 1);
            if (recent.size() < ADMIN_RECENT) recent.add(v.deepCopy());
        }
        JsonObject versions = new JsonObject();
        byVersion.forEach(versions::add);
        JsonObject o = new JsonObject();
        o.addProperty("total", votes.size());
        o.add("versoes", versions);
        o.add("respostas", recent);
        return o;
    }

    // ---------- validação ----------

    /** Refaz o voto só com os campos conhecidos; IllegalArgumentException se algo não cabe. */
    static JsonObject normalize(JsonObject in) {
        JsonObject out = new JsonObject();
        String zone = text(in, "zona", MAX_TEXT);
        if (zone == null || !ZONES.contains(zone)) throw new IllegalArgumentException("Zona desconhecida.");
        String version = text(in, "versao", MAX_TEXT);
        if (version != null) out.addProperty("versao", version);
        out.addProperty("zona", zone);
        String format = text(in, "formato", MAX_TEXT);
        if (format != null) out.addProperty("formato", format);
        JsonElement players = in.get("jogadores");
        if (players != null && !players.isJsonNull()) {
            if (!players.isJsonPrimitive() || !players.getAsJsonPrimitive().isNumber()) throw new IllegalArgumentException("jogadores deve ser número.");
            int n = players.getAsInt();
            if (n < 1 || n > 8) throw new IllegalArgumentException("jogadores fora da faixa.");
            out.addProperty("jogadores", n);
        }
        Boolean bots = bool(in, "bots");
        if (bots != null) out.addProperty("bots", bots);
        String result = text(in, "resultado", MAX_TEXT);
        if (result != null) {
            if (!RESULTS.contains(result)) throw new IllegalArgumentException("Resultado desconhecido.");
            out.addProperty("resultado", result);
        }
        Boolean touch = bool(in, "toque");
        out.addProperty("toque", touch != null && touch);
        return out;
    }

    private static Boolean bool(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return null;
        if (!e.isJsonPrimitive() || !e.getAsJsonPrimitive().isBoolean()) throw new IllegalArgumentException(key + " deve ser verdadeiro ou falso.");
        return e.getAsBoolean();
    }

    /** Texto sem caracteres de controle (o comentário guarda as quebras de linha) e sem espaços nas pontas, cortado em max; null se ausente ou vazio. */
    private static String text(JsonObject o, String key, int max) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return null;
        if (!e.isJsonPrimitive() || !e.getAsJsonPrimitive().isString()) throw new IllegalArgumentException(key + " deve ser texto.");
        String s = e.getAsString().replaceAll("[\\p{Cntrl}&&[^\\n]]", " ").strip();
        if (s.isEmpty()) return null;
        return s.length() > max ? s.substring(0, max) : s;
    }

    /** Depois do agregador de 64 KB: OPTIONS (CORS) e POST em /api/opinioes, respondidos na hora. */
    final class Handler extends ChannelInboundHandlerAdapter {
        @Override public void channelRead(ChannelHandlerContext ctx, Object msg) {
            if (!(msg instanceof FullHttpRequest req) || !PATH.equals(new QueryStringDecoder(req.uri()).path())) {
                ctx.fireChannelRead(msg);
                return;
            }
            try {
                if (req.method() == HttpMethod.OPTIONS) { Admin.respond(ctx, new Admin.Response(204, null, new byte[0])); return; }
                if (req.method() != HttpMethod.POST) { Admin.respond(ctx, Admin.Response.error(405, "Use POST.")); return; }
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
