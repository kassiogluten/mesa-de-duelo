package mesadeduelo.bridge;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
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
 * A enquete "O que devemos melhorar?" (página /enquete, tela inicial e fim da partida): só quem entrou na conta vota,
 * em POST /api/enquete {opcoes, recurso?, outro?} com o token da sessão; um voto por conta, e votar de novo troca o voto.
 * GET /api/enquete, com o token, devolve o voto da conta ({voto: {...} | null}), para a página mostrar as respostas e
 * deixar mudar. Fica num arquivo {@code enquete.json} ao lado do funil: as opções marcadas, os textos de "Recurso novo"
 * e de "Outro", a data e um resumo do id da conta (para o arquivo da enquete não ter o id da conta), sem IP. O IP serve
 * só, como resumo em memória, para limitar quem manda votos sem parar. A área de admin lê a contagem e os textos em
 * GET /api/admin/enquete e apaga um voto em DELETE /api/admin/enquete/{id}.
 */
final class Poll {
    static final String PATH = "/api/enquete";
    /** As opções, na ordem da página (src/poll.ts, que tests/poll.test.mjs confere). */
    static final List<String> OPTIONS = List.of("desempenho", "recurso", "bots", "decks", "formatos", "celular", "visual", "regras", "torneios", "pc", "outro");
    static final int MAX_TEXT = 500;
    static final int MAX_VOTES = 50_000;
    static final int MAX_BODY = 4 * 1024;
    /** Por IP: dá para votar de vários aparelhos da casa e trocar o voto algumas vezes, nada além disso. */
    static final int MAX_PER_WINDOW = 15;
    static final long WINDOW = 10 * 60_000L;

    record Vote(List<String> options, String feature, String other, long at) {}

    private final Path file;
    private final LongSupplier clock;
    private final FeedbackRateLimit limit = new FeedbackRateLimit(MAX_PER_WINDOW, WINDOW);
    /** Token da sessão → conta; null sem contas ligadas ou com sessão que não vale. */
    private volatile Function<String, String> accountOfToken = t -> null;
    /** Id do voto → voto, na ordem em que chegaram (o voto trocado vai para o fim). */
    private final LinkedHashMap<String, Vote> votes = new LinkedHashMap<>();

    Poll(Path file, LongSupplier clock) {
        this.file = file;
        this.clock = clock;
        load();
    }

    void accounts(Function<String, String> resolver) { accountOfToken = resolver; }

    /** O id do voto de uma conta: um resumo, para o arquivo da enquete não ter o id da conta. */
    static String voteId(String account) {
        try {
            byte[] h = java.security.MessageDigest.getInstance("SHA-256").digest(("enquete:" + account).getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(h, 0, 16);
        } catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    /** O token cru do cabeçalho Authorization: Bearer; null sem ele. */
    static String bearer(String authorization) {
        return authorization != null && authorization.startsWith("Bearer ") ? authorization.substring(7).strip() : null;
    }

    private String account(String authorization) {
        String token = bearer(authorization);
        return token == null || token.isEmpty() ? null : accountOfToken.apply(token);
    }

    /** Ao lado do funil, dos relatos e do histórico de partidas. */
    static Poll inDir(Path dir) { return new Poll(dir.resolve("enquete.json"), System::currentTimeMillis); }

    private synchronized void load() {
        if (!Files.isRegularFile(file)) return;
        try {
            JsonObject root = JsonParser.parseString(Files.readString(file, StandardCharsets.UTF_8)).getAsJsonObject();
            for (JsonElement e : root.getAsJsonArray("votos")) {
                JsonObject o = e.getAsJsonObject();
                List<String> options = new java.util.ArrayList<>();
                for (JsonElement opt : o.getAsJsonArray("opcoes")) if (OPTIONS.contains(opt.getAsString())) options.add(opt.getAsString());
                votes.put(o.get("id").getAsString(), new Vote(List.copyOf(options), str(o, "recurso"), str(o, "outro"), Instant.parse(o.get("quando").getAsString()).toEpochMilli()));
            }
        } catch (IOException | RuntimeException e) {
            Log.bridge().error("Enquete: não li " + file + ": " + e);
        }
    }

    private static String str(JsonObject o, String key) {
        JsonElement e = o.get(key);
        return e == null || e.isJsonNull() ? null : e.getAsString();
    }

    /** 204 guardado; 400 voto inválido; 401 sem conta; 413 corpo grande demais; 429 IP mandando demais; 507 enquete cheia. */
    int handle(byte[] body, String ip, String authorization) {
        if (body.length > MAX_BODY) return 413;
        String account = account(authorization);
        if (account == null) return 401;
        String id = voteId(account);
        Vote vote;
        long now = clock.getAsLong();
        try { vote = normalize(JsonParser.parseString(new String(body, StandardCharsets.UTF_8)).getAsJsonObject(), now); }
        catch (RuntimeException e) { return 400; }
        String key = limit.key(ip);
        if (limit.exceeded(key, now)) return 429;
        limit.record(key, now);
        return put(id, vote) ? 204 : 507;
    }

    /** {voto: {opcoes, recurso?, outro?, quando} | null}, o voto da conta; null sem conta (401). */
    JsonObject mine(String authorization) {
        String account = account(authorization);
        if (account == null) return null;
        Vote v;
        synchronized (this) { v = votes.get(voteId(account)); }
        JsonObject o = new JsonObject();
        o.add("voto", v == null ? com.google.gson.JsonNull.INSTANCE : voteJson(v));
        return o;
    }

    private static JsonObject voteJson(Vote v) {
        JsonObject o = new JsonObject();
        JsonArray opts = new JsonArray();
        v.options().forEach(opts::add);
        o.add("opcoes", opts);
        if (v.feature() != null) o.addProperty("recurso", v.feature());
        if (v.other() != null) o.addProperty("outro", v.other());
        o.addProperty("quando", Instant.ofEpochMilli(v.at()).toString());
        return o;
    }

    /** As opções conhecidas, sem repetir, na ordem da lista; os textos limpos. IllegalArgumentException se não sobra nada. */
    static Vote normalize(JsonObject in, long now) {
        JsonArray list = in.getAsJsonArray("opcoes");
        java.util.Set<String> given = new java.util.HashSet<>();
        for (JsonElement e : list) given.add(e.getAsString());
        String feature = text(in, "recurso"), other = text(in, "outro");
        List<String> options = OPTIONS.stream().filter(given::contains).toList();
        // "Outro" sem texto não diz nada; o texto do recurso só vale com a opção marcada.
        if (other == null) options = options.stream().filter(o -> !o.equals("outro")).toList();
        if (!options.contains("recurso")) feature = null;
        if (!options.contains("outro")) other = null;
        if (options.isEmpty()) throw new IllegalArgumentException("Marque pelo menos uma opção.");
        return new Vote(options, feature, other, now);
    }

    /** Texto sem controles nem espaços nas pontas, cortado em {@link #MAX_TEXT}; null se ausente ou vazio. */
    private static String text(JsonObject o, String key) {
        JsonElement e = o.get(key);
        if (e == null || e.isJsonNull()) return null;
        String s = e.getAsString().replaceAll("[\\p{Cntrl}&&[^\\n]]", " ").strip();
        if (s.isEmpty()) return null;
        return s.length() > MAX_TEXT ? s.substring(0, MAX_TEXT) : s;
    }

    /** Guarda ou troca o voto; false se a enquete já está cheia e o voto é novo. */
    synchronized boolean put(String id, Vote vote) {
        if (!votes.containsKey(id) && votes.size() >= MAX_VOTES) return false;
        votes.remove(id);
        votes.put(id, vote);
        save();
        return true;
    }

    /** Apaga um voto (texto ofensivo, voto repetido); false se não havia. */
    synchronized boolean delete(String id) {
        boolean removed = votes.remove(id) != null;
        if (removed) save();
        return removed;
    }

    private void save() {
        JsonArray list = new JsonArray();
        votes.forEach((id, v) -> {
            JsonObject o = voteJson(v);
            o.addProperty("id", id);
            list.add(o);
        });
        JsonObject root = new JsonObject();
        root.add("votos", list);
        try {
            Files.createDirectories(file.getParent());
            Path tmp = file.resolveSibling(file.getFileName() + ".tmp");
            Files.writeString(tmp, root.toString(), StandardCharsets.UTF_8);
            Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException | RuntimeException e) {
            Log.bridge().error("Enquete: não gravei " + file + ": " + e);
        }
    }

    /**
     * Para a área de admin: {votos (quantos votaram), contagem {opção: votos}, textos [{id, quando, recurso?, outro?}]},
     * os textos do mais novo ao mais antigo. O id é o do voto, para apagar; não leva a quem votou.
     */
    synchronized JsonObject adminJson() {
        Map<String, Integer> counts = new LinkedHashMap<>();
        OPTIONS.forEach(o -> counts.put(o, 0));
        JsonArray texts = new JsonArray();
        votes.forEach((id, v) -> {
            v.options().forEach(o -> counts.merge(o, 1, Integer::sum));
            if (v.feature() == null && v.other() == null) return;
            JsonObject t = new JsonObject();
            t.addProperty("id", id);
            t.addProperty("quando", Instant.ofEpochMilli(v.at()).toString());
            if (v.feature() != null) t.addProperty("recurso", v.feature());
            if (v.other() != null) t.addProperty("outro", v.other());
            texts.add(t);
        });
        JsonArray newestFirst = new JsonArray();
        for (int i = texts.size() - 1; i >= 0; i--) newestFirst.add(texts.get(i));
        JsonObject count = new JsonObject();
        counts.forEach(count::addProperty);
        JsonObject o = new JsonObject();
        o.addProperty("votos", votes.size());
        o.add("contagem", count);
        o.add("textos", newestFirst);
        return o;
    }

    /** Depois do agregador de 64 KB: OPTIONS (CORS), GET (o voto da conta) e POST em /api/enquete, respondidos na hora. */
    final class Handler extends ChannelInboundHandlerAdapter {
        @Override public void channelRead(ChannelHandlerContext ctx, Object msg) {
            if (!(msg instanceof FullHttpRequest req) || !PATH.equals(new QueryStringDecoder(req.uri()).path())) {
                ctx.fireChannelRead(msg);
                return;
            }
            try {
                if (req.method() == HttpMethod.OPTIONS) { Admin.respond(ctx, new Admin.Response(204, null, new byte[0])); return; }
                String authorization = req.headers().get("Authorization");
                if (req.method() == HttpMethod.GET) {
                    JsonObject mine = mine(authorization);
                    Admin.respond(ctx, mine == null ? Admin.Response.error(401, "Entre na sua conta para votar.") : Admin.Response.json(200, mine));
                    return;
                }
                if (req.method() != HttpMethod.POST) { Admin.respond(ctx, Admin.Response.error(405, "Use GET ou POST.")); return; }
                String ip = req.headers().get("X-Real-IP");
                if (ip == null || ip.isBlank())
                    ip = ctx.channel().remoteAddress() instanceof InetSocketAddress a && a.getAddress() != null ? a.getAddress().getHostAddress() : "?";
                int status = handle(ByteBufUtil.getBytes(req.content()), ip, authorization);
                Admin.respond(ctx, status == 204 ? new Admin.Response(204, null, new byte[0]) : Admin.Response.error(status, switch (status) {
                    case 401 -> "Entre na sua conta para votar.";
                    case 429 -> "Votos demais deste endereço. Tente de novo daqui a pouco.";
                    case 413 -> "Texto grande demais.";
                    case 507 -> "A enquete não recebe mais votos.";
                    default -> "Marque pelo menos uma opção.";
                }));
            } finally {
                req.release();
            }
        }
    }
}
