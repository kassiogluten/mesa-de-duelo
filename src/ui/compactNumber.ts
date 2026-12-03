// Números de jogo abreviados para caber nos selos da mesa (1,5k, 196k, 1,9M); o servidor para em 999.999.999, que vira "999M+".

/** Maior número que o servidor manda para a mesa; igual a ele quer dizer "isso ou mais". */
export const NUMBER_CAP = 999_999_999;

const UNITS: [number, string][] = [[1e9, 'B'], [1e6, 'M'], [1e3, 'k']];

/** 999 → "999", 1500 → "1,5k", 196608 → "196k", 1900000 → "1,9M". Trunca, para nunca mostrar mais do que há. */
export function compactNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const sign = n < 0 ? '-' : '', a = Math.abs(Math.trunc(n));
  if (a >= NUMBER_CAP) return `${sign}999M+`;
  if (a < 1000) return `${sign}${a}`;
  const [unit, suffix] = UNITS.find(([u]) => a >= u)!;
  const v = a / unit;
  const shown = v < 10 ? Math.trunc(v * 10) / 10 : Math.trunc(v);
  return `${sign}${String(shown).replace('.', ',')}${suffix}`;
}

/** O número inteiro, com ponto de milhar ("196.608"; no teto, "999.999.999 ou mais"), para o balão de um número abreviado. */
export const fullNumber = (n: number) => `${n.toLocaleString('pt-BR')}${Math.abs(n) >= NUMBER_CAP ? ' ou mais' : ''}`;

/** Se o número foi abreviado na mesa. */
export const isCompacted = (n: number) => Math.abs(n) >= 1000;
