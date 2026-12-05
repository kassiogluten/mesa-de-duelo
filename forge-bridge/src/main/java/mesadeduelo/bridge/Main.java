package mesadeduelo.bridge;

import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import com.google.common.eventbus.Subscribe;
import com.google.gson.JsonObject;

import forge.ai.LobbyPlayerAi;
import forge.game.Game;
import forge.game.GameRules;
import forge.game.GameType;
import forge.game.Match;
import forge.game.event.GameEvent;
import forge.game.player.RegisteredPlayer;
import forge.gui.GuiBase;
import forge.localinstance.properties.ForgePreferences.FPref;
import forge.model.FModel;

/**
 * Ponte entre o motor do Forge (sem tela) e o frontend, por WebSocket.
 *
 * --mode=play  (padrão) espera o navegador: humano x IA ({type:"start"}) ou humano x humano em salas (veja Rooms).
 * --mode=watch roda partidas IA x IA e transmite o estado a cada evento.
 * --mode=replay --relato=R-XXXX.json.gz [--retrato=N] é o modo play, mas o primeiro "start" repete o relato (veja {@link Replay}).
 *
 * Opções: --port=7171 --host=127.0.0.1 (0.0.0.0 para aceitar outras máquinas) --mode=play|watch|replay; no modo watch: --delay=150 --a=vermelho --b=verde --games=1 --exit
 * --feedback-dir=/pasta (mesmo que -Dmesa.feedback.dir) guarda os relatos de POST /api/relatos (padrão: ~/.forge/mesa-relatos).
 * Propriedade do sistema: -Dforge.dir=/caminho/do/clone/do/forge (padrão: ~/forge)
 */
public final class Main {
    private Main() { }

    public static void main(String[] args) throws Exception {
        Map<String, String> opt = new HashMap<>();
        for (String a : args) {
            if (!a.startsWith("--")) continue;
            String[] kv = a.substring(2).split("=", 2);
            opt.put(kv[0], kv.length > 1 ? kv[1] : "true");
        }
        int port = Integer.parseInt(opt.getOrDefault("port", "7171"));
        String host = opt.getOrDefault("host", "127.0.0.1");
        long delay = Long.parseLong(opt.getOrDefault("delay", "150"));
        int games = Integer.parseInt(opt.getOrDefault("games", "1"));
        String deckA = opt.getOrDefault("a", "pauper-brasa");
        String deckB = opt.getOrDefault("b", "pauper-floresta");
        if (opt.containsKey("feedback-dir")) System.setProperty("mesa.feedback.dir", opt.get("feedback-dir"));
        String mode = opt.getOrDefault("mode", "play");

        String forgeDir = System.getProperty("forge.dir", System.getProperty("user.home") + "/forge");
        long t0 = System.currentTimeMillis();
        GuiBase.setInterface(new HeadlessGui(Path.of(forgeDir, "forge-gui")));
        FModel.initialize(null, prefs -> {
            prefs.setPref(FPref.LOAD_CARD_SCRIPTS_LAZILY, "true");
            prefs.setPref(FPref.UI_LANGUAGE, opt.getOrDefault("lang", "pt-BR"));
            prefs.setPref(FPref.ENFORCE_DECK_LEGALITY, "false");
            // Faz o Forge calcular e enviar as cartas que podem ser usadas agora (setWeaklySelectable).
            prefs.setPref(FPref.UI_SHOW_ACTIONABLE_HIGHLIGHTS, "true");
            // A mesa só mostra campo de batalha e mão como cartas clicáveis. Com isto desligado, escolhas
            // no grimório, cemitério ou exílio (buscar no grimório, reanimar...) chegam como pergunta com as cartas.
            prefs.setPref(FPref.UI_SELECT_FROM_CARD_DISPLAYS, "false");
            // Como no Arena: com a pilha ou a fase sem nada que o jogador possa fazer (nenhuma carta jogável
            // nem habilidade pagável, sem contar as de mana), a prioridade passa sozinha em vez de pedir OK.
            prefs.setPref(FPref.YIELD_AUTO_PASS_NO_ACTIONS, "true");
            // O desfazer do próprio Forge fica desligado: a mesa tem o seu, com pedido e aprovação (UndoHistory).
            // Ligado, ele tiraria um retrato a cada prioridade e o Cancelar viraria "Desfazer" sem ninguém aceitar.
            prefs.setPref(FPref.UI_UNDO_MODE, forge.localinstance.properties.ForgeConstants.UNDO_MODE_OFF);
            // "Sempre sim/não" de um gatilho opcional vale só na partida de quem escolheu: nunca o modo que grava em
            // disco, que num servidor seria de todos os jogadores.
            prefs.setPref(FPref.UI_AUTO_DECISION_MODE, forge.localinstance.properties.ForgeConstants.AUTO_DECISION_PER_ABILITY);
            return null;
        });
        Log.bridge().info("Forge inicializado em %d ms", System.currentTimeMillis() - t0);
        CardScriptFixes.apply();

        if (!"watch".equals(mode)) {
            Rooms rooms = new Rooms();
            if (!"replay".equals(mode)) MatchCpu.SHARED.start();
            BotThinking.SHARED.register();
            if ("replay".equals(mode)) {
                if (!opt.containsKey("relato")) throw new IllegalArgumentException("Informe o relato: --relato=/caminho/R-XXXX.json.gz");
                JsonObject journal = Replay.journalOf(Path.of(opt.get("relato")));
                Log.bridge().info("Retratos do relato:");
                System.out.print(Replay.list(journal));
                Replay replay = new Replay(journal, opt.containsKey("retrato") ? Integer.valueOf(opt.get("retrato")) : null);
                rooms.replay(replay);
                Log.bridge().info("Modo replay: abra a mesa e comece uma partida contra a IA (qualquer deck); ela vira a do relato com o retrato %d.", replay.snapshotIndex);
            }
            BridgeServer server = new BridgeServer(host, port, rooms);
            FeedbackStore store = FeedbackStore.fromSystem();
            Feedback feedback = new Feedback(store, rooms);
            feedback.startRetention();
            server.feedback(feedback);
            MatchHistory history = new MatchHistory(store.dir().resolveSibling("partidas"));
            rooms.history(history::record);
            Admin admin = Admin.fromEnvironment(store, rooms::adminSessions, history);
            server.admin(admin);
            Funnel funnel = Funnel.inDir(store.dir().getParent());
            server.funnel(funnel);
            admin.funnel(funnel);
            Benchmarks benchmarks = Benchmarks.inDir(store.dir().getParent());
            server.benchmarks(benchmarks);
            admin.benchmarks(benchmarks);
            Poll poll = Poll.inDir(store.dir().getParent());
            server.poll(poll);
            admin.poll(poll);
            Accounts accounts = Accounts.fromEnvironment(store.dir().getParent());
            server.accounts(accounts);
            admin.accounts(accounts);
            feedback.authors(accounts::reportAuthor);
            accounts.history(history);
            poll.accounts(accounts::accountOfToken);
            PublicRanking ranking = new PublicRanking(history, accounts::rankingName, System::currentTimeMillis);
            server.ranking(ranking);
            accounts.ranking(ranking);
            rooms.accounts(accounts::accountOfToken);
            if (accounts.enabled()) {
                ChatModeration chat = ChatModeration.inDir(store.dir().getParent());
                rooms.chat.moderation(chat);
                accounts.chat(chat);
                admin.chat(chat);
            }
            Tournaments tournaments = Tournaments.inDir(store.dir().getParent(), accounts);
            server.tournaments(tournaments);
            CardDataCache cardData = CardDataCache.fromSystem();
            server.cardData(cardData);
            PublicDecks publicDecks = new PublicDecks(store.dir().getParent().resolve("decks-publicos"));
            accounts.publicDecks(publicDecks);
            server.deckApi(new DeckApi(publicDecks, CardPrints.fromSystem(cardData)));
            ServerNotice notice = new ServerNotice(System::currentTimeMillis);
            server.notice(notice);
            admin.notice(notice, server::clientCount);
            ServerStatus status = new ServerStatus(ServerStatus::processCpu, rooms::occupied, ServerStatus::configuredLimit, System::currentTimeMillis);
            BotWeight bots = new BotWeight(status::level, System::currentTimeMillis);
            rooms.bots(bots);
            status.bots(bots::server);
            NoticeBoard board = new NoticeBoard(Announcements.inDir(store.dir().getParent()), status, notice, history, System::currentTimeMillis);
            server.board(board);
            admin.board(board);
            board.start();
            server.start();
            Log.bridge().info("Relatos em %s (%d guardados)", store.dir(), store.files());
            Log.bridge().info("Histórico de partidas em %s", history.dir());
            Log.bridge().info(accounts.enabled() ? "Contas ligadas em /api/conta/ (" + accounts.count() + " em " + accounts.dir() + ")." : "Contas desligadas (defina MESA_GOOGLE_CLIENT_ID).");
            Log.bridge().info("Dados das cartas em /api/cartas (%d em %s).", cardData.size(), cardData.file());
            Log.bridge().info("Decks públicos e artes em /api/deck/ (%d públicos em %s).", publicDecks.count(), publicDecks.dir());
            cardData.prewarm(Decks.cardNames());
            Log.bridge().info("Torneios em /api/torneios/ (%d em %s).", tournaments.count(), tournaments.dir());
            Log.bridge().info(admin.enabled() ? "Área de admin ligada em /api/admin/ (página /admin.html)." : "Área de admin desligada (defina MESA_ADMIN_PASSWORD).");
            Log.bridge().info("Modo %s: WebSocket em ws://%s:%d/ws (Ctrl+C para sair)", mode, host, port);
            if (!"127.0.0.1".equals(host)) Log.bridge().info("Aceitando conexões de outras máquinas: partidas em rede liberadas.");
            Thread.currentThread().join();
            return;
        }

        BridgeServer server = new BridgeServer(host, port, new BridgeServer.Listener() {
            @Override public void onConnect(io.netty.channel.Channel ch) { }
            @Override public void onMessage(io.netty.channel.Channel ch, String text) { }
            @Override public void onDisconnect(io.netty.channel.Channel ch) { }
        });
        server.start();
        Log.bridge().info("Modo watch: WebSocket em ws://%s:%d/ws", host, port);

        for (int i = 0; i < games; i++) {
            RegisteredPlayer a = new RegisteredPlayer(Decks.build(deckA));
            a.setPlayer(new LobbyPlayerAi("IA " + deckA, null));
            RegisteredPlayer b = new RegisteredPlayer(Decks.build(deckB));
            b.setPlayer(new LobbyPlayerAi("IA " + deckB, null));

            GameRules rules = new GameRules(GameType.Constructed);
            rules.setGamesPerMatch(1);
            Match match = new Match(rules, List.of(a, b), "Mesa de Duelo");
            Game game = match.createGame();
            game.setNoGUIUser();
            Streamer streamer = new Streamer(game, server, delay);
            game.subscribeToEvents(streamer);

            long start = System.currentTimeMillis();
            match.startGame(game);
            streamer.publish();
            Log.bridge().info("Partida %d: %s venceu no turno %d (%d eventos, %d ms)", i + 1,
                game.getView().getWinningPlayerName(), game.getView().getTurn(), streamer.events, System.currentTimeMillis() - start);
        }

        if (opt.containsKey("exit")) System.exit(0);
        Log.bridge().info("Partidas encerradas. O servidor continua no ar com o último estado (Ctrl+C para sair).");
        Thread.currentThread().join();
    }

    /** Recebe os eventos do jogo (na thread do jogo) e publica o estado, com uma pausa para dar para assistir. */
    static final class Streamer {
        private final Game game;
        private final BridgeServer server;
        private final long delay;
        private long lastPublish;
        int events;

        Streamer(Game game, BridgeServer server, long delay) {
            this.game = game;
            this.server = server;
            this.delay = delay;
        }

        @Subscribe
        public void onEvent(GameEvent ev) {
            events++;
            long now = System.currentTimeMillis();
            if (now - lastPublish < 30) return;
            lastPublish = now;
            JsonObject state = publish();
            state.addProperty("event", ev.getClass().getSimpleName());
            if (delay > 0 && server.clientCount() > 0) {
                try { Thread.sleep(delay); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }
        }

        JsonObject publish() {
            JsonObject state = StateJson.game(game.getView(), -1, game);
            server.broadcast(state.toString());
            return state;
        }
    }
}
