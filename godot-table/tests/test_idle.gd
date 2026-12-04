# Testes das vagas paradas: o "Ainda está aí?" (contagem, idle-ack, some sem o idle), a votação para tirar da partida
# na barra do alto, a janela de partida encerrada na tela inicial e o assento esquecido no idle-closed.
extends "res://tests/test_case.gd"

const ForgeClient := preload("res://net/forge_client.gd")
const Protocol := preload("res://net/protocol.gd")


func _tree() -> SceneTree:
	return Engine.get_main_loop() as SceneTree


func test_the_messages_are_in_the_protocol() -> void:
	check(Protocol.CLIENT_MESSAGES.has("idle-ack"), "idle-ack vai da mesa para o servidor")
	check(Protocol.SERVER_MESSAGES.has("idle-closed"), "idle-closed vem do servidor")


func test_the_clock_counts_minutes_and_seconds() -> void:
	check_eq(IdlePrompt.clock_text(107000.0), "1:47", "1 min e 47 s")
	check_eq(IdlePrompt.clock_text(120000.0), "2:00", "2 min")
	check_eq(IdlePrompt.clock_text(900.0), "0:01", "menos de um segundo ainda mostra 0:01")
	check_eq(IdlePrompt.clock_text(0.0), "0:00", "acabou")
	check_eq(IdlePrompt.clock_text(-3000.0), "0:00", "passou do prazo")


func test_the_prompt_shows_with_idle_and_answers_once() -> void:
	var prompt := IdlePrompt.new()
	_tree().root.add_child(prompt)
	var sent: Array = []
	prompt.action.connect(func(m: Dictionary) -> void: sent.append(m))
	prompt.apply_state({"turn": 4})
	check(not prompt.showing(), "sem idle, nada à vista")
	prompt.apply_state({"turn": 4, "idle": {"closesInMs": 107000}})
	check(prompt.showing(), "com idle, a janela aparece")
	check_eq(prompt.clock(), "1:47", "a contagem começa no closesInMs")
	var texts: PackedStringArray = []
	for label: Node in prompt.find_children("*", "Label", true, false):
		texts.append((label as Label).text)
	for rich: Node in prompt.find_children("*", "RichTextLabel", true, false):
		texts.append((rich as RichTextLabel).get_parsed_text())
	var all: String = " | ".join(texts)
	check(all.contains("PARTIDA PARADA"), "o sobretítulo")
	check(all.contains("Ainda está aí?"), "o título")
	check(all.contains("A partida termina em"), "a caixa da contagem")
	check(all.contains("Faz 13 minutos que a mesa espera a sua jogada."), "o texto")
	var go: Button = prompt.find_child("Continue", true, false) as Button
	check_eq(go.text, "Continuar jogando", "o botão")
	go.pressed.emit()
	check_eq(sent, [{"type": "idle-ack"}], "manda o idle-ack")
	check(not prompt.showing(), "some na hora")
	prompt.acknowledge()
	check_eq(sent.size(), 1, "escondida, não manda de novo")
	prompt.apply_state({"turn": 4, "idle": {"closesInMs": 60000}})
	check(prompt.showing(), "o estado seguinte ainda com idle mostra de novo")
	check_eq(prompt.clock(), "1:00", "com o prazo novo")
	prompt.apply_state({"turn": 4})
	check(not prompt.showing(), "sem idle num estado novo, some")
	prompt.free()


func _vote_state(vote: Dictionary) -> Dictionary:
	var base: Dictionary = {"target": 2, "name": "Bia", "yes": 1, "no": 0, "voters": 3, "needed": 2, "canVote": true, "slow": true}
	base.merge(vote, true)
	return {"you": 1, "gameOver": false, "players": [{"id": 1, "name": "Ana"}, {"id": 2, "name": "Bia"}, {"id": 3, "name": "Caio"}],
		"skip": {"vote": base, "skipping": []}}


func _labels(node: Node) -> String:
	var texts: PackedStringArray = []
	for label: Node in node.find_children("*", "Label", true, false):
		texts.append((label as Label).text)
	return " | ".join(texts)


func test_the_bar_asks_to_remove_after_two_skips() -> void:
	var bar := MatchBar.new()
	_tree().root.add_child(bar)
	var sent: Array = []
	bar.action.connect(func(m: Dictionary) -> void: sent.append(m))
	bar.apply_state(_vote_state({"remove": true, "skipped": 2}))
	var text: String = _labels(bar)
	check(text.contains("Tirar Bia da partida?"), "o título curto")
	check(text.contains("A vez de Bia já foi pulada 2 vezes e a mesa está esperando de novo. Se a maioria aceitar, Bia sai da partida como quem desiste, e o jogo segue com quem ficou. Precisa de 2 votos entre 3 online."), "a explicação")
	check(not text.contains("Pular"), "não é a de pular a vez")
	var yes: Button = null
	var names: Array = []
	for button: Node in bar.find_children("*", "Button", true, false):
		if (button as Button).text in ["Não", "Sim, tirar"]:
			names.append((button as Button).text)
		if (button as Button).text == "Sim, tirar":
			yes = button as Button
	check_eq(names, ["Não", "Sim, tirar"], "os botões")
	yes.pressed.emit()
	check_eq(sent, [{"type": "skip-vote", "target": 2, "value": true}], "o voto é o mesmo skip-vote")
	bar.apply_state(_vote_state({"remove": true, "skipped": 2, "mine": "yes", "yes": 2, "no": 1, "needed": 1}))
	text = _labels(bar)
	check(text.contains("Tirar Bia da partida?"), "já votou: o título")
	check(text.contains("Sim 2 · Não 1 · precisa de 1 voto entre 3 online."), "já votou: o placar, no singular")
	bar.apply_state(_vote_state({"remove": true, "target": 1, "name": "Ana", "canVote": false}))
	check(_labels(bar).contains("Tirar você da partida?"), "quando é você")
	bar.apply_state(_vote_state({}))
	check(_labels(bar).contains("Pular a vez de Bia (demorando)?"), "sem remove, a de pular a vez de sempre")
	bar.free()


func test_the_closed_dialog_says_why() -> void:
	var again := func() -> void: pass
	var cases: Dictionary = {
		"ia-sem-jogada": ["A partida ficou parada", "Ficou 15 minutos sem jogada, e a vaga foi liberada para outra pessoa. Seus decks e preferências continuam aqui.", "Voltar ao início", "Jogar de novo"],
		"tela-final": ["A partida foi fechada", "A tela do resultado ficou 10 minutos parada, e a vaga foi liberada para outra pessoa.", "Voltar ao início", "Jogar de novo"],
		"sala-parada": ["A sala foi fechada", "A sala ficou 10 minutos sem começar enquanto o servidor estava cheio, e a vaga foi liberada para quem estava na fila.", "Entendi", ""],
		"removido-sala": ["Você saiu da sala", "Quem criou a mesa tirou você da sala. Com o código ou o convite, dá para entrar de novo.", "Entendi", ""],
		"removido": ["Você saiu da partida", "Você saiu da partida por votação: a mesa esperou demais pela sua vez.", "Entendi", ""],
	}
	for reason: String in cases:
		var expected: Array = cases[reason]
		var dialog := IdleClosedDialog.new(reason, again)
		var rich: Array = dialog.find_children("Title", "RichTextLabel", true, false)
		check_eq((rich[0] as RichTextLabel).get_parsed_text() if not rich.is_empty() else "", expected[0], "título de %s" % reason)
		check(_labels(dialog).contains("SALA DE ESPERA" if reason == "removido-sala" else "PARTIDA ENCERRADA"), "sobretítulo de %s" % reason)
		check(_labels(dialog).contains(expected[1]), "texto de %s" % reason)
		check_eq(dialog.button_text("Home"), expected[2], "botão de voltar de %s" % reason)
		check_eq(dialog.button_text("Again"), expected[3], "Jogar de novo em %s" % reason)
		dialog.free()
	var unknown := IdleClosedDialog.new("outra-coisa", again)
	check_eq(unknown.button_text("Again"), "Jogar de novo", "motivo desconhecido: como o sem jogada")
	unknown.free()
	var lone := IdleClosedDialog.new("ia-sem-jogada")
	check_eq(lone.button_text("Home"), "Voltar ao início", "sem como jogar de novo, só voltar")
	check_eq(lone.button_text("Again"), "", "sem o Jogar de novo")
	lone.free()


func test_play_again_starts_once() -> void:
	done = false
	var played: Array = []
	var dialog := IdleClosedDialog.new("tela-final", func() -> void: played.append(true))
	_tree().root.add_child(dialog)
	await _tree().process_frame
	var again: Button = dialog.find_child("Again", true, false) as Button
	again.pressed.emit()
	again.pressed.emit()
	check_eq(played.size(), 1, "Jogar de novo começa uma partida só")
	await _tree().create_timer(ModalStyle.EXIT_TIME + 0.2).timeout
	check(not is_instance_valid(dialog), "a janela fecha")
	done = true


func test_idle_closed_forgets_the_seat() -> void:
	var client := ForgeClient.new()
	client._receive(JSON.stringify({"type": "state", "session": {"code": "K7QM", "token": "t", "room": false}}))
	check(not client.session.is_empty(), "o estado guarda o assento")
	client._receive(JSON.stringify({"type": "idle-closed", "reason": "ia-sem-jogada"}))
	check(client.session.is_empty(), "fechada: não tenta voltar se a conexão cair")
	SavedSession.path = "user://partida-teste-idle.json"
	SavedSession.save("K7QM", "t", false, "standard")
	SavedSession.track({"type": "idle-closed", "reason": "removido"})
	check(SavedSession.current().is_empty(), "a tela inicial não oferece Voltar à partida")
	SavedSession.clear()
	SavedSession.path = SavedSession.FILE
