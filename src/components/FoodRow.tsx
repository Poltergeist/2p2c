import { foodLabels, type CatalogFood } from "../domain/catalog";
import { formatCounts, formatNumber } from "../domain/format";

/** The parts of a Food shown in a row. */
export interface DisplayFood extends CatalogFood {
  portion: string;
  kcal: number;
  protein: number;
}

/**
 * One Food's name, Counts, portion, kcal, protein and labels. Renders only the
 * contents; the caller supplies the wrapper (a list item, a picker button).
 * Shared by Catalog, Builder and the picker.
 */
export default function FoodRow({
  food,
  nameAs: Name = "h3",
  extraLabel,
}: {
  food: DisplayFood;
  /** Element for the name: a heading in lists, a span inside a button. */
  nameAs?: "h3" | "span";
  /** Shown before the Food's own labels, e.g. where a Pantry Food is kept. */
  extraLabel?: string | undefined;
}) {
  const labels = [...(extraLabel ? [extraLabel] : []), ...foodLabels(food)];
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <Name className="font-medium">{food.name}</Name>
        <span className="shrink-0 font-semibold">
          {formatCounts(food.counts)}
        </span>
      </div>
      <p className="text-muted text-sm">
        {food.portion} · ≈ {formatNumber(food.kcal)} kcal · ≈{" "}
        {formatNumber(food.protein)} g Protein
      </p>
      {labels.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {labels.map((label) => (
            <li
              key={label}
              className="border-line rounded-full border px-2 py-0.5 text-xs"
            >
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
