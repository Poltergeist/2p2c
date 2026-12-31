/**
 * Node-side loader for the repo data, validated with the same schemas as the
 * Astro content collections. Used by tests; pages use `astro:content`.
 */
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
import { z } from "astro/zod";
import {
  exampleMealSchema,
  foodSchema,
  noteSchema,
  phaseEntrySchema,
  recipeSchema,
} from "./schema";

const read = (file: string): unknown =>
  parse(readFileSync(new URL(file, import.meta.url), "utf8"));

export const loadFoods = () => z.array(foodSchema).parse(read("./foods.yaml"));

export const loadFormulas = () =>
  z.record(z.string(), phaseEntrySchema).parse(read("./formulas.yaml"));

export const loadExampleMeals = () =>
  z.array(exampleMealSchema).parse(read("./example-meals.yaml"));

export const loadRecipes = () =>
  z.array(recipeSchema).parse(read("./recipes.yaml"));

const notesDir = new URL("./notes/", import.meta.url);

/** Notes as `{ id, data, body }`, like the glob loader: frontmatter validated, body as Markdown. */
export const loadNotes = () =>
  readdirSync(notesDir)
    .filter((file) => file.endsWith(".md"))
    .map((file) => {
      const text = readFileSync(new URL(file, notesDir), "utf8");
      const [, frontmatter = "", body = ""] =
        /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text) ?? [];
      return {
        id: file.replace(/\.md$/, ""),
        data: noteSchema.parse(parse(frontmatter)),
        body,
      };
    });
