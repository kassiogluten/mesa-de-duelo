# "Ainda está aí?": contra o computador, a mesa espera a sua jogada há 13 minutos (state.idle) e a janela no centro conta
# quanto falta para a partida terminar; "Continuar jogando" manda o idle-ack (o mesmo texto da mesa do navegador).
class_name IdlePrompt
extends CanvasLayer

## Mensagem pronta para o servidor ({type:"idle-ack"}).
signal action(message: Dictionary)

const TEXT := "Faz 13 minutos que a mesa espera a sua jogada. Para liberar a vaga para outra pessoa, a partida contra o computador termina se ninguém jogar."
const WIDTH := 500.0

var _root: Control
var _box: PanelContainer
var _backdrop: ModalBackdrop
var _clock: Label
## Quando a partida termina (Time.get_ticks_msec); a contagem é local, a partir do closesInMs do último estado.
var _deadline: int = 0
var _tween: Tween


func _init() -> void:
	# Por cima da mesa, do HUD e das perguntas (a camada da partida é a 1), embaixo do relato e dos avisos (main.gd, 60).
	layer = 10
	_root = Control.new()
	_root.name = "IdlePrompt"
	_root.mouse_filter = Control.MOUSE_FILTER_STOP
	_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_root.visible = false
	add_child(_root)
	_backdrop = ModalBackdrop.new()
	_root.add_child(_backdrop)
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_root.add_child(center)
	_box = PanelContainer.new()
	_box.add_theme_stylebox_override("panel", ModalStyle.panel_style())
	_box.resized.connect(func() -> void: _box.pivot_offset = _box.size / 2.0)
	center.add_child(_box)
	var column := VBoxContainer.new()
	column.add_theme_constant_override("separation", 14)
	column.custom_minimum_size = Vector2(WIDTH, 0)
	_box.add_child(column)
	column.add_child(ModalStyle.eyebrow("Partida parada"))
	column.add_child(ModalStyle.title("Ainda está aí?", 28))
	column.add_child(_countdown())
	column.add_child(ModalStyle.wrap(17, ModalStyle.INK, TEXT, WIDTH))
	var go := ModalStyle.button("Continuar jogando", ModalStyle.Kind.PRIMARY, 260)
	go.name = "Continue"
	go.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	go.pressed.connect(acknowledge)
	column.add_child(go)


## A caixa da contagem: "A partida termina em 1:47", com o tempo em dourado.
func _countdown() -> PanelContainer:
	var panel := PanelContainer.new()
	var style := ModalStyle.box(Color(1, 1, 1, 0.04), ModalStyle.RADIUS, Color(ModalStyle.GOLD, 0.35), 1)
	style.content_margin_top = 10
	style.content_margin_bottom = 10
	panel.add_theme_stylebox_override("panel", style)
	var row := HBoxContainer.new()
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	row.add_theme_constant_override("separation", 8)
	panel.add_child(row)
	var lead := ModalStyle.label(18, ModalStyle.INK, "A partida termina em")
	lead.add_theme_constant_override("outline_size", 0)
	row.add_child(lead)
	_clock = ModalStyle.label(22, ModalStyle.GOLD_LIGHT, "0:00")
	_clock.name = "Clock"
	_clock.add_theme_font_override("font", HudStyle.bold_font())
	_clock.add_theme_constant_override("outline_size", 0)
	row.add_child(_clock)
	return panel


## O tempo que falta em m:ss, arredondado para cima (com 900 ms ainda mostra 0:01).
static func clock_text(ms: float) -> String:
	var seconds: int = maxi(0, ceili(ms / 1000.0))
	return "%d:%02d" % [seconds / 60, seconds % 60]


## A janela está à vista.
func showing() -> bool:
	return _root.visible


## O texto da contagem agora ("1:47").
func clock() -> String:
	return _clock.text


## Cada estado da partida: com `idle`, mostra (ou acerta o prazo); sem ele, esconde.
func apply_state(state: Dictionary) -> void:
	var idle: Variant = state.get("idle")
	if not idle is Dictionary:
		_hide()
		return
	_deadline = Time.get_ticks_msec() + int(float((idle as Dictionary).get("closesInMs", 0)))
	_tick()
	if not _root.visible:
		_show()


## "Continuar jogando" (ou Enter, Espaço, Esc): avisa o servidor e esconde já; o próximo estado confirma.
func acknowledge() -> void:
	if not _root.visible:
		return
	action.emit({"type": "idle-ack"})
	_hide()


func _process(_delta: float) -> void:
	if _root.visible:
		_tick()


func _tick() -> void:
	_clock.text = clock_text(float(_deadline - Time.get_ticks_msec()))


# Com a janela aberta, Enter, Espaço e Esc respondem a ela e não chegam à mesa (o Espaço não passa a vez sem querer).
func _input(event: InputEvent) -> void:
	if not _root.visible or not event is InputEventKey or not (event as InputEventKey).pressed:
		return
	if (event as InputEventKey).keycode in [KEY_ENTER, KEY_KP_ENTER, KEY_SPACE, KEY_ESCAPE]:
		acknowledge()
		get_viewport().set_input_as_handled()


func _show() -> void:
	_root.visible = true
	UiSounds.play("open")
	if _tween and _tween.is_valid():
		_tween.kill()
	_backdrop.amount = 0.0
	_backdrop.fade(1.0, 0.24)
	_box.modulate.a = 0.0
	_box.scale = Vector2(0.96, 0.96)
	_tween = _box.create_tween().set_parallel(true).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	_tween.tween_property(_box, "modulate:a", 1.0, ModalStyle.ENTER_TIME)
	_tween.tween_property(_box, "scale", Vector2.ONE, ModalStyle.ENTER_TIME)


# Esconde na hora: depois de "Continuar jogando", a mesa volta a responder já.
func _hide() -> void:
	if not _root.visible:
		return
	_root.visible = false
	if _tween and _tween.is_valid():
		_tween.kill()
