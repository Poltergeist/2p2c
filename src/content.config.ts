import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import {
  exampleMealSchema,
  foodSchema,
  phaseEntrySchema,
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

export const collections = { foods, formulas, exampleMeals };
