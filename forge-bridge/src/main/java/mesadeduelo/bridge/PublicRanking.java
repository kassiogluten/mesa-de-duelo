package mesadeduelo.bridge;

import java.io.IOException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.LongSupplier;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import io.netty.channel.ChannelHandlerContext;
import io.netty.channel.ChannelInboundHandlerAdapter;
import io.netty.handler.codec.http.FullHttpRequest;
import io.netty.handler.codec.http.HttpMethod;
import io.netty.handler.codec.http.QueryStringDecoder;

/**
 * Ranking público (página /ranking, GET /api/ranking, sem login): quem mais venceu, contado do {@link MatchHistory}.
 * Só entra quem jogou com a conta e não se escondeu do ranking (Accounts, rota ranking), com o nome na mesa de agora;
 * quem jogou sem conta e o computador não aparecem. Partidas em rede e contra o computador ficam em listas separadas,
 * no mês atual (UTC, como os arquivos do histórico) e desde o começo. A queda (ninguém voltou) fica de fora.
 *
 *   GET /api/ranking → {mes, atualizadoEm, mesAtual: {rede: [linha], ia: [linha]}, tudo: {rede, ia}}
 *   linha: {posicao, nome, vitorias, partidas, derrotas, empates, taxa (0 a 100), comandante?, cores?}
 *
 * O deck que aparece é o comandante mais usado (ou só as cores dele, fora do Commander): o nome que o jogador deu ao
 * deck não vai, para a página não mostrar texto livre além do nome na mesa. A conta em si (o código) nunca sai daqui.
 */
final class PublicRanking {
    static final String PATH = "/api/ranking";
    static final int TOP = 10;
    /** A página pode ser aberta por muita gente: o histórico é relido no máximo a cada 5 minutos. */
    static final long CACHE_MILLIS = 5 * 60_000L;

    /** O nome com que a conta aparece; null se ela se escondeu, foi apagada ou não tem nome. */
    interface Names { String shown(String account); }

    private final MatchHistory history;
    private final Names names;
    private final LongSupplier clock;
    private JsonObject cached;
    private long cachedAt;

    PublicRanking(MatchHistory history, Names names, LongSupplier clock) {
        this.history = history; this.names = names; this.clock = clock;
    }

    /** Alguém entrou ou saiu do ranking: a próxima visita recalcula. */
    synchronized void invalidate() { cached = null; }

    synchronized JsonObject json() throws IOException {
        long now = clock.getAsLong();
        if (cached != null && now - cachedAt < CACHE_MILLIS) return cached;
        String month = Instant.ofEpochMilli(now).toString().substring(0, 7);
        List<JsonObject> all = new ArrayList<>(), current = new ArrayList<>();
        for (String m : history.months())
            for (JsonElement e : history.read(m)) if (e.isJsonObject()) { all.add(e.getAsJsonObject()); if (m.equals(month)) current.add(e.getAsJsonObject()); }
        cached = build(current, all, month, names);
        cached.addProperty("atualizadoEm", Instant.ofEpochMilli(now).toString());
        cachedAt = now;
        return cached;
    }

    static JsonObject build(List<JsonObject> current, List<JsonObject> all, String month, Names names) {
        Map<String, String> shown = new HashMap<>();
        Names once = account -> shown.computeIfAbsent(account, a -> { String n = names.shown(a); return n == null ? "" : n; });
        JsonObject o = new JsonObject();
        o.addProperty("mes", month);
        o.add("mesAtual", modes(current, once));
        o.add("tudo", modes(all, once));
        return o;
    }

    private static JsonObject modes(List<JsonObject> matches, Names names) {
        JsonObject o = new JsonObject();
        o.add("rede", top(matches, "rede", names));
        o.add("ia", top(matches, "ia", names));
        return o;
    }

    private static final class Deck { String commander, colors; int played; }
    private static final class Row {
        final String account; int played, won, lost, tied;
        final Map<String, Deck> decks = new LinkedHashMap<>();
        Row(String account) { this.account = account; }
        double rate() { int decided = won + lost + tied; return decided == 0 ? 0 : (double) won / decided; }
    }

    /** As {@link #TOP} contas com mais vitórias no modo, com ao menos uma vitória; empate: porcentagem, depois partidas. */
    static JsonArray top(List<JsonObject> matches, String mode, Names names) {
        Map<String, Row> rows = new LinkedHashMap<>();
        for (JsonObject m : matches) {
            if (!mode.equals(text(m, "mode")) || "queda".equals(text(m, "end"))) continue;
            if (!m.has("players") || !m.get("players").isJsonArray()) continue;
            JsonArray players = m.getAsJsonArray("players");
            Integer winner = m.has("winner") && !m.get("winner").isJsonNull() ? m.get("winner").getAsInt() : null;
            for (int seat = 0; seat < players.size(); seat++) {
                if (!players.get(seat).isJsonObject()) continue;
                JsonObject p = players.get(seat).getAsJsonObject();
                String account = text(p, "account");
                if (account == null || (p.has("ai") && p.get("ai").getAsBoolean())) continue;
                Row r = rows.computeIfAbsent(account, Row::new);
                r.played++;
                if (winner == null) r.tied++; else if (winner == seat) r.won++; else r.lost++;
                String commander = text(p, "commander"), colors = text(p, "colors");
                // A primeira partida lida é a mais recente: fica o jeito de agora do deck.
                Deck d = r.decks.computeIfAbsent(commander != null ? "c:" + commander : "k:" + (colors == null ? "" : colors), k -> new Deck());
                if (d.played == 0) { d.commander = commander; d.colors = colors; }
                d.played++;
            }
        }
        List<Row> sorted = new ArrayList<>(rows.values());
        sorted.removeIf(r -> r.won == 0);
        sorted.sort(Comparator.<Row>comparingInt(r -> r.won).reversed()
            .thenComparing(Comparator.comparingDouble(Row::rate).reversed())
            .thenComparing(Comparator.<Row>comparingInt(r -> r.played).reversed()));
        JsonArray out = new JsonArray();
        for (Row r : sorted) {
            if (out.size() >= TOP) break;
            String name = names.shown(r.account);
            if (name == null || name.isBlank()) continue;
            JsonObject o = new JsonObject();
            o.addProperty("posicao", out.size() + 1);
            o.addProperty("nome", name);
            o.addProperty("vitorias", r.won); o.addProperty("partidas", r.played);
            o.addProperty("derrotas", r.lost); o.addProperty("empates", r.tied);
            o.addProperty("taxa", Math.round(100 * r.rate()));
            Deck favorite = r.decks.values().stream().max(Comparator.comparingInt(d -> d.played)).orElse(null);
            if (favorite != null && favorite.commander != null) o.addProperty("comandante", favorite.commander);
            if (favorite != null && favorite.colors != null) o.addProperty("cores", favorite.colors);
            out.add(o);
        }
        return out;
    }

    private static String text(JsonObject o, String field) {
        JsonElement e = o.get(field);
        return e == null || e.isJsonNull() || !e.isJsonPrimitive() ? null : e.getAsString();
    }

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
            } catch (IOException | RuntimeException e) {
                Log.bridge().warn("Ranking: não deu para ler o histórico: " + e);
                Admin.respond(ctx, Admin.Response.error(500, "Não deu para montar o ranking agora. Tente de novo."));
            } finally {
                req.release();
            }
        }
    }
}
