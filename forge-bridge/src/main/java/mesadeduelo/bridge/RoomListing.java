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
 * Uma linha da lista de salas públicas ({type:"list-rooms"}): só o que a mesa mostra a quem ainda não entrou. O código
 * (que já é público nesta sala), o anfitrião, o formato, há quanto tempo está aberta, quem já sentou com o comandante
 * (ou a capa) e o bracket, como a sala de espera mostra, e, com a partida começada, os computadores, o turno e de
 * quem é a vez, como quem assiste vê. Nada de tokens nem do resto do deck.
 */
final class RoomListing {
    private RoomListing() { }

    static JsonObject json(Session s) {
        boolean room = s.isRoom(), started = s.started();
        JsonObject r = new JsonObject();
        r.addProperty("code", s.code);
        // Contra a IA, o nome que o jogador usa (na mesa ele é "Você"); a mesa mostra "Ana contra o computador".
        Seat first = s.seats[0];
        String host = room ? first.taken ? first.name : "Jogador" : first.nick != null ? first.nick : "Jogador";
        r.addProperty("host", host);
        if (!room) r.addProperty("computer", true);
        r.add("config", s.config.json());
        r.addProperty("capacity", s.config.playerCount());
        int players = 0;
        JsonArray brackets = new JsonArray(), seats = new JsonArray();
        // O nome de cada lugar no Forge, para achar de quem é a vez (contra a IA, o jogador é "Você" lá).
        List<String> forgeNames = new ArrayList<>();
        for (Seat seat : s.seats) if (seat.taken) {
            players++;
            if (seat.bracket > 0) brackets.add(seat.bracket);
            seats.add(seat(seat.index, room ? seat.name : host, seat.deck, seat.deck == null ? null : seat.cover, seat.bracket));
            forgeNames.add(seat.name);
        }
        // Na sala de espera, os lugares de bot à vista (item 158), para quem entra saber que vai jogar com bots.
        if (room && !started) for (Seat seat : s.seats) {
            RoomBots.Slot bot = seat.bot;
            if (bot == null || seat.taken) continue;
            JsonObject p = seat(seat.index, "Bot " + (seat.index + 1), bot.deck(), null, bot.bracket());
            p.addProperty("ai", true);
            seats.add(p);
        }
        if (started) {
            List<Deck> aiDecks = s.aiDecks();
            List<String> aiNames = s.aiNames();
            List<Integer> aiBrackets = s.aiBrackets;
            for (int i = 0; i < aiDecks.size(); i++) {
                String name = aiNames != null && i < aiNames.size() ? aiNames.get(i) : aiDecks.size() == 1 ? "Oponente" : "Oponente " + (i + 1);
                JsonObject p = seat(s.seats.length + i, name, aiDecks.get(i), null, i < aiBrackets.size() ? aiBrackets.get(i) : 0);
                p.addProperty("ai", true);
                seats.add(p);
                forgeNames.add(name);
            }
            HostedMatch m = s.match;
            GameView gv = m == null ? null : m.getGameView();
            if (gv != null) {
                r.addProperty("turn", gv.getTurn());
                // Pelo jogador de cada assento; os computadores (e quem ainda não tem jogador) pelo nome no Forge.
                PlayerView turn = gv.getPlayerTurn();
                int at = -1;
                if (turn != null) {
                    int i = 0;
                    for (Seat seat : s.seats) if (seat.taken) { PlayerView me = seat.me; if (me != null && me.getId() == turn.getId()) at = i; i++; }
                    if (at < 0) at = forgeNames.indexOf(turn.getName());
                }
                if (at >= 0) seats.get(at).getAsJsonObject().addProperty("active", true);
            }
        }
        r.addProperty("players", room ? players : s.config.playerCount());
        // No Commander, o bracket de cada lugar ocupado, para quem procura uma mesa de força parecida.
        if (!brackets.isEmpty()) r.add("brackets", brackets);
        if (!seats.isEmpty()) r.add("seats", seats);
        r.addProperty("started", started);
        r.addProperty("spectators", s.watchers.size());
        // Segundos, e não a hora: o relógio do aparelho de quem vê a lista pode estar errado.
        r.addProperty("openSeconds", Math.max(0, (System.currentTimeMillis() - s.createdAt()) / 1000));
        return r;
    }

    /** {seat, name, commander?, cover?, bracket?}: quem ainda escolhe o deck vai sem comandante e sem capa. */
    private static JsonObject seat(int index, String name, Deck deck, String chosenCover, int bracket) {
        JsonObject p = new JsonObject();
        p.addProperty("seat", index);
        p.addProperty("name", name);
        List<String> commanders = deck == null ? List.of() : Session.commanderNames(deck);
        if (!commanders.isEmpty()) p.addProperty("commander", String.join(" + ", commanders));
        String cover = deck == null ? null : commanders.isEmpty() ? chosenCover : commanders.get(0);
        if (cover != null) p.addProperty("cover", cover);
        if (bracket > 0) p.addProperty("bracket", bracket);
        return p;
    }
}
