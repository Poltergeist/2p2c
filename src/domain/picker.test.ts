import { describe, expect, it } from "vitest";
import { loadFoods } from "../data/load";
import { pickerOptions } from "./picker";

const catalog = loadFoods();
const byId = (id: string) => {
  const food = catalog.find((f) => f.id === id);
  if (!food) throw new Error(`unknown food ${id}`);
  return food;
};
const ids = (options: { food: { id: string } }[]) =>
  options.map((o) => o.food.id);

describe("pickerOptions – Foods of a Block type ordered by Flavor", () => {
  it("nothing picked: every Food counting that Block type, in the stable default order", () => {
    expect(ids(pickerOptions(catalog, [], "C"))).toEqual([
      "high-protein-semolina-pudding",
      "frosta-high-protein",
      "bean-pot",
      "bean-pot-chickpeas",
      "rice",
      "rice-meal-prep",
      "microwave-rice",
      "pasta",
      "red-lentil-pasta",
      "potatoes",
      "oats",
      "wholegrain-bread",
      "pumpernickel",
      "crispbread",
      "beans",
      "baked-beans-no-added-sugar",
      "lentils",
      "chickpeas",
      "wrap",
      "banana",
      "apple",
      "pineapple",
      "mandarins",
      "berries",
      "milk",
      "skimmed-milk",
      "whole-milk",
    ]);
  });

  it("after a savory pick: savory, then neutral, then sweet, each in default order", () => {
    const options = pickerOptions(catalog, [byId("chicken-breast")], "C");

    expect(ids(options)).toEqual([
      "frosta-high-protein",
      "bean-pot",
      "bean-pot-chickpeas",
      "wholegrain-bread",
      "pumpernickel",
      "beans",
      "baked-beans-no-added-sugar",
      "lentils",
      "chickpeas",
      "rice",
      "rice-meal-prep",
      "microwave-rice",
      "pasta",
      "red-lentil-pasta",
      "potatoes",
      "crispbread",
      "wrap",
      "milk",
      "skimmed-milk",
      "whole-milk",
      "high-protein-semolina-pudding",
      "oats",
      "banana",
      "apple",
      "pineapple",
      "mandarins",
      "berries",
    ]);
  });

  it("after a sweet pick: sweet, then neutral, then savory", () => {
    const options = pickerOptions(catalog, [byId("oats")], "P");

    expect(ids(options).slice(0, 7)).toEqual([
      "skyr",
      "low-fat-quark",
      "high-protein-semolina-pudding",
      "whey-shake",
      "protein-pudding",
      "tofu",
      "chicken-breast",
    ]);
    expect(ids(options).at(-1)).toBe("bean-pot-chickpeas");
  });

  it("only neutral Foods picked: the stable default order", () => {
    const options = pickerOptions(catalog, [byId("rice"), byId("milk")], "C");

    expect(ids(options)).toEqual(ids(pickerOptions(catalog, [], "C")));
  });

  it("the Flavor most picked leads; a tie follows the latest savory or sweet pick", () => {
    const mostlySweet = [byId("skyr"), byId("berries"), byId("cheese")];
    const tieEndingSweet = [byId("cheese"), byId("rice"), byId("skyr")];
    const tieEndingSavory = [byId("skyr"), byId("cheese"), byId("rice")];

    expect(ids(pickerOptions(catalog, mostlySweet, "P"))[0]).toBe("skyr");
    expect(ids(pickerOptions(catalog, tieEndingSweet, "P"))[0]).toBe("skyr");
    expect(ids(pickerOptions(catalog, tieEndingSavory, "P"))[0]).toBe(
      "chicken-breast",
    );
  });

  it("never hides a Food: every candidate appears exactly once", () => {
    const options = pickerOptions(catalog, [byId("salmon")], "P");

    expect([...ids(options)].sort()).toEqual(
      ids(pickerOptions(catalog, [], "P")).sort(),
    );
  });

  it("the S list also offers F Foods tagged sauce, marked as filling F", () => {
    const options = pickerOptions(catalog, [], "S");
    const pesto = options.find((o) => o.food.id === "pesto");

    expect(pesto).toEqual({ food: byId("pesto"), fills: "F" });
    expect(options.find((o) => o.food.id === "mayo")).toEqual({
      food: byId("mayo"),
      fills: "S",
    });
    expect(ids(options)).not.toContain("cheese");
    expect(ids(pickerOptions(catalog, [], "F"))).toContain("pesto");
  });

  it("Foods for the S list are ordered by Flavor together with the sauce-tagged F Foods", () => {
    const options = ids(pickerOptions(catalog, [byId("skyr")], "S"));

    expect(options[0]).toBe("sweet-chili");
    expect(options.indexOf("lemon")).toBeLessThan(options.indexOf("pesto"));
  });

  it("without a Block type (global add): every Food, ordered by Flavor", () => {
    const all = pickerOptions(catalog, [byId("berries")], null);

    expect(all).toHaveLength(catalog.length);
    expect(ids(all).slice(0, 3)).toEqual([
      "skyr",
      "low-fat-quark",
      "high-protein-semolina-pudding",
    ]);
    expect(all[0]?.fills).toBeNull();
    expect(ids(pickerOptions(catalog, [], null))).toEqual(
      ids(catalog.map((food) => ({ food }))),
    );
  });
});
