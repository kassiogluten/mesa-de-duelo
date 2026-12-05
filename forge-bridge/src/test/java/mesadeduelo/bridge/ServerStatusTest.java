package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

import com.google.common.util.concurrent.AtomicDouble;

import org.junit.Test;

/** Estado do servidor na tela inicial: pela CPU média e pelas vagas, sobe na hora e desce só depois de 2 minutos. */
public class ServerStatusTest {
    private final AtomicLong now = new AtomicLong(1_000_000L);
    private final AtomicDouble cpu = new AtomicDouble(0.2);
    private final AtomicInteger occupied = new AtomicInteger(0);

    private ServerStatus status() { return new ServerStatus(cpu::get, occupied::get, () -> 10, now::get); }

    /** Uma leitura a cada 15 s, como na ponte. */
    private void tick(ServerStatus s, int times) {
        for (int i = 0; i < times; i++) { now.addAndGet(ServerStatus.SAMPLE_MS); s.sample(); }
    }

    @Test public void levelsComeFromTheCpuOrTheSeats() {
        assertEquals(ServerStatus.Level.TRANQUILO, ServerStatus.target(0.5, 5, 10));
        assertEquals(ServerStatus.Level.TRANQUILO, ServerStatus.target(0.74, 6, 10));
        assertEquals(ServerStatus.Level.MOVIMENTADO, ServerStatus.target(0.75, 0, 10));
        assertEquals(ServerStatus.Level.MOVIMENTADO, ServerStatus.target(0.1, 7, 10));
        assertEquals(ServerStatus.Level.CHEIO, ServerStatus.target(0.95, 0, 10));
        assertEquals(ServerStatus.Level.CHEIO, ServerStatus.target(0.1, 10, 10));
    }

    @Test public void cpuIsTheAverageOfTheLastMinute() {
        ServerStatus s = status();
        tick(s, 4);
        cpu.set(1.0);
        tick(s, 1);
        assertEquals("um pico de 15 s não basta", ServerStatus.Level.TRANQUILO, s.level());
        tick(s, 2);
        assertEquals(ServerStatus.Level.MOVIMENTADO, s.level());
        tick(s, 1);
        assertEquals(ServerStatus.Level.CHEIO, s.level());
    }

    @Test public void goesUpAtOnceButDownOnlyAfterTwoCalmMinutes() {
        ServerStatus s = status();
        occupied.set(10);
        tick(s, 1);
        assertEquals(ServerStatus.Level.CHEIO, s.level());
        long since = s.json().get("since").getAsLong();
        int calm = (int) (ServerStatus.CALM_DOWN_MS / ServerStatus.SAMPLE_MS);
        occupied.set(2);
        tick(s, calm - 1);
        assertEquals("ainda não passaram 2 minutos", ServerStatus.Level.CHEIO, s.level());
        occupied.set(10);
        tick(s, 1);
        occupied.set(2);
        tick(s, calm);
        assertEquals("voltar a encher zera a espera", ServerStatus.Level.CHEIO, s.level());
        assertEquals(since, s.json().get("since").getAsLong());
        tick(s, 1);
        assertEquals(ServerStatus.Level.TRANQUILO, s.level());
        assertEquals("tranquilo", s.json().get("level").getAsString());
    }

    @Test public void adminSeesTheNumbersAndWhy() {
        ServerStatus s = status();
        cpu.set(0.98);
        tick(s, 4);
        var o = s.adminJson();
        assertEquals("cheio", o.get("level").getAsString());
        assertEquals(98, o.get("cpu").getAsInt());
        assertEquals(10, o.get("limit").getAsInt());
        assertTrue(o.get("reason").getAsString().contains("CPU acima de 95%"));
    }

    @Test public void unknownCpuDoesNotCount() {
        ServerStatus s = status();
        cpu.set(-1);
        tick(s, 4);
        assertEquals(ServerStatus.Level.TRANQUILO, s.level());
    }
}
