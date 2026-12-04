package mesadeduelo.bridge;

import java.util.function.LongSupplier;
import java.util.function.Supplier;

import forge.game.Game;

/**
 * Peso do pensamento dos bots pela carga do servidor (item 165 do ROADMAP): Pesado, Médio ou Leve, com piso pelo nível de
 * quem joga e o teto de 5 s de pensamento por turno.
 *
 * O Forge lê a cada decisão três campos do jogo, então o peso vale para todos os bots da partida e pode mudar no meio
 * dela: Pesado é o Monte Carlo na força máxima (como era), Médio é o modo de celular do Forge e Leve desliga o Monte Carlo
 * (só as regras do perfil). O peso do servidor fica mais leve na hora em que o estado sobe e só volta a pesar depois de
 * {@link #HEAVIER_AFTER_MS} com o estado mais baixo, para não oscilar: bots leves baixam a CPU, que baixa o estado.
 */
final class BotWeight {
    enum Weight {
        PESADO, MEDIO, LEVE;
        String id() { return name().toLowerCase(); }
    }

    /** Nível de quem joga (item 162): Bronze sem conta, Prata com a conta; Ouro ainda não existe. */
    enum Tier { BRONZE, PRATA, OURO }

    static final long HEAVIER_AFTER_MS = 10 * 60_000L;
    /** Pensamento do bot (o tempo do turno em que a mesa não espera ninguém decidir) a partir do qual o resto do turno é Leve. */
    static final long TURN_CAP_MS = Long.getLong("mesa.bots.tetoMs", 5_000);

    private final Supplier<ServerStatus.Level> status;
    private final LongSupplier clock;
    private Weight current = Weight.PESADO;
    private long calmSince;

    BotWeight(Supplier<ServerStatus.Level> status, LongSupplier clock) {
        this.status = status; this.clock = clock;
    }

    /** O peso pelo estado do servidor, sem a espera para voltar a pesar. */
    static Weight of(ServerStatus.Level level) {
        return switch (level) { case TRANQUILO -> Weight.PESADO; case MOVIMENTADO -> Weight.MEDIO; case CHEIO -> Weight.LEVE; };
    }

    /** {@code -Dmesa.bots.peso=pesado|medio|leve} fixa o peso do servidor (sondas e testes); sem ela, segue o estado. */
    static Weight forced() {
        String p = System.getProperty("mesa.bots.peso");
        if (p == null) return null;
        for (Weight w : Weight.values()) if (w.id().equals(p.trim().toLowerCase())) return w;
        return null;
    }

    /** O peso do servidor agora: mais leve na hora, mais pesado só depois de {@link #HEAVIER_AFTER_MS} calmo. */
    synchronized Weight server() {
        Weight f = forced();
        if (f != null) return f;
        Weight target = of(status.get());
        long now = clock.getAsLong();
        if (target.compareTo(current) > 0) { current = target; calmSince = 0; }
        else if (target == current) calmSince = 0;
        else if (calmSince == 0) calmSince = now;
        else if (now - calmSince >= HEAVIER_AFTER_MS) { current = target; calmSince = 0; }
        return current;
    }

    /** Ouro nunca desce de Pesado e Prata nunca de Médio. */
    static Weight floor(Weight w, Tier tier) {
        Weight max = switch (tier) { case OURO -> Weight.PESADO; case PRATA -> Weight.MEDIO; case BRONZE -> Weight.LEVE; };
        return w.compareTo(max) > 0 ? max : w;
    }

    /** O maior nível entre as pessoas da mesa. */
    static Tier tier(Seat[] seats) {
        for (Seat s : seats) if (s.taken && s.account != null) return Tier.PRATA;
        return Tier.BRONZE;
    }

    /** O peso nos campos que o Forge lê a cada decisão dos bots. */
    static void apply(Game game, Weight w) {
        game.AI_FLAT_MONTE_CARLO = w != Weight.LEVE;
        game.AI_FLAT_MONTE_CARLO_MAX = w == Weight.PESADO;
        game.AI_FLAT_MONTE_CARLO_LITE = w == Weight.MEDIO;
    }

    /**
     * O que uma partida tem aplicado e o relógio do teto do turno; o publicador ({@link Rooms}) chama {@link #tick} a cada
     * 50 ms.
     */
    static final class Pace {
        private Game game;
        private Weight applied;
        private int turn = -1;
        private long turnStart, lastTick, humanWaitMs;
        private boolean capped;

        Weight applied() { return applied; }

        /**
         * {@code waitingForPeople}: a mesa espera alguém decidir agora, ou o bot espera a vez de pensar ({@link BotThinking});
         * esse tempo não é pensamento do bot. Devolve o peso
         * em vigor, ou null se a partida não tem jogo.
         */
        synchronized Weight tick(Game g, int turnNumber, boolean waitingForPeople, Weight wanted, long now) {
            if (g == null || g.isGameOver()) return null;
            if (g != game) { game = g; applied = null; turn = -1; }
            if (turnNumber != turn) { turn = turnNumber; turnStart = lastTick = now; humanWaitMs = 0; capped = false; }
            if (waitingForPeople) humanWaitMs += now - lastTick;
            lastTick = now;
            if (!capped && now - turnStart - humanWaitMs > TURN_CAP_MS) {
                capped = true;
                if (wanted != Weight.LEVE) Metrics.botTurnCapped();
            }
            Weight w = capped ? Weight.LEVE : wanted;
            if (w != applied) { apply(g, w); applied = w; }
            return w;
        }
    }
}
