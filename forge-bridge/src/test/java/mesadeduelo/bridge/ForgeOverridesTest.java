package mesadeduelo.bridge;

import static org.junit.Assert.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import org.junit.Test;

/**
 * As cópias das classes do Forge em {@code forge-bridge/src/main/java/forge/game/staticability} (ver
 * {@link Impediments}) valem para uma versão do Forge. Se o original mudou no clone, a cópia precisa ser refeita a
 * partir dele (mantendo as chamadas a {@code Impediments}) e o hash aqui, atualizado.
 */
public class ForgeOverridesTest {
    private static final Map<String, String> UPSTREAM = Map.of(
        "StaticAbilityDisableTriggers", "eb60a77fd54b99c2350e2319b17a5bb1440455f763dd8128ee3d9ff03563e6c1",
        "StaticAbilityCantPutCounter", "a482eacb1d619e076a68fe6c9aa2c4331384d648c24eff24ea18ebdc52d44be0",
        "StaticAbilityCantGainLosePayLife", "9a646d0fb131e5a8c5dc1bc1d105f064a25a1085ad44424c90bb15a4561946cb",
        "StaticAbilityCantDraw", "0cbae3af0e446d5bca1fedaf6b97ad05904d5305947c377a246c6f5da9a98542");

    @Test public void copiedStaticAbilitiesMatchTheForgeTheyCameFrom() throws Exception {
        String root = System.getProperty("forge.dir");
        if (root == null || root.startsWith("${")) return;
        for (var e : UPSTREAM.entrySet()) {
            Path file = Path.of(root, "forge-game/src/main/java/forge/game/staticability", e.getKey() + ".java");
            if (!Files.exists(file)) continue;
            // Sem o retorno de carro: o clone do Forge no Windows pode vir com fim de linha CRLF, e o arquivo é o mesmo.
            byte[] text = Files.readString(file).replace("\r", "").getBytes(java.nio.charset.StandardCharsets.UTF_8);
            String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text));
            assertEquals(e.getKey() + " mudou no Forge: refaça a cópia em forge-bridge/src/main/java/forge/game/staticability", e.getValue(), hash);
        }
    }
}
