/**
 * Meal domain module (Seam 1). Pure and framework-free.
 *
 * Status is computed from summed Counts per Block type, never by assigning
 * Foods to Slots (ADR-0001). Slots are a rendering of those sums.
 */

export const BLOCK_TYPES = ["P", "C", "F", "V", "S"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

/** Block types a Formula counts in Slots. V and S are flags. */
export const COUNTED_BLOCK_TYPES = ["P", "C", "F"] as const;
export type CountedBlockType = (typeof COUNTED_BLOCK_TYPES)[number];

export type Counts = Partial<Record<BlockType, number>>;

/** The parts of a Food the Meal module needs. */
export interface MealFood {
  id: string;
  kcal: number;
  protein: number;
  /** Grams per portion. */
  salt: number;
  counts: Counts;
}

/** Exact number of Blocks or an inclusive [min, max] range. */
export type Amount = number | readonly [min: number, max: number];

/**
 * V/S in a Formula, as the cheat sheet writes them: expected (bare, "+ V") or
 * allowed (in parentheses, "(+ V)"). A missing expected V is a deviation; S is
 * a sauce allowance and is never reported missing, only over its kcal cap.
 */
export type Flag = "expected" | "allowed";

export interface Formula {
  P?: Amount;
  C?: Amount;
  F?: Amount;
  V?: Flag;
  S?: Flag;
}

/** Sauce allowance per Meal: S is capped at 100 kcal of sauce. */
export const SAUCE_CAP_KCAL = 100;

/** How salty a Meal is; informative only, never part of the Status. */
export type SaltLevel = "salty" | "very-salty";

/** Salt total (g) from which a Meal is salty, and above which it is very salty. */
const SALTY_MEAL_MIN_G = 1.5;
const SALTY_MEAL_MAX_G = 2.5;

/** The Salt level of a Meal's salt total in g; null below the salty range. */
export const saltLevel = (grams: number): SaltLevel | null =>
  grams > SALTY_MEAL_MAX_G
    ? "very-salty"
    : grams >= SALTY_MEAL_MIN_G
      ? "salty"
      : null;

/**
 * One way a Meal differs from its Formula. Listed in P, C, F, V, S order.
 * - missing / over: a P/C/F sum below / above the Formula's number or range.
 * - extra: Blocks of a type the Formula has no Slot or flag for (e.g. salmon's F at Lunch).
 * - V missing: the Formula expects vegetables and none are picked.
 * - S over: sauce kcal (Foods counting S) above SAUCE_CAP_KCAL; `kcal` is the total.
 */
export type Deviation =
  | { kind: "missing" | "over"; block: CountedBlockType; amount: number }
  | { kind: "extra"; block: BlockType; amount: number }
  | { kind: "missing"; block: "V" }
  | { kind: "over"; block: "S"; kcal: number };

/**
 * One rendered Slot box. "partial" is a box only partly filled by a fractional
 * sum; "over" boxes are Blocks beyond the Formula's maximum.
 */
export type SlotState =
  "filled" | "partial" | "required-empty" | "optional-empty" | "over";

export interface SlotRendering {
  /** Counted Block types of the Formula, in P, C, F order. */
  counted: { block: CountedBlockType; slots: SlotState[] }[];
  /** Vegetable indicator, or null when the Formula has no V. */
  V: { flag: Flag; present: boolean } | null;
  /** Sauce allowance with the sauce kcal used, or null when the Formula has no S. */
  S: { flag: Flag; kcal: number } | null;
}

export interface Evaluation {
  totals: { kcal: number; protein: number; salt: number };
  sums: Record<BlockType, number>;
  status: { fits: boolean; deviations: Deviation[] };
  slots: SlotRendering;
}

const range = (amount: Amount): readonly [number, number] =>
  typeof amount === "number" ? [amount, amount] : amount;

export function evaluate(
  formula: Formula,
  foods: readonly MealFood[],
): Evaluation {
  const totals = { kcal: 0, protein: 0, salt: 0 };
  const sums: Record<BlockType, number> = { P: 0, C: 0, F: 0, V: 0, S: 0 };
  let sauceKcal = 0;
  for (const food of foods) {
    totals.kcal += food.kcal;
    totals.protein += food.protein;
    totals.salt += food.salt;
    for (const block of BLOCK_TYPES) sums[block] += food.counts[block] ?? 0;
    if (food.counts.S) sauceKcal += food.kcal;
  }
  // Float sums drift (2.5000000000000004), which would shift the Salt level.
  totals.salt = Math.round(totals.salt * 10) / 10;

  const deviations: Deviation[] = [];
  const counted: SlotRendering["counted"] = [];
  for (const block of COUNTED_BLOCK_TYPES) {
    const amount = formula[block];
    const sum = sums[block];
    if (amount === undefined) {
      if (sum > 0) deviations.push({ kind: "extra", block, amount: sum });
      continue;
    }
    const [min, max] = range(amount);
    if (sum < min)
      deviations.push({ kind: "missing", block, amount: min - sum });
    else if (sum > max)
      deviations.push({ kind: "over", block, amount: sum - max });
    counted.push({ block, slots: renderSlots(sum, min, max) });
  }

  if (!formula.V) {
    if (sums.V > 0)
      deviations.push({ kind: "extra", block: "V", amount: sums.V });
  } else if (formula.V === "expected" && sums.V === 0) {
    deviations.push({ kind: "missing", block: "V" });
  }

  if (!formula.S) {
    if (sums.S > 0)
      deviations.push({ kind: "extra", block: "S", amount: sums.S });
  } else if (sauceKcal > SAUCE_CAP_KCAL) {
    deviations.push({ kind: "over", block: "S", kcal: sauceKcal });
  }

  return {
    totals,
    sums,
    status: { fits: deviations.length === 0, deviations },
    slots: {
      counted,
      V: formula.V ? { flag: formula.V, present: sums.V > 0 } : null,
      S: formula.S ? { flag: formula.S, kcal: sauceKcal } : null,
    },
  };
}

function renderSlots(sum: number, min: number, max: number): SlotState[] {
  const boxes = Math.max(max, Math.ceil(sum));
  return Array.from({ length: boxes }, (_, i): SlotState => {
    if (i >= sum) return i < min ? "required-empty" : "optional-empty";
    if (i >= max) return "over";
    return i + 1 <= sum ? "filled" : "partial";
  });
}
