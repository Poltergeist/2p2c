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
  recipe?: string | undefined;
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
        {examples.map(({ id, title, meal, phase, foods, note, recipe }) => (
          <li key={id}>
            <a
              href={withBase(`?${encode({ phase, meal, foodIds: foods })}`)}
              className="border-line bg-raised flex min-h-14 flex-col justify-center rounded-xl border px-4 py-2"
            >
              <span className="font-medium">{title}</span>
              {note && <span className="text-muted text-sm">{note}</span>}
              {recipe && <span className="text-muted text-sm">{recipe}</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
