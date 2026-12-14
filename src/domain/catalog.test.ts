import { describe, expect, it } from "vitest";
import { loadFoods } from "../data/load";
import { foodLabels, groupByBlockType } from "./catalog";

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
    expect(idsOf("C").slice(0, 3)).toEqual(["banana", "berries", "beans"]);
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
    expect(foodLabels(byId("sriracha"))).toEqual(["fast frei"]);
    expect(foodLabels(byId("teriyaki"))).toEqual(["Alltag (50–100 kcal)"]);
    expect(foodLabels(byId("mayo"))).toEqual(["abmessen (100–250+ kcal)"]);
  });

  it("labels F Foods tagged sauce as usable for S", () => {
    expect(foodLabels(byId("pesto"))).toEqual(["auch als Soße"]);
  });

  it("gives plain Foods no labels", () => {
    expect(foodLabels(byId("chicken-breast"))).toEqual([]);
    expect(foodLabels(byId("whole-milk"))).toEqual([]);
  });
});
