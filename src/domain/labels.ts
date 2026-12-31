/**
 * German UI labels for the domain enums. The one place Phase, Meal, Block type,
 * Sauce tier, Salt level and Pantry storage names are spelled; shared by Builder, Catalog, picker and Print.
 */
import type { PantryStorage, SauceTier } from "./catalog";
import type { BlockType, SaltLevel } from "./meal";
import type { Meal, Phase } from "./url-state";

export const PHASE_LABEL: Record<Phase, string> = {
  cut: "Cut",
  maintenance: "Maintenance",
  "diet-break": "Diet break",
};

export const MEAL_LABEL: Record<Meal, string> = {
  breakfast: "Frühstück",
  lunch: "Mittagessen",
  dinner: "Abendessen",
  snack: "Snack",
};

export const BLOCK_TYPE_LABEL: Record<BlockType, string> = {
  P: "Protein",
  C: "Kohlenhydrate",
  F: "Fett",
  V: "Gemüse",
  S: "Soße",
};

/** What one Block of each type is worth, as the cheat sheet says it. */
export const BLOCK_TYPE_SIZE: Record<BlockType, string> = {
  P: "~25 g Protein",
  C: "~150 kcal",
  F: "~90 kcal",
  V: "frei",
  S: "max. 100 kcal",
};

/** Block type name with its size, e.g. "Gemüse (frei)". */
export const blockTypeDescription = (block: BlockType) =>
  `${BLOCK_TYPE_LABEL[block]} (${BLOCK_TYPE_SIZE[block]})`;

export const SAUCE_TIER_LABEL: Record<SauceTier, string> = {
  free: "Fast frei",
  everyday: "Alltag (50–100 kcal)",
  measure: "Abmessen (100–250+ kcal)",
};

export const SALT_LEVEL_LABEL: Record<SaltLevel, string> = {
  salty: "salzig",
  "very-salty": "sehr salzig",
};

export const STORAGE_LABEL: Record<PantryStorage, string> = {
  shelf: "Regal",
  freezer: "Tiefkühler",
};
