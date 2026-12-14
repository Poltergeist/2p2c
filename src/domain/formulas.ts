/**
 * Formula lookup per Phase × Meal. Pure and framework-free.
 *
 * A Phase is either defined (Formulas for every Meal, plus Flex and day total
 * as descriptive text for Print) or an alias of another Phase. Diet break is
 * an alias of Maintenance (principle 4): the Phase stays "diet-break" everywhere
 * else; only the lookup follows the alias.
 */
import type { Formula } from "./meal";
import type { Meal, Phase } from "./url-state";

export interface PhaseDefinition {
  meals: Record<Meal, Formula>;
  /** Flex allowance, e.g. "250 kcal". Print only. */
  flex: string;
  /** Day total, e.g. "7P + 9C + ~2F". Print only. */
  dayTotal: string;
}

export type PhaseEntry = PhaseDefinition | { aliasOf: Phase };

/** Phase entries keyed by Phase, as stored in `src/data/formulas.yaml`. */
export type FormulaTable = Partial<Record<string, PhaseEntry>>;

function definition(table: FormulaTable, phase: Phase): PhaseDefinition {
  const entry = table[phase];
  const resolved = entry && "aliasOf" in entry ? table[entry.aliasOf] : entry;
  if (!resolved || "aliasOf" in resolved)
    throw new Error(`Phase "${phase}" does not resolve to Formulas`);
  return resolved;
}

/** The Formula for one Meal in one Phase. Throws when the table lacks it. */
export const formulaFor = (
  table: FormulaTable,
  phase: Phase,
  meal: Meal,
): Formula => definition(table, phase).meals[meal];

/** Flex and day total of a Phase, for Print. */
export function phaseInfo(table: FormulaTable, phase: Phase) {
  const { flex, dayTotal } = definition(table, phase);
  return { flex, dayTotal };
}
