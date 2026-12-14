import { describe, expect, it } from "vitest";
import { formatBlocks, formatCounts } from "./format";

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
