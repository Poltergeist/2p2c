import { z } from "astro/zod";
import {
  COMPOSITE_KINDS,
  FLAVORS,
  SAUCE_TIERS,
  STORAGES,
  TAGS,
  withSaltyTag,
} from "../domain/catalog";
import { BLOCK_TYPES } from "../domain/meal";
import { INGREDIENT_UNITS } from "../domain/recipe";
import { MEALS, PHASES } from "../domain/url-state";

export const blockTypeSchema = z.enum(BLOCK_TYPES);

export const tagSchema = z.enum(TAGS);

export const flavorSchema = z.enum(FLAVORS);

/** Tags written by hand in the data; `salty` is derived from the salt. */
const writtenTagSchema = tagSchema.exclude(["salty"]);

/** Where a Food's salt comes from: the pack or product page, or an estimate. */
export const saltSourceSchema = z.enum(["label", "estimate"]);

/** How carefully a sauce must be measured: almost free, everyday (50–100 kcal), measure (100–250+ kcal). */
export const sauceTierSchema = z.enum(SAUCE_TIERS);

/** Marks a Food as a Composite: a ready-made product or a recipe. */
export const compositeKindSchema = z.enum(COMPOSITE_KINDS);

/** Where a Pantry Food is kept. */
export const storageSchema = z.enum(STORAGES);

export const countsSchema = z
  .partialRecord(blockTypeSchema, z.number().positive())
  .refine((counts) => Object.keys(counts).length > 0, {
    message: "counts needs at least one Block type",
  });

const foodIdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be English kebab-case");

const foodEntrySchema = z.strictObject({
  id: foodIdSchema,
  name: z.string().min(1),
  /** Alternative names for search, e.g. "Pute". */
  aliases: z.array(z.string().min(1)).optional(),
  portion: z.string().min(1),
  kcal: z.number().nonnegative(),
  protein: z.number().nonnegative(),
  /** Grams per portion, without salt added while cooking. */
  salt: z.number().nonnegative().multipleOf(0.1),
  saltSource: saltSourceSchema,
  counts: countsSchema,
  flavor: flavorSchema,
  tags: z.array(writtenTagSchema).default([]),
  kind: compositeKindSchema.optional(),
  /** Only on S Foods (checked in the data-integrity suite). */
  sauceTier: sauceTierSchema.optional(),
  /** Marks a Pantry Food: worth always having at home. */
  storage: storageSchema.optional(),
  /** Previous IDs of a renamed Food; old Meal URLs resolve to this Food. */
  formerIds: z.array(foodIdSchema).optional(),
});

/** A Food as the app uses it: the data entry with the derived `salty` tag. */
export const foodSchema = foodEntrySchema.transform(withSaltyTag);

/** Exact number of Blocks or an inclusive [min, max] range. */
const amountSchema = z.union([
  z.number().nonnegative(),
  z
    .tuple([z.number().nonnegative(), z.number().nonnegative()])
    .refine(([min, max]) => min <= max, {
      message: "range min must be <= max",
    }),
]);

/** V and S: "expected" (bare on the sheet) or "allowed" (in parentheses, e.g. Cut Snack "(+ V)"). */
const flagSchema = z.enum(["expected", "allowed"]);

export const formulaSchema = z.strictObject({
  P: amountSchema.optional(),
  C: amountSchema.optional(),
  F: amountSchema.optional(),
  V: flagSchema.optional(),
  S: flagSchema.optional(),
});

export const mealSchema = z.enum(MEALS);

export const phaseSchema = z.enum(PHASES);

/**
 * One Phase: a Formula for every Meal, plus Flex and the day total as
 * descriptive text for Print — or an alias of another Phase (Diet break →
 * Maintenance).
 */
export const phaseEntrySchema = z.union([
  z.strictObject({
    meals: z.strictObject({
      breakfast: formulaSchema,
      lunch: formulaSchema,
      dinner: formulaSchema,
      snack: formulaSchema,
    }),
    flex: z.string().min(1),
    dayTotal: z.string().min(1),
  }),
  z.strictObject({ aliasOf: phaseSchema }),
]);

/** A predefined, filled-in Meal, from the cheat sheet or added later; opens in the Builder. */
export const exampleMealSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be kebab-case"),
  title: z.string().min(1),
  meal: mealSchema,
  phase: phaseSchema,
  /** Food IDs, one entry per portion, in pick order. */
  foods: z.array(foodIdSchema).min(1),
  /** Optional short tip, e.g. "mix as overnight oats". */
  note: z.string().min(1).optional(),
});

/**
 * One ingredient, for one portion. With `food` it is a Food of the Example
 * meal and needs an amount; with `name` it is not counted (spices, onion).
 */
const ingredientSchema = z
  .strictObject({
    food: foodIdSchema.optional(),
    name: z.string().min(1).optional(),
    amount: z.number().positive().optional(),
    unit: z.enum(INGREDIENT_UNITS).optional(),
    /** Optional addition, e.g. "roh, in Würfeln". */
    detail: z.string().min(1).optional(),
  })
  .refine(({ food, name }) => (food === undefined) !== (name === undefined), {
    message: "an ingredient needs either food or name",
  })
  .refine(({ food, amount }) => !food || amount !== undefined, {
    message: "a counted Food needs an amount",
  })
  .refine(
    ({ amount, unit }) => (amount === undefined) === (unit === undefined),
    {
      message: "amount and unit go together",
    },
  );

/** How to cook an Example meal, or several variants of it that share the steps. */
export const recipeSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "id must be kebab-case"),
  title: z.string().min(1),
  minutes: z.number().int().positive(),
  steps: z.array(z.string().min(1)).min(1),
  tip: z.string().min(1).optional(),
  source: z.string().min(1).optional(),
  variants: z
    .array(
      z.strictObject({
        /** ID of the Example meal; also the page of this variant. */
        example: z.string().min(1),
        label: z.string().min(1).optional(),
        ingredients: z.array(ingredientSchema).min(1),
        /** Last step, where the variants differ. */
        finish: z.string().min(1).optional(),
      }),
    )
    .min(1)
    .refine(
      (variants) => variants.length === 1 || variants.every((v) => v.label),
      {
        message: "several variants need labels",
      },
    ),
});

/**
 * A Markdown note for the Print page: one of the cheat sheet's principles (UI: "Regeln"), a
 * practical note, or the Daylicious note (no fixed Counts). The body is the
 * Markdown text; `order` sorts notes within their kind.
 */
export const noteSchema = z.strictObject({
  kind: z.enum(["principle", "practical", "daylicious"]),
  order: z.number().int().positive(),
  title: z.string().min(1),
});

export type FoodData = z.infer<typeof foodSchema>;
export type FormulaData = z.infer<typeof formulaSchema>;
export type PhaseEntryData = z.infer<typeof phaseEntrySchema>;
export type ExampleMealData = z.infer<typeof exampleMealSchema>;
export type NoteData = z.infer<typeof noteSchema>;
