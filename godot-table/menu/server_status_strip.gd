# Faixa do alto da tela inicial, ao lado de Novidades: o botão Avisos (com os não lidos) e o estado do servidor agora; os dois abrem a página de avisos.
class_name ServerStatusStrip
extends Control

const HEIGHT := 44.0
const GAP := 10.0
const BUTTON_W := 124.0
const PAD_X := 16.0
const DOT := 10.0
## Nome, frase da faixa e cor de cada nível (os mesmos textos da mesa do navegador, src/ui/announcementsView.ts).
const LEVELS := {
	"tranquilo": ["Tranquilo", "servidor folgado, boa hora para jogar.", Color("#6fd08c")],
	"movimentado": ["Movimentado", "muita gente jogando; as partidas podem ficar um pouco mais lentas.", Color("#f5c842")],
	"cheio": ["Cheio", "o servidor está no limite e as partidas podem ficar lentas. Estamos trabalhando nisso.", Color("#ff5a4e")],
}

## Os avisos (main ou os testes trocam antes de entrar na árvore).
var feed: AnnouncementsFeed
## Abre a página de avisos no navegador (os testes trocam).
var opener: Callable = func(url: String) -> void: OS.shell_open(url)

var button: Button
var pill: PanelContainer
var _badge: Label
var _dot: Panel
var _name: Label
var _line: Label
var _pill_style: StyleBoxFlat
var _width: float = 0.0
var _level_name: String = ""


func _ready() -> void:
	name = "ServerStatus"
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	if feed == null:
		feed = AnnouncementsFeed.new()
	if feed.get_parent() == null:
		add_child(feed)
	button = ModalStyle.button("Avisos", ModalStyle.Kind.SECONDARY, BUTTON_W, HEIGHT)
	button.name = "Avisos"
	button.tooltip_text = "Avisos e comunicados da Mesa de Duelo, o estado do servidor e os melhores horários para jogar (abre no navegador)."
	button.pressed.connect(open)
	add_child(button)
	_badge = ModalStyle.label(13, HudStyle.INK, "")
	_badge.name = "Unread"
	_badge.add_theme_font_override("font", HudStyle.bold_font())
	_badge.add_theme_constant_override("outline_size", 0)
	_badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_badge.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_badge.add_theme_stylebox_override("normal", ModalStyle.box(HudStyle.GOLD, 99))
	_badge.size = Vector2(22, 22)
	_badge.position = Vector2(BUTTON_W - 14, -6)
	add_child(_badge)

	pill = PanelContainer.new()
	pill.name = "Status"
	pill.mouse_filter = Control.MOUSE_FILTER_STOP
	pill.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	pill.tooltip_text = "Saiba mais: o que o estado do servidor quer dizer e os melhores horários para jogar."
	pill.clip_contents = true
	pill.gui_input.connect(_on_pill_input)
	_pill_style = ModalStyle.box(HudStyle.PANEL_BG, 4, Color(1, 1, 1, 0.1), 1)
	_pill_style.content_margin_left = PAD_X
	_pill_style.content_margin_right = PAD_X
	pill.add_theme_stylebox_override("panel", _pill_style)
	add_child(pill)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	pill.add_child(row)
	var dot_box := CenterContainer.new()
	dot_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	row.add_child(dot_box)
	_dot = Panel.new()
	_dot.name = "Dot"
	_dot.custom_minimum_size = Vector2(DOT, DOT)
	_dot.mouse_filter = Control.MOUSE_FILTER_IGNORE
	dot_box.add_child(_dot)
	_name = ModalStyle.label(16, ModalStyle.INK, "")
	_name.name = "Level"
	_name.add_theme_font_override("font", HudStyle.bold_font())
	_name.add_theme_constant_override("outline_size", 0)
	row.add_child(_name)
	_line = ModalStyle.label(15, HudStyle.TEXT_SOFT, "")
	_line.name = "Line"
	_line.add_theme_constant_override("outline_size", 0)
	_line.clip_text = true
	_line.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	_line.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(_line)
	feed.updated.connect(refresh)
	refresh()


## O estado e o número de não lidos de agora; sem resposta do servidor (fora do ar, servidor antigo), a faixa some.
func refresh() -> void:
	var level: String = feed.level()
	visible = level != "" or not feed.posts().is_empty()
	var unread: int = feed.unread_count()
	_badge.visible = unread > 0
	_badge.text = str(unread) if unread < 10 else "9+"
	button.tooltip_text = ("%d %s. " % [unread, "aviso novo" if unread == 1 else "avisos novos"] if unread > 0 else "") + "Avisos e comunicados da Mesa de Duelo, o estado do servidor e os melhores horários para jogar (abre no navegador)."
	_level_name = ""
	if LEVELS.has(level):
		var info: Array = LEVELS[level]
		var color: Color = info[2]
		_level_name = info[0]
		_name.add_theme_color_override("font_color", color)
		_line.text = info[1]
		_dot.add_theme_stylebox_override("panel", ModalStyle.box(color, 99))
		_pill_style.border_color = Color(color, 0.45)
		_pill_style.bg_color = HudStyle.PANEL_BG.lerp(Color(color, 1.0), 0.08)
	_layout()


## Abre a página de avisos e marca as publicações de agora como vistas.
func open() -> void:
	opener.call(AnnouncementsFeed.page_url())
	feed.mark_read()


## Onde a faixa fica e quanto ela pode ocupar (até a conta, no canto de cima à direita).
func place(at: Vector2, width: float) -> void:
	position = at
	_width = width
	_layout()


func _layout() -> void:
	if button == null:
		return
	button.position = Vector2.ZERO
	button.size = Vector2(BUTTON_W, HEIGHT)
	var room: float = _width - BUTTON_W - GAP
	# Sem lugar para a frase, fica só o nível ("Movimentado"); sem lugar nem para ele, a faixa fica só com o botão.
	var full: float = PAD_X * 2 + DOT + 8 + _text_width(_name, _level_name + ":") + 8 + _text_width(_line, _line.text)
	var short: float = PAD_X * 2 + DOT + 8 + _text_width(_name, _level_name)
	var show_line: bool = room >= minf(full, short + 180.0)
	_line.visible = show_line
	_name.text = _level_name + (":" if show_line else "")
	var pill_w: float = minf(full, room) if show_line else short
	pill.visible = _level_name != "" and room >= short
	if not pill.visible:
		pill_w = -GAP
	pill.position = Vector2(BUTTON_W + GAP, 0)
	pill.size = Vector2(pill_w, HEIGHT)
	size = Vector2(BUTTON_W + GAP + pill_w, HEIGHT)


static func _text_width(label: Label, text: String) -> float:
	var font: Font = label.get_theme_font("font")
	return font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, label.get_theme_font_size("font_size")).x


func _on_pill_input(event: InputEvent) -> void:
	var click := event as InputEventMouseButton
	if click and click.pressed and click.button_index == MOUSE_BUTTON_LEFT:
		pill.accept_event()
		open()
