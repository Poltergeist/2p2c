/** Example meals in sheet order. */
import { getCollection } from "astro:content";
import { inFileOrder } from "./file-order";
import raw from "./example-meals.yaml?raw";

export const getExampleMeals = async () =>
  inFileOrder(
    raw,
    (await getCollection("exampleMeals")).map((entry) => entry.data),
  );
