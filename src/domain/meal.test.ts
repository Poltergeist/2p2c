import { describe, expect, it } from "vitest";
import { loadFoods, loadFormulas } from "../data/load";
import { formulaFor } from "./formulas";
import { evaluate, saltLevel, type MealFood } from "./meal";
import type { Meal, Phase } from "./url-state";

const catalog = loadFoods();
const table = loadFormulas();
const formula = (phase: Phase, meal: Meal) => formulaFor(table, phase, meal);
const cutLunch = formula("cut", "lunch");

/** Picks real Foods from the repo data by id, one entry per portion. */
const pick = (...ids: string[]): MealFood[] =>
  ids.map((id) => {
    const food = catalog.find((f) => f.id === id);
    if (!food) throw new Error(`unknown food ${id}`);
    return food;
  });

describe("evaluate – Cut × Lunch (2P + 2C + V + S)", () => {
  it("an empty Meal has zero totals and is missing 2P, 2C and V", () => {
    const result = evaluate(cutLunch, []);

    expect(result.totals).toEqual({ kcal: 0, protein: 0, salt: 0 });
    expect(result.status.fits).toBe(false);
    expect(result.status.deviations).toEqual([
      { kind: "missing", block: "P", amount: 2 },
      { kind: "missing", block: "C", amount: 2 },
      { kind: "missing", block: "V" },
    ]);
  });

  it("2 × chicken breast + 2 × rice + broccoli fits, with real kcal and protein totals", () => {
    const result = evaluate(
      cutLunch,
      pick("chicken-breast", "chicken-breast", "rice", "rice", "broccoli"),
    );

    // 2 × (130 kcal, 26 g) + 2 × (140 kcal, 3 g) + broccoli (70 kcal, 6 g)
    expect(result.totals).toMatchObject({ kcal: 610, protein: 64 });
    expect(result.status).toEqual({ fits: true, deviations: [] });
  });

  it("totals use each Food's real values, not Block averages", () => {
    const tunaMeal = evaluate(
      cutLunch,
      pick("tuna", "tuna", "potatoes", "potatoes"),
    );
    const minceMeal = evaluate(
      cutLunch,
      pick("lean-beef-mince", "lean-beef-mince", "potatoes", "potatoes"),
    );

    expect(tunaMeal.totals).toMatchObject({ kcal: 520, protein: 58 });
    expect(minceMeal.totals).toMatchObject({ kcal: 600, protein: 58 });
  });

  it("lists every deviation at once: P over, C missing, V missing", () => {
    const result = evaluate(
      cutLunch,
      pick("chicken-breast", "turkey-breast", "tuna", "pasta"),
    );

    expect(result.sums).toMatchObject({ P: 3, C: 1 });
    expect(result.status.fits).toBe(false);
    expect(result.status.deviations).toEqual([
      { kind: "over", block: "P", amount: 1 },
      { kind: "missing", block: "C", amount: 1 },
      { kind: "missing", block: "V" },
    ]);
  });

  it("a Fatty protein's F is extra when the Formula has no F Slot", () => {
    const result = evaluate(
      cutLunch,
      pick("salmon", "chicken-breast", "rice", "rice", "broccoli"),
    );

    expect(result.status.deviations).toEqual([
      { kind: "extra", block: "F", amount: 1 },
    ]);
  });

  it("a Composite fills several Block types at once, with fractional over", () => {
    const result = evaluate(cutLunch, pick("frosta-high-protein", "broccoli"));

    expect(result.status.deviations).toEqual([
      { kind: "over", block: "P", amount: 0.5 },
      { kind: "extra", block: "F", amount: 1 },
    ]);
  });

  it("renders Slots from the sums: filled, empty and over", () => {
    const result = evaluate(
      cutLunch,
      pick("chicken-breast", "rice", "rice", "rice"),
    );

    expect(result.slots).toEqual({
      counted: [
        { block: "P", slots: ["filled", "required-empty"] },
        { block: "C", slots: ["filled", "filled", "over"] },
      ],
      V: { flag: "expected", present: false },
      S: { flag: "expected", kcal: 0 },
    });
  });

  it("renders a fractional Block as a partial Slot", () => {
    const result = evaluate(
      cutLunch,
      pick("chicken-breast", "rice-meal-prep", "milk"),
    );

    expect(result.slots.counted).toEqual([
      { block: "P", slots: ["filled", "required-empty"] },
      { block: "C", slots: ["filled", "filled"] },
    ]);

    const half = evaluate(cutLunch, pick("rice-meal-prep"));
    expect(half.slots.counted[1]).toEqual({
      block: "C",
      slots: ["filled", "partial"],
    });
  });
});

describe("evaluate – salt", () => {
  /** A 2P + 2C + V Meal whose Foods have the given salt. */
  const mealWithSalt = (...salts: number[]) =>
    pick("chicken-breast", "chicken-breast", "rice", "rice", "broccoli").map(
      (food, i) => ({ ...food, salt: salts[i] ?? 0 }),
    );
  const levelOf = (...salts: number[]) =>
    saltLevel(evaluate(cutLunch, mealWithSalt(...salts)).totals.salt);

  it("sums the salt of every Food to one decimal, without float drift", () => {
    // 0.1 + 0.5 + 0.7 + 0.2 is 1.4999999999999998 in floats.
    expect(
      evaluate(cutLunch, mealWithSalt(0.1, 0.5, 0.7, 0.2)).totals.salt,
    ).toBe(1.5);
  });

  it("levels: under 1.5 g none, 1.5–2.5 g salty, over 2.5 g very salty", () => {
    expect(levelOf()).toBeNull();
    expect(levelOf(0.1, 0.1, 1.2)).toBeNull();
    expect(levelOf(0.1, 0.5, 0.7, 0.2)).toBe("salty");
    // Drifts to 2.5000000000000004 in floats.
    expect(levelOf(0.1, 1.1, 1.1, 0.2)).toBe("salty");
    expect(levelOf(0.1, 1.1, 1.1, 0.3)).toBe("very-salty");
  });

  it("never changes sums, Status or Slots", () => {
    const { totals: low, ...unsalted } = evaluate(cutLunch, mealWithSalt());
    const { totals: high, ...salted } = evaluate(
      cutLunch,
      mealWithSalt(4, 4, 4),
    );

    expect([low.salt, high.salt]).toEqual([0, 12]);
    expect(salted.status).toEqual({ fits: true, deviations: [] });
    expect(salted).toEqual(unsalted);
  });
});

describe("evaluate – S cap (sauce kcal ≤ 100)", () => {
  const base = ["chicken-breast", "chicken-breast", "rice", "rice", "broccoli"];

  it("a sauce up to 100 kcal fits", () => {
    const result = evaluate(
      cutLunch,
      pick(...base, "sriracha", "sriracha", "sriracha", "sriracha", "sriracha"),
    );

    expect(result.status.fits).toBe(true);
    expect(result.slots.S).toEqual({ flag: "expected", kcal: 100 });
  });

  it("a single heavy sauce is S over", () => {
    const result = evaluate(cutLunch, pick(...base, "cream-sauce"));

    expect(result.status.deviations).toEqual([
      { kind: "over", block: "S", kcal: 150 },
    ]);
  });

  it("sauces add up: teriyaki + skyr dip is S over", () => {
    const result = evaluate(cutLunch, pick(...base, "teriyaki", "skyr-dip"));

    expect(result.status.deviations).toEqual([
      { kind: "over", block: "S", kcal: 115 },
    ]);
  });

  it("pesto counts as F, not as sauce kcal", () => {
    const result = evaluate(cutLunch, pick(...base, "pesto"));

    expect(result.status.deviations).toEqual([
      { kind: "extra", block: "F", amount: 1 },
    ]);
    expect(result.slots.S).toEqual({ flag: "expected", kcal: 0 });
  });
});

describe("evaluate – Cut × Breakfast (2P + 1–2C + 0–1F)", () => {
  const cutBreakfast = formula("cut", "breakfast");

  it("fits anywhere inside the ranges", () => {
    for (const ids of [
      ["skyr", "low-fat-quark", "oats"],
      ["skyr", "low-fat-quark", "oats", "oats", "nuts"],
    ])
      expect(evaluate(cutBreakfast, pick(...ids)).status.fits).toBe(true);
  });

  it("reports missing below and over above a range", () => {
    expect(
      evaluate(cutBreakfast, pick("skyr", "skyr")).status.deviations,
    ).toEqual([{ kind: "missing", block: "C", amount: 1 }]);
    expect(
      evaluate(
        cutBreakfast,
        pick("skyr", "skyr", "oats", "oats", "oats", "whole-eggs"),
      ).status.deviations,
    ).toEqual([
      { kind: "over", block: "P", amount: 1 },
      { kind: "over", block: "C", amount: 1 },
      { kind: "over", block: "F", amount: 0.5 },
    ]);
  });

  it("renders required and optional Slots distinctly", () => {
    expect(evaluate(cutBreakfast, pick("skyr")).slots.counted).toEqual([
      { block: "P", slots: ["filled", "required-empty"] },
      { block: "C", slots: ["required-empty", "optional-empty"] },
      { block: "F", slots: ["optional-empty"] },
    ]);
  });

  it("vegetables without a V in the Formula are extra", () => {
    const result = evaluate(
      cutBreakfast,
      pick(
        "cottage-cheese",
        "turkey-cold-cuts",
        "wholegrain-bread",
        "wholegrain-bread",
        "cucumber",
        "tomato",
      ),
    );

    expect(result.status.deviations).toEqual([
      { kind: "extra", block: "V", amount: 2 },
    ]);
    expect(result.slots.V).toBeNull();
  });
});

describe("evaluate – Snack", () => {
  it("Cut Snack allows V but does not expect it", () => {
    const cutSnack = formula("cut", "snack");

    expect(evaluate(cutSnack, pick("whey-shake")).status.fits).toBe(true);
    expect(evaluate(cutSnack, pick("whey-shake", "carrots")).status.fits).toBe(
      true,
    );
    expect(evaluate(cutSnack, []).slots.V).toEqual({
      flag: "allowed",
      present: false,
    });
  });

  it("Maintenance Snack (1P + 1C) has no V", () => {
    const result = evaluate(
      formula("maintenance", "snack"),
      pick("whey-shake", "carrots"),
    );

    expect(result.status.deviations).toEqual([
      { kind: "missing", block: "C", amount: 1 },
      { kind: "extra", block: "V", amount: 1 },
    ]);
  });
});

describe("evaluate – switching Phase keeps the Foods and swaps the Formula", () => {
  it("the same Lunch fits Cut and is 1C short in Maintenance and Diet break", () => {
    const foods = pick(
      "chicken-breast",
      "chicken-breast",
      "rice",
      "rice",
      "broccoli",
    );

    expect(evaluate(formula("cut", "lunch"), foods).status.fits).toBe(true);
    for (const phase of ["maintenance", "diet-break"] as const)
      expect(
        evaluate(formula(phase, "lunch"), foods).status.deviations,
      ).toEqual([{ kind: "missing", block: "C", amount: 1 }]);
  });
});
