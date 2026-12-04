package mesadeduelo.bridge;

import java.lang.management.ManagementFactory;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.LongSupplier;

/**
 * CPU de cada partida, para saber quanto custa cada tipo (docs/spec-desempenho-servidor.md, fase 1).
 *
 * A IA do Forge pensa em threads de vida curta (uma "Game AI Eval" a cada decisão, um grupo a cada ataque) que a thread do
 * jogo cria e que morrem em milissegundos; ler a CPU de cada thread de tempos em tempos perderia justamente esse trabalho.
 * Por isso a conta usa o perfilador do Java (JFR): a cada {@link #PERIOD} ele anota as threads que estão rodando, e cada
 * amostra vai para a partida da thread do jogo ({@link #bind}) ou de quem a criou (o evento de início de thread diz o pai).
 * A cada {@link #SETTLE} a CPU do processo nesse intervalo é dividida pela parte das amostras de cada partida; o que não é
 * de partida nenhuma (rede, coleta de lixo das outras, painel) fica de fora. O estado montado e mandado pelo publicador é
 * medido à parte, exato ({@link #addExact}), porque o mesmo thread serve todas as partidas.
 */
final class MatchCpu {
    static final Duration PERIOD = Duration.ofMillis(20);
    static final long SETTLE = 5;
    /** Até quantos níveis de "quem criou esta thread" a conta sobe (a IA cria threads que criam threads). */
    private static final int MAX_DEPTH = 4;

    /** A medição usada pelo servidor; {@link #start} liga o JFR. */
    static final MatchCpu SHARED = new MatchCpu(MatchCpu::processCpu);

    /** Uma partida: as amostras ainda não convertidas e a CPU já somada. */
    static final class Meter {
        final String format;
        final boolean room;
        final int people;
        private final AtomicLong samples = new AtomicLong();
        private final AtomicLong nanos = new AtomicLong();
        private final AtomicLong reported = new AtomicLong();
        private volatile boolean closed;

        Meter(String format, boolean room, int people) { this.format = format; this.room = room; this.people = people; }

        double seconds() { return nanos.get() / 1e9; }
        boolean closed() { return closed; }
    }

    private final LongSupplier processCpuNanos;
    private final Map<Long, Meter> bound = new ConcurrentHashMap<>();
    private final Map<Long, Long> parents = new ConcurrentHashMap<>();
    private final Set<Meter> live = ConcurrentHashMap.newKeySet();
    private final AtomicLong totalSamples = new AtomicLong();
    private long lastProcessNanos = -1;
    /** CPU por amostra no último intervalo, para converter o resto de uma partida que fecha entre dois intervalos. */
    private volatile double nanosPerSample;
    private volatile boolean running;

    MatchCpu(LongSupplier processCpuNanos) { this.processCpuNanos = processCpuNanos; }

    /** Partida nova; fica de fora da conta (null) com a medição desligada. */
    Meter open(String format, boolean room, int people) {
        if (!running) return null;
        Meter m = new Meter(format, room, people);
        live.add(m);
        return m;
    }

    /** A thread atual passa a trabalhar para a partida (chamado na thread do jogo, a cada jogo que começa). */
    void bind(Meter m) {
        if (m == null || m.closed) return;
        bound.put(Thread.currentThread().getId(), m);
    }

    /** A partida acabou: converte o que falta com a taxa do último intervalo e devolve a CPU total, em segundos. */
    double close(Meter m) {
        if (m == null || m.closed) return m == null ? 0 : m.seconds();
        m.closed = true;
        live.remove(m);
        m.nanos.addAndGet(Math.round(m.samples.getAndSet(0) * nanosPerSample));
        bound.values().removeIf(each -> each == m);
        report(m);
        return m.seconds();
    }

    /** CPU medida exatamente para a partida (o estado montado no publicador). */
    void addExact(Meter m, long nanos) {
        if (m != null && !m.closed && nanos > 0) m.nanos.addAndGet(nanos);
    }

    /** Uma amostra do JFR na thread {@code threadId}. */
    void sample(long threadId) {
        totalSamples.incrementAndGet();
        Meter m = owner(threadId);
        if (m != null && !m.closed) m.samples.incrementAndGet();
    }

    void threadStarted(long threadId, long parentId) { parents.put(threadId, parentId); }

    void threadEnded(long threadId) { parents.remove(threadId); bound.remove(threadId); }

    /** A partida da thread: a dela, se for a thread de um jogo, ou a de quem a criou. */
    Meter owner(long threadId) {
        Long id = threadId;
        for (int depth = 0; id != null && depth <= MAX_DEPTH; depth++) {
            Meter m = bound.get(id);
            if (m != null) return m;
            id = parents.get(id);
        }
        return null;
    }

    /** Divide a CPU do processo desde a última vez pelas amostras de cada partida. */
    synchronized void settle() {
        long now = processCpuNanos.getAsLong();
        long delta = lastProcessNanos < 0 || now < 0 ? 0 : now - lastProcessNanos;
        lastProcessNanos = now;
        settle(delta);
    }

    synchronized void settle(long processDeltaNanos) {
        long total = totalSamples.getAndSet(0);
        if (total > 0 && processDeltaNanos > 0) nanosPerSample = (double) processDeltaNanos / total;
        for (Meter m : live) {
            long s = m.samples.getAndSet(0);
            if (total > 0 && processDeltaNanos > 0) m.nanos.addAndGet(Math.round((double) s * processDeltaNanos / total));
            report(m);
        }
        // Eventos de fim de thread que não chegaram não podem acumular para sempre.
        if (parents.size() > 100_000) parents.clear();
    }

    /** Manda para a métrica viva o que a partida gastou desde a última vez. */
    private static void report(Meter m) {
        long total = m.nanos.get(), before = m.reported.getAndSet(total);
        if (total > before) Metrics.matchCpuUsed(m.format, m.room, m.people, (total - before) / 1e9);
    }

    /**
     * Liga o JFR e a conta periódica; sem o JFR (JRE sem o módulo, ou {@code -Dmesa.cpuPartida=false}), as partidas
     * ficam sem a CPU, e nada mais muda.
     */
    void start() {
        if (running || !Boolean.parseBoolean(System.getProperty("mesa.cpuPartida", "true"))) return;
        try {
            var rs = new jdk.jfr.consumer.RecordingStream();
            rs.enable("jdk.ExecutionSample").withPeriod(PERIOD);
            rs.enable("jdk.ThreadStart").withoutStackTrace();
            rs.enable("jdk.ThreadEnd").withoutStackTrace();
            rs.setMaxAge(Duration.ofMinutes(1));
            rs.onEvent("jdk.ExecutionSample", e -> {
                var t = e.getThread("sampledThread");
                if (t != null) sample(t.getJavaThreadId());
            });
            rs.onEvent("jdk.ThreadStart", e -> {
                var t = e.getThread("thread");
                var p = e.getThread("parentThread");
                if (t != null && p != null) threadStarted(t.getJavaThreadId(), p.getJavaThreadId());
            });
            rs.onEvent("jdk.ThreadEnd", e -> {
                var t = e.getThread("thread");
                if (t != null) threadEnded(t.getJavaThreadId());
            });
            rs.startAsync();
            running = true;
            ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor(r -> {
                Thread t = new Thread(r, "MatchCpu");
                t.setDaemon(true);
                return t;
            });
            timer.scheduleWithFixedDelay(() -> {
                try { settle(); } catch (RuntimeException e) { Log.bridge().warn("CPU por partida: " + e); }
            }, SETTLE, SETTLE, TimeUnit.SECONDS);
            Log.bridge().info("CPU por partida: amostragem do JFR ligada (a cada %d ms).", PERIOD.toMillis());
        } catch (Throwable e) {
            Log.bridge().warn("CPU por partida: o JFR não ligou, as partidas ficam sem a CPU: " + e);
        }
    }

    boolean running() { return running; }

    /** Liga a conta sem o JFR, para os testes alimentarem as amostras à mão. */
    void startWithoutRecorder() { running = true; }

    /**
     * CPU do processo sem a compilação do Java (JIT): logo depois de subir, compilar o código pesa mais que as partidas, e
     * sem descontar ela iria toda para as primeiras partidas (numa conferência local, 38 s de CPU numa partida de 15 s).
     */
    static long processCpu() {
        if (!(ManagementFactory.getOperatingSystemMXBean() instanceof com.sun.management.OperatingSystemMXBean os)) return -1;
        var jit = ManagementFactory.getCompilationMXBean();
        long compiling = jit != null && jit.isCompilationTimeMonitoringSupported() ? jit.getTotalCompilationTime() * 1_000_000 : 0;
        return os.getProcessCpuTime() - compiling;
    }

    private static final java.lang.management.ThreadMXBean THREADS = ManagementFactory.getThreadMXBean();

    /** CPU da thread atual em nanossegundos, ou -1 sem suporte. */
    static long currentThreadCpu() {
        return THREADS.isCurrentThreadCpuTimeSupported() ? THREADS.getCurrentThreadCpuTime() : -1;
    }
}
