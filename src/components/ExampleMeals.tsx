import { withBase } from "../lib/url";
import { encode, type Meal, type Phase } from "../domain/url-state";

export interface ExampleMeal {
  id: string;
  title: string;
  meal: Meal;
  phase: Phase;
  /** Food IDs, one entry per portion, in pick order. */
  foods: readonly string[];
  note?: string | undefined;
  /** There is a Recipe page for it. */
  hasRecipe: boolean;
}

/** Empty-state starting points: each Example meal is a plain Meal URL. */
export default function ExampleMeals({
  examples,
}: {
  examples: readonly ExampleMeal[];
}) {
  if (examples.length === 0) return null;
  return (
    <nav aria-labelledby="examples-heading" className="flex flex-col gap-2">
      <h2
        id="examples-heading"
        className="text-muted text-sm font-semibold uppercase"
      >
        Beispielmahlzeiten
      </h2>
      <ul className="flex flex-col gap-2">
        {examples.map(({ id, title, meal, phase, foods, note, hasRecipe }) => (
          <li key={id} className="border-line bg-raised flex rounded-xl border">
            <a
              href={withBase(`?${encode({ phase, meal, foodIds: foods })}`)}
              className="flex min-h-14 flex-1 flex-col justify-center px-4 py-2"
            >
              <span className="font-medium">{title}</span>
              {note && <span className="text-muted text-sm">{note}</span>}
            </a>
            {hasRecipe && (
              <a
                href={withBase(`recipes/${id}`)}
                aria-label={`Rezept: ${title}`}
                className="border-line flex items-center border-l px-4 text-sm font-medium underline"
              >
                Rezept
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
