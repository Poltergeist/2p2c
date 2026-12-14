/**
 * Example meals in sheet order. The content layer does not guarantee entry
 * order, so the order is taken from the positions in the YAML file itself.
 */
import { getCollection } from "astro:content";
import { parse } from "yaml";
import raw from "./example-meals.yaml?raw";

const sheetOrder: string[] = (parse(raw) as { id: string }[]).map(
  (entry) => entry.id,
);

export async function getExampleMeals() {
  return (await getCollection("exampleMeals"))
    .map((entry) => entry.data)
    .sort((a, b) => sheetOrder.indexOf(a.id) - sheetOrder.indexOf(b.id));
}
