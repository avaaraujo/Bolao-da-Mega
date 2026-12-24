import { describe, expect, it } from "vitest";
import { checkGame, parseDrawn, splitDigits } from "./sorteio";

const game = (numbers: number[]) => ({ index: 0, size: numbers.length, cost: 0, numbers });
const drawn = [4, 10, 23, 33, 42, 60];

describe("checkGame", () => {
  it("jogo simples: um prêmio só", () => {
    expect(checkGame(game([4, 10, 23, 33, 42, 60]), drawn)).toMatchObject({ sena: 1, quina: 0, quadra: 0 });
    expect(checkGame(game([1, 10, 23, 33, 42, 60]), drawn)).toMatchObject({ sena: 0, quina: 1, quadra: 0 });
    expect(checkGame(game([1, 2, 23, 33, 42, 60]), drawn)).toMatchObject({ sena: 0, quina: 0, quadra: 1 });
  });
  it("3 acertos não premiam", () => {
    expect(checkGame(game([1, 2, 3, 33, 42, 60]), drawn)).toEqual({ hits: [33, 42, 60], sena: 0, quina: 0, quadra: 0 });
  });
  it("jogo maior multiplica os prêmios, como na tabela da Caixa", () => {
    expect(checkGame(game([1, 2, 3, 10, 23, 33, 42, 60]), drawn)).toMatchObject({ sena: 0, quina: 3, quadra: 15 });
    expect(checkGame(game([1, 2, 4, 10, 23, 33, 42, 60]), drawn)).toMatchObject({ sena: 1, quina: 12, quadra: 15 });
    expect(checkGame(game([1, 2, 3, 5, 6, 7, 8, 9, 4, 10, 23, 33]), drawn)).toMatchObject({ sena: 0, quina: 0, quadra: 28 });
  });
});

describe("parseDrawn", () => {
  it("espera as 6 dezenas e recusa repetida ou fora de 1 a 60", () => {
    expect(parseDrawn(["04", "10", "23", "33", "42", "6"])).toBeNull();
    expect(parseDrawn(["04", "10", "23", "33", "42", "60"])).toEqual({ numbers: drawn });
    expect(parseDrawn(["04", "04", "", "", "", ""])).toHaveProperty("error");
    expect(parseDrawn(["61", "", "", "", "", ""])).toHaveProperty("error");
    expect(parseDrawn(["00", "", "", "", "", ""])).toHaveProperty("error");
  });
});

describe("splitDigits", () => {
  it("aceita o resultado colado em vários formatos", () => {
    expect(splitDigits("4 - 10 - 23")).toEqual(["04", "10", "23"]);
    expect(splitDigits("041023")).toEqual(["04", "10", "23"]);
  });
});
