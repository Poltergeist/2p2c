/** Recipes in file order. */
import { getCollection } from "astro:content";
import { inFileOrder } from "./file-order";
import raw from "./recipes.yaml?raw";

export const getRecipes = async () =>
  inFileOrder(
    raw,
    (await getCollection("recipes")).map((entry) => entry.data),
  );
