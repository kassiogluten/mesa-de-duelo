# Testes dos avisos na tela inicial da mesa no PC: a resposta do servidor, os não lidos, a faixa do estado e o aviso fixado na vitrine.
extends "res://tests/test_case.gd"


static func _tree() -> SceneTree:
	return Engine.get_main_loop() as SceneTree


static func _board(level: String, posts: Array) -> Dictionary:
	return AnnouncementsFeed.parse({"status": {"level": level, "since": 5}, "posts": posts})


static func _post(id: String, extra: Dictionary = {}) -> Dictionary:
	var post: Dictionary = {"id": id, "kind": "aviso", "title": "Título " + id, "text": "Texto " + id, "startsAt": 1}
	post.merge(extra, true)
	return post


func test_board_is_checked_field_by_field() -> void:
	var board: Dictionary = AnnouncementsFeed.parse({
		"status": {"level": "cheio", "since": 5},
		"posts": [_post("a"), {"id": "b", "kind": "propaganda", "title": "x"}, "solto", _post("c", {"kind": "noticia", "pinned": true})],
	})
	check_eq((board["status"] as Dictionary)["level"], "cheio", "o nível")
	check_eq((board["posts"] as Array).map(func(p: Dictionary) -> String: return p["id"]), ["a", "c"], "só as publicações certas")
	check_eq(AnnouncementsFeed.parse({"status": {"level": "lotado"}})["status"], {}, "nível desconhecido fica de fora")
	check_eq(AnnouncementsFeed.parse(null), {"status": {}, "posts": []}, "resposta torta: nada")


func test_unread_count_and_mark_read() -> void:
	var before: Variant = Prefs.load_all().get(AnnouncementsFeed.READ_KEY, [])
	Prefs.save(AnnouncementsFeed.READ_KEY, [])
	var feed := AnnouncementsFeed.new()
	feed.auto_refresh = false
	feed.board = _board("tranquilo", [_post("a"), _post("b", {"pinned": true})])
	check_eq(feed.unread_count(), 2, "as duas novas")
	check_eq(feed.pinned()["id"], "b", "a fixada vai para a vitrine")
	feed.mark_read()
	check_eq(feed.unread_count(), 0, "vistas depois de abrir a página")
	feed.board = _board("tranquilo", [_post("a"), _post("z")])
	check_eq(feed.unread_count(), 1, "só a que chegou depois")
	check_eq(feed.pinned(), {}, "sem fixada, nada na vitrine")
	feed.free()
	Prefs.save(AnnouncementsFeed.READ_KEY, before)


func test_strip_shows_the_level_the_unread_count_and_opens_the_page() -> void:
	var before: Variant = Prefs.load_all().get(AnnouncementsFeed.READ_KEY, [])
	Prefs.save(AnnouncementsFeed.READ_KEY, [])
	var feed := AnnouncementsFeed.new()
	feed.auto_refresh = false
	var strip := ServerStatusStrip.new()
	strip.feed = feed
	var opened: Array = []
	strip.opener = func(url: String) -> void: opened.append(url)
	_tree().root.add_child(strip)
	check(not strip.visible, "sem resposta do servidor, a faixa some")
	feed.set_board(_board("movimentado", [_post("a"), _post("b")]))
	strip.place(Vector2(200, 24), 1200)
	check(strip.visible and strip.pill.visible, "com o estado, aparece")
	var level: Label = strip.find_child("Level", true, false)
	var line: Label = strip.find_child("Line", true, false)
	var unread: Label = strip.find_child("Unread", true, false)
	check_eq(level.text, "Movimentado:", "o nível")
	check(line.visible and line.text.contains("mais lentas"), "com lugar, a frase")
	check(unread.visible and unread.text == "2", "o número de não lidos")
	strip.place(Vector2(200, 24), 400)
	check(not line.visible and level.text == "Movimentado", "sem lugar, só o nível")
	strip.place(Vector2(200, 24), ServerStatusStrip.BUTTON_W + 20)
	check(not strip.pill.visible and strip.button.visible, "sem lugar nem para o nível, só o botão")
	strip.place(Vector2(200, 24), 1200)
	check(strip.pill.visible, "com lugar de novo, o estado volta")
	strip.button.pressed.emit()
	check_eq(opened, [AnnouncementsFeed.page_url()], "o botão abre a página de avisos")
	check(opened[0].ends_with("/avisos?mesa=pc"), "a página do site")
	check(not unread.visible, "abriu: sem não lidos")
	strip.queue_free()
	Prefs.save(AnnouncementsFeed.READ_KEY, before)


func test_pinned_post_comes_first_in_the_showcase_and_opens_the_page() -> void:
	var showcase := HomeShowcase.new()
	showcase.fetcher = func(_path: String) -> Texture2D: return null
	_tree().root.add_child(showcase)
	var news: Dictionary = {"version": "1.0.0", "releases": [{"version": "1.0.0", "title": "Versão 1.0.0", "groups": [{"name": "Novo", "items": [{"title": "Novidade", "text": "Texto."}]}]}]}
	showcase.show_feed(news, _post("p", {"kind": "comunicado", "pinned": true, "title": "Estamos melhorando o servidor", "text": "Linha 1\nLinha 2"}))
	showcase.place(Vector2(10, 10), 520, 180)
	check_eq(showcase.slides.size(), 2, "o aviso e a novidade")
	check_eq((showcase.slides[0] as Dictionary)["title"], "Estamos melhorando o servidor", "o aviso primeiro")
	check_eq((showcase.slides[0] as Dictionary)["text"], "Linha 1 Linha 2", "o texto numa linha")
	check_eq((showcase.find_child("Caption", true, false) as Label).text, "COMUNICADO · FIXADO", "o tipo do aviso no alto")
	var posts: Array = []
	var news_opened: Array = []
	showcase.open_post.connect(func() -> void: posts.append(true))
	showcase.open_news.connect(func() -> void: news_opened.append(true))
	var click := InputEventMouseButton.new()
	click.button_index = MOUSE_BUTTON_LEFT
	click.pressed = true
	showcase._gui_input(click)
	check_eq([posts.size(), news_opened.size()], [1, 0], "clicar no aviso abre os avisos")
	showcase.show_slide(1, false)
	showcase._gui_input(click)
	check_eq([posts.size(), news_opened.size()], [1, 1], "clicar na novidade abre as Novidades")
	showcase.show_feed(news)
	check_eq(showcase.slides.size(), 1, "sem aviso fixado, só as novidades")
	showcase.queue_free()
