package mesadeduelo.bridge;

/**
 * Teto dos números de jogo que o servidor manda para a mesa (poder, resistência, vida, marcadores, mana): o Forge
 * continua com o valor real e calcula tudo com ele; só o que a mesa recebe para no limite, que ela mostra como "999M+".
 */
final class ShownNumber {
    private ShownNumber() { }

    /** Maior número que a mesa recebe; um valor igual a ele quer dizer "isso ou mais". */
    static final int MAX = 999_999_999;

    static int cap(int n) { return Math.max(-MAX, Math.min(MAX, n)); }
}
