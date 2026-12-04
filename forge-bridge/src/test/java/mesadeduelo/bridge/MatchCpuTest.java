package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.util.concurrent.atomic.AtomicLong;

import org.junit.Test;

public class MatchCpuTest {
    private static MatchCpu running() {
        MatchCpu cpu = new MatchCpu(() -> 0);
        cpu.startWithoutRecorder();
        return cpu;
    }

    /** Liga a partida a uma thread com o id dado, como a thread do jogo faz ao começar cada jogo. */
    private static long bindOn(MatchCpu cpu, MatchCpu.Meter m) throws InterruptedException {
        AtomicLong id = new AtomicLong();
        Thread t = new Thread(() -> { cpu.bind(m); id.set(Thread.currentThread().getId()); });
        t.start(); t.join();
        return id.get();
    }

    @Test
    public void withoutTheRecorderMatchesAreNotMeasured() {
        assertNull(new MatchCpu(() -> 0).open("commander", false, 1));
    }

    @Test
    public void samplesFollowTheGameThreadAndTheThreadsItCreates() throws Exception {
        MatchCpu cpu = running();
        MatchCpu.Meter solo = cpu.open("commander", false, 1), room = cpu.open("commander", true, 4);
        long game = bindOn(cpu, solo), other = bindOn(cpu, room);
        long eval = 9_000_001, attack = 9_000_002, unrelated = 9_000_003;
        cpu.threadStarted(eval, game);
        cpu.threadStarted(attack, eval);
        assertSame(solo, cpu.owner(game));
        assertSame(solo, cpu.owner(eval));
        assertSame(solo, cpu.owner(attack));
        assertSame(room, cpu.owner(other));
        assertNull(cpu.owner(unrelated));
        cpu.threadEnded(eval);
        assertNull("o pai que terminou não liga mais o neto", cpu.owner(attack));
    }

    @Test
    public void processCpuIsSplitByTheShareOfSamples() throws Exception {
        MatchCpu cpu = running();
        MatchCpu.Meter a = cpu.open("commander", false, 1), b = cpu.open("commander", true, 4);
        long ga = bindOn(cpu, a), gb = bindOn(cpu, b);
        for (int i = 0; i < 6; i++) cpu.sample(ga);
        for (int i = 0; i < 2; i++) cpu.sample(gb);
        for (int i = 0; i < 2; i++) cpu.sample(123_456_789); // rede, painel: de nenhuma partida
        cpu.settle(10_000_000_000L);
        assertEquals(6.0, a.seconds(), 1e-9);
        assertEquals(2.0, b.seconds(), 1e-9);
    }

    @Test
    public void closingConvertsTheRestWithTheLastRateAndStopsCounting() throws Exception {
        MatchCpu cpu = running();
        MatchCpu.Meter m = cpu.open("pauper", false, 1);
        long game = bindOn(cpu, m);
        cpu.sample(game); cpu.sample(game);
        cpu.settle(2_000_000_000L); // 1 s por amostra
        cpu.sample(game); cpu.sample(game); cpu.sample(game);
        assertEquals(5.0, cpu.close(m), 1e-9);
        cpu.sample(game);
        cpu.addExact(m, 1_000_000_000L);
        cpu.settle(1_000_000_000L);
        assertEquals("depois de fechar, nada mais entra", 5.0, m.seconds(), 1e-9);
        assertNull(cpu.owner(game));
    }

    @Test
    public void exactCpuOfTheStateAddsToTheMatch() throws Exception {
        MatchCpu cpu = running();
        MatchCpu.Meter m = cpu.open("commander", true, 2);
        cpu.addExact(m, 250_000_000L);
        cpu.settle(0);
        assertEquals(0.25, m.seconds(), 1e-9);
    }

    @Test
    public void liveMetricAndWholeMatchSummaryHaveClosedLabels() throws Exception {
        MatchCpu cpu = running();
        MatchCpu.Meter m = cpu.open("standard", true, 3);
        long game = bindOn(cpu, m);
        cpu.sample(game);
        cpu.settle(3_000_000_000L);
        Metrics.matchCpu(m.format, m.room, m.people, cpu.close(m));
        Metrics.matchCpuUsed("formato-inventado", false, 9, 1);
        String scrape = Metrics.scrape();
        assertTrue(scrape.contains("mesa_match_cpu_used_seconds_total{application=\"mesa-de-duelo\",format=\"standard\",mode=\"rede\",players=\"3\"} 3.0"));
        assertTrue(scrape.contains("mesa_match_cpu_seconds_sum{application=\"mesa-de-duelo\",format=\"standard\",mode=\"rede\",players=\"3\"}"));
        assertTrue(scrape.contains("format=\"outro\",mode=\"ia\",players=\"5+\""));
    }

    /** O JFR de verdade: o trabalho de threads criadas pela thread do jogo (como as da IA) entra na partida. */
    @Test
    public void theRecorderCountsTheWorkOfThreadsCreatedByTheGameThread() throws Exception {
        MatchCpu cpu = new MatchCpu(MatchCpu::processCpu);
        cpu.start();
        if (!cpu.running()) return; // JRE sem o JFR: não há o que medir
        MatchCpu.Meter m = cpu.open("commander", false, 1);
        Thread.sleep(1500); // o JFR leva um instante para começar a amostrar
        cpu.settle();
        Thread game = new Thread(() -> {
            cpu.bind(m);
            for (int i = 0; i < 8; i++) {
                Thread eval = new Thread(MatchCpuTest::work, "Game AI Eval");
                eval.start();
                try { eval.join(); } catch (InterruptedException e) { return; }
            }
        }, "Game-teste");
        game.start(); game.join();
        long deadline = System.currentTimeMillis() + 10_000;
        while (m.seconds() == 0 && System.currentTimeMillis() < deadline) { Thread.sleep(500); cpu.settle(); }
        assertTrue("a CPU das threads da IA deveria contar para a partida", m.seconds() > 0);
    }

    static volatile Object sink;

    private static void work() {
        java.util.Random r = new java.util.Random(1);
        for (int i = 0; i < 6; i++) {
            java.util.List<String> l = new java.util.ArrayList<>();
            for (int j = 0; j < 50_000; j++) l.add(Integer.toString(r.nextInt()));
            java.util.Collections.sort(l);
            sink = l;
        }
    }
}
