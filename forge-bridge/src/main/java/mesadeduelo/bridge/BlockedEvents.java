// Transforma os impedimentos (Impediments.Blocked) em eventos `blocked` da mesa, juntando os repetidos da mesma jogada num só.
package mesadeduelo.bridge;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.Function;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

import forge.game.card.Card;
import forge.game.player.Player;

/**
 * Um mesmo impedimento costuma ser consultado várias vezes na mesma jogada (cada marcador do proliferar, cada carta
 * da compra, a mesma Torpor Orb para cada gatilho). Até a próxima prioridade, a mesma carta barrando o mesmo tipo vira
 * um evento só, com todos os afetados em {@code targets}/{@code affected}.
 */
final class BlockedEvents {
    /** Tipo + carta que barrou + detalhe → seq do evento já publicado. */
    private final Map<String, Long> open = new HashMap<>();

    void priority() { open.clear(); }

    /**
     * Publica o evento novo ({@code publish}) ou acrescenta o afetado ao que já saiu ({@code stored}: o evento
     * guardado com aquele seq, ou null se já saiu da lista).
     */
    void add(Impediments.Blocked b, Consumer<JsonObject> publish, Function<Long, JsonObject> stored, java.util.function.LongSupplier lastSeq) {
        String key = b.kind() + ":" + b.blocker().getId() + ":" + b.detail();
        Long seq = open.get(key);
        JsonObject old = seq == null ? null : stored.apply(seq);
        if (old != null) {
            merge(old, b.affected());
            return;
        }
        JsonObject e = json(b);
        publish.accept(e);
        open.put(key, lastSeq.getAsLong());
    }

    static JsonObject json(Impediments.Blocked b) {
        JsonObject e = new JsonObject();
        e.addProperty("type", "blocked");
        e.addProperty("blocked", b.kind());
        e.add("card", StateJson.card(b.blocker().getView()));
        e.addProperty("sourceId", b.blocker().getId());
        Integer owner = owner(b.affected());
        if (owner != null) e.addProperty("actor", owner);
        if ("counters".equals(b.kind()) && b.detail() != null) e.addProperty("counter", b.detail());
        if ("trigger".equals(b.kind()) && b.detail() != null) e.addProperty("mode", b.detail());
        e.add("affected", new JsonArray());
        merge(e, b.affected());
        return e;
    }

    /** Acrescenta o afetado (carta ou jogador) em {@code targets} e o nome dele em {@code affected}, sem repetir. */
    private static void merge(JsonObject e, Object affected) {
        List<Object> views = new ArrayList<>();
        JsonObject targets = e.has("targets") ? e.getAsJsonObject("targets") : null;
        if (targets != null) {
            for (var id : targets.getAsJsonArray("cards")) views.add(new Id("c", id.getAsInt()));
            for (var id : targets.getAsJsonArray("players")) views.add(new Id("p", id.getAsInt()));
        }
        String name; Id id;
        if (affected instanceof Card c) { name = c.getName(); id = new Id("c", c.getId()); }
        else if (affected instanceof Player p) { name = p.getName(); id = new Id("p", p.getId()); }
        else return;
        if (views.contains(id)) return;
        if (targets == null) { targets = new JsonObject(); targets.add("cards", new JsonArray()); targets.add("players", new JsonArray()); e.add("targets", targets); }
        // Os nomes seguem a ordem de `targets`: as cartas primeiro, depois os jogadores.
        JsonArray names = e.getAsJsonArray("affected");
        if ("c".equals(id.kind())) {
            int at = targets.getAsJsonArray("cards").size();
            JsonArray reordered = new JsonArray();
            for (int i = 0; i < names.size(); i++) { if (i == at) reordered.add(name); reordered.add(names.get(i)); }
            if (at >= names.size()) reordered.add(name);
            e.add("affected", reordered);
        } else names.add(name);
        targets.getAsJsonArray("c".equals(id.kind()) ? "cards" : "players").add(id.id());
    }

    private static Integer owner(Object affected) {
        if (affected instanceof Player p) return p.getId();
        if (affected instanceof Card c && c.getController() != null) return c.getController().getId();
        return null;
    }

    private record Id(String kind, int id) { }
}
