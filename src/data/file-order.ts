import { parse } from "yaml";

/**
 * Sorts collection entries by their position in the YAML file (its raw text).
 * The content layer does not guarantee entry order.
 */
export function inFileOrder<T extends { id: string }>(
  raw: string,
  entries: readonly T[],
): T[] {
  const order = (parse(raw) as { id: string }[]).map((entry) => entry.id);
  return entries.toSorted((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
