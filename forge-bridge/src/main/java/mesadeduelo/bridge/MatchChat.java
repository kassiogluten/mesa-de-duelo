package mesadeduelo.bridge;

import java.util.ArrayDeque;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.LongSupplier;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

import io.micrometer.core.instrument.Counter;

/**
 * Chat da partida numa sala em rede, só entre quem joga com a conta conectada (quem assiste e quem joga sem conta não
 * lê nem escreve). Três mensagens da mesa:
 *
 * <ul>
 *   <li>{type:"chat", text | phrase | reaction}: texto livre (filtrado pelo {@link ChatFilter}), uma frase pronta ou
 *       uma reação, pelas chaves de {@link #PHRASES} e {@link #REACTIONS}. Vai a todos os assentos com conta, menos
 *       aos que silenciaram quem mandou, como {type:"chat", seat, id, text | phrase | reaction, masked?}; quem mandou
 *       também recebe, como confirmação. Recusada, volta só para quem mandou: {type:"chat-error", text}.</li>
 *   <li>{type:"chat-mute", seat, on}: silencia (ou desfaz) a conta de quem joga naquele assento, para esta e as
 *       próximas partidas ({@link ChatModeration}); responde com o chat-state.</li>
 *   <li>{type:"chat-state"}: responde {type:"chat-state", on, blocked, seats, muted}: se este assento pode usar o
 *       chat, se a moderação o bloqueou, os assentos com conta e os que ele silenciou.</li>
 * </ul>
 *
 * Regras de ritmo por assento: uma mensagem a cada {@link #MIN_GAP_MS}, no máximo {@link #BURST} em
 * {@link #BURST_WINDOW_MS}, sem repetir o mesmo texto em {@link #REPEAT_MS}; {@link #STRIKES} mensagens recusadas por
 * ofensa pausam o chat do assento por {@link #PAUSE_MS}.
 */
final class MatchChat {
    static final Set<String> PHRASES = Set.of("gl", "nice", "thinking", "wait", "oops", "thanks", "sorry", "gg");
    static final Set<String> REACTIONS = Set.of("thumbs", "clap", "laugh", "wow", "sad", "think", "fire", "heart");
    static final long MIN_GAP_MS = 800;
    static final int BURST = 6;
    static final long BURST_WINDOW_MS = 15_000;
    static final long REPEAT_MS = 20_000;
    static final int STRIKES = 3;
    static final long PAUSE_MS = 5 * 60_000;

    /** O ritmo das mensagens de um assento. */
    static final class Pace {
        private long last = Long.MIN_VALUE / 2;
        private final ArrayDeque<Long> recent = new ArrayDeque<>();
        private String lastText;
        private long lastTextAt;
        private int strikes;
        private long pausedUntil;
    }

    private volatile ChatModeration moderation;
    private volatile LongSupplier clock;
    private final AtomicLong ids = new AtomicLong();

    MatchChat(LongSupplier clock) { this.clock = clock; }

    /** Troca o relógio do ritmo (nos testes). */
    void clock(LongSupplier c) { clock = c; }

    /** Sem moderação (contas desligadas), o chat fica fora do ar. */
    void moderation(ChatModeration m) { moderation = m; }

    void handle(Session s, Seat seat, String type, JsonObject msg) {
        ChatModeration m = moderation;
        switch (type) {
            case "chat-state" -> seat.send(state(s, seat, m).toString());
            case "chat-mute" -> mute(s, seat, msg, m);
            case "chat" -> say(s, seat, msg, m);
            default -> { }
        }
    }

    /** O chat vale nas salas em rede, já na sala de espera (a conversa segue na partida); a sala de teste não tem. */
    private static boolean open(Session s) { return s.isRoom() && !s.isLab(); }

    private static boolean chats(Seat each) { return each.taken && !each.departed && each.account != null; }

    static JsonObject state(Session s, Seat seat, ChatModeration m) {
        JsonObject o = new JsonObject();
        o.addProperty("type", "chat-state");
        boolean on = m != null && open(s) && seat.account != null;
        o.addProperty("on", on);
        o.addProperty("blocked", on && m.blocked(seat.account));
        JsonArray seats = new JsonArray(), muted = new JsonArray();
        if (m != null && open(s)) {
            Set<String> mine = m.mutedBy(seat.account);
            for (Seat each : s.seats) {
                if (!chats(each)) continue;
                seats.add(each.index);
                if (each != seat && mine.contains(each.account)) muted.add(each.index);
            }
        }
        o.add("seats", seats);
        o.add("muted", muted);
        return o;
    }

    private void mute(Session s, Seat seat, JsonObject msg, ChatModeration m) {
        if (m == null || !open(s) || seat.account == null) { error(seat, "Entre na sua conta para usar o chat."); return; }
        int index = msg.has("seat") && msg.get("seat").isJsonPrimitive() && msg.get("seat").getAsJsonPrimitive().isNumber() ? msg.get("seat").getAsInt() : -1;
        boolean on = !msg.has("on") || msg.get("on").getAsBoolean();
        Seat target = null;
        for (Seat each : s.seats) if (each.index == index && chats(each)) target = each;
        if (target != null && target != seat) {
            if (on != m.isMuted(seat.account, target.account)) counter(on ? "silenciar" : "desfazer").increment();
            m.mute(seat.account, target.account, target.name, on);
        }
        seat.send(state(s, seat, m).toString());
    }

    private void say(Session s, Seat seat, JsonObject msg, ChatModeration m) {
        if (m == null || !open(s) || seat.account == null) { error(seat, "Entre na sua conta para usar o chat."); return; }
        if (m.blocked(seat.account)) { error(seat, "O seu chat foi bloqueado pela moderação."); return; }
        JsonObject out = new JsonObject();
        out.addProperty("type", "chat");
        out.addProperty("seat", seat.index);
        String phrase = optional(msg, "phrase"), reaction = optional(msg, "reaction"), text = optional(msg, "text");
        long now = clock.getAsLong();
        Pace pace = seat.chatPace;
        synchronized (pace) {
            if (now < pace.pausedUntil) { error(seat, "O seu chat está pausado por alguns minutos, por causa das mensagens recusadas."); return; }
            while (!pace.recent.isEmpty() && now - pace.recent.peekFirst() > BURST_WINDOW_MS) pace.recent.pollFirst();
            if (now - pace.last < MIN_GAP_MS || pace.recent.size() >= BURST) { counter("ritmo").increment(); error(seat, "Calma: espere um pouco para mandar outra mensagem."); return; }
            if (phrase != null) {
                if (!PHRASES.contains(phrase)) throw new IllegalArgumentException("Frase desconhecida.");
                out.addProperty("phrase", phrase);
            } else if (reaction != null) {
                if (!REACTIONS.contains(reaction)) throw new IllegalArgumentException("Reação desconhecida.");
                out.addProperty("reaction", reaction);
            } else {
                ChatFilter.Result r = ChatFilter.check(text);
                if (!r.ok()) {
                    counter(r.offensive() ? "ofensa" : "recusada").increment();
                    if (r.offensive() && ++pace.strikes >= STRIKES) { pace.strikes = 0; pace.pausedUntil = now + PAUSE_MS; }
                    error(seat, r.refusal());
                    return;
                }
                String key = ChatFilter.normalizedWords(r.text());
                if (key.equals(pace.lastText) && now - pace.lastTextAt < REPEAT_MS) { error(seat, "Você acabou de mandar essa mensagem."); return; }
                pace.lastText = key; pace.lastTextAt = now;
                out.addProperty("text", r.text());
                if (r.masked()) out.addProperty("masked", true);
            }
            pace.last = now;
            pace.recent.addLast(now);
        }
        out.addProperty("id", ids.incrementAndGet());
        String json = out.toString();
        for (Seat each : s.seats) {
            if (!chats(each) || each.channel == null) continue;
            if (each != seat && m.isMuted(each.account, seat.account)) continue;
            each.send(json);
        }
        counter(phrase != null ? "frase" : reaction != null ? "reacao" : "texto").increment();
    }

    private static String optional(JsonObject msg, String key) {
        return msg.has(key) && msg.get(key).isJsonPrimitive() ? msg.get(key).getAsString() : null;
    }

    private static void error(Seat seat, String text) {
        JsonObject o = new JsonObject();
        o.addProperty("type", "chat-error"); o.addProperty("text", text);
        seat.send(o.toString());
    }

    private static Counter counter(String kind) {
        return Counter.builder("mesa_chat_mensagens_total").description("Mensagens do chat da partida, por tipo ou motivo da recusa")
            .tag("tipo", kind).register(Metrics.REGISTRY);
    }
}
