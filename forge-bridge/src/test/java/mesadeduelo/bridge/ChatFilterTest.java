package mesadeduelo.bridge;

import static org.junit.Assert.*;

import org.junit.Test;

/** Regras de segurança do texto do chat da partida: limpeza, contato para fora da mesa, palavrões e ofensas. */
public class ChatFilterTest {
    private static String ok(String raw) {
        ChatFilter.Result r = ChatFilter.check(raw);
        assertTrue("Recusou: " + raw + " (" + r.refusal() + ")", r.ok());
        return r.text();
    }

    private static String refusal(String raw) {
        ChatFilter.Result r = ChatFilter.check(raw);
        assertFalse("Passou: " + raw + " → " + r.text(), r.ok());
        return r.refusal();
    }

    @Test public void ordinaryTableTalkPasses() {
        assertEquals("Boa jogada! Vou atacar com o 3/3.", ok("Boa jogada! Vou atacar com o 3/3."));
        assertEquals("Com isso, fico com 20 de vida", ok("Com isso, fico com 20 de vida"));
        assertEquals("Fim. Com isso acabou", ok("Fim. Com isso acabou"));
        assertEquals("rola o dado aí, pau a pau", ok("rola o dado aí, pau a pau"));
        assertEquals("as cartas do macaco são boas", ok("as cartas do macaco são boas"));
        assertEquals("@Ana boa!", ok("@Ana boa!"));
        assertEquals("👍🏽 ❤️ 👨‍👩‍👧", ok("👍🏽 ❤️ 👨‍👩‍👧"));
        assertEquals("Pagar 1 2 3", ok("Pagar 1 2 3"));
    }

    @Test public void cleansInvisibleAndRepeatedCharacters() {
        assertEquals("oi tudo bem", ok("  oi\n\t tudo\u200B bem \u202E "));
        assertEquals("kkkkkk", ok("kkkkkkkkkkkkkkkkkk"));
        assertEquals("abc", ok("ａｂｃ"));
        String stacked = ok("a\u0301\u0301\u0301\u0301\u0301");
        assertTrue("Acentos empilhados ficam no máximo 2", stacked.codePointCount(0, stacked.length()) <= 3);
        assertEquals("Escreva uma mensagem.", refusal("   \u200B "));
        assertEquals("Escreva uma mensagem.", refusal(null));
    }

    @Test public void refusesLongMessages() {
        ok("a b ".repeat(30).strip());
        assertTrue(refusal("palavra ".repeat(20)).contains("120"));
    }

    @Test public void refusesContactOutsideTheTable() {
        for (String raw : new String[]{"entra em https://exemplo.com", "www.site.com.br", "meu discord.gg/abc", "site(dot)com",
            "me chama: fulano@gmail.com", "fulano (arroba) gmail.com", "zap 11 98765-4321", "(11) 98765 4321", "+55 11 987654321",
            "cpf 123.456.789-00"})
            assertEquals(raw, ChatFilter.CONTACT, refusal(raw));
    }

    @Test public void masksSwearWords() {
        assertEquals("que *****, perdi", ok("que porra, perdi"));
        assertEquals("******* de deck", ok("CARALHO de deck"));
        assertEquals("*****", ok("P0RR4"));
        assertEquals("*******", ok("pôôôrra"));
        assertEquals("****!", ok("f*ck!"));
        assertTrue(ChatFilter.check("seu idiota").masked());
        assertFalse(ChatFilter.check("boa jogada").masked());
    }

    @Test public void refusesSpelledSwearWords() {
        assertTrue(refusal("p u t a").contains("palavrões"));
        assertTrue(refusal("p.u.t.a").contains("palavrões"));
    }

    @Test public void refusesSevereOffenses() {
        for (String raw : new String[]{"seu viado", "V14D0", "vai se matar", "kys", "heil hitler", "n i g g e r", "estuprador"})
            assertTrue(raw, ChatFilter.check(raw).offensive());
    }
}
