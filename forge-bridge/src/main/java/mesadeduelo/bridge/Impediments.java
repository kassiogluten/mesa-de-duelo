// O que uma permanente impediu em silêncio (gatilho que não disparou, marcador que não entrou, vida que não subiu, compra e busca barradas), com a carta que impediu.
package mesadeduelo.bridge;

import java.util.Set;

import forge.game.Game;
import forge.game.ability.ApiType;
import forge.game.card.Card;
import forge.game.event.Event;
import forge.game.player.Player;
import forge.game.spellability.SpellAbility;
import forge.game.staticability.StaticAbility;
import forge.game.staticability.StaticAbilityMode;
import forge.game.trigger.Trigger;
import forge.game.zone.ZoneType;

/**
 * O Forge barra essas coisas sem avisar: o gatilho só não vai para a pilha, o marcador só não entra. As cópias das
 * classes do Forge em {@code forge.game.staticability} (que precisam vir antes do Forge no classpath, como o
 * {@code forge.ai.AvailableActions}) chamam {@link #trigger}, {@link #counter}, {@link #life} e {@link #draw} quando a
 * estática de uma carta barra a ação. A busca no grimório vem de uma palavra-chave no jogador, que não passa por elas:
 * {@link #search} a deduz quando uma mágica ou habilidade de buscar resolve.
 *
 * <p>As mesmas consultas servem para perguntar "dá para?" (o computador pensando, a lista de alvos possíveis). Só vale
 * a consulta feita enquanto a ação acontece de verdade: subindo a pilha de chamadas, o primeiro trecho conhecido decide
 * (o do Forge fazendo a ação conta, o do computador pensando não). Jogos simulados pelo computador são outros
 * {@link Game}, sem ninguém ouvindo.
 */
public final class Impediments {
    private Impediments() { }

    /**
     * Um impedimento. {@code kind}: trigger, counters, life, draw ou search. {@code affected}: a carta ou o jogador
     * que perdeu algo. {@code detail}: o marcador (P1P1, POISON...) ou o modo do gatilho (ChangesZone...).
     */
    public record Blocked(Game game, String kind, Card blocker, Object affected, String detail) implements Event { }

    private static final StackWalker WALKER = StackWalker.getInstance();
    private static final Set<String> COUNTER_METHODS = Set.of("addCounter", "addCounterInternal", "putEtbCounters");

    /** Torpor Orb, Hushbringer: o gatilho que não disparou. */
    public static void trigger(Game game, StaticAbility st, Trigger trigger) {
        if (trigger == null || trigger.getHostCard() == null || "Always".equals(trigger.getMode().toString())) return;
        if (!real(f -> f.getClassName().equals("forge.game.trigger.TriggerHandler"))) return;
        fire(game, "trigger", st, trigger.getHostCard(), trigger.getMode().toString());
    }

    /** Solemnity, Melira: o marcador que não entrou na carta ou no jogador. */
    public static void counter(Game game, StaticAbility st, Object affected, String counter) {
        if (!real(f -> resolving(f) || COUNTER_METHODS.contains(f.getMethodName())
            && f.getClassName().startsWith("forge.game.") && !f.getClassName().startsWith("forge.game.staticability"))) return;
        fire(game, "counters", st, affected, counter);
    }

    /** Erebos, Sulfuric Vortex: a vida que não subiu. */
    public static void life(Game game, StaticAbility st, Player player) {
        if (!real(f -> resolving(f) || f.getClassName().equals("forge.game.player.Player") && f.getMethodName().equals("gainLife"))) return;
        fire(game, "life", st, player, null);
    }

    /** Spirit of the Labyrinth, Narset: a compra barrada. */
    public static void draw(Game game, StaticAbility st, Player player) {
        if (!real(f -> resolving(f) || f.getClassName().equals("forge.game.player.Player") && f.getMethodName().equals("drawCards"))) return;
        fire(game, "draw", st, player, null);
    }

    /**
     * Stranglehold, Leonin Arbiter, Mindlock Orb: a mágica ou habilidade que resolveu mandava buscar no grimório, e
     * quem buscaria não pode. O Forge segue sem buscar (e embaralha quando a carta manda).
     */
    static Blocked search(Game game, SpellAbility resolving) {
        if (game == null || resolving == null) return null;
        for (SpellAbility sa = resolving; sa != null; sa = sa.getSubAbility()) {
            if (sa.getApi() != ApiType.ChangeZone && sa.getApi() != ApiType.ChangeZoneAll) continue;
            if (!sa.hasParam("Origin") || !sa.getParam("Origin").contains("Library") || sa.hasParam("NoLooking") || sa.hasParam("Defined")) continue;
            Player decider = sa.getActivatingPlayer();
            if (decider == null || !decider.hasKeyword("CantSearchLibrary")) continue;
            Card blocker = searchBlocker(game, decider);
            if (blocker != null) return new Blocked(game, "search", blocker, decider, null);
        }
        return null;
    }

    /** A carta cuja estática dá ao jogador a palavra-chave que proíbe buscar. */
    private static Card searchBlocker(Game game, Player player) {
        for (Card c : game.getCardsIn(ZoneType.STATIC_ABILITIES_SOURCE_ZONES))
            for (StaticAbility st : c.getStaticAbilities()) {
                if (!st.checkMode(StaticAbilityMode.Continuous) || !st.hasParam("AddKeyword") || !st.getParam("AddKeyword").contains("CantSearchLibrary")) continue;
                try { if (st.matchesValidParam("Affected", player)) return c; }
                catch (RuntimeException e) { return c; }
            }
        return null;
    }

    private static boolean resolving(StackWalker.StackFrame f) {
        return f.getClassName().startsWith("forge.game.ability.effects.") && f.getMethodName().equals("resolve");
    }

    /** Subindo a pilha de chamadas: o primeiro trecho do computador pensando recusa, o primeiro trecho da ação aceita. */
    private static boolean real(java.util.function.Predicate<StackWalker.StackFrame> action) {
        return WALKER.walk(frames -> {
            for (var it = frames.iterator(); it.hasNext();) {
                var f = it.next();
                if (f.getClassName().startsWith("forge.ai.")) return false;
                if (action.test(f)) return true;
            }
            return false;
        });
    }

    private static void fire(Game game, String kind, StaticAbility st, Object affected, String detail) {
        if (game == null || st == null || st.getHostCard() == null) return;
        try { game.fireEvent(new Blocked(game, kind, st.getHostCard(), affected, detail)); }
        catch (RuntimeException ignored) { /* o aviso nunca pode atrapalhar a regra */ }
    }
}
