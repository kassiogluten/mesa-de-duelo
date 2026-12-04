package mesadeduelo.bridge;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.function.LongSupplier;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import io.netty.buffer.ByteBufUtil;
import io.netty.buffer.Unpooled;
import io.netty.channel.ChannelFutureListener;
import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.ChannelInboundHandlerAdapter;
import io.netty.handler.codec.http.DefaultFullHttpResponse;
import io.netty.handler.codec.http.FullHttpRequest;
import io.netty.handler.codec.http.FullHttpResponse;
import io.netty.handler.codec.http.HttpHeaderNames;
import io.netty.handler.codec.http.HttpResponseStatus;
import io.netty.handler.codec.http.HttpVersion;
import io.netty.handler.codec.http.QueryStringDecoder;

/**
 * Área de admin dos relatos, em /api/admin/ (a página fica em /admin.html, no site).
 *
 * Senha em MESA_ADMIN_PASSWORD (ou -Dmesa.admin.password); sem ela, a área fica desligada e toda rota responde 503.
 * POST login {password} devolve {token, expiresAt}; as outras rotas pedem "Authorization: Bearer <token>".
 * Erros de senha contam por IP (só o resumo, como nos relatos): 5 em 15 minutos e o login fica bloqueado.
 *
 *   GET    partidas                partidas e salas vivas na ponte (quem joga, conectado ou não, turno) e, com as contas
 *                                  ligadas, {contas: {total, aparelhos}}
 *   GET    funil                   {semanas: [{semana, jogar, deck, partida-ia, partida-sala}]}: quem começa a jogar ({@link Funnel})
 *   GET    desempenho              {resultados: [...]}: os testes de desempenho da mesa, do mais novo ao mais antigo ({@link Benchmarks})
 *   DELETE desempenho/{id}         apaga um resultado
 *   GET    opinioes                {total, placar, versoes, respostas}: o Pacote de opinião ({@link Opinions})
 *   DELETE opinioes/{id}           apaga uma resposta
 *   GET    historico[/AAAA-MM]     {meses, mes, partidas}: as partidas concluídas do mês (o mais recente sem mês)
 *   GET    historico/AAAA-MM.jsonl o arquivo do mês, para baixar
 *   GET    ranking[/AAAA-MM]       {meses, mes, partidas, jogadores}: o ranking dos jogadores no mês, ou desde o começo sem mês
 *   GET    relatos                 índice com o estado de cada relato
 *   GET    relatos/{código}        o arquivo .json.gz guardado
 *   PUT    relatos/{código}/estado {status, note?, issue?, reply?}: reply é a resposta que o jogador vê em Meus relatos
 *                                  (até 2.000 caracteres; ausente mantém a que havia, vazia apaga)
 *   DELETE relatos/{código}
 *   GET    aviso                   {notice, conexoes}: o aviso do servidor que vale agora ({@link ServerNotice}) e quantas
 *                                  conexões abertas o receberiam
 *   PUT    aviso {text, at}        marca o aviso e o manda a todos (at: horário em ms desde 1970; ausente, sem horário)
 *   DELETE aviso                   retira o aviso de todas as telas
 *   GET    publicacoes             {publicacoes, antigas}: as publicações do painel de avisos ({@link Announcements})
 *   POST   publicacoes {kind, title, text, startsAt?, endsAt?, pinned?}  cria uma publicação
 *   PUT    publicacoes/{id} {...}  troca a publicação
 *   DELETE publicacoes/{id}        tira do ar (fica nas antigas)
 *   GET    status                  {level, since, cpu, occupied, limit, reason}: o estado do servidor ({@link ServerStatus})
 *   GET    chat                    {contas: [...]}: as contas silenciadas no chat da partida e as bloqueadas ({@link ChatModeration#adminJson})
 *   PUT    chat/{conta}/bloqueio {on}  bloqueia (ou libera) o chat da conta
 *   POST   logout
 */
final class Admin {
    static final String PREFIX = "/api/admin/";
    /** Quanto vale um login: 24 horas (só em memória, então reiniciar a ponte também pede a senha). */
    static final long SESSION_MILLIS = 24 * 3_600_000L;
    static final int MAX_FAILURES = 5;
    static final long FAILURE_WINDOW = 15 * 60_000L;

    record Response(int status, String contentType, byte[] body) {
        static Response json(int status, JsonElement json) { return new Response(status, "application/json; charset=utf-8", json.toString().getBytes(StandardCharsets.UTF_8)); }
        static Response error(int status, String message) { JsonObject o = new JsonObject(); o.addProperty("error", message); return json(status, o); }
    }

    private final FeedbackStore store;
    /** Partidas vivas (as salas da ponte); devolve uma lista vazia nos testes. */
    private final java.util.function.Supplier<JsonArray> matches;
    /** Partidas concluídas; null nos testes que não usam o histórico. */
    private final MatchHistory history;
    /** Resumo das contas dos jogadores; null com as contas desligadas. */
    private volatile Accounts accounts;
    /** Aviso do servidor; null nos testes que não o usam. */
    private volatile ServerNotice notice;
    private volatile java.util.function.IntSupplier connections = () -> 0;
    /** Painel de avisos e estado do servidor; null nos testes que não o usam. */
    private volatile NoticeBoard board;
    /** Contadores de quem começa a jogar; null nos testes que não os usam. */
    private volatile Funnel funnel;
    /** Resultados do teste de desempenho; null nos testes que não os usam. */
    private volatile Benchmarks benchmarks;
    /** Respostas do Pacote de opinião; null nos testes que não as usam. */
    private volatile Opinions opinions;
    /** Moderação do chat da partida; null com as contas desligadas. */
    private volatile ChatModeration chat;
    private final byte[] password;
    private final FeedbackRateLimit failures = new FeedbackRateLimit(MAX_FAILURES, FAILURE_WINDOW);
    /** Sessões abertas: token → fim. Só em memória: reiniciar a ponte pede login de novo. */
    private final Map<String, Long> sessions = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final LongSupplier clock;
    private final ThreadPoolExecutor workers = new ThreadPoolExecutor(1, 1, 0, TimeUnit.SECONDS, new LinkedBlockingQueue<>(32),
        r -> { Thread t = new Thread(r, "Admin"); t.setDaemon(true); return t; });

    Admin(FeedbackStore store, String password, LongSupplier clock) { this(store, JsonArray::new, null, password, clock); }

    Admin(FeedbackStore store, java.util.function.Supplier<JsonArray> matches, MatchHistory history, String password, LongSupplier clock) {
        this.store = store;
        this.matches = matches;
        this.history = history;
        this.password = password == null || password.isBlank() ? null : sha(password);
        this.clock = clock;
    }

    /** Senha de MESA_ADMIN_PASSWORD ou -Dmesa.admin.password. */
    static Admin fromEnvironment(FeedbackStore store, java.util.function.Supplier<JsonArray> matches, MatchHistory history) {
        String password = System.getProperty("mesa.admin.password", System.getenv("MESA_ADMIN_PASSWORD"));
        return new Admin(store, matches, history, password, System::currentTimeMillis);
    }

    boolean enabled() { return password != null; }
    void accounts(Accounts a) { accounts = a; }
    void funnel(Funnel f) { funnel = f; }
    void benchmarks(Benchmarks b) { benchmarks = b; }
    void opinions(Opinions o) { opinions = o; }
    void chat(ChatModeration c) { chat = c; }
    void board(NoticeBoard b) { board = b; }
    /** O aviso do servidor e quantas conexões estão abertas. */
    void notice(ServerNotice n, java.util.function.IntSupplier connections) { notice = n; this.connections = connections; }

    private static byte[] sha(String text) {
        try { return MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)); }
        catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    /** Trata um pedido já lido inteiro; path é o que vem depois de /api/admin/. */
    Response handle(String method, String path, String authorization, byte[] body, String ip) {
        if (!enabled()) return Response.error(503, "Área de admin desligada: defina MESA_ADMIN_PASSWORD na ponte.");
        try {
            if (path.equals("login")) return "POST".equals(method) ? login(body, ip) : Response.error(405, "Use POST para entrar.");
            if (!authorized(authorization)) return Response.error(401, "Entre de novo: a sessão acabou ou a senha mudou.");
            if (path.equals("logout") && "POST".equals(method)) { sessions.remove(token(authorization)); return Response.json(200, new JsonObject()); }
            if (path.equals("relatos") && "GET".equals(method)) return list();
            if (path.equals("partidas") && "GET".equals(method)) return liveMatches();
            if (path.equals("funil") && "GET".equals(method)) {
                Funnel f = funnel;
                return f == null ? Response.error(404, "Contagem de visitantes desligada.") : Response.json(200, f.json());
            }
            if (path.equals("desempenho") || path.startsWith("desempenho/")) return benchmarks(method, path.substring("desempenho".length()));
            if (path.equals("opinioes") || path.startsWith("opinioes/")) return opinions(method, path.substring("opinioes".length()));
            if (path.equals("aviso")) return notice(method, body);
            if (path.equals("publicacoes") || path.startsWith("publicacoes/")) {
                NoticeBoard b = board;
                return b == null ? Response.error(404, "Painel de avisos desligado.") : b.posts().handle(method, path.substring("publicacoes".length()), body);
            }
            if (path.equals("status")) {
                NoticeBoard b = board;
                if (b == null) return Response.error(404, "Painel de avisos desligado.");
                return "GET".equals(method) ? Response.json(200, b.status().adminJson()) : Response.error(405, "Use GET.");
            }
            if (path.equals("chat") || path.startsWith("chat/")) return chat(method, path, body);
            if ((path.equals("historico") || path.startsWith("historico/")) && "GET".equals(method)) return history(path.substring("historico".length()));
            if ((path.equals("ranking") || path.startsWith("ranking/")) && "GET".equals(method)) return ranking(path.substring("ranking".length()));
            String[] parts = path.split("/");
            if (parts.length >= 2 && parts[0].equals("relatos")) {
                String code = parts[1].toUpperCase();
                if (parts.length == 2 && "GET".equals(method)) return download(code);
                if (parts.length == 2 && "DELETE".equals(method)) return store.delete(code) ? Response.json(200, new JsonObject()) : notFound(code);
                if (parts.length == 3 && parts[2].equals("estado") && "PUT".equals(method)) return status(code, body);
            }
            return Response.error(404, "Rota desconhecida da área de admin.");
        } catch (IllegalArgumentException e) {
            return Response.error(400, e.getMessage());
        } catch (IOException | RuntimeException e) {
            e.printStackTrace();
            return Response.error(500, "Falha ao ler ou gravar os relatos: " + e.getMessage());
        }
    }

    /** {@code rest} é "" (GET da lista) ou "/{id}" (DELETE de um). */
    private Response benchmarks(String method, String rest) {
        Benchmarks b = benchmarks;
        if (b == null) return Response.error(404, "Resultados de desempenho desligados.");
        if (rest.isEmpty()) return "GET".equals(method) ? Response.json(200, b.json()) : Response.error(405, "Use GET.");
        String id = rest.substring(1);
        if (!"DELETE".equals(method)) return Response.error(405, "Use DELETE.");
        return b.delete(id) ? Response.json(200, new JsonObject()) : Response.error(404, "Resultado " + id + " não encontrado.");
    }

    /** {@code rest} é "" (GET do resumo) ou "/{id}" (DELETE de uma resposta). */
    private Response opinions(String method, String rest) {
        Opinions o = opinions;
        if (o == null) return Response.error(404, "Pacote de opinião desligado.");
        if (rest.isEmpty()) return "GET".equals(method) ? Response.json(200, o.adminJson()) : Response.error(405, "Use GET.");
        String id = rest.substring(1);
        if (!"DELETE".equals(method)) return Response.error(405, "Use DELETE.");
        return o.delete(id) ? Response.json(200, new JsonObject()) : Response.error(404, "Resposta " + id + " não encontrada.");
    }

    /** GET chat e PUT chat/{conta}/bloqueio {on}. */
    private Response chat(String method, String path, byte[] body) {
        ChatModeration c = chat;
        if (c == null) return Response.error(404, "Chat desligado: as contas não estão ligadas.");
        Accounts a = accounts;
        if (path.equals("chat")) return "GET".equals(method) ? Response.json(200, c.adminJson(id -> a == null ? null : a.nicknameOf(id))) : Response.error(405, "Use GET.");
        String[] parts = path.split("/");
        if (parts.length != 3 || !parts[2].equals("bloqueio") || !"PUT".equals(method)) return Response.error(404, "Rota desconhecida do chat.");
        if (!parts[1].matches("[0-9a-f]{64}")) return Response.error(400, "Conta inválida.");
        boolean on;
        try { on = JsonParser.parseString(new String(body, StandardCharsets.UTF_8)).getAsJsonObject().get("on").getAsBoolean(); }
        catch (RuntimeException e) { return Response.error(400, "Mande {on}."); }
        c.block(parts[1], on);
        Log.bridge().info("Admin: chat de uma conta " + (on ? "bloqueado" : "liberado"));
        return Response.json(200, c.adminJson(id -> a == null ? null : a.nicknameOf(id)));
    }

    private Response notice(String method, byte[] body) {
        ServerNotice n = notice;
        if (n == null) return Response.error(404, "Aviso do servidor desligado.");
        switch (method) {
            case "GET" -> { JsonObject o = n.json(); o.addProperty("conexoes", connections.getAsInt()); return Response.json(200, o); }
            case "PUT" -> {
                JsonElement json;
                try { json = JsonParser.parseString(new String(body, StandardCharsets.UTF_8)); }
                catch (RuntimeException e) { return Response.error(400, "Mande {text, at}."); }
                return n.put(json);
            }
            case "DELETE" -> { n.clear(); return Response.json(200, n.json()); }
            default -> { return Response.error(405, "Use GET, PUT ou DELETE."); }
        }
    }

    private Response login(byte[] body, String ip) {
        String key = failures.key(ip);
        long now = clock.getAsLong();
        if (failures.exceeded(key, now)) return Response.error(429, "Muitas tentativas erradas. Espere 15 minutos.");
        String given;
        try { given = JsonParser.parseString(new String(body, StandardCharsets.UTF_8)).getAsJsonObject().get("password").getAsString(); }
        catch (RuntimeException e) { given = ""; }
        if (!MessageDigest.isEqual(sha(given), password)) {
            failures.record(key, now);
            Log.bridge().warn("Admin: senha errada");
            return Response.error(401, "Senha errada.");
        }
        sessions.values().removeIf(end -> end < now);
        byte[] raw = new byte[32];
        random.nextBytes(raw);
        String token = HexFormat.of().formatHex(raw);
        long end = now + SESSION_MILLIS;
        sessions.put(token, end);
        JsonObject o = new JsonObject();
        o.addProperty("token", token); o.addProperty("expiresAt", Instant.ofEpochMilli(end).toString());
        return Response.json(200, o);
    }

    private static String token(String authorization) {
        return authorization != null && authorization.startsWith("Bearer ") ? authorization.substring(7).strip() : "";
    }

    private boolean authorized(String authorization) {
        Long end = sessions.get(token(authorization));
        if (end == null) return false;
        if (end < clock.getAsLong()) { sessions.remove(token(authorization)); return false; }
        return true;
    }

    private Response liveMatches() {
        JsonObject o = new JsonObject();
        o.add("partidas", matches.get());
        Accounts a = accounts;
        if (a != null && a.enabled()) {
            JsonObject c = new JsonObject();
            c.addProperty("total", a.count()); c.addProperty("aparelhos", a.sessionCount());
            o.add("contas", c);
        }
        return Response.json(200, o);
    }

    private Response list() {
        JsonArray items = new JsonArray();
        for (FeedbackStore.Entry e : store.entries()) {
            JsonObject o = e.json();
            o.remove("path"); o.remove("key");
            o.addProperty("reachable", e.reachable());
            FeedbackStore.Status s = store.status(e.code());
            o.add("status", s == null ? new FeedbackStore.Status("novo", null, null, e.receivedAt()).json() : s.json());
            items.add(o);
        }
        JsonObject o = new JsonObject();
        o.add("relatos", items); o.addProperty("totalBytes", store.totalBytes());
        return Response.json(200, o);
    }

    /** {@code rest} é "", "/AAAA-MM" ou "/AAAA-MM.jsonl". */
    private Response history(String rest) throws IOException {
        if (history == null) return Response.error(404, "Histórico de partidas desligado.");
        String month = rest.startsWith("/") ? rest.substring(1) : "";
        if (month.endsWith(".jsonl")) {
            Path file = history.file(month.substring(0, month.length() - ".jsonl".length()));
            return file == null ? Response.error(404, "Sem partidas nesse mês.") : new Response(200, "application/x-ndjson; charset=utf-8", Files.readAllBytes(file));
        }
        java.util.List<String> months = history.months();
        if (month.isEmpty()) month = months.isEmpty() ? "" : months.get(0);
        else if (!month.matches("\\d{4}-\\d{2}")) throw new IllegalArgumentException("Mês inválido: use AAAA-MM.");
        JsonObject o = new JsonObject();
        JsonArray list = new JsonArray();
        months.forEach(list::add);
        o.add("meses", list); o.addProperty("mes", month);
        o.add("partidas", month.isEmpty() ? new JsonArray() : history.read(month));
        return Response.json(200, o);
    }

    /** {@code rest} é "" (desde o começo) ou "/AAAA-MM". */
    private Response ranking(String rest) throws IOException {
        if (history == null) return Response.error(404, "Histórico de partidas desligado.");
        String month = rest.startsWith("/") ? rest.substring(1) : "";
        if (!month.isEmpty() && !month.matches("\\d{4}-\\d{2}")) throw new IllegalArgumentException("Mês inválido: use AAAA-MM.");
        java.util.List<String> months = history.months();
        java.util.List<JsonObject> matches = new java.util.ArrayList<>();
        for (String m : month.isEmpty() ? months : java.util.List.of(month))
            for (var e : history.read(m)) if (e.isJsonObject()) matches.add(e.getAsJsonObject());
        JsonObject o = new JsonObject();
        JsonArray list = new JsonArray();
        months.forEach(list::add);
        o.add("meses", list); o.addProperty("mes", month);
        o.addProperty("partidas", matches.size());
        o.add("jogadores", PlayerRanking.rank(matches));
        return Response.json(200, o);
    }

    private Response download(String code) throws IOException {
        Path file = store.file(code);
        if (file == null || !Files.isRegularFile(file)) return notFound(code);
        return new Response(200, "application/gzip", Files.readAllBytes(file));
    }

    private Response status(String code, byte[] body) throws IOException {
        JsonObject o;
        try { o = JsonParser.parseString(new String(body, StandardCharsets.UTF_8)).getAsJsonObject(); }
        catch (RuntimeException e) { throw new IllegalArgumentException("Corpo inválido."); }
        String status = FeedbackStore.Entry.text(o, "status");
        String note = FeedbackStore.Entry.text(o, "note"), issue = FeedbackStore.Entry.text(o, "issue");
        if (note != null && note.length() > 2000) throw new IllegalArgumentException("A nota passou de 2.000 caracteres.");
        if (issue != null && issue.length() > 200) throw new IllegalArgumentException("Issue longa demais.");
        String reply = FeedbackStore.Entry.text(o, "reply");
        if (reply != null && reply.strip().length() > 2000) throw new IllegalArgumentException("A resposta passou de 2.000 caracteres.");
        FeedbackStore.Status saved = store.setStatus(code, status, note == null ? null : note.strip(), issue == null ? null : issue.strip(),
            reply == null ? null : reply.strip());
        return saved == null ? notFound(code) : Response.json(200, saved.json());
    }

    private static Response notFound(String code) { return Response.error(404, "Relato " + code + " não encontrado."); }

    // ---------- Netty ----------

    /** Depois do agregador de 64 KB: tudo em /api/admin/, fora da thread da rede. */
    final class Handler extends ChannelInboundHandlerAdapter {
        @Override public void channelRead(ChannelHandlerContext ctx, Object msg) {
            String path = msg instanceof FullHttpRequest req ? new QueryStringDecoder(req.uri()).path() : "";
            if (!(msg instanceof FullHttpRequest req) || !path.startsWith(PREFIX)) { ctx.fireChannelRead(msg); return; }
            try {
                String method = req.method().name();
                if ("OPTIONS".equals(method)) { respond(ctx, new Response(204, null, new byte[0])); return; }
                byte[] body = ByteBufUtil.getBytes(req.content());
                String auth = req.headers().get(HttpHeaderNames.AUTHORIZATION), ip = req.headers().get("X-Real-IP");
                if (ip == null || ip.isBlank())
                    ip = ctx.channel().remoteAddress() instanceof InetSocketAddress a && a.getAddress() != null ? a.getAddress().getHostAddress() : "?";
                String from = ip, rest = path.substring(PREFIX.length());
                try { workers.execute(() -> respond(ctx, handle(method, rest, auth, body, from))); }
                catch (RejectedExecutionException e) { respond(ctx, Response.error(503, "O servidor está ocupado. Tente de novo.")); }
            } finally {
                req.release();
            }
        }
    }

    static void respond(ChannelHandlerContext ctx, Response r) {
        FullHttpResponse res = new DefaultFullHttpResponse(HttpVersion.HTTP_1_1, HttpResponseStatus.valueOf(r.status()), Unpooled.wrappedBuffer(r.body()));
        if (r.contentType() != null) res.headers().set(HttpHeaderNames.CONTENT_TYPE, r.contentType());
        res.headers().setInt(HttpHeaderNames.CONTENT_LENGTH, r.body().length);
        res.headers().set(HttpHeaderNames.CACHE_CONTROL, "no-store");
        // No `npm run dev` a página vem de outra porta. O acesso é pelo token no cabeçalho, sem cookie.
        res.headers().set(HttpHeaderNames.ACCESS_CONTROL_ALLOW_ORIGIN, "*");
        res.headers().set(HttpHeaderNames.ACCESS_CONTROL_ALLOW_METHODS, "GET, POST, PUT, DELETE, OPTIONS");
        res.headers().set(HttpHeaderNames.ACCESS_CONTROL_ALLOW_HEADERS, "Authorization, Content-Type");
        res.headers().set(HttpHeaderNames.ACCESS_CONTROL_MAX_AGE, "600");
        ctx.writeAndFlush(res).addListener(ChannelFutureListener.CLOSE);
    }

    /** Para os testes: quantas sessões abertas. */
    int sessions() {
        long now = clock.getAsLong();
        int n = 0;
        for (Iterator<Long> it = sessions.values().iterator(); it.hasNext(); ) if (it.next() >= now) n++;
        return n;
    }
}
