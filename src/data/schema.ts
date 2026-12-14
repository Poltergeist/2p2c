import { z } from "astro/zod";

export const blockTypeSchema = z.enum(["P", "C", "F", "V", "S"]);

export const tagSchema = z.enum([
  "family",
  "quick",
  "meal-prep",
  "sauce",
  "high-fiber",
  "salty",
]);

export const flavorSchema = z.enum(["sweet", "savory", "neutral"]);

/** How carefully a sauce must be measured: almost free, everyday (50–100 kcal), measure (100–250+ kcal). */
export const sauceTierSchema = z.enum(["free", "everyday", "measure"]);

/** Marks a Food as a Composite: a ready-made product or a recipe. */
export const compositeKindSchema = z.enum(["product", "recipe"]);

export const countsSchema = z
  .partialRecord(blockTypeSchema, z.number().positive())
  .refine((counts) => Object.keys(counts).length > 0, {
    message: "counts needs at least one Block type",
  });

const foodIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be English kebab-case");

export const foodSchema = z.strictObject({
  id: foodIdSchema,
  name: z.string().min(1),
  /** Alternative names for search, e.g. "Pute". */
  aliases: z.array(z.string().min(1)).optional(),
  portion: z.string().min(1),
  kcal: z.number().nonnegative(),
  protein: z.number().nonnegative(),
  counts: countsSchema,
  flavor: flavorSchema,
  tags: z.array(tagSchema).default([]),
  kind: compositeKindSchema.optional(),
  /** Only on S Foods (checked in the data-integrity suite). */
  sauceTier: sauceTierSchema.optional(),
  /** Previous IDs of a renamed Food; old Meal URLs resolve to this Food. */
  formerIds: z.array(foodIdSchema).optional(),
});

/** Exact number of Blocks or an inclusive [min, max] range. */
const amountSchema = z.union([
  z.number().nonnegative(),
  z
    .tuple([z.number().nonnegative(), z.number().nonnegative()])
    .refine(([min, max]) => min <= max, {
      message: "range min must be <= max",
    }),
]);

export const formulaSchema = z.strictObject({
  P: amountSchema.optional(),
  C: amountSchema.optional(),
  F: amountSchema.optional(),
  V: z.boolean().optional(),
  S: z.boolean().optional(),
});

export const mealSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);

/** One Phase: its Formulas keyed by Meal. */
export const phaseFormulasSchema = z.partialRecord(mealSchema, formulaSchema);

export type FoodData = z.infer<typeof foodSchema>;
export type FormulaData = z.infer<typeof formulaSchema>;
