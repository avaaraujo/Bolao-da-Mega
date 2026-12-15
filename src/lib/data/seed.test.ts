import { describe, expect, it } from "vitest";
import { approvedTotals, planGames, quotasLeft, rankNumbers } from "../rules";
import { seedSnapshot } from "./seed";

describe("seedSnapshot", () => {
  it("tem 90 cotas aprovadas", () => {
    const { edition, participants } = seedSnapshot();
    const totals = approvedTotals(participants, edition.quotaPrice);
    expect(totals.quotas).toBe(90);
    expect(totals.total).toBe(5400);
    expect(quotasLeft(participants)).toBe(4);
    expect(planGames(totals.total, edition.betPrice)).toEqual({ sizes: [11, 10, 10, 7, 7, 6, 6, 6, 6], leftover: 0 });
  });

  it("é determinístico e tem números válidos", () => {
    const a = seedSnapshot();
    const b = seedSnapshot();
    expect(a.participants.map((p) => p.numbers)).toEqual(b.participants.map((p) => p.numbers));
    for (const p of a.participants) {
      expect(new Set(p.numbers).size).toBe(p.numbers.length);
      expect(p.numbers.every((n) => n >= 1 && n <= 60)).toBe(true);
    }
    expect(rankNumbers(a.participants).length).toBeGreaterThan(30);
  });
});
