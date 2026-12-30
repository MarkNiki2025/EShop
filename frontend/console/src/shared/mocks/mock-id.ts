const VARIANT_DIGITS = "89ab";

let seed = 20_261_230;

export function createMockId(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (symbol) =>
    symbol === "x"
      ? Math.floor(nextRandom() * 16).toString(16)
      : VARIANT_DIGITS.charAt(Math.floor(nextRandom() * 4)),
  );
}

function nextRandom(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
}
