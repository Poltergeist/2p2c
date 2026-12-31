/** Seam 2 – data integrity of the Example meals. */
import { describe, expect, it } from "vitest";
import { formulaFor } from "../domain/formulas";
import { evaluate, saltLevel } from "../domain/meal";
import { loadExampleMeals, loadFoods, loadFormulas } from "./load";
import { exampleMealSchema } from "./schema";

const examples = loadExampleMeals();
const foods = loadFoods();
const foodIds = new Set(foods.map((f) => f.id));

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
  it("are the five examples from the cheat sheet, in sheet order, then later additions", () => {
    expect(examples.map((e) => [e.id, e.meal])).toEqual([
      ["sweet-breakfast", "breakfast"],
      ["savory-breakfast", "breakfast"],
      ["chicken-rice-wok", "lunch"],
      ["family-dinner", "dinner"],
      ["veggie-snack", "snack"],
      ["protein-overnight-oats", "breakfast"],
      ["english-breakfast", "breakfast"],
      ["abendbrot-breakfast", "breakfast"],
      ["protein-porridge", "breakfast"],
      ["seitan-wok", "lunch"],
      ["lentil-pasta-tuna", "lunch"],
      ["office-bowl", "lunch"],
      ["thai-curry", "dinner"],
      ["pork-tenderloin-potatoes", "dinner"],
      ["bean-chili", "dinner"],
      ["harzer-crispbread", "snack"],
      ["edamame-snack", "snack"],
      ["protein-pudding-snack", "snack"],
      ["bean-rice-indian", "dinner"],
      ["bean-rice-mexican", "lunch"],
      ["bean-rice-asian", "lunch"],
      ["bean-rice-hawaiian", "dinner"],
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

  const evaluateExample = (id: string) => {
    const example = examples.find((e) => e.id === id);
    if (!example) throw new Error(`No Example meal "${id}"`);
    const picked = example.foods.flatMap((foodId) =>
      foods.filter((f) => f.id === foodId),
    );
    return evaluate(
      formulaFor(loadFormulas(), example.phase, example.meal),
      picked,
    );
  };

  it("Protein-Overnight-Oats fits Cut × Breakfast with 2P + 2C", () => {
    const oats = examples.find((e) => e.id === "protein-overnight-oats");
    const result = evaluateExample("protein-overnight-oats");

    expect(oats).toMatchObject({ meal: "breakfast", phase: "cut" });
    expect(result.status).toEqual({ fits: true, deviations: [] });
    expect(result.sums).toEqual({ P: 2, C: 2, F: 0, V: 0, S: 0 });
    expect(result.totals).toMatchObject({ kcal: 565, protein: 62 });
  });

  it.each([
    ["protein-porridge", { P: 2, C: 1.5, F: 0, V: 0, S: 0 }],
    ["lentil-pasta-tuna", { P: 2, C: 2, F: 0, V: 1, S: 1 }],
    ["office-bowl", { P: 2, C: 2, F: 0, V: 2, S: 1 }],
    ["pork-tenderloin-potatoes", { P: 2, C: 2, F: 0, V: 1, S: 2 }],
    ["bean-chili", { P: 2, C: 2, F: 0, V: 1, S: 1 }],
    ["protein-pudding-snack", { P: 1, C: 0, F: 0, V: 0, S: 0 }],
    ["bean-rice-indian", { P: 2, C: 2, F: 0, V: 1, S: 1 }],
    ["bean-rice-mexican", { P: 2, C: 2, F: 0, V: 1, S: 1 }],
  ])("%s fits its Formula at Cut", (id, sums) => {
    const result = evaluateExample(id);
    expect(result.status).toEqual({ fits: true, deviations: [] });
    expect(result.sums).toEqual(sums);
  });

  it.each([
    [
      "english-breakfast",
      [
        { kind: "over", block: "F", amount: 0.5 },
        { kind: "extra", block: "V", amount: 2 },
      ],
    ],
    [
      "abendbrot-breakfast",
      [
        { kind: "extra", block: "V", amount: 1 },
        { kind: "extra", block: "S", amount: 1 },
      ],
    ],
    ["seitan-wok", [{ kind: "extra", block: "F", amount: 1 }]],
    ["thai-curry", [{ kind: "extra", block: "F", amount: 1 }]],
    ["harzer-crispbread", [{ kind: "extra", block: "C", amount: 1 }]],
    ["edamame-snack", [{ kind: "extra", block: "F", amount: 1 }]],
    ["bean-rice-asian", [{ kind: "over", block: "C", amount: 0.5 }]],
    ["bean-rice-hawaiian", [{ kind: "over", block: "C", amount: 0.5 }]],
  ])("%s shows its known deviations at Cut", (id, deviations) => {
    expect(evaluateExample(id).status.deviations).toEqual(deviations);
  });

  it.each([
    "english-breakfast",
    "abendbrot-breakfast",
    "seitan-wok",
    "office-bowl",
    "bean-chili",
    "harzer-crispbread",
  ])("%s has a note about salt", (id) => {
    expect(examples.find((e) => e.id === id)?.note).toMatch(/salz/i);
  });

  it.each([
    ["english-breakfast", /^Sehr salzig/, "very-salty"],
    ["abendbrot-breakfast", /^Sehr salzig/, "very-salty"],
    ["bean-chili", /^Salzig/, "salty"],
    ["harzer-crispbread", /^Sehr salzig/, "very-salty"],
    ["bean-rice-asian", /^Sehr salzig/, "very-salty"],
    ["bean-rice-hawaiian", /^Sehr salzig/, "very-salty"],
  ])("the note of %s names its Salt level", (id, note, level) => {
    expect(examples.find((e) => e.id === id)?.note).toMatch(note);
    expect(saltLevel(evaluateExample(id).totals.salt)).toBe(level);
  });

  it("the Seitan stir-fry note says to count the oil", () => {
    expect(examples.find((e) => e.id === "seitan-wok")?.note).toMatch(/Öl/);
  });

  it.each([
    ["bean-rice-indian", /Curry, Zimt, Ingwer/, /Koriander/],
    ["bean-rice-mexican", /Kreuzkümmel, Chili/, /Limette/],
    ["bean-rice-asian", /Ingwer, Fünf-Gewürze/, /Mandarinen/],
    ["bean-rice-hawaiian", /Rauchpaprika/, /Ananas/],
  ])(
    "the recipe of %s has spices, method, finish and source",
    (id, spices, finish) => {
      const recipe = examples.find((e) => e.id === id)?.recipe;
      expect(recipe).toMatch(spices);
      expect(recipe).toMatch(/anbraten.*köcheln/);
      expect(recipe).toMatch(finish);
      expect(recipe).toMatch(/No Meat Athlete/);
    },
  );
});
