import { defineCollection } from "astro:content";
import { file, glob } from "astro/loaders";
import {
  exampleMealSchema,
  foodSchema,
  noteSchema,
  phaseEntrySchema,
  recipeSchema,
} from "./data/schema";

const foods = defineCollection({
  loader: file("src/data/foods.yaml"),
  schema: foodSchema,
});

/** One entry per Phase (id = phase key): its Formulas per Meal, Flex and day total, or an alias. */
const formulas = defineCollection({
  loader: file("src/data/formulas.yaml"),
  schema: phaseEntrySchema,
});

const exampleMeals = defineCollection({
  loader: file("src/data/example-meals.yaml"),
  schema: exampleMealSchema,
});

const recipes = defineCollection({
  loader: file("src/data/recipes.yaml"),
  schema: recipeSchema,
});

/** Principles, practical notes and the Daylicious note for the Print page. */
const notes = defineCollection({
  loader: glob({ pattern: "*.md", base: "src/data/notes" }),
  schema: noteSchema,
});

export const collections = { foods, formulas, exampleMeals, recipes, notes };
