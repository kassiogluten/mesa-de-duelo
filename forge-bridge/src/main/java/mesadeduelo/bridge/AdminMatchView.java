package mesadeduelo.bridge;

import java.util.ArrayList;
import java.util.List;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

import forge.deck.Deck;
import forge.game.GameView;
import forge.game.player.PlayerView;
import forge.gamemodes.match.HostedMatch;

/**
 * Uma partida viva na aba Partidas da área de admin: quem está nela, conectado ou não, com o deck, o comandante e o
 * bracket, e em que turno ela está. Só o que aparece na mesa de qualquer jogador; sem tokens nem mãos.
 */
final class AdminMatchView {
    private AdminMatchView() { }

    static JsonObject json(Session s) {
        boolean room = s.isRoom();
        JsonObject o = new JsonObject();
        o.addProperty("code", s.code); o.addProperty("room", room);
        // Dá para assistir: sala já começada (pública ou privada, pelo código) ou partida contra a IA na lista de salas.
        o.addProperty("watchable", s.started() && (room || s.soloWatchable()));
        if (room) o.addProperty("public", s.isPublic());
        o.addProperty("format", s.config.format()); o.addProperty("matchLength", s.config.matchLength()); o.addProperty("playerCount", s.config.playerCount());
        o.addProperty("createdAt", java.time.Instant.ofEpochMilli(s.createdAt()).toString());
        if (s.recorder.playingSince > 0) o.addProperty("startedAt", java.time.Instant.ofEpochMilli(s.recorder.playingSince).toString());
        o.addProperty("matchId", s.matchId);
        o.addProperty("state", !s.started() ? "aguardando" : s.matchOver() ? "encerrada" : "sideboarding".equals(s.matchPhase) ? "entre jogos" : s.gameOver() ? "jogo encerrado" : "jogando");
        o.addProperty("gameNumber", s.gameNumber);
        o.addProperty("spectators", s.watchers.size());
        HostedMatch m = s.match;
        GameView gv = m == null ? null : m.getGameView();
        if (gv != null) {
            o.addProperty("turn", gv.getTurn());
            if (gv.getPhase() != null) o.addProperty("phase", gv.getPhase().name());
            if (gv.getPlayerTurn() != null) o.addProperty("activePlayer", gv.getPlayerTurn().getName());
        }
        JsonArray players = new JsonArray();
        // O nome do jogador no Forge, para achar a vida dele; contra a IA, o admin vê o nome que ele usa, não "Você".
        List<String> forgeNames = new ArrayList<>();
        for (Seat seat : s.seats) {
            if (!seat.taken) continue;
            JsonObject p = new JsonObject();
            p.addProperty("name", room || seat.nick == null ? seat.name : seat.nick); p.addProperty("ai", false); p.addProperty("seat", seat.index);
            forgeNames.add(seat.name);
            p.addProperty("connected", seat.channel != null); p.addProperty("conceded", seat.conceded);
            deck(p, seat.deck, seat.bracket);
            players.add(p);
        }
        List<Deck> aiDecks = s.aiDecks();
        List<String> aiNames = s.aiNames();
        List<Integer> aiBrackets = s.aiBrackets;
        for (int i = 0; i < aiDecks.size(); i++) {
            JsonObject p = new JsonObject();
            p.addProperty("name", aiNames != null ? aiNames.get(i) : aiDecks.size() == 1 ? "Oponente" : "Oponente " + (i + 1));
            p.addProperty("ai", true);
            deck(p, aiDecks.get(i), i < aiBrackets.size() ? aiBrackets.get(i) : 0);
            players.add(p);
            forgeNames.add(p.get("name").getAsString());
        }
        if (gv != null && gv.getPlayers() != null) for (PlayerView pv : gv.getPlayers()) for (int i = 0; i < players.size(); i++) {
            JsonObject p = players.get(i).getAsJsonObject();
            if (forgeNames.get(i).equals(pv.getName())) { p.addProperty("life", pv.getLife()); p.addProperty("lost", pv.getHasLost()); }
        }
        // De quem é a vez, pelo nome no Forge (contra a IA, o jogador é "Você" lá e aparece com o nome dele aqui).
        String active = gv == null || gv.getPlayerTurn() == null ? null : gv.getPlayerTurn().getName();
        for (int i = 0; i < players.size(); i++) if (forgeNames.get(i).equals(active)) players.get(i).getAsJsonObject().addProperty("active", true);
        o.add("players", players);
        return o;
    }

    /** O nome do deck, o comandante (que já é público na partida) e o bracket; quem ainda escolhe o deck vai sem nada. */
    private static void deck(JsonObject p, Deck deck, int bracket) {
        if (deck == null) return;
        p.addProperty("deck", deck.getName());
        List<String> commanders = Session.commanderNames(deck);
        if (!commanders.isEmpty()) p.addProperty("commander", String.join(" + ", commanders));
        if (bracket > 0) p.addProperty("bracket", bracket);
    }
}
