# Janela no centro da tela inicial quando a partida foi fechada por inatividade, quando a pessoa saiu dela por votação
# ou quando quem criou a sala a tirou
# (o idle-closed do servidor; o mesmo texto da mesa do navegador, src/ui/idleClosedDialog.ts).
class_name IdleClosedDialog
extends MenuModal

const WIDTH := 520.0
## Título, texto e se dá para jogar de novo direto, por motivo (os prazos são os padrões do servidor).
const TEXTS := {
	"ia-sem-jogada": {
		"title": "A partida ficou parada",
		"text": "Ficou 15 minutos sem jogada, e a vaga foi liberada para outra pessoa. Seus decks e preferências continuam aqui.",
		"again": true,
	},
	"tela-final": {
		"title": "A partida foi fechada",
		"text": "A tela do resultado ficou 10 minutos parada, e a vaga foi liberada para outra pessoa.",
		"again": true,
	},
	"sala-parada": {
		"title": "A sala foi fechada",
		"text": "A sala ficou 10 minutos sem começar enquanto o servidor estava cheio, e a vaga foi liberada para quem estava na fila.",
		"again": false,
	},
	"removido-sala": {
		"title": "Você saiu da sala",
		"text": "Quem criou a mesa tirou você da sala. Com o código ou o convite, dá para entrar de novo.",
		"again": false,
	},
	"removido": {
		"title": "Você saiu da partida",
		"text": "Você saiu da partida por votação: a mesa esperou demais pela sua vez.",
		"again": false,
	},
}

## O botão principal (Jogar de novo, Voltar ao início ou Entendi): o Enter aperta ele.
var _primary: Button


## `play_again`: começa outra partida contra o computador com a escolha da tela inicial; vazio, sem "Jogar de novo".
func _init(reason: String, play_again: Callable = Callable()) -> void:
	super("", WIDTH)
	name = "IdleClosed"
	var texts: Dictionary = TEXTS.get(reason, TEXTS["ia-sem-jogada"])
	body.add_child(ModalStyle.eyebrow("Sala de espera" if reason == "removido-sala" else "Partida encerrada"))
	body.add_child(ModalStyle.title(Txt.of(texts["title"]), 28))
	body.add_child(ModalStyle.wrap(17, ModalStyle.INK, Txt.of(texts["text"]), WIDTH))
	if bool(texts["again"]) and play_again.is_valid():
		var home := ModalStyle.button("Voltar ao início", ModalStyle.Kind.SECONDARY, 180, 46)
		home.name = "Home"
		home.pressed.connect(close)
		_primary = ModalStyle.button("Jogar de novo", ModalStyle.Kind.PRIMARY, 180, 46)
		_primary.name = "Again"
		_primary.pressed.connect(func() -> void:
			if _closing:
				return
			close()
			play_again.call())
		buttons([home, _primary])
	else:
		_primary = ModalStyle.button("Voltar ao início" if bool(texts["again"]) else "Entendi", ModalStyle.Kind.PRIMARY, 180, 46)
		_primary.name = "Home"
		_primary.pressed.connect(close)
		buttons([_primary])


## O texto de um botão da janela (para os testes): "Home" ou "Again"; vazio se não há.
func button_text(button_name: String) -> String:
	var button: Button = find_child(button_name, true, false) as Button
	return button.text if button else ""


# O Enter aperta o botão principal (sem isso, a tela inicial atrás começaria uma partida); o Esc fecha, como nas outras.
func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and (event as InputEventKey).pressed and not (event as InputEventKey).echo and (event as InputEventKey).keycode in [KEY_ENTER, KEY_KP_ENTER]:
		_primary.pressed.emit()
		get_viewport().set_input_as_handled()
		return
	super(event)
