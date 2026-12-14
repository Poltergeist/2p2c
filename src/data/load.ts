/**
 * Node-side loader for the repo data, validated with the same schemas as the
 * Astro content collections. Used by tests; pages use `astro:content`.
 */
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "astro/zod";
import { exampleMealSchema, foodSchema, phaseFormulasSchema } from "./schema";

const read = (file: string): unknown =>
  parse(readFileSync(new URL(file, import.meta.url), "utf8"));

export const loadFoods = () => z.array(foodSchema).parse(read("./foods.yaml"));

export const loadFormulas = () =>
  z.record(z.string(), phaseFormulasSchema).parse(read("./formulas.yaml"));

export const loadExampleMeals = () =>
  z.array(exampleMealSchema).parse(read("./example-meals.yaml"));
