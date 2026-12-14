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
  counts: Counts;
}

/** Exact number of Blocks or an inclusive [min, max] range. */
export type Amount = number | readonly [min: number, max: number];

export interface Formula {
  P?: Amount;
  C?: Amount;
  F?: Amount;
  V?: boolean;
  S?: boolean;
}

export interface Deviation {
  kind: "missing" | "over";
  block: CountedBlockType;
  amount: number;
}

/** One rendered Slot box. "over" boxes are Blocks beyond the Formula's maximum. */
export type SlotState = "filled" | "required-empty" | "optional-empty" | "over";

export interface SlotRendering {
  /** Counted Block types of the Formula, in P, C, F order. */
  counted: { block: CountedBlockType; slots: SlotState[] }[];
  /** Whether the Formula includes vegetables / a sauce allowance. */
  V: boolean;
  S: boolean;
}

export interface Evaluation {
  totals: { kcal: number; protein: number };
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
  const totals = { kcal: 0, protein: 0 };
  const sums: Record<BlockType, number> = { P: 0, C: 0, F: 0, V: 0, S: 0 };
  for (const food of foods) {
    totals.kcal += food.kcal;
    totals.protein += food.protein;
    for (const block of BLOCK_TYPES) sums[block] += food.counts[block] ?? 0;
  }

  const deviations: Deviation[] = [];
  const counted: SlotRendering["counted"] = [];
  for (const block of COUNTED_BLOCK_TYPES) {
    const amount = formula[block];
    if (amount === undefined) continue;
    const [min, max] = range(amount);
    const sum = sums[block];
    if (sum < min)
      deviations.push({ kind: "missing", block, amount: min - sum });
    else if (sum > max)
      deviations.push({ kind: "over", block, amount: sum - max });
    counted.push({ block, slots: renderSlots(sum, min, max) });
  }

  return {
    totals,
    sums,
    status: { fits: deviations.length === 0, deviations },
    slots: { counted, V: formula.V ?? false, S: formula.S ?? false },
  };
}

function renderSlots(sum: number, min: number, max: number): SlotState[] {
  const boxes = Math.max(max, Math.ceil(sum));
  return Array.from({ length: boxes }, (_, i): SlotState => {
    if (i < sum) return i < max ? "filled" : "over";
    return i < min ? "required-empty" : "optional-empty";
  });
}
