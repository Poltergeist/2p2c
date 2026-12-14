/**
 * Picker ordering (Meal domain, Seam 1). Pure and framework-free.
 *
 * Lists the candidate Foods for a Block type, ordered by Flavor affinity with
 * what is already picked. Nothing is hidden and nothing is picked
 * automatically: ordering only.
 */
import type { BlockType, Counts } from "./meal";

/** The parts of a Food the picker needs. */
export interface PickerFood {
  id: string;
  counts: Counts;
  flavor: "sweet" | "savory" | "neutral";
  tags: readonly string[];
}

export interface PickerOption<T extends PickerFood> {
  food: T;
  /**
   * The Block type picking this Food fills for the list: the list's own type,
   * or F for a sauce-tagged F Food in the S list (e.g. pesto); null in the
   * global list of all Foods.
   */
  fills: BlockType | null;
}

/** In the S list: sauce-tagged F Foods count as F, not S. */
const isSauceFat = (food: PickerFood) =>
  !food.counts.S && !!food.counts.F && food.tags.includes("sauce");

type Flavor = PickerFood["flavor"];

/** Flavor order after a savory or sweet pick. */
const AFFINITY: Record<"savory" | "sweet", readonly Flavor[]> = {
  savory: ["savory", "neutral", "sweet"],
  sweet: ["sweet", "neutral", "savory"],
};

/**
 * The Flavor the picked Foods lean towards: the more often picked of savory
 * and sweet, on a tie the latest of the two; null when neither is picked.
 */
function flavorLean(picked: readonly PickerFood[]): "savory" | "sweet" | null {
  const savory = picked.filter((f) => f.flavor === "savory").length;
  const sweet = picked.filter((f) => f.flavor === "sweet").length;
  if (savory !== sweet) return savory > sweet ? "savory" : "sweet";
  const latest = picked.findLast((f) => f.flavor !== "neutral");
  return latest ? (latest.flavor as "savory" | "sweet") : null;
}

/**
 * Candidate Foods for `block` (null: all Foods, for the global add), given the
 * Foods picked so far. Ties keep the input order.
 */
export function pickerOptions<T extends PickerFood>(
  foods: readonly T[],
  picked: readonly PickerFood[],
  block: BlockType | null,
): PickerOption<T>[] {
  const lean = flavorLean(picked);
  const candidates =
    block === null
      ? foods
      : foods.filter(
          (food) => food.counts[block] || (block === "S" && isSauceFat(food)),
        );
  const ordered = lean
    ? AFFINITY[lean].flatMap((flavor) =>
        candidates.filter((food) => food.flavor === flavor),
      )
    : candidates;
  return ordered.map((food) => ({
    food,
    fills: block === null ? null : food.counts[block] ? block : "F",
  }));
}
