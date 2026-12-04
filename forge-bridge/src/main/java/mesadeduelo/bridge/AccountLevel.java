package mesadeduelo.bridge;

import com.google.gson.JsonObject;

/**
 * Nível de quem joga (item 162 do ROADMAP): Bronze sem conta, Prata com conta, Ouro marcado pelo admin, com validade
 * opcional. Fica no arquivo da conta ({@code nivel}, {@code nivelAte}, {@code nivelEm}, {@code nivelNota}); o Ouro
 * vencido volta a Prata sozinho, sem regravar nada. Por enquanto Ouro tem os mesmos benefícios que Prata.
 */
enum AccountLevel {
    BRONZE, PRATA, OURO;

    /** A etiqueta fechada das métricas e do protocolo: bronze, prata ou ouro. */
    String key() { return name().toLowerCase(java.util.Locale.ROOT); }

    /** null, vazio ou desconhecido: null. */
    static AccountLevel parse(String key) {
        if (key == null) return null;
        for (AccountLevel l : values()) if (l.key().equals(key.strip())) return l;
        return null;
    }

    /** O nível de quem joga com a conta (null: sem conta, Bronze). */
    static AccountLevel of(JsonObject account, long now) {
        if (account == null) return BRONZE;
        if (!"ouro".equals(text(account, "nivel"))) return PRATA;
        long until = until(account);
        return until > 0 && until <= now ? PRATA : OURO;
    }

    /** Fim do Ouro em ms desde 1970; 0 sem data (vale até o admin tirar). */
    static long until(JsonObject account) {
        try { return account.has("nivelAte") ? account.get("nivelAte").getAsLong() : 0; }
        catch (RuntimeException e) { return 0; }
    }

    /** Marca (Ouro, com fim opcional e uma nota do admin) ou desmarca (Prata) a conta. */
    static void set(JsonObject account, AccountLevel level, long until, String note, long now) {
        account.remove("nivel"); account.remove("nivelAte"); account.remove("nivelEm"); account.remove("nivelNota");
        if (level != OURO) return;
        account.addProperty("nivel", "ouro");
        if (until > 0) account.addProperty("nivelAte", until);
        account.addProperty("nivelEm", now);
        if (note != null && !note.isBlank()) account.addProperty("nivelNota", note.strip());
    }

    /** {nivel, nivelAte?} para o perfil que a mesa recebe: o jogador vê só o próprio nível. */
    static void addTo(JsonObject profile, JsonObject account, long now) {
        AccountLevel l = of(account, now);
        profile.addProperty("nivel", l.key());
        if (l == OURO && until(account) > 0) profile.addProperty("nivelAte", until(account));
    }

    private static String text(JsonObject o, String key) {
        try { return o.has(key) && o.get(key).isJsonPrimitive() ? o.get(key).getAsString() : null; }
        catch (RuntimeException e) { return null; }
    }
}
