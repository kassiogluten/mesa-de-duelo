# Números grandes abreviados para caber nos selos da mesa ("196k", "1,5k", "999M+"); o número inteiro fica no inspetor e nas dicas.
class_name CompactNumber
extends RefCounted

## O servidor manda no máximo este valor, que quer dizer "ou mais".
const CAP := 999_999_999
const UNITS := [[1_000_000_000, "B"], [1_000_000, "M"], [1_000, "k"]]


## Até 999 o número como está; depois k, M e B, com uma casa (truncada, com vírgula, sem ",0") abaixo de 10 e só a parte
## inteira (truncada) de 10 em diante: 1500 → "1,5k", 196608 → "196k", 1_000_000 → "1M"; 999.999.999 ou mais → "999M+".
@warning_ignore("integer_division")
static func compact(n: int) -> String:
	var minus: String = "-" if n < 0 else ""
	var a: int = absi(n)
	if a >= CAP:
		return minus + "999M+"
	if a < 1000:
		return str(n)
	for entry: Array in UNITS:
		var unit: int = entry[0]
		if a < unit:
			continue
		var whole: int = a / unit
		if whole >= 10:
			return "%s%d%s" % [minus, whole, entry[1]]
		var tenth: int = (a / (unit / 10)) % 10
		return "%s%d%s%s" % [minus, whole, ("," + str(tenth)) if tenth > 0 else "", entry[1]]
	return str(n)


## Com sinal sempre à mostra, para as variações ("+2", "−3", "+196k"); `minus` é o traço do negativo.
static func signed(n: int, minus: String = "−") -> String:
	return ("+" if n >= 0 else minus) + compact(absi(n))
