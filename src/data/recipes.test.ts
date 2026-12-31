/** Seam 2 – data integrity of the Recipes. */
import { describe, expect, it } from "vitest";
import { loadExampleMeals, loadFoods, loadRecipes } from "./load";
import { recipeSchema } from "./schema";

const recipes = loadRecipes();
const examples = loadExampleMeals();
const foods = loadFoods();
const variants = recipes.flatMap((recipe) =>
  recipe.variants.map((variant) => ({ recipe, ...variant })),
);

const exampleOf = (id: string) => {
  const example = examples.find((e) => e.id === id);
  if (!example) throw new Error(`No Example meal "${id}"`);
  return example;
};

const valid = {
  id: "test",
  title: "Test",
  minutes: 10,
  steps: ["Kochen."],
  variants: [
    {
      example: "chicken-rice-wok",
      ingredients: [{ food: "rice", amount: 80, unit: "g" }],
    },
  ],
};
const withIngredient = (ingredient: object) => ({
  ...valid,
  variants: [{ example: "chicken-rice-wok", ingredients: [ingredient] }],
});

describe("Recipe schema rejects malformed entries", () => {
  it("accepts a well-formed Recipe", () => {
    expect(recipeSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["no steps", { ...valid, steps: [] }],
    ["no variants", { ...valid, variants: [] }],
    ["unknown key", { ...valid, kcal: 500 }],
    [
      "several variants without labels",
      { ...valid, variants: [valid.variants[0], valid.variants[0]] },
    ],
    ["a Food without an amount", withIngredient({ food: "rice" })],
    ["neither Food nor name", withIngredient({ amount: 1, unit: "EL" })],
    [
      "both Food and name",
      withIngredient({ food: "rice", name: "Reis", amount: 80, unit: "g" }),
    ],
    [
      "an amount without a unit",
      withIngredient({ name: "Limette", amount: 1 }),
    ],
    ["a unit without an amount", withIngredient({ name: "Chili", unit: "TL" })],
  ])("rejects %s", (_, recipe) => {
    expect(recipeSchema.safeParse(recipe).success).toBe(false);
  });
});

describe("Recipes", () => {
  it("are beans and rice with four variants, then one per Example meal", () => {
    expect(
      recipes.map((r) => [r.id, r.variants.map((v) => v.example)]),
    ).toEqual([
      [
        "beans-and-rice",
        [
          "bean-rice-indian",
          "bean-rice-mexican",
          "bean-rice-asian",
          "bean-rice-hawaiian",
        ],
      ],
      ["bean-chili", ["bean-chili"]],
      ["chicken-rice-wok", ["chicken-rice-wok"]],
      ["seitan-wok", ["seitan-wok"]],
      ["thai-curry", ["thai-curry"]],
      ["lentil-pasta-tuna", ["lentil-pasta-tuna"]],
      ["pork-tenderloin-potatoes", ["pork-tenderloin-potatoes"]],
      ["protein-overnight-oats", ["protein-overnight-oats"]],
    ]);
  });

  it.each(variants.map((v) => [v.example, v] as const))(
    "%s: the counted ingredients are exactly the Foods of the Example meal",
    (id, variant) => {
      const counted = variant.ingredients.flatMap((i) => i.food ?? []);
      expect(counted.toSorted()).toEqual(
        [...new Set(exampleOf(id).foods)].toSorted(),
      );
    },
  );

  it.each(variants.map((v) => [v.example, v] as const))(
    "%s: every counted amount matches the Food portions, so kcal and Counts hold",
    (id, variant) => {
      for (const { food: foodId, amount, unit } of variant.ingredients) {
        if (!foodId) continue;
        const food = foods.find((f) => f.id === foodId);
        const portion = /^(½|\d+) (g|ml|EL|Stück|Dose)(?!\p{L})/u.exec(
          food?.portion ?? "",
        );
        const size = portion?.[1] === "½" ? 0.5 : Number(portion?.[1]);
        const times = exampleOf(id).foods.filter((f) => f === foodId).length;
        expect([foodId, amount, unit]).toEqual([
          foodId,
          size * times,
          portion?.[2],
        ]);
      }
    },
  );

  it("fry without fat unless oil is a counted Food (Bratfett zählt)", () => {
    for (const { recipe, example, ingredients } of variants) {
      const text = recipe.steps.join(" ");
      if (!/anbraten|braten/.test(text)) continue;
      const hasOil = ingredients.some((i) => i.food === "oil");
      expect([example, /ohne Öl/.test(text)]).toEqual([example, !hasOil]);
    }
  });

  it("beans and rice credits its source", () => {
    expect(recipes[0]?.source).toMatch(/No Meat Athlete/);
  });
});
