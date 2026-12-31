import { expect, test } from "@playwright/test";
import { loadRecipes } from "../../src/data/load";

test("the Recipes page lists every Recipe; no page scrolls sideways", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Rezepte", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Rezepte", level: 1 }),
  ).toBeVisible();
  await expect(
    page.locator("main").getByRole("heading", { level: 2 }),
  ).toHaveText(loadRecipes().map((recipe) => recipe.title));

  const overflow = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
  expect(await overflow()).toBe(0);
  await page.getByRole("link", { name: "Hawaiianisch" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await overflow()).toBe(0);
});

test("beans and rice: switch the variant, scale to 4 portions, open in the Builder", async ({
  page,
}) => {
  await page.goto("recipes/bean-rice-indian");
  const ingredients = page.getByRole("list", { name: "Zutaten" });
  await expect(ingredients).toContainText("100 g Kichererbsen (gekocht)");
  await expect(page.locator("main")).toContainText("No Meat Athlete");

  await page
    .getByRole("navigation", { name: "Variante" })
    .getByRole("link", { name: "Asiatisch" })
    .click();
  await expect(page).toHaveURL(/recipes\/bean-rice-asian\/?$/);
  await expect(page.getByRole("link", { name: "Asiatisch" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(ingredients).toContainText("240 g Hähnchenbrust");
  await expect(page.getByTestId("nutrition")).toContainText("≈ 715 kcal");
  await expect(page.getByTestId("nutrition")).toContainText("2P + 2½C");
  await expect(page.getByTestId("nutrition")).toContainText("sehr salzig");

  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  await page
    .getByRole("group", { name: "Portionen" })
    .getByRole("button", { name: "4 Portionen" })
    .click();
  await expect(ingredients).toContainText("960 g Hähnchenbrust");
  await expect(ingredients).toContainText("4 EL Sojasauce");
  // Nutrition stays per portion.
  await expect(page.getByTestId("nutrition")).toContainText("≈ 715 kcal");

  await page.getByRole("link", { name: "Im Builder öffnen" }).click();
  await expect(page).toHaveURL(
    /meal=lunch&f=chicken-breast,chicken-breast,beans,rice,mandarins,carrots,soy-sauce$/,
  );
});

test("the Builder links an Example meal to its Recipe, before and after opening it", async ({
  page,
}) => {
  await page.goto("./?phase=cut&meal=lunch");
  const example = page
    .getByRole("navigation", { name: "Beispielmahlzeiten" })
    .getByRole("listitem")
    .filter({ hasText: "Asiatische Bohnen-Reis-Pfanne" });
  await expect(
    example.getByRole("link", { name: "Rezept: Asiatische" }),
  ).toHaveAttribute("href", "/2p2c/recipes/bean-rice-asian");

  await example.getByRole("link", { name: /^Asiatische/ }).click();
  await expect(page).toHaveURL(/f=chicken-breast/);
  const recipe = page.getByRole("link", { name: "Rezept: Asiatische" });
  await expect(recipe).toBeVisible();

  // An edited Meal is no longer the Example meal, so its Recipe goes.
  await page.getByRole("button", { name: "Karotten entfernen" }).click();
  await expect(recipe).toHaveCount(0);
  // Adding it back completes the Meal again; the pick order doesn't matter.
  await page.getByTestId("add-food").click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Karotten hinzufügen" })
    .click();
  await page.keyboard.press("Escape");
  await expect(recipe).toBeVisible();
  await page.goBack();

  await example.getByRole("link", { name: "Rezept: Asiatische" }).click();
  await expect(
    page.getByRole("heading", { name: "Asiatische Bohnen-Reis-Pfanne" }),
  ).toBeVisible();
});
