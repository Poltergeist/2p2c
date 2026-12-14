/**
 * Food search by name and aliases. Pure and framework-free; shared by Catalog
 * and the Builder's picker.
 */

/** The parts of a Food search looks at. */
export interface SearchableFood {
  name: string;
  aliases?: readonly string[] | undefined;
}

/**
 * Folds text for matching: lower case, trimmed, ß → ss, umlauts and other
 * diacritics dropped, and the transliterations ae/oe/ue folded the same way,
 * so "Hähnchen", "hahnchen" and "haehnchen" all match.
 */
export const normalizeSearch = (text: string): string =>
  text
    .trim()
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/([aou])e/g, "$1");

/** Foods whose name or an alias contains the query; all Foods for a blank query. Keeps input order. */
export function searchFoods<T extends SearchableFood>(
  foods: readonly T[],
  query: string,
): T[] {
  const needle = normalizeSearch(query);
  if (!needle) return [...foods];
  return foods.filter((food) =>
    [food.name, ...(food.aliases ?? [])].some((term) =>
      normalizeSearch(term).includes(needle),
    ),
  );
}
