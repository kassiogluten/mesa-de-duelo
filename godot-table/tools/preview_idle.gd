# Print das vagas paradas: o "Ainda está aí?", a votação para tirar da partida na barra do alto e a janela de partida
# encerrada na tela inicial, com estados de exemplo.
# FORGE_URL=ws://127.0.0.1:1/ws npm run godot -- --resolution 1600x900 --script res://tools/preview_idle.gd -- <ainda|tirar|ia-sem-jogada|tela-final|sala-parada|removido> <saída.png>
extends SceneTree


func _initialize() -> void:
	await process_frame
	var args: PackedStringArray = OS.get_cmdline_user_args()
	var what: String = args[0]
	var out: String = args[1]
	DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
	DisplayServer.window_set_size(Vector2i(1600, 900))
	await create_timer(0.3).timeout
	UiTheme.install()
	var menu := MenuScreen.new()
	root.add_child(menu)
	await create_timer(0.4).timeout
	match what:
		"ainda":
			var prompt := IdlePrompt.new()
			root.add_child(prompt)
			prompt.apply_state({"idle": {"closesInMs": 107400}})
		"tirar":
			var bar := MatchBar.new()
			bar.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
			bar.offset_left = -640
			bar.offset_top = 16
			bar.offset_right = -24
			bar.grow_horizontal = Control.GROW_DIRECTION_BEGIN
			var layer := CanvasLayer.new()
			root.add_child(layer)
			layer.add_child(bar)
			bar.apply_state({"you": 1, "gameOver": false, "players": [{"id": 1, "name": "Ana"}, {"id": 2, "name": "Bia"}, {"id": 3, "name": "Caio"}],
				"skip": {"vote": {"target": 2, "name": "Bia", "yes": 0, "no": 0, "voters": 2, "needed": 2, "canVote": true, "slow": true, "remove": true, "skipped": 2}, "skipping": []}})
		_:
			menu.show_idle_closed(what)
	await create_timer(1.0).timeout
	await RenderingServer.frame_post_draw
	root.get_texture().get_image().save_png(out)
	print("print: ", out)
	quit()
