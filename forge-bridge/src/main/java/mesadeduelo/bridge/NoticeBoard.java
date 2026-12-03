package mesadeduelo.bridge;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.LongSupplier;

import com.google.gson.JsonNull;
import com.google.gson.JsonObject;

import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.ChannelInboundHandlerAdapter;
import io.netty.handler.codec.http.FullHttpRequest;
import io.netty.handler.codec.http.HttpMethod;
import io.netty.handler.codec.http.QueryStringDecoder;

/**
 * GET /api/avisos, sem login: o que a tela inicial mostra sobre o servidor, num pedido só (spec em
 * docs/spec-painel-avisos.md).
 *
 * <pre>
 * {status: {level, since}, notice: aviso do servidor ou null, posts: [publicações em vigor],
 *  hours: {load: [24 valores de 0 a 1], quiet?} ou null}
 * </pre>
 *
 * Também lê o estado do servidor a cada 15 s ({@link ServerStatus#sample}) e recalcula os melhores horários a cada hora
 * ({@link PlayHours}), fora do caminho do pedido. O nginx guarda a resposta por 30 s.
 */
final class NoticeBoard {
    static final String PATH = "/api/avisos";
    static final long HOURS_EVERY_MS = 3_600_000L;

    private final Announcements posts;
    private final ServerStatus status;
    private final ServerNotice notice;
    private final MatchHistory history;
    private final LongSupplier clock;
    private volatile PlayHours.Result hours;

    NoticeBoard(Announcements posts, ServerStatus status, ServerNotice notice, MatchHistory history, LongSupplier clock) {
        this.posts = posts; this.status = status; this.notice = notice; this.history = history; this.clock = clock;
    }

    Announcements posts() { return posts; }
    ServerStatus status() { return status; }

    /** Liga as leituras periódicas: o estado a cada 15 s e os horários a cada hora (a primeira logo ao subir). */
    void start() {
        ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "Avisos"); t.setDaemon(true); return t;
        });
        timer.scheduleWithFixedDelay(this::sampleStatus, ServerStatus.SAMPLE_MS, ServerStatus.SAMPLE_MS, TimeUnit.MILLISECONDS);
        timer.scheduleWithFixedDelay(this::refreshHours, 5_000, HOURS_EVERY_MS, TimeUnit.MILLISECONDS);
    }

    private void sampleStatus() {
        try { status.sample(); }
        catch (RuntimeException e) { Log.bridge().warn("Avisos: falha ao ler o estado do servidor: " + e); }
    }

    /** Recalcula os melhores horários pelo histórico; sem histórico, ficam de fora. */
    void refreshHours() {
        if (history == null) return;
        try { hours = PlayHours.fromHistory(history, clock.getAsLong()); }
        catch (Exception e) { Log.bridge().warn("Avisos: falha ao calcular os melhores horários: " + e); }
    }

    /** O corpo de GET /api/avisos. */
    JsonObject json() {
        JsonObject o = new JsonObject();
        o.add("status", status.json());
        ServerNotice.Notice n = notice == null ? null : notice.current();
        o.add("notice", n == null ? JsonNull.INSTANCE : n.json());
        o.add("posts", posts.publicJson());
        PlayHours.Result h = hours;
        o.add("hours", h == null ? JsonNull.INSTANCE : h.json());
        return o;
    }

    /** GET /api/avisos, sem login. */
    final class Handler extends ChannelInboundHandlerAdapter {
        @Override public void channelRead(ChannelHandlerContext ctx, Object msg) {
            if (!(msg instanceof FullHttpRequest req) || !PATH.equals(new QueryStringDecoder(req.uri()).path())) {
                ctx.fireChannelRead(msg);
                return;
            }
            try {
                if (req.method() == HttpMethod.OPTIONS) { Admin.respond(ctx, new Admin.Response(204, null, new byte[0])); return; }
                if (req.method() != HttpMethod.GET) { Admin.respond(ctx, Admin.Response.error(405, "Use GET.")); return; }
                Admin.respond(ctx, Admin.Response.json(200, json()));
            } finally {
                req.release();
            }
        }
    }
}
