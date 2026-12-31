/** Recipes in file order, each variant with its Example meal. */
import { getCollection } from "astro:content";
import { getExampleMeals } from "./example-meals";
import { inFileOrder } from "./file-order";
import raw from "./recipes.yaml?raw";

export async function getRecipes() {
  const examples = new Map((await getExampleMeals()).map((e) => [e.id, e]));
  const recipes = (await getCollection("recipes")).map((entry) => entry.data);
  return inFileOrder(raw, recipes).map((recipe) => ({
    ...recipe,
    variants: recipe.variants.map((variant) => {
      const example = examples.get(variant.example);
      if (!example)
        throw new Error(`Recipe for unknown Example meal "${variant.example}"`);
      return { ...variant, example };
    }),
  }));
}
