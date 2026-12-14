import { describe, expect, it } from "vitest";
import { loadFoods, loadFormulas } from "../data/load";
import { evaluate, type Formula, type MealFood } from "./meal";

const catalog = loadFoods();
const cutLunch: Formula = (() => {
  const formula = loadFormulas().cut?.lunch;
  if (!formula) throw new Error("Formula Cut × Lunch missing from repo data");
  return formula;
})();

/** Picks real Foods from the repo data by id, one entry per portion. */
const pick = (...ids: string[]): MealFood[] =>
  ids.map((id) => {
    const food = catalog.find((f) => f.id === id);
    if (!food) throw new Error(`unknown food ${id}`);
    return food;
  });

describe("evaluate – Cut × Lunch (2P + 2C + V + S)", () => {
  it("an empty Meal has zero totals and is missing 2P and 2C", () => {
    const result = evaluate(cutLunch, []);

    expect(result.totals).toEqual({ kcal: 0, protein: 0 });
    expect(result.status.fits).toBe(false);
    expect(result.status.deviations).toEqual([
      { kind: "missing", block: "P", amount: 2 },
      { kind: "missing", block: "C", amount: 2 },
    ]);
  });

  it("2 × chicken breast + 2 × rice fits, with real kcal and protein totals", () => {
    const result = evaluate(
      cutLunch,
      pick("chicken-breast", "chicken-breast", "rice", "rice"),
    );

    // 2 × (130 kcal, 26 g) + 2 × (140 kcal, 3 g)
    expect(result.totals).toEqual({ kcal: 540, protein: 58 });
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

    expect(tunaMeal.totals).toEqual({ kcal: 520, protein: 58 });
    expect(minceMeal.totals).toEqual({ kcal: 600, protein: 58 });
  });

  it("lists every deviation at once: P over and C missing", () => {
    const result = evaluate(
      cutLunch,
      pick("chicken-breast", "turkey-breast", "tuna", "pasta"),
    );

    expect(result.sums).toMatchObject({ P: 3, C: 1 });
    expect(result.status.fits).toBe(false);
    expect(result.status.deviations).toEqual([
      { kind: "over", block: "P", amount: 1 },
      { kind: "missing", block: "C", amount: 1 },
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
      V: true,
      S: true,
    });
  });
});
