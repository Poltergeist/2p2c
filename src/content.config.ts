import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { foodSchema, phaseFormulasSchema } from "./data/schema";

const foods = defineCollection({
  loader: file("src/data/foods.yaml"),
  schema: foodSchema,
});

/** One entry per Phase (id = phase key), holding that Phase's Formulas per Meal. */
const formulas = defineCollection({
  loader: file("src/data/formulas.yaml"),
  schema: phaseFormulasSchema,
});

export const collections = { foods, formulas };
