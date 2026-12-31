/** Seam 1 – ingredient amounts of a Recipe. */
import { describe, expect, it } from "vitest";
import { formatAmount } from "./recipe";

describe("formatAmount", () => {
  it.each<
    [
      ingredient: Parameters<typeof formatAmount>[0],
      portions: number,
      text: string,
    ]
  >([
    [{ amount: 240, unit: "g" }, 1, "240 g"],
    [{ amount: 240, unit: "g" }, 4, "960 g"],
    [{ amount: 400, unit: "g" }, 4, "1.600 g"],
    [{ amount: 0.5, unit: "TL" }, 1, "½ TL"],
    [{ amount: 0.5, unit: "TL" }, 4, "2 TL"],
    [{ amount: 1, unit: "Dose" }, 1, "1 Dose"],
    [{ amount: 1, unit: "Dose" }, 4, "4 Dosen"],
    [{ amount: 1, unit: "Zehe" }, 4, "4 Zehen"],
    [{ amount: 0.5 }, 1, "½"],
  ])("%o for %i portions is %s", (ingredient, portions, text) => {
    expect(formatAmount(ingredient, portions)).toBe(text);
  });

  it("is empty for an ingredient without an amount", () => {
    expect(formatAmount({}, 4)).toBe("");
  });
});
