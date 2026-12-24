import { binomial, NUMBERS, PICK } from "./rules";
import type { Game } from "./types";

export type GameCheck = {
  hits: number[];
  /** Apostas premiadas dentro do jogo: um jogo de 8 com 5 acertos leva 3 quinas e 15 quadras. */
  sena: number;
  quina: number;
  quadra: number;
};

/** Quantas apostas de 6 dentro do jogo têm exatamente 6, 5 e 4 acertos (é assim que a Caixa paga). */
export function checkGame(game: Game, drawn: number[]): GameCheck {
  const hits = game.numbers.filter((n) => drawn.includes(n));
  const misses = game.numbers.length - hits.length;
  const bets = (k: number) => binomial(hits.length, k) * binomial(misses, PICK - k);
  return { hits, sena: bets(6), quina: bets(5), quadra: bets(4) };
}

/** Valida as 6 dezenas digitadas. `null` enquanto falta alguma. */
export function parseDrawn(cells: string[]): { numbers: number[] } | { error: string } | null {
  const filled = cells.filter((c) => c.length === 2).map(Number);
  if (filled.some((n) => n < 1 || n > NUMBERS)) return { error: "A Mega vai de 01 a 60. Confira os números." };
  if (new Set(filled).size !== filled.length) return { error: "Tem número repetido. Confira o sorteio." };
  return filled.length === PICK ? { numbers: filled } : null;
}

/** "04 10 23", "4-10-23" ou "041023" → ["04","10","23"] */
export function splitDigits(text: string): string[] {
  const parts = text.match(/\d+/g) ?? [];
  if (parts.length === 1) return parts[0].match(/\d{1,2}/g) ?? [];
  return parts.map((p) => p.padStart(2, "0"));
}
