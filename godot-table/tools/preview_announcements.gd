# Print da tela inicial com a faixa dos avisos (botão Avisos e estado do servidor) e o aviso fixado na vitrine, com avisos de exemplo.
# FORGE_URL=ws://127.0.0.1:1/ws npm run godot -- --resolution 1600x900 --script res://tools/preview_announcements.gd -- <tranquilo|movimentado|cheio> <saída.png> [vitrine] [1280x720]
# (o FORGE_URL sem servidor deixa os avisos de exemplo no lugar dos do servidor; "vitrine" mostra o aviso fixado em vez das
# novidades; o tamanho abre a janela com ele, em vez de maximizada)
extends SceneTree


func _initialize() -> void:
	await process_frame
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var level: String = args[0]
	var out: String = args[1]
	for arg: String in args:
		if arg.contains("x") and arg.split("x").size() == 2 and arg.split("x")[0].is_valid_int():
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
			DisplayServer.window_set_size(Vector2i(int(arg.split("x")[0]), int(arg.split("x")[1])))
			await create_timer(0.3).timeout
	var read: Variant = Prefs.load_all().get(AnnouncementsFeed.READ_KEY, [])
	Prefs.save(AnnouncementsFeed.READ_KEY, [])
	var menu := MenuScreen.new()
	root.add_child(menu)
	await create_timer(0.4).timeout
	var feed: AnnouncementsFeed = menu.find_children("*", "AnnouncementsFeed", true, false)[0]
	var posts: Array = []
	if args.has("vitrine"):
		posts = [
			{"id": "a", "kind": "comunicado", "pinned": true, "title": "Estamos melhorando o servidor", "startsAt": 0,
				"text": "A mesa ficou popular, e nos horários de mais movimento, principalmente à tarde, as partidas podem ficar lentas. Já sabemos o porquê e estamos trabalhando nisso."},
			{"id": "b", "kind": "noticia", "title": "Torneio de Commander no sábado", "text": "Inscrições abertas até sexta.", "startsAt": 0},
		]
	else:
		posts = [{"id": "b", "kind": "noticia", "title": "Torneio de Commander no sábado", "text": "Inscrições abertas até sexta.", "startsAt": 0}, {"id": "c", "kind": "aviso", "title": "x", "text": "y", "startsAt": 0}]
	feed.set_board(AnnouncementsFeed.parse({"status": {"level": level, "since": 0}, "posts": posts}))
	await create_timer(1.0).timeout
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(out)
	print("print: ", out)
	Prefs.save(AnnouncementsFeed.READ_KEY, read)
	quit()
