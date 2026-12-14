/** Seam 2 – data integrity of the Formula table. */
import { describe, expect, it } from "vitest";
import { formulaFor, phaseInfo } from "../domain/formulas";
import { MEALS, PHASES } from "../domain/url-state";
import { loadFormulas } from "./load";
import { phaseEntrySchema } from "./schema";

const formulas = loadFormulas();

describe("Formula table", () => {
  it.each(
    PHASES.flatMap((phase) => MEALS.map((meal) => [phase, meal] as const)),
  )("%s × %s resolves to a Formula", (phase, meal) => {
    const formula = formulaFor(formulas, phase, meal);
    expect(formula.P).toBeDefined();
  });

  it("Diet break uses the Maintenance Formulas", () => {
    for (const meal of MEALS)
      expect(formulaFor(formulas, "diet-break", meal)).toEqual(
        formulaFor(formulas, "maintenance", meal),
      );
  });

  it("matches the cheat sheet, including ranges and V/S flags", () => {
    expect(formulaFor(formulas, "cut", "breakfast")).toEqual({
      P: 2,
      C: [1, 2],
      F: [0, 1],
    });
    expect(formulaFor(formulas, "cut", "dinner")).toEqual({
      P: 2,
      C: 2,
      V: "expected",
      S: "expected",
    });
    expect(formulaFor(formulas, "cut", "snack")).toEqual({
      P: 1,
      V: "allowed",
    });
    expect(formulaFor(formulas, "maintenance", "dinner")).toEqual({
      P: 2,
      C: 3,
      F: 1,
      V: "expected",
      S: "expected",
    });
    expect(formulaFor(formulas, "maintenance", "snack")).toEqual({
      P: 1,
      C: 1,
    });
  });

  it("stores Flex and day totals as descriptive values for Print", () => {
    expect(phaseInfo(formulas, "cut")).toEqual({
      flex: "250 kcal",
      dayTotal: "7P + 5–6C + ~1F, ~175 g Protein",
    });
    expect(phaseInfo(formulas, "diet-break")).toEqual(
      phaseInfo(formulas, "maintenance"),
    );
  });
});

describe("Formula schema rejects malformed entries", () => {
  const meals = {
    breakfast: { P: 2 },
    lunch: { P: 2 },
    dinner: { P: 2 },
    snack: { P: 1 },
  };
  const valid = { meals, flex: "250 kcal", dayTotal: "7P" };

  it("accepts a Phase and an alias", () => {
    expect(phaseEntrySchema.safeParse(valid).success).toBe(true);
    expect(phaseEntrySchema.safeParse({ aliasOf: "maintenance" }).success).toBe(
      true,
    );
  });

  it.each([
    ["a missing Meal", { ...valid, meals: { ...meals, snack: undefined } }],
    ["a boolean V flag", { ...valid, meals: { ...meals, lunch: { V: true } } }],
    [
      "an inverted range",
      { ...valid, meals: { ...meals, lunch: { C: [2, 1] } } },
    ],
    ["an unknown alias target", { aliasOf: "bulk" }],
    ["missing Flex", { meals, dayTotal: "7P" }],
  ])("rejects %s", (_, entry) => {
    expect(phaseEntrySchema.safeParse(entry).success).toBe(false);
  });
});
