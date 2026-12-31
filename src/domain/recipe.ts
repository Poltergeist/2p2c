/** Recipe amounts. Pure and framework-free. */
import { formatBlocks, formatNumber } from "./format";

export const INGREDIENT_UNITS = [
  "g",
  "ml",
  "TL",
  "EL",
  "Stück",
  "Dose",
  "Zehe",
] as const;
export type IngredientUnit = (typeof INGREDIENT_UNITS)[number];

/** How many portions a Recipe can be shown for. */
export const RECIPE_PORTIONS = [1, 4] as const;

const PLURAL: Partial<Record<IngredientUnit, string>> = {
  Dose: "Dosen",
  Zehe: "Zehen",
};

/** An amount per portion, scaled: 240 g for 4 → "960 g", ½ TL for 1 → "½ TL". */
export function formatAmount(
  {
    amount,
    unit,
  }: { amount?: number | undefined; unit?: IngredientUnit | undefined },
  portions: number,
): string {
  if (amount === undefined) return "";
  const scaled = amount * portions;
  if (!unit) return formatBlocks(scaled);
  if (unit === "g" || unit === "ml") return `${formatNumber(scaled)} ${unit}`;
  return `${formatBlocks(scaled)} ${(scaled > 1 && PLURAL[unit]) || unit}`;
}
