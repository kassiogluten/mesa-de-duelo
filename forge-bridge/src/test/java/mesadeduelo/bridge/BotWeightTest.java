package mesadeduelo.bridge;

import static org.junit.Assert.*;

import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

import forge.game.Game;
import org.junit.Test;

import mesadeduelo.bridge.BotWeight.Tier;
import mesadeduelo.bridge.BotWeight.Weight;
import mesadeduelo.bridge.ServerStatus.Level;

public class BotWeightTest {
    @Test
    public void weightFollowsTheServerStatus() {
        assertEquals(Weight.PESADO, BotWeight.of(Level.TRANQUILO));
        assertEquals(Weight.MEDIO, BotWeight.of(Level.MOVIMENTADO));
        assertEquals(Weight.LEVE, BotWeight.of(Level.CHEIO));
    }

    @Test
    public void accountLevelSetsAFloor() {
        assertEquals(Weight.LEVE, BotWeight.floor(Weight.LEVE, Tier.BRONZE));
        assertEquals(Weight.MEDIO, BotWeight.floor(Weight.LEVE, Tier.PRATA));
        assertEquals(Weight.MEDIO, BotWeight.floor(Weight.MEDIO, Tier.PRATA));
        assertEquals(Weight.PESADO, BotWeight.floor(Weight.PESADO, Tier.BRONZE));
        assertEquals(Weight.PESADO, BotWeight.floor(Weight.LEVE, Tier.OURO));
    }

    @Test
    public void lighterAtOnceHeavierOnlyAfterTenCalmMinutes() {
        AtomicReference<Level> status = new AtomicReference<>(Level.TRANQUILO);
        AtomicLong now = new AtomicLong(1_000_000);
        BotWeight bots = new BotWeight(status::get, now::get);
        assertEquals(Weight.PESADO, bots.server());
        status.set(Level.CHEIO);
        assertEquals("fica leve na hora", Weight.LEVE, bots.server());
        status.set(Level.MOVIMENTADO);
        assertEquals(Weight.LEVE, bots.server());
        now.addAndGet(BotWeight.HEAVIER_AFTER_MS - 1);
        assertEquals("ainda não deu o tempo calmo", Weight.LEVE, bots.server());
        now.addAndGet(1);
        assertEquals(Weight.MEDIO, bots.server());
        status.set(Level.TRANQUILO);
        assertEquals(Weight.MEDIO, bots.server());
        status.set(Level.MOVIMENTADO);
        now.addAndGet(BotWeight.HEAVIER_AFTER_MS);
        assertEquals("o estado voltou a subir: a contagem recomeça", Weight.MEDIO, bots.server());
        status.set(Level.TRANQUILO);
        bots.server();
        now.addAndGet(BotWeight.HEAVIER_AFTER_MS);
        assertEquals(Weight.PESADO, bots.server());
    }

    @Test
    public void aPropertyFixesTheWeightForProbes() {
        System.setProperty("mesa.bots.peso", "medio");
        try {
            assertEquals(Weight.MEDIO, new BotWeight(() -> Level.CHEIO, () -> 0).server());
        } finally { System.clearProperty("mesa.bots.peso"); }
        assertNull(BotWeight.forced());
    }

    @Test
    public void eachWeightSetsTheFieldsTheForgeReads() {
        Game game = TestGames.empty();
        BotWeight.apply(game, Weight.PESADO);
        assertTrue(game.getAIFlatMonteCarlo()); assertTrue(game.getAIFlatMonteCarloMax()); assertFalse(game.getAIFlatMonteCarloLite());
        BotWeight.apply(game, Weight.MEDIO);
        assertTrue(game.getAIFlatMonteCarlo()); assertFalse(game.getAIFlatMonteCarloMax()); assertTrue(game.getAIFlatMonteCarloLite());
        BotWeight.apply(game, Weight.LEVE);
        assertFalse(game.getAIFlatMonteCarlo());
    }

    @Test
    public void turnCapMakesTheRestOfTheTurnLightAndPeopleThinkingDoesNotCount() {
        Game game = TestGames.empty();
        BotWeight.Pace pace = new BotWeight.Pace();
        long t = 0;
        assertEquals(Weight.PESADO, pace.tick(game, 1, false, Weight.PESADO, t));
        assertTrue(game.getAIFlatMonteCarloMax());
        // A pessoa pensa 20 s: não conta para o teto.
        for (int i = 0; i < 400; i++) pace.tick(game, 1, true, Weight.PESADO, t += 50);
        assertEquals(Weight.PESADO, pace.tick(game, 1, false, Weight.PESADO, t += 50));
        // Os bots pensam mais de 5 s no mesmo turno: o resto do turno é leve.
        for (int i = 0; i < 100; i++) pace.tick(game, 1, false, Weight.PESADO, t += 50);
        assertEquals(Weight.LEVE, pace.tick(game, 1, false, Weight.PESADO, t += 50));
        assertFalse(game.getAIFlatMonteCarlo());
        // Turno novo: volta ao peso do servidor.
        assertEquals(Weight.PESADO, pace.tick(game, 2, false, Weight.PESADO, t += 50));
        assertTrue(game.getAIFlatMonteCarlo());
        assertEquals("mudança do servidor no meio do turno vale na hora", Weight.MEDIO, pace.tick(game, 2, false, Weight.MEDIO, t += 50));
        assertTrue(game.getAIFlatMonteCarloLite());
    }

    @Test
    public void aNewGameOfTheSeriesGetsTheWeightAgain() {
        BotWeight.Pace pace = new BotWeight.Pace();
        pace.tick(TestGames.empty(), 1, false, Weight.MEDIO, 0);
        Game next = TestGames.empty();
        next.AI_FLAT_MONTE_CARLO_MAX = true;
        pace.tick(next, 1, false, Weight.MEDIO, 50);
        assertFalse(next.getAIFlatMonteCarloMax());
        assertTrue(next.getAIFlatMonteCarloLite());
        assertNull("jogo terminado ou sem jogo: nada a fazer", pace.tick(null, 1, false, Weight.MEDIO, 100));
    }
}
