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
} from "./meal";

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
    return `S über ${SAUCE_CAP_KCAL} kcal (${deviation.kcal.toLocaleString("de-DE")} kcal)`;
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
