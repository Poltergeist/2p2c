/** Seam 2 – data integrity of the Example meals. */
import { describe, expect, it } from "vitest";
import { loadExampleMeals, loadFoods } from "./load";
import { exampleMealSchema } from "./schema";

const examples = loadExampleMeals();
const foodIds = new Set(loadFoods().map((f) => f.id));

const valid = {
  id: "test-meal",
  title: "Test",
  meal: "lunch",
  phase: "cut",
  foods: ["chicken-breast"],
};

describe("Example meal schema rejects malformed entries", () => {
  it("accepts a well-formed Example meal", () => {
    expect(exampleMealSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["unknown Meal", { ...valid, meal: "flex" }],
    ["unknown Phase", { ...valid, phase: "bulk" }],
    ["no Foods", { ...valid, foods: [] }],
    ["non-kebab Food ID", { ...valid, foods: ["Chicken Breast"] }],
    ["unknown key", { ...valid, kcal: 500 }],
  ])("rejects %s", (_, example) => {
    expect(exampleMealSchema.safeParse(example).success).toBe(false);
  });
});

describe("Example meals", () => {
  it("are the five examples from the cheat sheet, in sheet order", () => {
    expect(examples.map((e) => [e.id, e.meal])).toEqual([
      ["sweet-breakfast", "breakfast"],
      ["savory-breakfast", "breakfast"],
      ["chicken-rice-wok", "lunch"],
      ["family-dinner", "dinner"],
      ["veggie-snack", "snack"],
    ]);
  });

  it("have unique IDs", () => {
    const ids = examples.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("reference only existing Foods", () => {
    const missing = examples.flatMap((e) =>
      e.foods.filter((id) => !foodIds.has(id)).map((id) => `${e.id}: ${id}`),
    );
    expect(missing).toEqual([]);
  });

  it("repeat a Food per portion, e.g. 240 g chicken = 2 × chicken breast", () => {
    const lunch = examples.find((e) => e.id === "chicken-rice-wok");
    expect(lunch?.foods).toEqual([
      "chicken-breast",
      "chicken-breast",
      "rice",
      "rice",
      "wok-vegetables",
      "teriyaki",
    ]);
  });
});
