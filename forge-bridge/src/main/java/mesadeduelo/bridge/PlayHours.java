package mesadeduelo.bridge;

import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

/**
 * Melhores horários para jogar: quanto movimento houve em cada hora do dia (horário de Brasília) nos últimos 7 dias,
 * pelo histórico de partidas ({@link MatchHistory}).
 *
 * Cada partida soma, a cada hora, os minutos em que esteve em andamento (do {@code startedAt} ao {@code endedAt}). O
 * resultado são as 24 horas de 0 a 1 (1 é a hora mais cheia) e os trechos tranquilos: horas abaixo de
 * {@link #QUIET} do pico, juntas em faixas de pelo menos {@link #MIN_RUN} horas. Com menos de {@link #MIN_DAYS} dias
 * de partidas, ainda não há o que mostrar. O histórico só tem as partidas que terminaram; basta para o retrato.
 */
final class PlayHours {
    static final ZoneId ZONE = ZoneId.of("America/Sao_Paulo");
    static final int DAYS = 7;
    static final double QUIET = 0.35;
    static final int MIN_RUN = 2;
    static final int MIN_DAYS = 3;

    /** load: as 24 horas de 0 a 1; quiet: a frase dos trechos tranquilos, ou null se não houver. */
    record Result(double[] load, String quiet) {
        JsonObject json() {
            JsonObject o = new JsonObject();
            JsonArray a = new JsonArray();
            for (double v : load) a.add(v);
            o.add("load", a);
            if (quiet != null) o.addProperty("quiet", quiet);
            return o;
        }
    }

    private PlayHours() { }

    /** Lê o mês de agora e o anterior do histórico e calcula; null sem dados suficientes. */
    static Result fromHistory(MatchHistory history, long now) throws IOException {
        YearMonth month = YearMonth.from(Instant.ofEpochMilli(now).atZone(ZoneOffset.UTC));
        List<JsonObject> matches = new ArrayList<>();
        for (YearMonth m : List.of(month.minusMonths(1), month)) {
            for (JsonElement e : history.read(m.toString())) if (e.isJsonObject()) matches.add(e.getAsJsonObject());
        }
        return compute(matches, now);
    }

    /** As partidas do histórico (com startedAt e endedAt em ISO-8601); null sem dados suficientes. */
    static Result compute(List<JsonObject> matches, long now) {
        long from = now - DAYS * 86_400_000L;
        double[] minutes = new double[24];
        Set<LocalDate> days = new HashSet<>();
        for (JsonObject m : matches) {
            long start, end;
            try {
                start = Instant.parse(m.get("startedAt").getAsString()).toEpochMilli();
                end = Instant.parse(m.get("endedAt").getAsString()).toEpochMilli();
            } catch (RuntimeException e) { continue; }
            start = Math.max(start, from);
            end = Math.min(end, now);
            if (end <= start) continue;
            days.add(Instant.ofEpochMilli(start).atZone(ZONE).toLocalDate());
            long t = start;
            while (t < end) {
                ZonedDateTime at = Instant.ofEpochMilli(t).atZone(ZONE);
                long nextHour = at.truncatedTo(ChronoUnit.HOURS).plusHours(1).toInstant().toEpochMilli();
                long until = Math.min(nextHour, end);
                minutes[at.getHour()] += (until - t) / 60_000.0;
                t = until;
            }
        }
        double max = 0;
        for (double v : minutes) max = Math.max(max, v);
        if (days.size() < MIN_DAYS || max <= 0) return null;
        double[] load = new double[24];
        for (int h = 0; h < 24; h++) load[h] = Math.round(minutes[h] / max * 100) / 100.0;
        return new Result(load, describe(load));
    }

    /** "das 2h às 11h e das 23h à 0h": os trechos tranquilos, contando que a meia-noite emenda os dois lados. */
    static String describe(double[] load) {
        boolean[] quiet = new boolean[24];
        int count = 0;
        for (int h = 0; h < 24; h++) if (quiet[h] = load[h] < QUIET) count++;
        if (count == 0) return null;
        if (count == 24) return "o dia todo";
        // Começa a varrer depois de uma hora movimentada, para um trecho que passa da meia-noite sair inteiro.
        int first = 0;
        while (quiet[first]) first++;
        List<String> runs = new ArrayList<>();
        int h = first, seen = 0;
        while (seen < 24) {
            if (!quiet[h % 24]) { h++; seen++; continue; }
            int start = h % 24, len = 0;
            while (seen < 24 && quiet[h % 24]) { h++; seen++; len++; }
            if (len >= MIN_RUN) runs.add("das " + start + "h " + (h % 24 == 0 || h % 24 == 1 ? "à " : "às ") + (h % 24) + "h");
        }
        if (runs.isEmpty()) return null;
        if (runs.size() == 1) return runs.get(0);
        return String.join(", ", runs.subList(0, runs.size() - 1)) + " e " + runs.get(runs.size() - 1);
    }
}
