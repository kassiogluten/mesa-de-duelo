package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.util.Base64;
import java.util.concurrent.atomic.AtomicLong;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class AccountLevelTest {
    @Rule public TemporaryFolder tmp = new TemporaryFolder();
    private static final String CLIENT = "cliente-teste.apps.googleusercontent.com";
    private static final KeyPair GOOGLE = keys(), OTHER = keys();
    private final AtomicLong now = new AtomicLong(1_800_000_000_000L);

    private static KeyPair keys() {
        try { KeyPairGenerator g = KeyPairGenerator.getInstance("RSA"); g.initialize(2048); return g.generateKeyPair(); }
        catch (Exception e) { throw new IllegalStateException(e); }
    }

    private Accounts accounts() throws IOException {
        GoogleIdToken google = new GoogleIdToken(CLIENT, kid -> "k1".equals(kid) ? GOOGLE.getPublic() : null, now::get);
        return new Accounts(tmp.getRoot().toPath().resolve("contas"), google, now::get);
    }

    private static String b64(String json) { return Base64.getUrlEncoder().withoutPadding().encodeToString(json.getBytes(StandardCharsets.UTF_8)); }

    /** Um ID token como o do Google, assinado com {@code key}. */
    private String token(KeyPair key, String kid, JsonObject claims) {
        try {
            String signed = b64("{\"alg\":\"RS256\",\"kid\":\"" + kid + "\",\"typ\":\"JWT\"}") + "." + b64(claims.toString());
            Signature rsa = Signature.getInstance("SHA256withRSA");
            rsa.initSign(key.getPrivate());
            rsa.update(signed.getBytes(StandardCharsets.US_ASCII));
            return signed + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(rsa.sign());
        } catch (Exception e) { throw new IllegalStateException(e); }
    }

    private JsonObject claims(String sub) {
        JsonObject c = new JsonObject();
        c.addProperty("iss", "https://accounts.google.com"); c.addProperty("aud", CLIENT); c.addProperty("sub", sub);
        c.addProperty("iat", now.get() / 1000); c.addProperty("exp", now.get() / 1000 + 3600);
        c.addProperty("given_name", "Kassio"); c.addProperty("name", "Kassio Completo"); c.addProperty("email", "k@exemplo.com");
        c.addProperty("picture", "https://lh3.googleusercontent.com/a/foto=s96-c");
        return c;
    }

    private static byte[] login(String credential) { return ("{\"credential\":\"" + credential + "\"}").getBytes(StandardCharsets.UTF_8); }
    private static JsonObject json(Admin.Response r) { return JsonParser.parseString(new String(r.body(), StandardCharsets.UTF_8)).getAsJsonObject(); }

    private int ips;

    /** Cada login vem de um IP diferente, para o limite por IP não interferir. */
    private String enter(Accounts a, String sub) {
        Admin.Response r = a.handle("POST", "entrar", null, login(token(GOOGLE, "k1", claims(sub))), "10.0.0." + ips++);
        assertEquals(new String(r.body(), StandardCharsets.UTF_8), 200, r.status());
        return "Bearer " + json(r).get("token").getAsString();
    }


    private Admin admin(Accounts a, MatchHistory history) throws IOException {
        Admin admin = new Admin(new FeedbackStore(tmp.getRoot().toPath().resolve("relatos"), 1L << 30, java.time.Duration.ofDays(90), 0), com.google.gson.JsonArray::new, history, "abre-te", now::get);
        admin.accounts(a);
        return admin;
    }

    private String adminLogin(Admin admin) {
        Admin.Response login = admin.handle("POST", "login", null, "{\"password\":\"abre-te\"}".getBytes(StandardCharsets.UTF_8), "ip");
        return "Bearer " + json(login).get("token").getAsString();
    }

    private static byte[] body(String json) { return json.getBytes(StandardCharsets.UTF_8); }

    private JsonObject me(Accounts a, String auth) { return json(a.handle("GET", "eu", auth, new byte[0], "ip")).getAsJsonObject("conta"); }

    @Test public void anAccountIsSilverAndWithoutOneIsBronze() throws IOException {
        Accounts a = accounts();
        String auth = enter(a, "1");
        JsonObject conta = me(a, auth);
        assertEquals("prata", conta.get("nivel").getAsString());
        assertFalse(conta.has("nivelAte"));
        assertEquals(AccountLevel.PRATA, a.levelOf(conta.get("id").getAsString()));
        assertEquals(AccountLevel.BRONZE, a.levelOf(null));
        assertEquals(AccountLevel.BRONZE, AccountLevel.of(null, now.get()));
    }

    @Test public void onlyTheAdminMakesAnAccountGoldAndItExpiresBackToSilver() throws IOException {
        Accounts a = accounts();
        String auth = enter(a, "1");
        String id = me(a, auth).get("id").getAsString();
        // A conta não muda o próprio nível pelas rotas dela.
        assertEquals(404, a.handle("PUT", "nivel", auth, body("{\"nivel\":\"ouro\"}"), "ip").status());

        Admin admin = admin(a, null);
        String adm = adminLogin(admin);
        assertEquals(401, admin.handle("PUT", "contas/" + id + "/nivel", "Bearer x", body("{\"nivel\":\"ouro\"}"), "ip").status());
        long until = now.get() + 86_400_000L;
        Admin.Response r = admin.handle("PUT", "contas/" + id + "/nivel", adm, body("{\"nivel\":\"ouro\",\"ate\":" + until + ",\"nota\":\"apoiador\"}"), "ip");
        assertEquals(new String(r.body(), StandardCharsets.UTF_8), 200, r.status());
        assertEquals("ouro", json(r).get("nivel").getAsString());
        assertEquals("ouro", me(a, auth).get("nivel").getAsString());
        assertEquals(until, me(a, auth).get("nivelAte").getAsLong());
        assertEquals(AccountLevel.OURO, a.levelOf(id));

        JsonObject list = json(admin.handle("GET", "contas", adm, new byte[0], "ip"));
        assertEquals(1, list.getAsJsonArray("ouro").size());
        assertEquals("apoiador", list.getAsJsonArray("ouro").get(0).getAsJsonObject().get("nivelNota").getAsString());

        now.addAndGet(86_400_001L);
        assertEquals("vencido volta a Prata sozinho", "prata", me(a, auth).get("nivel").getAsString());
        assertEquals(AccountLevel.PRATA, a.levelOf(id));
        adm = adminLogin(admin); // o login do admin vale 24 horas
        JsonObject expired = json(admin.handle("GET", "contas", adm, new byte[0], "ip")).getAsJsonArray("ouro").get(0).getAsJsonObject();
        assertTrue(expired.get("vencido").getAsBoolean());

        assertEquals(200, admin.handle("PUT", "contas/" + id + "/nivel", adm, body("{\"nivel\":\"ouro\"}"), "ip").status());
        assertEquals("sem data, vale até tirar", "ouro", me(a, auth).get("nivel").getAsString());
        assertFalse(me(a, auth).has("nivelAte"));
        assertEquals(200, admin.handle("PUT", "contas/" + id + "/nivel?x=1", adm, body("{\"nivel\":\"prata\"}"), "ip").status());
        assertEquals("prata", me(a, auth).get("nivel").getAsString());
        assertEquals(0, json(admin.handle("GET", "contas", adm, new byte[0], "ip")).getAsJsonArray("ouro").size());
    }

    @Test public void theAdminRefusesBadLevelsAndUnknownAccounts() throws IOException {
        Accounts a = accounts();
        String id = me(a, enter(a, "1")).get("id").getAsString();
        Admin admin = admin(a, null);
        String adm = adminLogin(admin);
        assertEquals(400, admin.handle("PUT", "contas/" + id + "/nivel", adm, body("{\"nivel\":\"bronze\"}"), "ip").status());
        assertEquals(400, admin.handle("PUT", "contas/" + id + "/nivel", adm, body("{\"nivel\":\"ouro\",\"ate\":1}"), "ip").status());
        assertEquals(400, admin.handle("PUT", "contas/naoehid/nivel", adm, body("{\"nivel\":\"ouro\"}"), "ip").status());
        assertEquals(404, admin.handle("PUT", "contas/" + "0".repeat(64) + "/nivel", adm, body("{\"nivel\":\"ouro\"}"), "ip").status());
    }

    @Test public void theAdminFindsAccountsByNameOrId() throws IOException {
        Accounts a = accounts();
        String id = me(a, enter(a, "1")).get("id").getAsString();
        Admin admin = admin(a, null);
        String adm = adminLogin(admin);
        JsonObject found = json(admin.handle("GET", "contas?busca=kass", adm, new byte[0], "ip"));
        assertEquals(1, found.getAsJsonArray("contas").size());
        assertEquals(id, found.getAsJsonArray("contas").get(0).getAsJsonObject().get("id").getAsString());
        assertEquals(1, json(admin.handle("GET", "contas?busca=" + id.substring(0, 10), adm, new byte[0], "ip")).getAsJsonArray("contas").size());
        assertEquals(0, json(admin.handle("GET", "contas?busca=ninguem", adm, new byte[0], "ip")).getAsJsonArray("contas").size());
    }

    @Test public void theAdminSeesWhoPlayedLast() throws IOException {
        Accounts a = accounts();
        String id = me(a, enter(a, "1")).get("id").getAsString();
        MatchHistory history = new MatchHistory(tmp.getRoot().toPath().resolve("partidas"));
        JsonObject match = JsonParser.parseString("{\"endedAt\":\"2027-01-15T10:00:00Z\",\"players\":[{\"name\":\"K\",\"account\":\"" + id + "\"},{\"name\":\"Bot\"}]}").getAsJsonObject();
        history.record(match);
        Admin admin = admin(a, history);
        JsonObject recent = json(admin.handle("GET", "contas", adminLogin(admin), new byte[0], "ip"));
        assertEquals(1, recent.getAsJsonArray("recentes").size());
        assertEquals(id, recent.getAsJsonArray("recentes").get(0).getAsJsonObject().get("id").getAsString());
    }


    @Test public void theSeatKeepsTheLevelOfWhoSitsThere() {
        Seat seat = new Seat(null, 0);
        assertEquals(AccountLevel.BRONZE, seat.level);
        seat.owner(new Rooms.Owner("conta", null, AccountLevel.OURO));
        assertEquals(AccountLevel.OURO, seat.level);
        seat.owner(null);
        assertEquals(AccountLevel.BRONZE, seat.level);
    }
}
