package mesadeduelo.bridge;

import java.util.Collection;
import java.util.Set;
import java.util.function.BiConsumer;
import java.util.function.LongSupplier;

import com.google.gson.JsonObject;

/**
 * Vagas paradas (docs/spec-desempenho-servidor.md, fase 2): fecha a tela final esquecida e a partida contra o computador
 * em que a pessoa sumiu, para a vaga ir para quem quer jogar.
 *
 * O relógio de cada caso conta desde o último sinal da pessoa ({@link Seat#heardAt}, qualquer jogada ou ação; o ping do
 * medidor e as preferências não contam). Contra o computador, conta só enquanto a mesa espera uma decisão dela: pensar
 * numa jogada é esperar, e o computador pensando não é. A sala parada só fecha com a fila de espera ligada (fase 3).
 */
final class IdleSweeper {
    /** Tela final sem nenhuma ação (revanche, sair, chat). */
    static volatile long FINAL_MS = seconds("mesa.ocioso.telaFinal", 600);
    /** Contra o computador: o "Ainda está aí?" e o fechamento. */
    static volatile long WARN_MS = seconds("mesa.ocioso.avisoIa", 780);
    static volatile long AI_MS = seconds("mesa.ocioso.ia", 900);
    /** De quanto em quanto tempo o vigia passa pelas partidas. */
    static final long SWEEP_MS = Math.max(200, Math.min(5_000, WARN_MS / 4));

    /** Os testes trocam os prazos por milissegundos (e passam o vigia à mão, {@link Rooms#sweepIdle}). */
    static void deadlines(long finalMs, long warnMs, long aiMs) { FINAL_MS = finalMs; WARN_MS = warnMs; AI_MS = aiMs; }

    /** Mensagens que não são sinal de que a pessoa está ali (mandadas sozinhas pela mesa). */
    static final Set<String> NOT_PRESENCE = Set.of("ping", "hello", "preferences");

    private static long seconds(String property, long fallback) { return Long.getLong(property, fallback) * 1000; }

    private final LongSupplier clock;
    /** Fecha a partida avisando o motivo (Rooms.closeIdle). */
    private final BiConsumer<Session, String> close;

    IdleSweeper(LongSupplier clock, BiConsumer<Session, String> close) { this.clock = clock; this.close = close; }

    /**
     * Há quanto tempo a partida contra o computador espera a pessoa decidir, contando do último sinal dela; -1 quando não
     * está esperando (é a vez do computador, a partida não começou ou já acabou).
     */
    static long waitingForPerson(Session s, long now) {
        if (s.isRoom() || s.isLab() || !s.started() || s.matchOver() || !"playing".equals(s.matchPhase)) return -1;
        Seat seat = s.seats[0];
        if (seat.channel == null) return -1; // caiu: quem cuida é o prazo de reconexão (mesa.grace)
        long waited = seat.waitedNow(now);
        if (waited <= 0) return -1;
        return Math.min(waited, now - seat.heardAt);
    }

    /** {closesInMs}: o "Ainda está aí?" do estado da partida, ou null. */
    static JsonObject warning(Session s, Seat seat, long now) {
        if (seat.index != 0) return null;
        long idle = waitingForPerson(s, now);
        if (idle < WARN_MS) return null;
        JsonObject o = new JsonObject();
        o.addProperty("closesInMs", Math.max(0, AI_MS - idle));
        return o;
    }

    /** Desde quando a tela final está parada: o fim da série ou a última ação de alguém depois dele. */
    static long finalIdle(Session s, long now) {
        if (!s.started() || !s.matchOver() || s.isLab()) return -1;
        long since = s.recorder.seriesEndedAt();
        if (since <= 0) return -1;
        for (Seat seat : s.seats) if (seat.taken) since = Math.max(since, seat.heardAt);
        return now - since;
    }

    /** Uma passada: fecha o que passou do prazo e publica o estado de quem entrou ou saiu do aviso. */
    void sweep(Collection<Session> sessions) {
        long now = clock.getAsLong();
        for (Session s : sessions) {
            try {
                long idle = waitingForPerson(s, now);
                if (idle >= AI_MS) { close.accept(s, "ia-sem-jogada"); continue; }
                boolean warned = idle >= WARN_MS;
                if (warned != s.idleWarned) {
                    s.idleWarned = warned;
                    if (warned) Log.of(s).info("Partida contra o computador parada há %d s: aviso \"Ainda está aí?\"", idle / 1000);
                    s.markDirty();
                }
                if (finalIdle(s, now) >= FINAL_MS) close.accept(s, "tela-final");
            } catch (RuntimeException e) { Log.of(s).warn("Vagas paradas: " + e); }
        }
    }
}
