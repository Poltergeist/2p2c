/** Seam 2 – data integrity of the Food catalog. */
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { loadFoods } from "./load";
import { foodSchema } from "./schema";

const rawFoods = parse(
  readFileSync(new URL("./foods.yaml", import.meta.url), "utf8"),
) as { id: string }[];
const foods = loadFoods();
const byId = (id: string) => {
  const food = foods.find((f) => f.id === id);
  if (!food) throw new Error(`unknown food ${id}`);
  return food;
};

const valid = {
  id: "test-food",
  name: "Test",
  portion: "100 g",
  kcal: 100,
  protein: 10,
  salt: 0.5,
  saltSource: "estimate",
  counts: { P: 1 },
  flavor: "savory",
};

describe("Food schema rejects malformed entries", () => {
  it("accepts a well-formed Food", () => {
    expect(foodSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["missing kcal", { ...valid, kcal: undefined }],
    ["unknown tag", { ...valid, tags: ["spicy"] }],
    ["unknown key", { ...valid, colour: "red" }],
    ["empty counts", { ...valid, counts: {} }],
    ["unknown Block type", { ...valid, counts: { X: 1 } }],
    ["unknown Sauce tier", { ...valid, sauceTier: "heavy" }],
    ["unknown kind", { ...valid, kind: "bundle" }],
    ["missing salt", { ...valid, salt: undefined }],
    ["negative salt", { ...valid, salt: -0.1 }],
    ["salt with two decimals", { ...valid, salt: 0.25 }],
    ["salt without its source", { ...valid, saltSource: undefined }],
    ["unknown salt source", { ...valid, saltSource: "guess" }],
    ["hand-written salty tag", { ...valid, tags: ["salty"] }],
  ])("rejects %s", (_, food) => {
    expect(foodSchema.safeParse(food).success).toBe(false);
  });
});

describe("Food salt", () => {
  const tagsWithSalt = (salt: number) =>
    foodSchema.parse({ ...valid, tags: ["quick"], salt }).tags;

  it.each([0, 0.3, 0.7, 1.1, 2.6])("accepts %s g", (salt) => {
    expect(foodSchema.safeParse({ ...valid, salt }).success).toBe(true);
  });

  it("derives the salty tag from 1 g per portion", () => {
    expect(tagsWithSalt(0.9)).toEqual(["quick"]);
    expect(tagsWithSalt(1)).toEqual(["quick", "salty"]);
  });

  it("comes from a label or product page only for these Foods; the rest are estimates", () => {
    const fromLabel = foods.filter((f) => f.saltSource === "label");
    expect(Object.fromEntries(fromLabel.map((f) => [f.id, f.salt]))).toEqual({
      "creamy-shepherds-cheese": 1,
      "baked-beans-no-added-sugar": 0.8,
      "protein-pudding": 0.2,
      "high-protein-semolina-pudding": 0.4,
    });
  });
});

describe("Food storage", () => {
  it.each(["shelf", "freezer"])("accepts %s", (storage) => {
    expect(foodSchema.safeParse({ ...valid, storage }).success).toBe(true);
  });

  it("rejects any other value", () => {
    expect(foodSchema.safeParse({ ...valid, storage: "fridge" }).success).toBe(
      false,
    );
  });

  it("marks exactly the Pantry Foods", () => {
    const pantry = foods.filter((f) => f.storage);
    expect(Object.fromEntries(pantry.map((f) => [f.id, f.storage]))).toEqual({
      tuna: "shelf",
      "whey-shake": "shelf",
      salmon: "freezer",
      "chicken-breast": "freezer",
      beans: "shelf",
      lentils: "shelf",
      chickpeas: "shelf",
      rice: "shelf",
      pasta: "shelf",
      oats: "shelf",
      berries: "freezer",
      oil: "shelf",
      nuts: "shelf",
      "wok-vegetables": "freezer",
      broccoli: "freezer",
      spinach: "freezer",
      passata: "shelf",
      "soy-sauce": "shelf",
      mustard: "shelf",
      sriracha: "shelf",
      herbs: "freezer",
      "white-fish": "freezer",
      edamame: "freezer",
      "red-lentil-pasta": "shelf",
      "baked-beans-no-added-sugar": "shelf",
      "microwave-rice": "shelf",
      crispbread: "shelf",
      tahini: "shelf",
      "light-coconut-milk": "shelf",
    });
  });
});

describe("Food catalog", () => {
  it("has unique IDs", () => {
    const ids = rawFoods.map((f) => f.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("has unique names", () => {
    const names = foods.map((f) => f.name);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });

  it("keeps the permanent seed IDs", () => {
    for (const id of [
      "chicken-breast",
      "turkey-breast",
      "lean-beef-mince",
      "tuna",
      "rice",
      "pasta",
      "potatoes",
    ])
      expect(() => byId(id)).not.toThrow();
  });

  it("gives every Food non-empty counts", () => {
    for (const food of foods)
      expect(Object.keys(food.counts).length, food.id).toBeGreaterThan(0);
  });

  it("has at least 15 g protein per P", () => {
    // 1P is ~25 g; far less means portion and Counts describe different amounts.
    const tooLow = foods
      .filter((f) => f.counts.P && f.protein / f.counts.P < 15)
      .map((f) => f.id);
    expect(tooLow).toEqual([]);
  });

  it("puts a Sauce tier on every S Food and on no other Food", () => {
    for (const food of foods)
      expect(food.sauceTier !== undefined, food.id).toBe(
        food.counts.S !== undefined,
      );
  });

  it("has pesto once, as an F Food tagged sauce", () => {
    const pesto = foods.filter((f) => /pesto/i.test(f.name));
    expect(pesto).toHaveLength(1);
    expect(pesto[0]?.counts).toEqual({ F: 1 });
    expect(pesto[0]?.tags).toContain("sauce");
  });

  it("models fractional counts from the cheat sheet", () => {
    expect(byId("milk").counts).toEqual({ C: 0.5 });
    expect(byId("whole-milk").counts).toEqual({ C: 0.5, F: 0.5 });
    expect(byId("rice-meal-prep").counts).toEqual({ C: 1.5 });
    expect(byId("whole-eggs").counts).toEqual({ P: 1, F: 1.5 });
  });

  it("counts the Fatty proteins of principle 2 as 1P + 1F", () => {
    for (const id of ["salmon", "chicken-thighs-skin", "beef-mince-20"])
      expect(byId(id).counts, id).toEqual({ P: 1, F: 1 });
  });

  it("marks the cheat-sheet Composites with a kind", () => {
    expect(byId("frosta-high-protein")).toMatchObject({
      kind: "product",
      counts: { P: 2.5, C: 2, F: 1 },
    });
    expect(byId("frosta-schlemmerfilet")).toMatchObject({
      kind: "product",
      counts: { P: 1.5, F: 1 },
    });
    expect(byId("bean-pot")).toMatchObject({
      kind: "recipe",
      counts: { P: 2, C: 2 },
    });
    expect(byId("bean-pot-chickpeas")).toMatchObject({
      kind: "recipe",
      counts: { P: 2, C: 2, F: 1 },
    });
    expect(foods.some((f) => /daylicious/i.test(f.name))).toBe(false);
  });

  it("describes both bean pots as one full 600 g portion", () => {
    expect(byId("bean-pot")).toMatchObject({ kcal: 660, protein: 44 });
    expect(byId("bean-pot").portion).toContain("600 g gekochte Bohnen");
    expect(byId("bean-pot-chickpeas")).toMatchObject({
      kcal: 840,
      protein: 48,
    });
    expect(byId("bean-pot-chickpeas").portion).toContain(
      "600 g gekochte Kichererbsen",
    );
  });

  it("has a Food for every Block type", () => {
    for (const block of ["P", "C", "F", "V", "S"] as const)
      expect(
        foods.some((f) => f.counts[block]),
        block,
      ).toBe(true);
  });
});
