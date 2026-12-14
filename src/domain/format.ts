/**
 * Display formatting for Blocks. Pure and framework-free; shared by Catalog,
 * Builder and Print.
 */
import {
  BLOCK_TYPES,
  SAUCE_CAP_KCAL,
  type Counts,
  type Deviation,
  type Evaluation,
  type Formula,
} from "./meal";

/** A kcal or gram value in German notation, at most one decimal: 1234.56 → "1.234,6". */
export const formatNumber = (n: number): string =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 1 });

const QUARTERS: Record<number, string> = { 1: "¼", 2: "½", 3: "¾" };

/** A Block amount as a fraction where possible: 0.5 → "½", 2.5 → "2½". */
export function formatBlocks(amount: number): string {
  const quarters = amount * 4;
  if (Number.isInteger(quarters)) {
    const whole = Math.floor(amount);
    const fraction = QUARTERS[quarters % 4];
    if (!fraction) return String(whole);
    return whole === 0 ? fraction : `${whole}${fraction}`;
  }
  return amount.toLocaleString("de-DE", { maximumFractionDigits: 2 });
}

/** Counts in P, C, F, V, S order, e.g. "1P + ½F". */
export const formatCounts = (counts: Counts): string =>
  BLOCK_TYPES.filter((block) => counts[block])
    .map((block) => `${formatBlocks(counts[block] ?? 0)}${block}`)
    .join(" + ");

/** One deviation in German, e.g. "½ P zu viel", "+1 F extra", "V fehlt". */
export function formatDeviation(deviation: Deviation): string {
  if ("kcal" in deviation)
    return `S über ${SAUCE_CAP_KCAL} kcal (${formatNumber(deviation.kcal)} kcal)`;
  if (!("amount" in deviation)) return "V fehlt";
  const { kind, block, amount } = deviation;
  const blocks = formatBlocks(amount);
  if (kind === "extra") return `+${blocks} ${block} extra`;
  if (kind === "over") return `${blocks} ${block} zu viel`;
  return `${blocks} ${block} ${amount > 1 ? "fehlen" : "fehlt"}`;
}

/** The Status line: "Passt" or every deviation joined with " · ". */
export const formatStatus = ({ fits, deviations }: Evaluation["status"]) =>
  fits ? "Passt" : deviations.map(formatDeviation).join(" · ");

/**
 * A Formula as the cheat sheet writes it, e.g. "2P + 1–2C (+ 0–1F)",
 * "1P (+ V)". Ranges starting at 0 and allowed V/S are optional, in
 * parentheses.
 */
export function formatFormula(formula: Formula): string {
  const required: string[] = [];
  const optional: string[] = [];
  for (const block of BLOCK_TYPES) {
    const value = formula[block];
    if (value === undefined) continue;
    if (value === "expected") required.push(block);
    else if (value === "allowed") optional.push(block);
    else if (typeof value === "number")
      required.push(`${formatBlocks(value)}${block}`);
    else {
      const text = `${formatBlocks(value[0])}–${formatBlocks(value[1])}${block}`;
      (value[0] === 0 ? optional : required).push(text);
    }
  }
  return [required.join(" + "), ...optional.map((part) => `(+ ${part})`)]
    .filter(Boolean)
    .join(" ");
}
