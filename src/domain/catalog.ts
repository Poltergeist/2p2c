/**
 * Catalog view helpers. Pure and framework-free.
 */
import { BLOCK_TYPES, type BlockType, type Counts } from "./meal";
import { searchFoods, type SearchableFood } from "./search";

/** The parts of a Food the Catalog needs to group and label it. */
export interface CatalogFood {
  name: string;
  counts: Counts;
  tags: readonly string[];
  kind?: "product" | "recipe" | undefined;
  sauceTier?: "free" | "everyday" | "measure" | undefined;
}

/** First Block type in P, C, F, V, S order a Food counts for. */
const mainBlockType = (food: CatalogFood): BlockType =>
  BLOCK_TYPES.find((block) => food.counts[block]) ?? "P";

/** Foods grouped by their first Block type, groups in P, C, F, V, S order, Foods sorted by German name. */
export function groupByBlockType<T extends CatalogFood>(
  foods: readonly T[],
): { block: BlockType; foods: T[] }[] {
  return BLOCK_TYPES.map((block) => ({
    block,
    foods: foods
      .filter((food) => mainBlockType(food) === block)
      .sort((a, b) => a.name.localeCompare(b.name, "de")),
  })).filter((group) => group.foods.length > 0);
}

const SAUCE_TIER_LABEL = {
  free: "fast frei",
  everyday: "Alltag (50–100 kcal)",
  measure: "abmessen (100–250+ kcal)",
} as const;

const KIND_LABEL = { product: "Produkt", recipe: "Rezept" } as const;

/** German labels: Composite, Fatty protein, Sauce tier, sauce-tagged F Food. */
export function foodLabels(food: CatalogFood): string[] {
  const labels: string[] = [];
  if (food.kind) labels.push(`Komposit · ${KIND_LABEL[food.kind]}`);
  else if (food.counts.P && food.counts.F) labels.push("Fettes Protein");
  if (food.sauceTier) labels.push(SAUCE_TIER_LABEL[food.sauceTier]);
  else if (food.tags.includes("sauce") && food.counts.F)
    labels.push("auch als Soße");
  return labels;
}

export const FLAVORS = ["savory", "sweet", "neutral"] as const;
export type Flavor = (typeof FLAVORS)[number];

export const TAGS = [
  "quick",
  "family",
  "meal-prep",
  "high-fiber",
  "salty",
  "sauce",
] as const;
export type Tag = (typeof TAGS)[number];

/** German chip labels for Flavors and tags. */
export const FLAVOR_LABEL: Record<Flavor, string> = {
  savory: "herzhaft",
  sweet: "süß",
  neutral: "neutral",
};

export const TAG_LABEL: Record<Tag, string> = {
  quick: "schnell",
  family: "Familie",
  "meal-prep": "Meal-Prep",
  "high-fiber": "ballaststoffreich",
  salty: "salzig",
  sauce: "Soße",
};

/** Active Catalog filters. An empty or missing list means "any". */
export interface CatalogFilter {
  blockTypes?: readonly BlockType[];
  flavors?: readonly Flavor[];
  tags?: readonly Tag[];
  /** Name/alias search, see `searchFoods`. */
  query?: string;
}

/** The parts of a Food the Catalog filters on. */
export interface FilterableFood extends SearchableFood {
  counts: Counts;
  flavor: Flavor;
  tags: readonly string[];
}

const anyOf = <T>(
  selected: readonly T[] | undefined,
  test: (value: T) => boolean,
) => !selected?.length || selected.some(test);

/**
 * Foods matching every active filter. Within one filter, any selected value
 * matches (P or F; quick or family); a Food matches a Block type it counts for
 * at all, so salmon shows under F too. Keeps input order.
 */
export function filterFoods<T extends FilterableFood>(
  foods: readonly T[],
  filter: CatalogFilter,
): T[] {
  return searchFoods(foods, filter.query ?? "").filter(
    (food) =>
      anyOf(filter.blockTypes, (block) => !!food.counts[block]) &&
      anyOf(filter.flavors, (flavor) => food.flavor === flavor) &&
      anyOf(filter.tags, (tag) => food.tags.includes(tag)),
  );
}
