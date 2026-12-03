# Painel de avisos na mesa no PC: pergunta ao servidor (GET /api/avisos) o estado, as publicações e os horários, de 2 em 2 minutos.
class_name AnnouncementsFeed
extends Node

## Chegou uma resposta nova (a faixa e a vitrine se refazem).
signal updated

const PATH := "/api/avisos"
const EVERY_S := 120.0
const TIMEOUT_S := 8.0
## Preferência com os ids das publicações já vistas (as mais novas no fim, até MAX_READ).
const READ_KEY := "avisos_lidos"
const MAX_READ := 100
const LEVELS := ["tranquilo", "movimentado", "cheio"]
const KINDS := {"aviso": "Aviso", "comunicado": "Comunicado", "noticia": "Notícia", "informacao": "Informação"}

## {status: {level, since} ou {}, posts: [{id, kind, title, text, startsAt, pinned}]}; vazio antes da primeira resposta.
var board: Dictionary = {}
## false: não pergunta ao servidor (os testes e os prints).
var auto_refresh: bool = true
var busy: bool = false
var _timer: Timer


func _ready() -> void:
	if not auto_refresh:
		return
	_timer = Timer.new()
	_timer.wait_time = EVERY_S
	_timer.timeout.connect(refresh)
	add_child(_timer)
	_timer.start()
	refresh()


## Pergunta ao servidor; sem resposta, fica o que havia.
func refresh() -> void:
	if busy:
		return
	busy = true
	var http := HTTPRequest.new()
	http.timeout = TIMEOUT_S
	add_child(http)
	if http.request(GameConfig.http_url(PATH)) != OK:
		http.queue_free()
		busy = false
		return
	var result: Array = await http.request_completed
	http.queue_free()
	busy = false
	if int(result[0]) != HTTPRequest.RESULT_SUCCESS or int(result[1]) != 200:
		return
	set_board(parse(JSON.parse_string((result[3] as PackedByteArray).get_string_from_utf8())))


func set_board(fresh: Dictionary) -> void:
	board = fresh
	updated.emit()


## Confere a resposta campo a campo: o que vier torto fica de fora.
static func parse(body: Variant) -> Dictionary:
	var o: Dictionary = body if body is Dictionary else {}
	var status: Dictionary = {}
	var s: Variant = o.get("status")
	if s is Dictionary and LEVELS.has(Txt.of((s as Dictionary).get("level"))):
		status = {"level": Txt.of(s["level"]), "since": float((s as Dictionary).get("since", 0))}
	var posts: Array = []
	var list: Variant = o.get("posts")
	for p: Variant in (list if list is Array else []):
		if not p is Dictionary:
			continue
		var post: Dictionary = p
		if Txt.of(post.get("id")) == "" or not KINDS.has(Txt.of(post.get("kind"))) or Txt.of(post.get("title")) == "":
			continue
		posts.append({"id": Txt.of(post["id"]), "kind": Txt.of(post["kind"]), "title": Txt.of(post["title"]), "text": Txt.of(post.get("text")),
			"startsAt": float(post.get("startsAt", 0)), "pinned": post.get("pinned") == true})
	return {"status": status, "posts": posts}


func level() -> String:
	return Txt.of((board.get("status", {}) as Dictionary).get("level"))


func posts() -> Array:
	return board.get("posts", [])


## A publicação fixada que entra na vitrine da tela inicial (a primeira: o servidor manda as fixadas no topo), ou {}.
func pinned() -> Dictionary:
	for post: Dictionary in posts():
		if post.get("pinned") == true:
			return post
	return {}


## Quantas publicações em vigor o jogador ainda não viu.
func unread_count() -> int:
	var read: Array = read_ids()
	return posts().filter(func(p: Dictionary) -> bool: return not read.has(p["id"])).size()


## Abriu a página de avisos: as publicações de agora ficam vistas.
func mark_read() -> void:
	var read: Array = read_ids()
	var changed: bool = false
	for post: Dictionary in posts():
		if not read.has(post["id"]):
			read.append(post["id"])
			changed = true
	if changed:
		Prefs.save(READ_KEY, read.slice(maxi(0, read.size() - MAX_READ)))
		updated.emit()


static func read_ids() -> Array:
	var ids: Variant = Prefs.load_all().get(READ_KEY, [])
	return (ids as Array).filter(func(id: Variant) -> bool: return id is String) if ids is Array else []


## A página com o painel inteiro, no navegador (a mesma do site, /avisos).
static func page_url() -> String:
	return GameConfig.site_url("/avisos?mesa=pc")
