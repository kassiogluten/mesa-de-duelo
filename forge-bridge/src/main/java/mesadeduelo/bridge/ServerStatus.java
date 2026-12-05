package mesadeduelo.bridge;

import java.lang.management.ManagementFactory;
import java.util.ArrayDeque;
import java.util.function.DoubleSupplier;
import java.util.function.IntSupplier;
import java.util.function.LongSupplier;

import com.google.gson.JsonObject;

/**
 * Estado do servidor que a tela inicial mostra (Tranquilo, Movimentado ou Cheio), pela CPU da ponte e pelas vagas
 * ocupadas.
 *
 * Lido a cada 15 s ({@link #sample}); a CPU é a média do último minuto. Sobe de nível na hora, mas só desce depois de
 * {@link #CALM_DOWN_MS} seguidos abaixo, para a faixa da tela inicial não ficar piscando. Spec em
 * docs/spec-painel-avisos.md; as vagas e o limite são os da fila (docs/spec-desempenho-servidor.md).
 */
final class ServerStatus {
    enum Level {
        TRANQUILO, MOVIMENTADO, CHEIO;
        String id() { return name().toLowerCase(); }
    }

    static final double BUSY_CPU = 0.75;
    static final double FULL_CPU = 0.95;
    /** Movimentado a partir desta fração do limite de vagas. */
    static final double BUSY_SHARE = 0.7;
    /** Leituras na média da CPU: 4 de 15 s, o último minuto. */
    static final int CPU_SAMPLES = 4;
    static final long CALM_DOWN_MS = 2 * 60_000L;
    static final long SAMPLE_MS = 15_000L;

    private final DoubleSupplier cpu;
    private final IntSupplier occupied;
    private final IntSupplier limit;
    private final LongSupplier clock;
    private final ArrayDeque<Double> samples = new ArrayDeque<>();
    private Level level = Level.TRANQUILO;
    private long since;
    /** Desde quando o nível calculado está abaixo do atual (0: não está). */
    private long belowSince;
    private double lastCpu;
    private int lastOccupied;

    ServerStatus(DoubleSupplier cpu, IntSupplier occupied, IntSupplier limit, LongSupplier clock) {
        this.cpu = cpu; this.occupied = occupied; this.limit = limit; this.clock = clock;
        this.since = clock.getAsLong();
        Metrics.gauge("mesa.status.level", "Estado do servidor na tela inicial: 0 tranquilo, 1 movimentado, 2 cheio", this, s -> s.level().ordinal());
    }

    /** O limite de vagas de quem joga sem conta (o X da fila), por -Dmesa.capacidade.limite. */
    static int configuredLimit() { return Math.max(1, Integer.getInteger("mesa.capacidade.limite", 10)); }

    /** A carga da CPU da ponte, de 0 a 1 da máquina inteira; negativa se a JVM não souber. */
    static double processCpu() {
        if (ManagementFactory.getOperatingSystemMXBean() instanceof com.sun.management.OperatingSystemMXBean os) return os.getProcessCpuLoad();
        return -1;
    }

    /** O nível pela CPU média e pelas vagas, sem a espera para descer. */
    static Level target(double cpu, int occupied, int limit) {
        if (cpu >= FULL_CPU || occupied >= limit) return Level.CHEIO;
        if (cpu >= BUSY_CPU || occupied >= Math.ceil(limit * BUSY_SHARE)) return Level.MOVIMENTADO;
        return Level.TRANQUILO;
    }

    /** Uma leitura: guarda a CPU, calcula o nível e aplica a regra de subir na hora e descer devagar. */
    synchronized void sample() {
        long now = clock.getAsLong();
        double c = cpu.getAsDouble();
        if (c >= 0) {
            samples.addLast(c);
            while (samples.size() > CPU_SAMPLES) samples.removeFirst();
        }
        lastCpu = samples.stream().mapToDouble(Double::doubleValue).average().orElse(0);
        lastOccupied = occupied.getAsInt();
        Level t = target(lastCpu, lastOccupied, limit.getAsInt());
        if (t.compareTo(level) > 0) { change(t, now); return; }
        if (t == level) { belowSince = 0; return; }
        if (belowSince == 0) belowSince = now;
        else if (now - belowSince >= CALM_DOWN_MS) change(t, now);
    }

    private void change(Level to, long now) {
        Log.bridge().info("Estado do servidor: %s → %s (CPU %d%%, %d vagas ocupadas)", level.id(), to.id(), Math.round(lastCpu * 100), lastOccupied);
        level = to; since = now; belowSince = 0;
    }

    synchronized Level level() { return level; }

    /** O peso dos bots de quem joga sem conta ({@link BotWeight}), para a mesa dizer quando o computador está mais leve. */
    private volatile java.util.function.Supplier<BotWeight.Weight> bots;
    void bots(java.util.function.Supplier<BotWeight.Weight> weight) { bots = weight; }

    /** {level, since, bots?: "pesado"|"medio"|"leve"}: o que a tela inicial recebe. */
    JsonObject json() {
        var b = bots;
        BotWeight.Weight w = b == null ? null : b.get();
        JsonObject o = new JsonObject();
        synchronized (this) {
            o.addProperty("level", level.id());
            o.addProperty("since", since);
        }
        if (w != null) o.addProperty("bots", w.id());
        return o;
    }

    /**
     * O mesmo, mais os números e o porquê, para a área de admin. O peso dos bots é lido antes, fora da trava: ele mesmo
     * pergunta o nível a este objeto, e segurar as duas travas em ordens diferentes poderia travar o publicador.
     */
    JsonObject adminJson() {
        JsonObject o = json();
        int l = limit.getAsInt();
        synchronized (this) {
            o.addProperty("cpu", Math.round(lastCpu * 100));
            o.addProperty("occupied", lastOccupied);
            o.addProperty("limit", l);
            o.addProperty("reason", reason(l));
            if (belowSince > 0) o.addProperty("calmingSince", belowSince);
        }
        return o;
    }

    private static long pct(double share) { return Math.round(share * 100); }

    private String reason(int l) {
        long cpuPct = Math.round(lastCpu * 100);
        String numbers = "CPU da ponte em " + cpuPct + "% no último minuto e " + lastOccupied + " de " + l + " vagas ocupadas";
        Level t = target(lastCpu, lastOccupied, l);
        if (t.compareTo(level) < 0) return numbers + ": já abaixo do nível, que desce depois de " + CALM_DOWN_MS / 60_000 + " minutos assim.";
        return switch (level) {
            case CHEIO -> numbers + (lastCpu >= FULL_CPU ? ": CPU acima de " + pct(FULL_CPU) + "%." : ": vagas no limite.");
            case MOVIMENTADO -> numbers + (lastCpu >= BUSY_CPU ? ": CPU acima de " + pct(BUSY_CPU) + "%." : ": vagas acima de " + pct(BUSY_SHARE) + "% do limite.");
            case TRANQUILO -> numbers + ".";
        };
    }
}
