import { describe, expect, it } from "vitest";
import {
  formatBlocks,
  formatCounts,
  formatFormula,
  formatNumber,
  formatStatus,
} from "./format";
import { formulaFor } from "./formulas";
import { loadFormulas } from "../data/load";
import { evaluate } from "./meal";

describe("formatNumber – German notation, at most one decimal", () => {
  it.each([
    [260, "260"],
    [1234, "1.234"],
    [22.75, "22,8"],
    [0, "0"],
  ])("%s → %s", (n, expected) => {
    expect(formatNumber(n)).toBe(expected);
  });
});

describe("formatBlocks – Block amounts as fractions", () => {
  it.each([
    [1, "1"],
    [2, "2"],
    [0.5, "½"],
    [0.25, "¼"],
    [0.75, "¾"],
    [1.5, "1½"],
    [2.5, "2½"],
  ])("%s → %s", (amount, expected) => {
    expect(formatBlocks(amount)).toBe(expected);
  });

  it("falls back to a German decimal for amounts that are not quarters", () => {
    expect(formatBlocks(0.3)).toBe("0,3");
  });
});

describe("formatCounts – Counts in P, C, F, V, S order", () => {
  it("joins Block types with +", () => {
    expect(formatCounts({ F: 1, P: 1 })).toBe("1P + 1F");
  });

  it("uses fractions", () => {
    expect(formatCounts({ C: 0.5, F: 0.5 })).toBe("½C + ½F");
    expect(formatCounts({ P: 2.5, C: 2, F: 1 })).toBe("2½P + 2C + 1F");
  });
});

describe("formatStatus – German Status line", () => {
  it("says Passt when the Meal fits", () => {
    expect(formatStatus({ fits: true, deviations: [] })).toBe("Passt");
  });

  it("lists every deviation, with fractions", () => {
    expect(
      formatStatus({
        fits: false,
        deviations: [
          { kind: "over", block: "P", amount: 0.5 },
          { kind: "missing", block: "C", amount: 1 },
          { kind: "missing", block: "F", amount: 2 },
          { kind: "extra", block: "F", amount: 1.5 },
          { kind: "missing", block: "V" },
          { kind: "over", block: "S", kcal: 150 },
        ],
      }),
    ).toBe(
      "½ P zu viel · 1 C fehlt · 2 F fehlen · +1½ F extra · V fehlt · S über 100 kcal (150 kcal)",
    );
  });

  it("formats a real evaluation", () => {
    const { status } = evaluate({ P: 2, C: 2, V: "expected", S: "allowed" }, [
      {
        id: "frosta",
        kcal: 600,
        protein: 50,
        salt: 4,
        counts: { P: 2.5, C: 2, F: 1 },
      },
    ]);
    expect(formatStatus(status)).toBe("½ P zu viel · +1 F extra · V fehlt");
  });
});

describe("formatFormula – Formulas written as on the cheat sheet", () => {
  const table = loadFormulas();
  it.each([
    ["cut", "breakfast", "2P + 1–2C (+ 0–1F)"],
    ["cut", "lunch", "2P + 2C + V + S"],
    ["cut", "snack", "1P (+ V)"],
    ["maintenance", "dinner", "2P + 3C + 1F + V + S"],
    ["maintenance", "snack", "1P + 1C"],
  ] as const)("%s × %s → %s", (phase, meal, expected) => {
    expect(formatFormula(formulaFor(table, phase, meal))).toBe(expected);
  });
});
