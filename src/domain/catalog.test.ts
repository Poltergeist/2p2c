import { describe, expect, it } from "vitest";
import { loadFoods } from "../data/load";
import {
  filterFoods,
  foodLabels,
  groupByBlockType,
  isSauceFat,
} from "./catalog";

const foods = loadFoods();
const byId = (id: string) => {
  const food = foods.find((f) => f.id === id);
  if (!food) throw new Error(`unknown food ${id}`);
  return food;
};

describe("groupByBlockType", () => {
  const groups = groupByBlockType(foods);
  const idsOf = (block: string) =>
    groups.find((g) => g.block === block)?.foods.map((f) => f.id) ?? [];

  it("returns the Block types in P, C, F, V, S order", () => {
    expect(groups.map((g) => g.block)).toEqual(["P", "C", "F", "V", "S"]);
  });

  it("puts every Food in exactly one group", () => {
    expect(groups.flatMap((g) => g.foods)).toHaveLength(foods.length);
  });

  it("groups a Food under its first Block type", () => {
    expect(idsOf("P")).toEqual(
      expect.arrayContaining(["salmon", "frosta-high-protein", "whole-eggs"]),
    );
    expect(idsOf("C")).toContain("whole-milk");
    expect(idsOf("F")).toContain("pesto");
    expect(idsOf("V")).toContain("broccoli");
    expect(idsOf("S")).toContain("mayo");
  });

  it("sorts within a group by German name", () => {
    expect(idsOf("C").slice(0, 3)).toEqual(["pineapple", "apple", "banana"]);
  });
});

describe("foodLabels", () => {
  it("labels Composites with their kind", () => {
    expect(foodLabels(byId("frosta-high-protein"))).toEqual([
      "Komposit · Produkt",
    ]);
    expect(foodLabels(byId("bean-pot"))).toEqual(["Komposit · Rezept"]);
  });

  it("labels Fatty proteins (P and F, not a Composite)", () => {
    expect(foodLabels(byId("salmon"))).toEqual(["Fettes Protein"]);
    expect(foodLabels(byId("whole-eggs"))).toEqual(["Fettes Protein"]);
  });

  it("labels sauces with their Sauce tier", () => {
    expect(foodLabels(byId("sriracha"))).toEqual(["Fast frei"]);
    expect(foodLabels(byId("teriyaki"))).toEqual(["Alltag (50–100 kcal)"]);
    expect(foodLabels(byId("mayo"))).toEqual(["Abmessen (100–250+ kcal)"]);
  });

  it("labels F Foods tagged sauce as usable for S", () => {
    expect(foodLabels(byId("pesto"))).toEqual(["auch als Soße"]);
  });

  it("gives plain Foods no labels", () => {
    expect(foodLabels(byId("chicken-breast"))).toEqual([]);
    expect(foodLabels(byId("whole-milk"))).toEqual([]);
  });
});

describe("isSauceFat", () => {
  it("is an F Food tagged sauce that does not count S", () => {
    expect(isSauceFat(byId("pesto"))).toBe(true);
  });

  it("excludes S Foods, untagged F Foods and sauce-tagged Foods without F", () => {
    expect(isSauceFat({ counts: { F: 1, S: 1 }, tags: ["sauce"] })).toBe(false);
    expect(isSauceFat(byId("avocado"))).toBe(false);
    expect(isSauceFat(byId("teriyaki"))).toBe(false);
  });
});

describe("filterFoods", () => {
  const ids = (filter: Parameters<typeof filterFoods>[1]) =>
    filterFoods(foods, filter).map((f) => f.id);

  it("combines Block type, Flavor and tag: quick savory proteins", () => {
    expect(
      ids({ blockTypes: ["P"], flavors: ["savory"], tags: ["quick"] }).sort(),
    ).toEqual(
      [
        "chicken-breast",
        "cooked-ham",
        "cottage-cheese",
        "edamame",
        "eggs-with-whites",
        "frosta-high-protein",
        "harzer-cheese",
        "herb-quark",
        "seitan",
        "tuna",
        "turkey-breast",
        "turkey-cold-cuts",
        "whole-eggs",
      ].sort(),
    );
  });

  it("returns every Food when no filter is active", () => {
    expect(filterFoods(foods, {})).toHaveLength(foods.length);
  });

  it("matches a Block type the Food counts for at all", () => {
    const fat = ids({ blockTypes: ["F"] });
    expect(fat).toEqual(
      expect.arrayContaining(["oil", "salmon", "whole-milk", "pesto"]),
    );
    expect(fat).not.toContain("chicken-breast");
  });

  it("matches any selected value within one filter", () => {
    const sweetOrNeutralCarbs = ids({
      blockTypes: ["C"],
      flavors: ["sweet", "neutral"],
    });
    expect(sweetOrNeutralCarbs).toEqual(
      expect.arrayContaining(["oats", "banana", "rice", "milk"]),
    );
    expect(sweetOrNeutralCarbs).not.toContain("wholegrain-bread");
  });

  it("filters by the derived salty tag", () => {
    const salty = ids({ tags: ["salty"] });
    expect(salty.sort()).toEqual(
      foods
        .filter((f) => f.salt >= 1)
        .map((f) => f.id)
        .sort(),
    );
    expect(salty).toContain("creamy-shepherds-cheese");
    expect(salty).not.toContain("feta");
  });

  it("combines search with the filters", () => {
    expect(ids({ blockTypes: ["P"], query: "pute" }).sort()).toEqual([
      "turkey-breast",
      "turkey-cold-cuts",
    ]);
    expect(ids({ tags: ["sauce"], query: "pute" })).toEqual([]);
  });
});

describe("filterFoods: Pantry", () => {
  const ids = (filter: Parameters<typeof filterFoods>[1]) =>
    filterFoods(foods, filter)
      .map((f) => f.id)
      .sort();

  it("keeps only Foods with a storage", () => {
    const stored = filterFoods(foods, { pantry: true });
    expect(stored).toHaveLength(29);
    expect(stored.every((f) => f.storage)).toBe(true);
  });

  it("combines with the other filters", () => {
    expect(ids({ pantry: true, blockTypes: ["V"] })).toEqual([
      "broccoli",
      "spinach",
      "wok-vegetables",
    ]);
    // Pasta has the alias "Reisnudeln".
    expect(ids({ pantry: true, query: "reis" })).toEqual([
      "microwave-rice",
      "pasta",
      "rice",
    ]);
  });

  it("shows every Food when off", () => {
    expect(filterFoods(foods, { pantry: false })).toHaveLength(foods.length);
  });
});
