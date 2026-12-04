package mesadeduelo.bridge;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

import forge.game.Game;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Timer;

/**
 * Vez de pensar dos bots: no máximo {@code mesa.bots.simultaneos} decisões de computador ao mesmo tempo no servidor
 * inteiro (padrão: uma por núcleo), e as outras esperam na ordem de chegada (decidido em 04/12/2026, item 165).
 *
 * Com o servidor cheio, só os computadores ficam mais lentos: as partidas entre pessoas e a publicação do estado não
 * disputam a CPU com dez bots pensando juntos. A vez é pega antes de o Forge abrir o prazo de pensamento
 * ({@code AITimeoutTracker.begin}), então esperar a vez não tira tempo do bot nem o faz jogar pior.
 *
 * A vez é de cada jogo, não de cada thread: o pensamento do bot roda também em threads que a thread do jogo cria (a
 * avaliação das jogadas, o ataque), e uma decisão dentro de outra do mesmo jogo usa a vez que o jogo já tem. Os jogos que a
 * IA copia para simular jogadas ({@code isSimulationCopy}) nunca pedem a vez: rodam dentro de uma decisão que já a tem.
 *
 * Quem tem a vez e passa a esperar uma pessoa (uma pergunta, um prompt) devolve a vez na hora ({@link #yieldTurn}), para
 * um bot nunca prender os outros enquanto a mesa espera alguém. Se mesmo assim a espera passar de
 * {@code mesa.bots.esperaMaxMs}, o bot pensa sem a vez (contado em {@code mesa.bots.turn.overflow}).
 */
final class BotThinking {
    static final BotThinking SHARED = new BotThinking(
        Integer.getInteger("mesa.bots.simultaneos", Runtime.getRuntime().availableProcessors()),
        Long.getLong("mesa.bots.esperaMaxMs", 30_000));

    private static final Timer WAIT = Timer.builder("mesa.bots.turn.wait")
        .description("Espera de um bot pela vez de pensar (decisões de computador ao mesmo tempo no servidor)")
        .publishPercentiles(0.5, 0.95).register(Metrics.REGISTRY);
    private static final Counter OVERFLOW = Counter.builder("mesa.bots.turn.overflow")
        .description("Decisões de bot que esperaram demais pela vez e pensaram sem ela").register(Metrics.REGISTRY);

    /** Por jogo: quantas decisões estão abertas e se a vez está com ele. */
    private static final class Hold { int depth; boolean held; }

    private final int permits;
    private final long maxWaitMs;
    private final Semaphore turns;
    private final ConcurrentHashMap<Game, Hold> holds = new ConcurrentHashMap<>();
    /** Jogos com um bot esperando a vez agora: esse tempo não conta no teto de pensamento do turno ({@link BotWeight.Pace}). */
    private final Set<Game> waiting = ConcurrentHashMap.newKeySet();

    BotThinking(int permits, long maxWaitMs) {
        this.permits = Math.max(1, permits);
        this.maxWaitMs = maxWaitMs;
        this.turns = new Semaphore(this.permits, true);
    }

    /** As métricas da vez compartilhada; o {@link Main} chama uma vez. */
    void register() {
        Metrics.gauge("mesa.bots.turn.permits", "Decisões de bot que podem acontecer ao mesmo tempo", () -> permits);
        Metrics.gauge("mesa.bots.turn.thinking", "Decisões de bot acontecendo agora", () -> permits - turns.availablePermits());
        Metrics.gauge("mesa.bots.turn.queued", "Bots esperando a vez de pensar agora", turns::getQueueLength);
    }

    int permits() { return permits; }

    boolean waiting(Game game) { return game != null && waiting.contains(game); }

    /** Roda a decisão do bot com a vez; uma decisão dentro de outra do mesmo jogo usa a vez que o jogo já tem. */
    <T> T think(Game game, Supplier<T> decision) {
        if (game == null || game.isSimulationCopy()) return decision.get();
        Hold h;
        while (true) {
            h = holds.computeIfAbsent(game, g -> new Hold());
            synchronized (h) {
                if (holds.get(game) != h) continue; // a última decisão do jogo acabou de fechar este: pega o novo
                // Só a primeira decisão aberta pede a vez; esperar segurando o h é seguro, só o mesmo jogo o disputa.
                if (h.depth++ == 0) h.held = acquire(game);
                break;
            }
        }
        try {
            return decision.get();
        } finally {
            synchronized (h) {
                if (--h.depth == 0) {
                    if (h.held) { h.held = false; turns.release(); }
                    holds.remove(game, h);
                }
            }
        }
    }

    void think(Game game, Runnable decision) { think(game, () -> { decision.run(); return null; }); }

    /** O jogo vai esperar uma pessoa: devolve a vez, se estava com ele. */
    void yieldTurn(Game game) {
        Hold h = game == null ? null : holds.get(game);
        if (h == null) return;
        synchronized (h) { if (h.held) { h.held = false; turns.release(); } }
    }

    /** Decisões abertas de bots, em todos os jogos (testes). */
    int open() { return holds.size(); }

    private boolean acquire(Game game) {
        if (turns.tryAcquire()) { WAIT.record(0, TimeUnit.NANOSECONDS); return true; }
        long start = System.nanoTime();
        if (game != null) waiting.add(game);
        try {
            if (turns.tryAcquire(maxWaitMs, TimeUnit.MILLISECONDS)) return true;
            OVERFLOW.increment();
            Log.bridge().warn("Bot esperou mais de " + maxWaitMs + " ms pela vez de pensar: pensa sem ela");
            return false;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } finally {
            if (game != null) waiting.remove(game);
            WAIT.record(System.nanoTime() - start, TimeUnit.NANOSECONDS);
        }
    }
}
