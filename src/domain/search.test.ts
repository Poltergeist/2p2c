import { describe, expect, it } from "vitest";
import { loadFoods } from "../data/load";
import { searchFoods } from "./search";

const foods = loadFoods();
const ids = (query: string) => searchFoods(foods, query).map((f) => f.id);

describe("searchFoods", () => {
  it("finds a Food by an alias", () => {
    expect(ids("Pute")).toContain("turkey-breast");
  });
});

describe("searchFoods normalisation", () => {
  it("ignores case", () => {
    expect(ids("pute")).toContain("turkey-breast");
    expect(ids("PUTENBRUST")).toContain("turkey-breast");
  });

  it("ignores umlauts and ß, spelled plain or transliterated", () => {
    expect(ids("hahnchen")).toContain("chicken-breast");
    expect(ids("haehnchen")).toContain("chicken-breast");
    expect(ids("huttenkase")).toContain("cottage-cheese");
    expect(ids("eiweiss")).toContain("whey-shake");
  });

  it("trims the query and returns every Food for a blank query", () => {
    expect(ids("  pute ")).toContain("turkey-breast");
    expect(searchFoods(foods, "   ")).toHaveLength(foods.length);
  });

  it("returns nothing when no name or alias matches", () => {
    expect(ids("unicorn")).toEqual([]);
  });
});
