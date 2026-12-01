package mesadeduelo.bridge;

import java.text.Normalizer;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Regras de segurança do texto livre do chat da partida ({@link MatchChat}), sem estado: limpa o texto (caracteres
 * invisíveis, de controle e de inverter a escrita, acentos empilhados, letras repetidas), recusa contato para fora da
 * mesa (links, e-mails e telefones) e ofensas graves, e troca palavrões por asteriscos.
 *
 * A comparação com as listas ignora maiúsculas, acentos, letras repetidas, números no lugar de letras (p0rr4) e letras
 * separadas por espaço ou ponto (p u t a).
 */
final class ChatFilter {
    static final int MAX_CHARS = 120;
    /** Mais que isso da mesma letra seguida vira só isso ("kkkkkkkkkk" fica "kkkkkk"). */
    static final int MAX_RUN = 6;

    static final String CONTACT = "Links, e-mails e telefones não são permitidos no chat.";
    static final String OFFENSIVE = "Mensagem recusada: linguagem ofensiva não é permitida no chat.";

    /** O texto que vai para a mesa (null quando recusado), se algo foi trocado por asteriscos e o motivo da recusa. */
    record Result(String text, boolean masked, String refusal, boolean offensive) {
        static Result refused(String why) { return new Result(null, false, why, false); }
        static Result offense() { return new Result(null, false, OFFENSIVE, true); }
        boolean ok() { return text != null; }
    }

    private ChatFilter() { }

    static Result check(String raw) {
        if (raw == null) return Result.refused("Escreva uma mensagem.");
        String text = clean(raw);
        if (text.isEmpty()) return Result.refused("Escreva uma mensagem.");
        if (text.codePointCount(0, text.length()) > MAX_CHARS) return Result.refused("A mensagem passou de " + MAX_CHARS + " caracteres.");
        if (contact(text)) return Result.refused(CONTACT);
        return words(text);
    }

    // ---------- Limpeza ----------

    /**
     * NFKC (letras largas e ligaduras viram as comuns), sem caracteres de controle, de formatação (fora o que junta
     * emojis), de uso privado ou não atribuídos, com no máximo 2 acentos por letra, sem letras repetidas além de
     * {@link #MAX_RUN} e com os espaços juntados.
     */
    static String clean(String raw) {
        String s = Normalizer.normalize(raw, Normalizer.Form.NFKC);
        StringBuilder out = new StringBuilder(s.length());
        int marks = 0, run = 0, last = -1;
        for (int i = 0; i < s.length(); ) {
            int cp = s.codePointAt(i);
            i += Character.charCount(cp);
            int type = Character.getType(cp);
            if (Character.isWhitespace(cp) || Character.isSpaceChar(cp) || type == Character.CONTROL) cp = ' ';
            else if (type == Character.FORMAT && cp != 0x200D) continue;
            else if (type == Character.PRIVATE_USE || type == Character.SURROGATE || type == Character.UNASSIGNED) continue;
            boolean mark = type == Character.NON_SPACING_MARK || type == Character.ENCLOSING_MARK || type == Character.COMBINING_SPACING_MARK;
            if (mark) { if (++marks > 2) continue; } else marks = 0;
            if (cp == ' ' && (out.isEmpty() || last == ' ')) continue;
            run = cp == last ? run + 1 : 1;
            if (run > MAX_RUN && !mark) continue;
            out.appendCodePoint(cp);
            last = cp;
        }
        return out.toString().strip();
    }

    // ---------- Contato para fora da mesa ----------

    private static final String TLD = "com|net|org|br|gg|io|me|ly|tv|xyz|link|app|site|online|info|co|us|ru|cc|to|be|shop|store|club|top|biz|dev|live|tk|ml|pw";
    /** Endereço com protocolo, www., ou palavra.dominio colado (o "Fim. Com isso" de uma frase passa, com o espaço). */
    private static final Pattern LINK = Pattern.compile(
        "(?:https?|ftp)\\s*:\\s*/\\s*/|www\\s*\\.|[\\p{L}\\p{N}-]+(?:\\.|\\s*[(\\[]\\s*(?:dot|ponto)\\s*[)\\]]\\s*)(?:" + TLD + ")(?![\\p{L}\\p{N}])",
        Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    private static final Pattern EMAIL = Pattern.compile("[^\\s@]+(?:@|\\s*[(\\[]\\s*arroba\\s*[)\\]]\\s*)[^\\s@]+\\.\\p{L}{2,}", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);
    /** Oito ou mais algarismos com espaços, pontos, traços ou parênteses no meio: telefone, documento, chave Pix. */
    private static final Pattern DIGITS = Pattern.compile("\\+?\\d[\\d\\s.()-]{6,}\\d");

    static boolean contact(String text) {
        if (LINK.matcher(text).find() || EMAIL.matcher(text).find()) return true;
        Matcher m = DIGITS.matcher(text);
        while (m.find()) if (m.group().replaceAll("\\D", "").length() >= 8) return true;
        return false;
    }

    /** Palavra da mensagem: só letras, números e os símbolos que fazem as vezes de letra (@, $, *). */
    private static final Pattern WORD = Pattern.compile("[\\p{L}\\p{N}@$*]+");

    // ---------- Palavras ----------
    // As listas passam pelo mesmo {@link #norm} das mensagens: escreva as palavras como se escrevem.
    // Ficam de fora as que têm outro sentido na mesa (rola o dado, pau a pau, as cartas, macaco).

    /** Recusam a mensagem inteira: ofensas a grupos de pessoas, incitar a se ferir e apologia ao nazismo. */
    private static final Set<String> SEVERE = canon(
        "viado", "viadinho", "viadão", "boiola", "baitola", "bichona", "traveco", "sapatão", "crioulo",
        "nigger", "niggers", "nigga", "niggas", "faggot", "faggots", "tranny", "retard", "kys",
        "estuprador", "estupro", "estuprar", "estupra", "rape", "heil", "nazista", "nazi", "hitler");
    /** Começos de palavra que recusam a mensagem (estupr-, viadag-). */
    private static final Set<String> SEVERE_STEMS = canon("estupr", "viadag", "viadinh");
    /** Expressões que recusam. */
    private static final Set<String> SEVERE_PHRASES = canonPhrases("se mata", "vai se matar", "vá se matar", "se suicida", "kill yourself", "go die");

    /** Viram asteriscos: palavrões e xingamentos. */
    private static final Set<String> MASKED = canon(
        "porra", "caralho", "caraio", "krl", "crl", "cacete", "merda", "bosta", "foda", "fodase", "foda-se", "fdp", "foder",
        "fodido", "fudido", "fuder", "puta", "puto", "putaria", "pqp", "vsf", "vtnc", "tnc", "cu", "cuzão", "cusão", "buceta",
        "boceta", "xoxota", "piroca", "arrombado", "arrombada", "babaca", "otário", "otária", "idiota", "imbecil",
        "retardado", "retardada", "vagabundo", "vagabunda", "vadia", "corno", "corna", "desgraçado", "desgraçada",
        "escroto", "escrota", "bct", "fuck", "fucking", "fucker", "fck", "fuk", "motherfucker", "shit", "bitch",
        "asshole", "cunt", "dick", "bastard", "whore", "slut", "stfu");
    /** Começos de palavra que viram asteriscos (caralhada, merdinha, fodam, putinha, fucked, shitty). */
    private static final Set<String> MASKED_STEMS = canon("caralh", "carai", "merd", "fodid", "fudid", "fodam", "putinh", "putari",
        "arrombad", "cuzin", "bucet", "bocet", "fuck", "shit", "bitch", "asshol", "desgraç", "escrot", "vagabund", "otári", "babac", "motherf");

    private static Set<String> canon(String... words) {
        java.util.Set<String> out = new java.util.HashSet<>();
        for (String w : words) out.add(norm(w.replace("-", "")));
        return Set.copyOf(out);
    }

    private static Set<String> canonPhrases(String... phrases) {
        java.util.Set<String> out = new java.util.HashSet<>();
        for (String p : phrases) out.add(normalizedWords(p));
        return Set.copyOf(out);
    }

    private static Result words(String text) {
        String flat = normalizedWords(text);
        for (String phrase : SEVERE_PHRASES) if ((" " + flat + " ").contains(" " + phrase + " ")) return Result.offense();
        // Letras soltas seguidas formam uma palavra só: "p u t a" e "p.u.t.a" contam como "puta".
        java.util.List<String> spelled = spelled(flat);
        for (String w : spelled) if (severe(w)) return Result.offense();
        StringBuilder out = new StringBuilder();
        Matcher m = WORD.matcher(text);
        int at = 0;
        boolean masked = false;
        while (m.find()) {
            String w = norm(m.group());
            if (severe(w)) return Result.offense();
            out.append(text, at, m.start());
            if (bad(w)) { out.append("*".repeat(Math.min(Math.max(m.group().codePointCount(0, m.group().length()), 3), 8))); masked = true; }
            else out.append(m.group());
            at = m.end();
        }
        out.append(text.substring(at));
        for (String w : spelled) if (bad(w)) return Result.refused("Mensagem recusada: palavrões não são permitidos no chat.");
        return new Result(out.toString(), masked, null, false);
    }

    private static boolean severe(String w) {
        if (w.isEmpty()) return false;
        if (SEVERE.contains(w)) return true;
        for (String stem : SEVERE_STEMS) if (w.startsWith(stem)) return true;
        return false;
    }

    private static boolean bad(String w) {
        if (w.isEmpty()) return false;
        if (MASKED.contains(w)) return true;
        for (String stem : MASKED_STEMS) if (w.startsWith(stem)) return true;
        return false;
    }

    /** As palavras normalizadas ({@link #norm}), separadas por um espaço. */
    static String normalizedWords(String text) {
        StringBuilder out = new StringBuilder();
        Matcher m = WORD.matcher(text);
        while (m.find()) { String w = norm(m.group()); if (!w.isEmpty()) { if (!out.isEmpty()) out.append(' '); out.append(w); } }
        return out.toString();
    }

    /** As palavras que se formam juntando letras soltas seguidas ("p u t a" → "puta"), já sem letra repetida. */
    private static java.util.List<String> spelled(String flat) {
        java.util.List<String> out = new java.util.ArrayList<>();
        StringBuilder run = new StringBuilder();
        for (String w : (flat + " ..").split(" ")) {
            if (w.length() == 1) { run.append(w); continue; }
            if (run.length() > 1) out.add(collapse(run.toString()));
            run.setLength(0);
        }
        return out;
    }

    /** Minúsculas, sem acento, números e símbolos trocados pela letra que imitam e sem letra repetida ("PÔÔRRRA" → "pora"). */
    static String norm(String word) {
        String s = Normalizer.normalize(word.toLowerCase(java.util.Locale.ROOT), Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        StringBuilder out = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '4', '@' -> c = 'a';
                case '3' -> c = 'e';
                case '1', '!' -> c = 'i';
                case '0' -> c = 'o';
                case '5', '$' -> c = 's';
                case '7' -> c = 't';
                case '*' -> { continue; }
                default -> { }
            }
            out.append(c);
        }
        String letters = out.toString();
        // Números de verdade ("20", "3/3") não são palavras: só conta quando havia alguma letra.
        if (!word.matches(".*\\p{L}.*")) return "";
        return collapse(letters);
    }

    private static String collapse(String s) {
        StringBuilder out = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) if (i == 0 || s.charAt(i) != s.charAt(i - 1)) out.append(s.charAt(i));
        return out.toString();
    }
}
