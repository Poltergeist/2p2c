import { useState } from "react";
import {
  RECIPE_PORTIONS,
  formatAmount,
  type IngredientUnit,
} from "../domain/recipe";
import Switch from "./Switch";

export interface RecipeIngredient {
  name: string;
  amount?: number | undefined;
  unit?: IngredientUnit | undefined;
  detail?: string | undefined;
  /** False for spices and other ingredients that are not Foods of the Meal. */
  counted: boolean;
}

const OPTIONS = RECIPE_PORTIONS.map(String);
const LABELS = Object.fromEntries(
  RECIPE_PORTIONS.map((n) => [n, n === 1 ? "1 Portion" : `${n} Portionen`]),
);

/** The ingredient list with a switch for the number of portions. */
export default function RecipeIngredients({
  ingredients,
}: {
  ingredients: readonly RecipeIngredient[];
}) {
  const [portions, setPortions] = useState("1");
  return (
    <section className="flex flex-col gap-3">
      <h2 id="ingredients-heading" className="text-lg font-semibold">
        Zutaten
      </h2>
      <Switch
        label="Portionen"
        options={OPTIONS}
        labels={LABELS}
        value={portions}
        onChange={setPortions}
      />
      <ul aria-labelledby="ingredients-heading" className="flex flex-col">
        {ingredients.map(({ name, detail, counted, ...amount }) => (
          <li key={name} className="border-line border-b py-2">
            <span className="font-medium">
              {[formatAmount(amount, Number(portions)), name]
                .filter(Boolean)
                .join(" ")}
            </span>
            {detail && <span className="text-muted">, {detail}</span>}
            {!counted && <span className="text-muted"> *</span>}
          </li>
        ))}
      </ul>
      {ingredients.some((i) => !i.counted) && (
        <p className="text-muted text-sm">* zählt nicht mit</p>
      )}
    </section>
  );
}
