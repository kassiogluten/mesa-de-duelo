package mesadeduelo.bridge;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import forge.deck.Deck;

/**
 * Lugares de bot nas salas (item 158): cada lugar de uma sala que ainda não começou é de uma pessoa ou de um bot,
 * escolhido por quem criou a sala. O bot fica no lugar desde a criação (ou desde que o anfitrião o pôs), alguém que
 * entra pela lista ou pelo código pode tomar o lugar dele, e ao começar os bots viram os computadores da partida.
 * Também os computadores sorteados do "Completar com o computador" antigo ({@link #fillAndCompact}), que a mesa no PC
 * ainda usa.
 */
final class RoomBots {
    private RoomBots() { }

    /** O bot de um lugar: o deck escolhido (null: sorteado ao começar), o jeito de jogar e a força (0: a da mesa). */
    record Slot(Deck deck, String style, int bracket) {
        static final Slot DEFAULT = new Slot(null, AiStyle.DEFAULT, 0);
    }

    /** {kind:"bot", deck?, style?, bracket?} de um lugar; {kind:"person"} (ou nada) devolve null. */
    static Slot parse(JsonElement e, MatchConfig config) {
        if (e == null || !e.isJsonObject()) return null;
        JsonObject o = e.getAsJsonObject();
        if (!o.has("kind") || !"bot".equals(o.get("kind").getAsString())) return null;
        JsonElement deck = o.get("deck");
        boolean random = deck == null || deck.isJsonNull() || (deck.isJsonPrimitive() && "random".equals(deck.getAsString()));
        Deck chosen = random ? null : LobbyFields.validated(deck, config.format(), "opponent");
        int bracket = config.commander() ? LobbyFields.bracket(o) : 0;
        return new Slot(chosen, AiStyle.parse(o.get("style")), bracket);
    }

    /** Os lugares 2 em diante da sala recém-criada ({@code host} com {@code seats}); fora do tamanho, erro. */
    static void hostSeats(Session s, JsonElement seats) {
        if (seats == null || seats.isJsonNull()) return;
        if (!seats.isJsonArray() || seats.getAsJsonArray().size() != s.seats.length - 1)
            throw new IllegalArgumentException("Escolha pessoa ou bot para cada lugar da mesa.");
        JsonArray list = seats.getAsJsonArray();
        for (int i = 0; i < list.size(); i++) s.seats[i + 1].bot = parse(list.get(i), s.config);
    }

    /**
     * {type:"room-seat", seat, kind, deck?, style?, bracket?}: o anfitrião põe um bot num lugar vago (ou troca o deck,
     * o jeito e a força do bot que já está nele) ou devolve o lugar para uma pessoa. Lugar com alguém sentado não muda.
     */
    static void setSeat(Session s, Seat host, JsonObject msg) {
        check(s, host);
        JsonElement index = msg.get("seat");
        int i = index != null && index.isJsonPrimitive() && index.getAsJsonPrimitive().isNumber() ? index.getAsInt() : -1;
        if (i <= 0 || i >= s.seats.length) throw new IllegalArgumentException("Esse lugar não existe na mesa.");
        Seat seat = s.seats[i];
        if (seat.taken) throw new IllegalArgumentException(seat.name + " já está sentado nesse lugar.");
        seat.bot = parse(msg, s.config);
    }

    /**
     * {type:"room-remove", seat}: o anfitrião tira da mesa a pessoa ou o bot de um lugar. Com mais de dois lugares, o
     * lugar some e os de depois sobem um número; com dois (o mínimo), ele fica vago. Devolve o assento que saiu, para
     * avisar a pessoa que estava nele (sem pessoa, o aviso não vai a ninguém).
     */
    static Seat remove(Session s, Seat host, JsonObject msg) {
        check(s, host);
        JsonElement index = msg.get("seat");
        int i = index != null && index.isJsonPrimitive() && index.getAsJsonPrimitive().isNumber() ? index.getAsInt() : -1;
        if (i <= 0 || i >= s.seats.length) throw new IllegalArgumentException("Esse lugar não existe na mesa.");
        Seat gone = s.seats[i];
        if (!gone.taken && gone.bot == null) throw new IllegalArgumentException("Esse lugar já está vago.");
        if (s.seats.length <= 2) {
            s.seats[i] = new Seat(s, i);
            return gone;
        }
        Seat[] seats = new Seat[s.seats.length - 1];
        for (Seat each : s.seats) {
            if (each == gone) continue;
            if (each.index > i) each.index--;
            seats[each.index] = each;
        }
        s.seats = seats;
        s.config = new MatchConfig(s.config.format(), s.config.matchLength(), seats.length);
        return gone;
    }

    /** O "Completar com bots" da sala: cada lugar vago ganha um bot com deck sorteado; a partida não começa sozinha. */
    static int fill(Session s, Seat host) {
        check(s, host);
        int added = 0;
        for (Seat seat : s.seats) if (!seat.taken && seat.bot == null) { seat.bot = Slot.DEFAULT; added++; }
        return added;
    }

    /**
     * O anfitrião muda a sala antes de começar: formato, duração, quantos lugares e pública ou privada. Os lugares das
     * pessoas sentadas ficam (com menos lugares, quem estava num lugar que some vai para um vago ou de bot que fica); os
     * lugares novos chegam com bot, como a mesa padrão. Mudando o formato, todos escolhem o deck de novo e os bots voltam
     * ao deck sorteado, porque os decks de antes podem não valer no formato novo.
     */
    static void configure(Session s, Seat host, MatchConfig next, boolean publicRoom) {
        check(s, host);
        Seat[] old = s.seats;
        int people = 0;
        for (Seat seat : old) if (seat.taken) people++;
        if (next.playerCount() < people)
            throw new IllegalArgumentException("Há " + people + " pessoas na sala: a mesa precisa de pelo menos " + people + " lugares.");
        boolean formatChanged = !next.format().equals(s.config.format());
        Seat[] seats = new Seat[next.playerCount()];
        java.util.ArrayDeque<Seat> moving = new java.util.ArrayDeque<>();
        for (Seat seat : old) {
            if (seat.index < seats.length) seats[seat.index] = seat;
            else if (seat.taken) moving.add(seat);
        }
        for (int i = 0; i < seats.length; i++) {
            if (seats[i] == null) { seats[i] = new Seat(s, i); seats[i].bot = Slot.DEFAULT; }
            if (!moving.isEmpty() && !seats[i].taken) {
                Seat person = moving.poll();
                person.index = i;
                seats[i] = person;
            }
        }
        if (formatChanged) for (Seat seat : seats) {
            if (seat.taken) { seat.deck = null; seat.confirmed = false; seat.cover = null; seat.bracket = 0; }
            if (seat.bot != null) seat.bot = new Slot(null, seat.bot.style(), next.commander() ? seat.bot.bracket() : 0);
        }
        s.seats = seats;
        s.config = next;
        s.publicRoom(publicRoom);
    }

    private static void check(Session s, Seat host) {
        if (host == null || !s.isRoom() || s.isLab()) throw new IllegalArgumentException("Os bots só ficam nas salas.");
        if (host.index != 0) throw new IllegalArgumentException("Só quem criou a sala escolhe os bots.");
        if (s.started()) throw new IllegalArgumentException("A partida já começou.");
    }

    static boolean any(Session s) {
        for (Seat seat : s.seats) if (seat.bot != null) return true;
        return false;
    }

    /** O lugar que quem entra na sala ocupa: o primeiro vago e, sem nenhum, o último bot (que sai para a pessoa). */
    static Seat seatFor(Session s) {
        for (Seat seat : s.seats) if (!seat.taken && seat.bot == null) return seat;
        for (int i = s.seats.length - 1; i >= 0; i--) if (!s.seats[i].taken && s.seats[i].bot != null) {
            s.seats[i].bot = null;
            return s.seats[i];
        }
        return null;
    }

    /**
     * Ao começar a sala: os bots viram os computadores da partida (o deck escolhido, ou um sorteado no bracket pedido
     * ou, sem ele, perto do maior da mesa, sem repetir comandante), e os assentos das pessoas ficam juntos no começo.
     * Sem bot, não muda nada.
     */
    static void resolve(Session s) {
        if (!any(s)) return;
        List<Seat> people = new ArrayList<>();
        List<Slot> bots = new ArrayList<>();
        List<Integer> places = new ArrayList<>();
        for (Seat seat : s.seats) {
            if (seat.bot != null && !seat.taken) { bots.add(seat.bot); places.add(seat.index + 1); }
            else if (seat.taken) people.add(seat);
        }
        Set<String> table = new HashSet<>();
        int tableBracket = 0;
        for (Seat seat : people) {
            if (seat.deck != null) table.addAll(Decks.tableKeys(seat.deck));
            tableBracket = Math.max(tableBracket, seat.bracket);
        }
        for (Slot bot : bots) if (bot.deck() != null) table.addAll(Decks.tableKeys(bot.deck()));
        List<Deck> decks = new ArrayList<>();
        List<Integer> brackets = new ArrayList<>();
        List<String> names = new ArrayList<>(), styles = new ArrayList<>();
        for (int i = 0; i < bots.size(); i++) {
            Slot bot = bots.get(i);
            Deck d = bot.deck();
            if (d == null) {
                d = Decks.random(s.config.format(), s.config.commander() ? (bot.bracket() > 0 ? bot.bracket() : tableBracket) : 0, table);
                table.addAll(Decks.tableKeys(d));
            }
            decks.add(d);
            brackets.add(bot.deck() != null && bot.bracket() > 0 ? bot.bracket() : Decks.bracket(d));
            names.add("Bot " + places.get(i));
            styles.add(bot.style());
        }
        for (Seat seat : s.seats) seat.bot = null;
        s.computers(people, decks, names, brackets, styles);
    }

    /**
     * O "Completar com o computador" antigo ({type:"fill-computers"}): os lugares vazios viram computadores com deck
     * sorteado perto do bracket da mesa, e quem chamar começa a partida. Devolve quantos entraram.
     */
    static int fillAndCompact(Session s) {
        List<Seat> taken = new ArrayList<>();
        for (Seat seat : s.seats) if (seat.taken) {
            if (seat.deck == null) throw new IllegalArgumentException("Espere todos escolherem o deck antes de completar com bots.");
            taken.add(seat);
        }
        if (!s.allConfirmed()) throw new IllegalArgumentException("Espere todos na sala tocarem em Pronto antes de completar com bots.");
        int missing = s.config.playerCount() - taken.size();
        if (missing <= 0) return 0;
        int bracket = 0;
        if (s.config.commander()) for (Seat seat : taken) bracket = Math.max(bracket, seat.bracket);
        List<Deck> decks = new ArrayList<>();
        List<Integer> brackets = new ArrayList<>();
        List<String> names = new ArrayList<>(), styles = new ArrayList<>();
        // Nenhum computador repete o comandante (ou o deck) de alguém da mesa enquanto houver outro.
        Set<String> table = new HashSet<>();
        for (Seat seat : taken) table.addAll(Decks.tableKeys(seat.deck));
        for (int i = 0; i < missing; i++) {
            Deck d = Decks.random(s.config.format(), bracket, table);
            table.addAll(Decks.tableKeys(d));
            decks.add(d); brackets.add(Decks.bracket(d));
            names.add(missing == 1 ? "Bot" : "Bot " + (i + 1));
            styles.add(AiStyle.DEFAULT);
        }
        for (Seat seat : s.seats) seat.bot = null;
        s.computers(taken, decks, names, brackets, styles);
        return missing;
    }

    /** Os lugares de bot da sala de espera, para a mesa desenhar: o lugar, o jeito, a força pedida e o deck escolhido. */
    static JsonArray json(Session s) {
        JsonArray out = new JsonArray();
        if (s.started()) return out;
        for (Seat seat : s.seats) {
            Slot bot = seat.bot;
            if (bot == null || seat.taken) continue;
            JsonObject b = new JsonObject();
            b.addProperty("seat", seat.index);
            b.addProperty("style", bot.style());
            if (bot.bracket() > 0) b.addProperty("bracket", bot.bracket());
            if (bot.deck() != null) {
                b.addProperty("deck", bot.deck().getName());
                List<String> commanders = Session.commanderNames(bot.deck());
                if (!commanders.isEmpty()) {
                    b.addProperty("commander", String.join(" + ", commanders));
                    b.addProperty("cover", commanders.get(0));
                }
            }
            out.add(b);
        }
        return out;
    }
}
