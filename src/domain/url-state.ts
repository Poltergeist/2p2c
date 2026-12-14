/**
 * Meal URL state (Seam 1). Pure and framework-free.
 *
 * Format: `phase=<phase>&meal=<meal>&f=<id>,<id>,...` — Food IDs repeated per
 * portion, in pick order.
 */

export const PHASES = ["cut", "maintenance", "diet-break"] as const;
export type Phase = (typeof PHASES)[number];

export const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type Meal = (typeof MEALS)[number];

export const DEFAULT_PHASE: Phase = "cut";
export const DEFAULT_MEAL: Meal = "lunch";

export interface MealState {
  phase: Phase;
  meal: Meal;
  /** Current Food IDs, one entry per portion, in pick order. */
  foodIds: readonly string[];
}

export interface DecodedMeal extends MealState {
  /** True when a valid Phase came from the URL (it must not be persisted). */
  phaseFromUrl: boolean;
  /** IDs in the URL that match no current or former Food ID, in URL order. */
  unknownIds: string[];
}

/** The parts of a Food decode needs to resolve IDs. */
export interface CatalogEntry {
  id: string;
  formerIds?: readonly string[];
}

/** Returns the query string (without `?`). Food IDs are kebab-case, so no escaping is needed. */
export function encode({ phase, meal, foodIds }: MealState): string {
  const query = `phase=${phase}&meal=${meal}`;
  return foodIds.length > 0 ? `${query}&f=${foodIds.join(",")}` : query;
}

export const isPhase = (value: string | null): value is Phase =>
  (PHASES as readonly (string | null)[]).includes(value);
export const isMeal = (value: string | null): value is Meal =>
  (MEALS as readonly (string | null)[]).includes(value);

export function decode(
  params: URLSearchParams,
  catalog: readonly CatalogEntry[],
): DecodedMeal {
  const resolve = new Map<string, string>();
  for (const food of catalog) {
    for (const former of food.formerIds ?? []) resolve.set(former, food.id);
  }
  for (const food of catalog) resolve.set(food.id, food.id);

  const rawPhase = params.get("phase");
  const rawMeal = params.get("meal");
  const foodIds: string[] = [];
  const unknownIds: string[] = [];
  for (const raw of (params.get("f") ?? "").split(",")) {
    const id = raw.trim();
    if (!id) continue;
    const current = resolve.get(id);
    if (current) foodIds.push(current);
    else unknownIds.push(id);
  }

  return {
    phase: isPhase(rawPhase) ? rawPhase : DEFAULT_PHASE,
    meal: isMeal(rawMeal) ? rawMeal : DEFAULT_MEAL,
    foodIds,
    phaseFromUrl: isPhase(rawPhase),
    unknownIds,
  };
}
