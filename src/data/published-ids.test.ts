/**
 * Seam 2 — shared Meal URLs must keep working. Every Food ID ever published
 * (src/data/published-ids.json) must still be a current ID or a former ID of
 * some Food. When renaming a Food, move its old ID into `formerIds`; when
 * adding Foods, append their IDs to published-ids.json.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "astro/zod";
import { loadFoods } from "./load";
import { foodSchema } from "./schema";

const foods = loadFoods();
const published = z
  .array(z.string())
  .parse(
    JSON.parse(
      readFileSync(new URL("./published-ids.json", import.meta.url), "utf8"),
    ),
  );

const currentIds = new Set(foods.map((f) => f.id));
const formerIds = foods.flatMap((f) => f.formerIds ?? []);

describe("published Food IDs", () => {
  it("every published ID is a current ID or a former ID of some Food", () => {
    const resolvable = new Set([...currentIds, ...formerIds]);
    const lost = published.filter((id) => !resolvable.has(id));

    expect(lost, "published IDs that no Food answers to").toEqual([]);
  });

  it("former IDs never shadow a current ID and point to exactly one Food", () => {
    expect(formerIds.filter((id) => currentIds.has(id))).toEqual([]);
    expect(formerIds.filter((id, i) => formerIds.indexOf(id) !== i)).toEqual(
      [],
    );
  });

  it("every current Food ID is published", () => {
    expect([...currentIds].filter((id) => !published.includes(id))).toEqual([]);
  });

  it("the Food schema accepts formerIds as kebab-case IDs", () => {
    const food = {
      id: "chicken-breast",
      name: "Hähnchenbrust",
      portion: "120 g roh",
      kcal: 130,
      protein: 26,
      salt: 0.2,
      saltSource: "estimate",
      counts: { P: 1 },
      flavor: "savory",
    };
    expect(
      foodSchema.safeParse({ ...food, formerIds: ["chicken"] }).success,
    ).toBe(true);
    expect(
      foodSchema.safeParse({ ...food, formerIds: ["Chicken Breast"] }).success,
    ).toBe(false);
  });
});
