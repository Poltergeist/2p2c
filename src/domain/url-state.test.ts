import { describe, expect, it } from "vitest";
import { loadFoods } from "../data/load";
import { decode, encode } from "./url-state";

const catalog = loadFoods();

describe("encode / decode Meal URLs", () => {
  it("round-trips Phase, Meal and Foods in pick order", () => {
    const meal = {
      phase: "cut",
      meal: "lunch",
      foodIds: ["rice", "chicken-breast"],
    } as const;

    const query = encode(meal);

    expect(query).toBe("phase=cut&meal=lunch&f=rice,chicken-breast");
    expect(decode(new URLSearchParams(query), catalog)).toEqual({
      ...meal,
      phaseFromUrl: true,
      unknownIds: [],
    });
  });

  it("repeats an ID once per portion and keeps pick order on decode", () => {
    const query = encode({
      phase: "maintenance",
      meal: "dinner",
      foodIds: ["chicken-breast", "rice", "chicken-breast", "rice", "rice"],
    });

    expect(query).toBe(
      "phase=maintenance&meal=dinner&f=chicken-breast,rice,chicken-breast,rice,rice",
    );
    expect(decode(new URLSearchParams(query), catalog).foodIds).toEqual([
      "chicken-breast",
      "rice",
      "chicken-breast",
      "rice",
      "rice",
    ]);
  });

  it("omits f for an empty Meal and decodes it back to no Foods", () => {
    const query = encode({ phase: "diet-break", meal: "snack", foodIds: [] });

    expect(query).toBe("phase=diet-break&meal=snack");
    expect(decode(new URLSearchParams(query), catalog)).toEqual({
      phase: "diet-break",
      meal: "snack",
      foodIds: [],
      phaseFromUrl: true,
      unknownIds: [],
    });
  });

  it("resolves a former ID to the current Food", () => {
    const renamed = [
      { id: "chicken-breast", formerIds: ["chicken", "huhn"] },
      { id: "rice" },
    ];

    const decoded = decode(
      new URLSearchParams("phase=cut&meal=lunch&f=chicken,rice,huhn"),
      renamed,
    );

    expect(decoded.foodIds).toEqual([
      "chicken-breast",
      "rice",
      "chicken-breast",
    ]);
    expect(decoded.unknownIds).toEqual([]);
  });

  it("skips unknown IDs and reports each one", () => {
    const decoded = decode(
      new URLSearchParams(
        "phase=cut&meal=lunch&f=rice,unicorn-steak,tuna,gone",
      ),
      catalog,
    );

    expect(decoded.foodIds).toEqual(["rice", "tuna"]);
    expect(decoded.unknownIds).toEqual(["unicorn-steak", "gone"]);
  });

  it("falls back to Cut × Lunch when Phase and Meal are missing", () => {
    expect(decode(new URLSearchParams(""), catalog)).toEqual({
      phase: "cut",
      meal: "lunch",
      foodIds: [],
      phaseFromUrl: false,
      unknownIds: [],
    });
  });

  it("falls back to defaults for invalid Phase or Meal, keeping the valid parts", () => {
    const decoded = decode(
      new URLSearchParams("phase=bulk&meal=breakfast&f=tuna"),
      catalog,
    );
    expect(decoded).toMatchObject({
      phase: "cut",
      meal: "breakfast",
      foodIds: ["tuna"],
      phaseFromUrl: false,
    });

    expect(
      decode(new URLSearchParams("phase=maintenance&meal=flex"), catalog),
    ).toMatchObject({
      phase: "maintenance",
      meal: "lunch",
      phaseFromUrl: true,
    });
  });

  it("ignores empty entries in f", () => {
    const decoded = decode(new URLSearchParams("f=,rice,,tuna,"), catalog);

    expect(decoded.foodIds).toEqual(["rice", "tuna"]);
    expect(decoded.unknownIds).toEqual([]);
  });
});
