package mesadeduelo.bridge;

import static org.junit.Assert.*;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import io.netty.channel.embedded.EmbeddedChannel;
import io.netty.handler.codec.http.websocketx.TextWebSocketFrame;
import org.junit.BeforeClass;
import org.junit.Test;

/** Só as salas públicas entram na lista da tela inicial, abertas ou em andamento; as privadas continuam só pelo código. */
public class PublicRoomsTest {
    @BeforeClass public static void engine() { BridgeRulesTest.engine(); }

    private static final String CONFIG = "{\"format\":\"free\",\"matchLength\":\"bo1\"}";
    /** Decks pequenos de terrenos básicos: a lista que importa aqui é a de salas, não o jogo. */
    private static final String RED = "{\"name\":\"Vermelho\",\"cards\":[{\"name\":\"Mountain\",\"count\":60}]}";
    private static final String GREEN = "{\"name\":\"Verde\",\"cards\":[{\"name\":\"Forest\",\"count\":60}]}";

    /** A primeira mensagem do tipo pedido, descartando as outras (hello, estados, avisos). */
    private static JsonObject next(EmbeddedChannel ch, String type) throws InterruptedException {
        long until = System.currentTimeMillis() + 15_000;
        while (System.currentTimeMillis() < until) {
            Object message;
            while ((message = ch.readOutbound()) != null) if (message instanceof TextWebSocketFrame frame) {
                try {
                    JsonObject json = JsonParser.parseString(frame.text()).getAsJsonObject();
                    if (type.equals(json.get("type").getAsString())) return json;
                } finally { frame.release(); }
            }
            Thread.sleep(20);
        }
        throw new AssertionError("A ponte não respondeu " + type);
    }

    private static JsonArray list(Rooms rooms, EmbeddedChannel ch) throws InterruptedException {
        rooms.onMessage(ch, "{\"type\":\"list-rooms\",\"requestId\":\"r1\"}");
        JsonObject response = next(ch, "room-list");
        assertEquals("r1", response.get("requestId").getAsString());
        return response.getAsJsonArray("rooms");
    }

    /** A última sala que a conexão recebeu até agora (as mensagens chegam na hora: nada fica para depois). */
    private static JsonObject lastRoom(EmbeddedChannel ch) {
        JsonObject last = null;
        Object message;
        while ((message = ch.readOutbound()) != null) if (message instanceof TextWebSocketFrame frame) {
            try {
                JsonObject json = JsonParser.parseString(frame.text()).getAsJsonObject();
                if ("room".equals(json.get("type").getAsString())) last = json.getAsJsonObject("room");
            } finally { frame.release(); }
        }
        assertNotNull("A ponte não mandou a sala", last);
        return last;
    }

    /** O Pronto da sala de espera: a partida só começa com todos prontos. */
    private static final String READY = "{\"type\":\"room-ready\",\"on\":true}";

    private static String host(Rooms rooms, EmbeddedChannel ch, String name, String visibility) throws InterruptedException {
        rooms.onMessage(ch, "{\"type\":\"host\",\"name\":\"" + name + "\",\"deck\":" + RED + ",\"config\":" + CONFIG
            + (visibility == null ? "" : ",\"visibility\":\"" + visibility + "\"") + "}");
        JsonObject room = next(ch, "room").getAsJsonObject("room");
        assertEquals("public".equals(visibility), room.get("public").getAsBoolean());
        rooms.onMessage(ch, READY);
        return room.get("code").getAsString();
    }

    @Test public void listsOnlyOpenPublicRoomsWithoutSecrets() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), caio = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            assertEquals(0, list(rooms, visitor).size());
            String open = host(rooms, ana, "Ana", "public");
            String secret = host(rooms, bia, "Bia", null);
            host(rooms, caio, "Caio", "private");

            JsonArray listed = list(rooms, visitor);
            assertEquals("Só a sala pública aparece", 1, listed.size());
            JsonObject entry = listed.get(0).getAsJsonObject();
            assertEquals(open, entry.get("code").getAsString());
            assertEquals("Ana", entry.get("host").getAsString());
            assertEquals("free", entry.getAsJsonObject("config").get("format").getAsString());
            assertEquals(2, entry.get("capacity").getAsInt());
            assertEquals(1, entry.get("players").getAsInt());
            assertFalse(entry.get("started").getAsBoolean());
            // Quem já sentou, para a lista mostrar os lugares; e há quanto tempo a sala está aberta.
            JsonArray seated = entry.getAsJsonArray("seats");
            assertEquals(1, seated.size());
            assertEquals("Ana", seated.get(0).getAsJsonObject().get("name").getAsString());
            assertEquals(0, seated.get(0).getAsJsonObject().get("seat").getAsInt());
            assertTrue(entry.get("openSeconds").getAsLong() >= 0);
            assertFalse("Nada de tokens ou decks na lista",entry.toString().contains("token") || entry.toString().contains("deck"));
            assertFalse(listed.toString().contains(secret));

            // A sala privada continua acessível pelo código, como antes.
            rooms.onMessage(visitor, "{\"type\":\"lookup-room\",\"requestId\":\"r2\",\"code\":\"" + secret + "\"}");
            assertEquals(secret, next(visitor, "room-info").getAsJsonObject("room").get("code").getAsString());

            // Sala que não existe: o motivo vem à parte, para o link de convite oferecer criá-la.
            rooms.onMessage(visitor, "{\"type\":\"lookup-room\",\"requestId\":\"r3\",\"code\":\"1O1O\"}");
            JsonObject missing = next(visitor, "request-error");
            assertEquals("r3", missing.get("requestId").getAsString());
            assertEquals("room-not-found", missing.get("reason").getAsString());

            // Cheia, a partida começa e a sala continua na lista, agora para assistir.
            rooms.onMessage(visitor, "{\"type\":\"join\",\"code\":\"" + open + "\",\"name\":\"Dora\",\"deck\":" + GREEN + "}");
            next(visitor, "room");
            rooms.onMessage(visitor, READY);
            JsonArray playing = list(rooms, caio);
            assertEquals(1, playing.size());
            assertTrue(playing.get(0).getAsJsonObject().get("started").getAsBoolean());
            assertEquals(2, playing.get(0).getAsJsonObject().get("players").getAsInt());
            // Começada, a linha traz os dois lugares; o turno e de quem é a vez chegam quando o jogo já tem estado.
            JsonArray playingSeats = playing.get(0).getAsJsonObject().getAsJsonArray("seats");
            assertEquals(2, playingSeats.size());
            assertEquals("Dora", playingSeats.get(1).getAsJsonObject().get("name").getAsString());
            long until = System.currentTimeMillis() + 10_000;
            JsonObject withTurn = playing.get(0).getAsJsonObject();
            while (!withTurn.has("turn") && System.currentTimeMillis() < until) { Thread.sleep(100); withTurn = list(rooms, caio).get(0).getAsJsonObject(); }
            assertTrue("o turno chega na lista", withTurn.has("turn"));
            int active = 0;
            for (var e : withTurn.getAsJsonArray("seats")) if (e.getAsJsonObject().has("active")) active++;
            // Antes do primeiro turno (o mulligan) ninguém está na vez; depois, um lugar só.
            assertTrue("no máximo um lugar na vez", active <= 1);
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, caio, visitor}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void closedOrAbandonedPublicRoomsLeaveTheList() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            host(rooms, ana, "Ana", "public");
            host(rooms, bia, "Bia", "public");
            assertEquals(2, list(rooms, visitor).size());
            rooms.onMessage(ana, "{\"type\":\"leave\"}");
            rooms.onDisconnect(bia);
            assertEquals("Fechada ou sem ninguém conectado, a sala sai da lista", 0, list(rooms, visitor).size());
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, visitor}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    /** O primeiro estado de partida que chegar, descartando os outros. */
    private static JsonObject state(EmbeddedChannel ch) throws InterruptedException {
        long until = System.currentTimeMillis() + 30_000;
        while (System.currentTimeMillis() < until) {
            JsonObject s = next(ch, "state");
            if (s.has("players")) return s;
        }
        throw new AssertionError("Sem estado de partida");
    }

    @Test public void spectatorsWatchStartedRoomsWithoutHandsOrControls() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), eva = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, "Ana", null);
            // Antes de começar não há o que assistir: quem chega entra para jogar.
            rooms.onMessage(eva, "{\"type\":\"watch\",\"code\":\"" + code + "\",\"name\":\"Eva\"}");
            assertTrue(next(eva, "error").get("text").getAsString().contains("ainda não começou"));

            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            rooms.onMessage(bia, READY);
            JsonObject first = state(ana);
            // Sala privada: quem tem o código pode assistir.
            rooms.onMessage(eva, "{\"type\":\"watch\",\"code\":\"" + code.toLowerCase() + "\",\"name\":\"Eva\"}");
            JsonObject seen = state(eva);
            assertTrue(seen.get("watching").getAsBoolean());
            assertTrue(seen.get("spectating").getAsBoolean());
            assertFalse("Sem token para tomar um assento", seen.toString().contains("token"));
            assertFalse(seen.has("session"));
            assertFalse(seen.has("question"));
            assertFalse(seen.getAsJsonObject("input").getAsJsonObject("ok").get("enabled").getAsBoolean());
            assertEquals(-1, seen.getAsJsonObject("room").get("seat").getAsInt());
            int anaId = first.get("you").getAsInt(), biaId = -1;
            assertEquals("Começa pela mesa do anfitrião", anaId, seen.get("you").getAsInt());
            for (var p : seen.getAsJsonArray("players")) {
                JsonObject player = p.getAsJsonObject();
                assertEquals("Nenhuma mão à vista", 0, player.getAsJsonArray("hand").size());
                assertTrue("Quantas cartas cada um tem continua à vista", player.has("handCount"));
                if (player.get("id").getAsInt() != anaId) biaId = player.get("id").getAsInt();
            }

            // Os jogadores veem quem assiste.
            JsonObject withEva;
            do withEva = state(ana); while (withEva.getAsJsonObject("room").getAsJsonArray("spectators").isEmpty());
            assertEquals("Eva", withEva.getAsJsonObject("room").getAsJsonArray("spectators").get(0).getAsString());

            rooms.onMessage(eva, "{\"type\":\"watch-player\",\"player\":" + biaId + "}");
            JsonObject other;
            do other = state(eva); while (other.get("you").getAsInt() != biaId);
            for (var p : other.getAsJsonArray("players")) assertEquals(0, p.getAsJsonObject().getAsJsonArray("hand").size());

            // Comandos de jogo do espectador são ignorados, e sair não derruba a partida.
            rooms.onMessage(eva, "{\"type\":\"concede\"}");
            rooms.onMessage(eva, "{\"type\":\"leave\"}");
            JsonObject after;
            do after = state(ana); while (!after.getAsJsonObject("room").getAsJsonArray("spectators").isEmpty());
            assertFalse(after.get("gameOver").getAsBoolean());
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, eva}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void matchesAgainstTheComputerAreListedToWatchUntilThePlayerClosesThem() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), eva = new EmbeddedChannel();
        try {
            rooms.onMessage(ana, "{\"type\":\"start\",\"name\":\"Ana\",\"you\":" + RED + ",\"opponent\":" + GREEN + ",\"config\":" + CONFIG + "}");
            JsonObject mine = state(ana);
            assertTrue(mine.getAsJsonObject("audience").get("listed").getAsBoolean());

            JsonArray listed = list(rooms, eva);
            assertEquals(1, listed.size());
            JsonObject entry = listed.get(0).getAsJsonObject();
            assertTrue(entry.get("computer").getAsBoolean());
            assertTrue(entry.get("started").getAsBoolean());
            assertEquals("Ana", entry.get("host").getAsString());
            // Os dois lados: o jogador com o nome dele (e não "Você") e o computador.
            JsonArray soloSeats = entry.getAsJsonArray("seats");
            assertEquals(2, soloSeats.size());
            assertEquals("Ana", soloSeats.get(0).getAsJsonObject().get("name").getAsString());
            assertTrue(soloSeats.get(1).getAsJsonObject().get("ai").getAsBoolean());
            String code = entry.get("code").getAsString();
            assertEquals(8, code.length());

            rooms.onMessage(eva, "{\"type\":\"lookup-room\",\"requestId\":\"r1\",\"code\":\"" + code + "\"}");
            assertTrue(next(eva, "room-info").getAsJsonObject("room").get("computer").getAsBoolean());
            rooms.onMessage(eva, "{\"type\":\"watch\",\"code\":\"" + code + "\",\"name\":\"Eva\"}");
            JsonObject seen = state(eva);
            assertTrue(seen.get("watching").getAsBoolean());
            assertTrue(seen.getAsJsonObject("room").get("computer").getAsBoolean());
            boolean named = false;
            for (var p : seen.getAsJsonArray("players")) {
                assertEquals("Nenhuma mão à vista", 0, p.getAsJsonObject().getAsJsonArray("hand").size());
                assertNotEquals("Quem assiste não vê o jogador como \"Você\"", "Você", p.getAsJsonObject().get("name").getAsString());
                named |= "Ana".equals(p.getAsJsonObject().get("name").getAsString());
            }
            assertTrue(named);
            assertTrue("O jogador é avisado", next(ana, "toast").get("text").getAsString().contains("Eva está assistindo"));
            JsonObject withEva;
            do withEva = state(ana); while (withEva.getAsJsonObject("audience").getAsJsonArray("spectators").isEmpty());
            assertEquals("Eva", withEva.getAsJsonObject("audience").getAsJsonArray("spectators").get(0).getAsString());

            // Tirar da lista fecha a partida: quem assistia volta ao início e ninguém mais entra.
            rooms.onMessage(ana, "{\"type\":\"watchable\",\"on\":false}");
            assertNotNull(next(eva, "gone"));
            assertEquals(0, list(rooms, eva).size());
            rooms.onMessage(eva, "{\"type\":\"watch\",\"code\":\"" + code + "\",\"name\":\"Eva\"}");
            assertNotNull(next(eva, "error"));
            JsonObject closed;
            do closed = state(ana); while (closed.getAsJsonObject("audience").get("listed").getAsBoolean());

            rooms.onMessage(ana, "{\"type\":\"watchable\",\"on\":true}");
            assertEquals(1, list(rooms, eva).size());
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, eva}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void theHostFillsTheEmptySeatsWithComputersAndTheMatchStarts() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, "Ana", "public");
            rooms.onMessage(ana, "{\"type\":\"fill-computers\"}");
            JsonObject game = state(ana);
            assertEquals(2, game.getAsJsonArray("players").size());
            boolean computer = false;
            for (var p : game.getAsJsonArray("players")) computer |= "Computador".equals(p.getAsJsonObject().get("name").getAsString());
            assertTrue("O lugar vazio virou o computador", computer);
            // Cada jogador com a cor do verso dele, diferente da dos outros.
            var sleeves = new java.util.HashSet<Integer>();
            for (var p : game.getAsJsonArray("players")) sleeves.add(p.getAsJsonObject().get("sleeve").getAsInt());
            assertEquals(2, sleeves.size());
            assertTrue(game.getAsJsonObject("room").get("started").getAsBoolean());

            // Começou: ninguém mais entra para jogar, só para assistir.
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            assertTrue(next(bia, "error").get("text").getAsString().contains("cheia"));
            JsonObject entry = list(rooms, bia).get(0).getAsJsonObject();
            assertTrue(entry.get("started").getAsBoolean());
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void sleevesAreDifferentForEveryPlayerUpToEight() {
        for (int n = 2; n <= 8; n++) {
            int[] drawn = Session.drawSleeves(n);
            assertEquals(n, java.util.Arrays.stream(drawn).distinct().count());
            for (int c : drawn) assertTrue(c >= 0 && c < Session.SLEEVE_COLORS);
        }
    }

    @Test public void commanderComputersGetADeckNearTheTablesBracket() {
        for (int bracket = 1; bracket <= 5; bracket++) {
            int got = Decks.bracket(Decks.random("commander", bracket));
            int best = Integer.MAX_VALUE;
            for (var o : Decks.LISTS.values())
                if (o.has("bracket") && "commander".equals(o.has("format") ? o.get("format").getAsString() : "")) best = Math.min(best, Math.abs(o.get("bracket").getAsInt() - bracket));
            assertEquals("bracket " + bracket, best, Math.abs(got - bracket));
        }
    }

    @Test public void spectatorsAreSentHomeWhenTheRoomCloses() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), eva = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, "Ana", "public");
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            rooms.onMessage(bia, READY);
            state(ana);
            rooms.onMessage(eva, "{\"type\":\"watch\",\"code\":\"" + code + "\",\"name\":\"Eva\"}");
            state(eva);
            assertEquals(1, list(rooms, eva).get(0).getAsJsonObject().get("spectators").getAsInt());
            rooms.onMessage(ana, "{\"type\":\"leave\"}");
            rooms.onMessage(bia, "{\"type\":\"leave\"}");
            assertTrue(next(eva, "gone").get("text").getAsString().contains("terminou"));
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, eva}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void tooManyWrongCodesBlockTheSearchForAWhile() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, "Ana", null);
            for (int i = 0; i < 10; i++) {
                rooms.onMessage(visitor, "{\"type\":\"lookup-room\",\"requestId\":\"m" + i + "\",\"code\":\"ZZZ" + i + "\"}");
                assertTrue(next(visitor, "request-error").get("text").getAsString().startsWith("Não existe sala"));
            }
            // Mesmo o código certo fica recusado, senão a varredura só precisaria continuar.
            rooms.onMessage(visitor, "{\"type\":\"lookup-room\",\"requestId\":\"ok\",\"code\":\"" + code + "\"}");
            assertTrue(next(visitor, "request-error").get("text").getAsString().startsWith("Muitas tentativas"));
            rooms.onMessage(visitor, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\",\"deck\":" + GREEN + "}");
            assertTrue(next(visitor, "error").get("text").getAsString().startsWith("Muitas tentativas"));
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, visitor}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    private static String hostMessage(String name, String code) {
        return "{\"type\":\"host\",\"name\":\"" + name + "\",\"deck\":" + GREEN + ",\"config\":" + CONFIG + ",\"code\":\"" + code + "\"}";
    }

    @Test public void hostCanChooseTheRoomCode() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            // O código escolhido pode usar as letras e números que o sorteio evita (O, 0, I, 1).
            rooms.onMessage(ana, hostMessage("Ana", " bo1o "));
            assertEquals("BO1O", next(ana, "room").getAsJsonObject("room").get("code").getAsString());
            rooms.onMessage(visitor, "{\"type\":\"lookup-room\",\"requestId\":\"r1\",\"code\":\"bo1o\"}");
            assertEquals("BO1O", next(visitor, "room-info").getAsJsonObject("room").get("code").getAsString());

            rooms.onMessage(bia, hostMessage("Bia", "BO1O"));
            assertTrue(next(bia, "error").get("text").getAsString().contains("já está em uso"));
            rooms.onMessage(bia, hostMessage("Bia", "AB-1"));
            assertTrue(next(bia, "error").get("text").getAsString().startsWith("O código da sala precisa"));
            // Vazio, sorteia como sempre.
            rooms.onMessage(bia, hostMessage("Bia", ""));
            assertEquals(4, next(bia, "room").getAsJsonObject("room").get("code").getAsString().length());
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, visitor}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void playersEnterWithoutADeckAndChooseItInsideTheRoom() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel();
        try {
            rooms.onMessage(ana, "{\"type\":\"host\",\"name\":\"Ana\",\"config\":" + CONFIG + ",\"visibility\":\"public\"}");
            JsonObject room = next(ana, "room").getAsJsonObject("room");
            String code = room.get("code").getAsString();
            JsonObject host = room.getAsJsonArray("players").get(0).getAsJsonObject();
            assertFalse("Quem cria sem deck aparece escolhendo", host.get("ready").getAsBoolean());
            assertFalse(host.has("cover"));

            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + code + "\",\"name\":\"Bia\"}");
            room = next(bia, "room").getAsJsonObject("room");
            assertEquals(2, room.getAsJsonArray("players").size());
            assertFalse("Mesa cheia, mas sem decks: não começa", room.get("started").getAsBoolean());
            assertEquals("A sala cheia sai da lista", 0, list(rooms, new EmbeddedChannel()).size());

            // Completar com computadores espera todos escolherem.
            rooms.onMessage(ana, "{\"type\":\"fill-computers\"}");
            assertTrue(next(ana, "error").get("text").getAsString().contains("escolherem o deck"));

            rooms.onMessage(ana, "{\"type\":\"room-deck\",\"deck\":" + GREEN + "}");
            // Trocar de ideia antes de começar vale.
            rooms.onMessage(ana, "{\"type\":\"room-deck\",\"deck\":" + RED + "}");
            room = next(bia, "room").getAsJsonObject("room");
            assertTrue(room.getAsJsonArray("players").get(0).getAsJsonObject().get("ready").getAsBoolean());
            assertFalse(room.get("started").getAsBoolean());

            rooms.onMessage(bia, "{\"type\":\"room-deck\",\"deck\":" + GREEN + "}");
            room = lastRoom(ana);
            assertFalse("Todos com deck, mas ninguém pronto: não começa", room.get("started").getAsBoolean());
            rooms.onMessage(bia, READY);
            room = lastRoom(ana);
            assertTrue(room.getAsJsonArray("players").get(1).getAsJsonObject().get("confirmed").getAsBoolean());
            // Trocar de deck desfaz o Pronto.
            rooms.onMessage(bia, "{\"type\":\"room-deck\",\"deck\":" + RED + "}");
            room = lastRoom(ana);
            assertFalse(room.getAsJsonArray("players").get(1).getAsJsonObject().get("confirmed").getAsBoolean());
            // Completar com computadores espera os outros tocarem em Pronto.
            rooms.onMessage(ana, "{\"type\":\"fill-computers\"}");
            assertTrue(next(ana, "error").get("text").getAsString().contains("Pronto"));
            rooms.onMessage(bia, READY);
            rooms.onMessage(ana, READY);
            JsonObject game = state(ana);
            assertTrue("Todos prontos: a partida começa", game.getAsJsonObject("room").get("started").getAsBoolean());
            rooms.onMessage(bia, "{\"type\":\"room-deck\",\"deck\":" + RED + "}");
            assertTrue(next(bia, "error").get("text").getAsString().contains("já começou"));
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void waitingRoomShowsCoversCommandersAndQuickMessages() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), caio = new EmbeddedChannel();
        try {
            rooms.onMessage(ana, "{\"type\":\"host\",\"name\":\"Ana\",\"deck\":{\"name\":\"Goblins\",\"cards\":[{\"name\":\"Mountain\",\"count\":56},{\"name\":\"Raging Goblin\",\"count\":4}]},\"cover\":\"Raging Goblin\",\"config\":{\"format\":\"free\",\"matchLength\":\"bo1\",\"playerCount\":2}}");
            JsonObject room = next(ana, "room").getAsJsonObject("room");
            assertEquals("Raging Goblin", room.getAsJsonArray("players").get(0).getAsJsonObject().get("cover").getAsString());

            // Uma capa que não está no deck é ignorada: a sala não mostra cartas que o jogador não tem.
            rooms.onMessage(bia, "{\"type\":\"host\",\"name\":\"Bia\",\"deck\":\"commander-dragoes\",\"cover\":\"Black Lotus\",\"config\":{\"format\":\"commander\",\"matchLength\":\"bo1\",\"playerCount\":3}}");
            room = next(bia, "room").getAsJsonObject("room");
            JsonObject host = room.getAsJsonArray("players").get(0).getAsJsonObject();
            assertEquals("Atarka, World Render", host.get("commander").getAsString());
            assertEquals("No Commander, a capa é o comandante", "Atarka, World Render", host.get("cover").getAsString());

            rooms.onMessage(caio, "{\"type\":\"join\",\"code\":\"" + room.get("code").getAsString() + "\",\"name\":\"Caio\",\"deck\":\"commander-zumbis\",\"cover\":\"Black Lotus\"}");
            next(caio, "room");
            rooms.onMessage(caio, "{\"type\":\"room-say\",\"key\":\"hello\"}");
            JsonObject said = next(bia, "room-say");
            assertEquals(1, said.get("seat").getAsInt());
            assertEquals("hello", said.get("key").getAsString());
            assertEquals("Quem mandou também vê o balão", "hello", next(caio, "room-say").get("key").getAsString());
            rooms.onMessage(caio, "{\"type\":\"room-say\",\"key\":\"qualquer coisa\"}");
            assertEquals("Mensagem desconhecida.", next(caio, "error").get("text").getAsString());
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, caio}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void commanderSeatsShowTheirBracketInTheRoomAndTheList() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), bia = new EmbeddedChannel(), caio = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            rooms.onMessage(ana, "{\"type\":\"host\",\"name\":\"Ana\",\"deck\":\"commander-dragoes\",\"bracket\":3,\"visibility\":\"public\",\"config\":{\"format\":\"commander\",\"matchLength\":\"bo1\",\"playerCount\":4}}");
            JsonObject room = next(ana, "room").getAsJsonObject("room");
            assertEquals(3, room.getAsJsonArray("players").get(0).getAsJsonObject().get("bracket").getAsInt());
            // Um valor fora de 1 a 5 vale como sem bracket.
            rooms.onMessage(bia, "{\"type\":\"join\",\"code\":\"" + room.get("code").getAsString() + "\",\"name\":\"Bia\",\"deck\":\"commander-zumbis\",\"bracket\":9}");
            room = next(bia, "room").getAsJsonObject("room");
            assertFalse(room.getAsJsonArray("players").get(1).getAsJsonObject().has("bracket"));
            rooms.onMessage(caio, "{\"type\":\"join\",\"code\":\"" + room.get("code").getAsString() + "\",\"name\":\"Caio\",\"deck\":\"commander-voadores\",\"bracket\":4}");
            next(caio, "room");
            assertEquals("[3,4]", list(rooms, visitor).get(0).getAsJsonObject().getAsJsonArray("brackets").toString());

            // Fora do Commander, não há bracket nem na sala nem na lista.
            EmbeddedChannel dani = new EmbeddedChannel();
            try {
                rooms.onMessage(dani, "{\"type\":\"host\",\"name\":\"Dani\",\"deck\":" + RED + ",\"bracket\":2,\"config\":" + CONFIG + "}");
                assertFalse(next(dani, "room").getAsJsonObject("room").getAsJsonArray("players").get(0).getAsJsonObject().has("bracket"));
            } finally { rooms.onMessage(dani, "{\"type\":\"leave\"}"); dani.finishAndReleaseAll(); }
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, bia, caio, visitor}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }

    @Test public void matchStateCarriesEachPlayersBracketAgainstTheComputer() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel();
        try {
            // Um oponente escolhido pela mesa (com o bracket junto) e um deck pronto pelo id (o bracket conferido dele).
            String chosen = "{\"name\":\"Voadores\",\"bracket\":4,\"cards\":" + Decks.template("commander-voadores").get("cards") + ",\"commanders\":" + Decks.template("commander-voadores").get("commanders") + "}";
            rooms.onMessage(ana, "{\"type\":\"start\",\"you\":\"commander-dragoes\",\"bracket\":3,\"opponents\":[" + chosen + ",\"commander-goblins\"],\"config\":{\"format\":\"commander\",\"matchLength\":\"bo1\",\"playerCount\":3}}");
            JsonObject state = next(ana, "state");
            while (!state.has("players") || state.getAsJsonArray("players").isEmpty()) state = next(ana, "state");
            JsonArray players = state.getAsJsonArray("players");
            assertEquals(3, players.get(0).getAsJsonObject().get("bracket").getAsInt());
            assertEquals(4, players.get(1).getAsJsonObject().get("bracket").getAsInt());
            assertEquals(Decks.template("commander-goblins").get("bracket").getAsInt(), players.get(2).getAsJsonObject().get("bracket").getAsInt());
        } finally { rooms.onMessage(ana, "{\"type\":\"leave\"}"); ana.finishAndReleaseAll(); }
    }

    @Test public void choosingTakenCodesCountsAsWrongGuesses() throws Exception {
        Rooms rooms = new Rooms();
        EmbeddedChannel ana = new EmbeddedChannel(), visitor = new EmbeddedChannel();
        try {
            String code = host(rooms, ana, "Ana", null);
            for (int i = 0; i < 10; i++) {
                rooms.onMessage(visitor, hostMessage("Bia", code));
                assertTrue(next(visitor, "error").get("text").getAsString().contains("já está em uso"));
            }
            // Senão daria para achar as salas alheias criando salas com cada código.
            rooms.onMessage(visitor, hostMessage("Bia", code));
            assertTrue(next(visitor, "error").get("text").getAsString().startsWith("Muitas tentativas"));
            rooms.onMessage(visitor, "{\"type\":\"lookup-room\",\"requestId\":\"ok\",\"code\":\"" + code + "\"}");
            assertTrue("A busca também fica bloqueada", next(visitor, "request-error").get("text").getAsString().startsWith("Muitas tentativas"));
        } finally {
            for (EmbeddedChannel ch : new EmbeddedChannel[]{ana, visitor}) { rooms.onMessage(ch, "{\"type\":\"leave\"}"); ch.finishAndReleaseAll(); }
        }
    }
}
