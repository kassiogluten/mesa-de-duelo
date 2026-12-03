# Números grandes abreviados na mesa no PC: a função (k, M, 999M+), o selo de P/R da Okaun com 196608/196608, os marcadores,
# a vida e o veneno do assento, e o número inteiro que continua no inspetor e nas dicas.
extends "res://tests/test_case.gd"


func test_compact_examples() -> void:
	var cases: Array = [[0, "0"], [-2, "-2"], [999, "999"], [1000, "1k"], [1500, "1,5k"], [1999, "1,9k"], [9999, "9,9k"],
		[10_000, "10k"], [12_345, "12k"], [196_608, "196k"], [999_999, "999k"], [1_000_000, "1M"], [1_900_000, "1,9M"],
		[123_456_789, "123M"], [999_999_998, "999M"], [999_999_999, "999M+"], [5_000_000_000, "999M+"], [-1500, "-1,5k"],
		[-196_608, "-196k"], [-999_999_999, "-999M+"]]
	for c: Array in cases:
		check_eq(CompactNumber.compact(int(c[0])), c[1], "compact(%d)" % int(c[0]))
	check_eq(CompactNumber.signed(3), "+3", "variação positiva")
	check_eq(CompactNumber.signed(-98_304), "−98k", "variação negativa com o traço de menos")


func _okaun() -> Dictionary:
	return {"id": 1, "name": "Okaun, Eye of Chaos", "controller": 0, "owner": 0, "creature": true, "power": 196_608, "toughness": 196_608,
		"basePower": 3, "baseToughness": 3, "counters": {"P1P1": 98_304}}


func test_okaun_pt_seal_is_short() -> void:
	var okaun: Dictionary = _okaun()
	var ctx: Dictionary = BadgeSpec.context({"you": 0, "players": [{"id": 0, "battlefield": [okaun]}], "stack": [], "combat": []})
	var spec: Dictionary = BadgeSpec.for_card(okaun, ctx)
	check_eq((spec["counters"] as Array)[0]["text"], "98k", "o marcador +1/+1 abreviado")
	var badges := CardBadges.new()
	Engine.get_main_loop().root.add_child(badges)
	badges.show_spec(spec, CardNode.SIZE, false)
	var texts: PackedStringArray = []
	for label: Node in badges.find_children("*", "Label3D", true, false):
		texts.append((label as Label3D).text)
	check_eq(texts.count("196k"), 2, "poder e resistência abreviados no selo")
	check(not texts.has("196608"), "o número inteiro não vai no selo")
	badges.queue_free()
	var details: Dictionary = CardDetails.build(okaun, {"you": 0, "state": {"players": [{"id": 0, "battlefield": [okaun]}]}})
	check_eq(details["power"], "196608", "no inspetor, o poder inteiro")
	check_eq(details["toughness"], "196608", "e a resistência inteira")


func test_seat_life_poison_and_forecast_are_short() -> void:
	var player: Dictionary = {"id": 0, "life": 1_234_567, "counters": {"POISON": 3, "ENERGY": 25_000}}
	var badges: Array = SeatInfo.badges(player, {"players": [player]})
	var energy: Dictionary = badges.filter(func(b: Dictionary) -> bool: return b["key"] == "ENERGY")[0]
	check_eq(energy["text"], "25k", "a energia abreviada no selo")
	check(Txt.of(energy["hint"]).contains("25000"), "e inteira na dica")
	var forecast: Dictionary = SeatInfo.forecast_badge({"life": 1_234_567, "lifeAfter": 1_200_000})
	check_eq(forecast["text"], "→ 1,2M", "a vida prevista abreviada")
	check_eq(SeatInfo.commander_damage({"commanderDamage": [{"damage": 40_000}]})["text"], "Dano 40k/21", "o dano de comandante")
	check_eq((SeatInfo.pool_pips({"id": 0, "pool": {"G": 2500}}, {"you": 0})[0] as Dictionary)["label"], "×2,5k", "a reserva de mana")
