package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;

import com.google.gson.JsonObject;

import org.junit.Test;

/** Melhores horários para jogar: o movimento de cada hora (horário de Brasília) na última semana, pelo histórico. */
public class PlayHoursTest {
    private static final ZonedDateTime NOW = ZonedDateTime.of(2026, 12, 3, 20, 0, 0, 0, PlayHours.ZONE);

    private static JsonObject match(ZonedDateTime start, int minutes) {
        JsonObject o = new JsonObject();
        o.addProperty("startedAt", start.toInstant().toString());
        o.addProperty("endedAt", start.plusMinutes(minutes).toInstant().toString());
        return o;
    }

    @Test public void countsMinutesInEachLocalHourAndNormalizesByThePeak() {
        List<JsonObject> matches = new ArrayList<>();
        for (int d = 1; d <= 3; d++) {
            ZonedDateTime day = NOW.minusDays(d).withHour(0);
            matches.add(match(day.withHour(15), 60));
            matches.add(match(day.withHour(15), 60));
            matches.add(match(day.withHour(9).withMinute(30), 60));
        }
        PlayHours.Result r = PlayHours.compute(matches, NOW.toInstant().toEpochMilli());
        assertNotNull(r);
        assertEquals(1.0, r.load()[15], 1e-9);
        assertEquals("meia hora às 9h e meia às 10h", 0.25, r.load()[9], 1e-9);
        assertEquals(0.25, r.load()[10], 1e-9);
        assertEquals(0.0, r.load()[3], 1e-9);
    }

    @Test public void aMatchAcrossMidnightCountsOnBothSides() {
        List<JsonObject> matches = new ArrayList<>();
        for (int d = 1; d <= 3; d++) matches.add(match(NOW.minusDays(d).withHour(23).withMinute(30), 60));
        PlayHours.Result r = PlayHours.compute(matches, NOW.toInstant().toEpochMilli());
        assertEquals(1.0, r.load()[23], 1e-9);
        assertEquals(1.0, r.load()[0], 1e-9);
    }

    @Test public void needsAFewDaysAndIgnoresOldOrBrokenLines() {
        List<JsonObject> matches = new ArrayList<>();
        matches.add(match(NOW.minusDays(1).withHour(15), 60));
        matches.add(match(NOW.minusDays(2).withHour(15), 60));
        matches.add(match(NOW.minusDays(10).withHour(15), 60));
        JsonObject broken = new JsonObject(); broken.addProperty("startedAt", "ontem");
        matches.add(broken);
        assertNull("só 2 dias na última semana", PlayHours.compute(matches, NOW.toInstant().toEpochMilli()));
        matches.add(match(NOW.minusDays(3).withHour(15), 60));
        assertNotNull(PlayHours.compute(matches, NOW.toInstant().toEpochMilli()));
    }

    @Test public void describesTheQuietStretchesAcrossMidnight() {
        double[] load = new double[24];
        for (int h = 0; h < 24; h++) load[h] = h >= 12 && h < 22 ? 1 : 0.1;
        assertEquals("das 22h às 12h", PlayHours.describe(load));
        load[5] = 0.9;
        assertEquals("das 6h às 12h e das 22h às 5h", PlayHours.describe(load));
        load[7] = 0.9; load[9] = 0.9;
        assertEquals("trechos de uma hora só ficam de fora", "das 10h às 12h e das 22h às 5h", PlayHours.describe(load));
        double[] evening = new double[24];
        for (int h = 0; h < 24; h++) evening[h] = h == 23 || h == 0 ? 0.1 : 1;
        assertEquals("das 23h à 1h", PlayHours.describe(evening));
        double[] busy = new double[24];
        java.util.Arrays.fill(busy, 1);
        assertNull(PlayHours.describe(busy));
    }
}
