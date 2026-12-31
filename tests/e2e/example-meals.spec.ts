import { expect, test } from "@playwright/test";
import { loadExampleMeals } from "../../src/data/load";

test("the empty Builder offers the Example meals as Meal links", async ({
  page,
}) => {
  await page.goto("./");

  const examples = page.getByRole("navigation", { name: "Beispielmahlzeiten" });
  await expect(examples.getByRole("link")).toHaveCount(18);
  await expect(
    examples.getByRole("link", { name: /Hähnchen-Reis-Wok/ }),
  ).toHaveAttribute(
    "href",
    "/2p2c/?phase=cut&meal=lunch&f=chicken-breast,chicken-breast,rice,rice,wok-vegetables,teriyaki",
  );
});

test("opening an Example meal yields an editable Meal", async ({ page }) => {
  await page.goto("./");
  await page
    .getByRole("link", { name: /Gemüse-Snack mit Kräuterquark/ })
    .click();

  await expect(page).toHaveURL(/f=carrots,cucumber,peppers,herb-quark$/);
  const remove = page.getByRole("button", {
    name: "Kräuterquark (Magerstufe) entfernen",
  });
  await expect(remove).toBeVisible();
  // A filled Builder no longer shows the Example meals.
  await expect(
    page.getByRole("navigation", { name: "Beispielmahlzeiten" }),
  ).toHaveCount(0);

  await remove.click();
  await page.getByRole("button", { name: "P wählen" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Whey-Shake hinzufügen" })
    .click();
  await expect(page).toHaveURL(/f=carrots,cucumber,peppers,whey-shake$/);
});

test("Example meals keep the sheet (YAML) order in the Builder and on Print", async ({
  page,
}) => {
  const sheetOrder = loadExampleMeals().map((example) => example.title);

  await page.goto("./");
  const links = page
    .getByRole("navigation", { name: "Beispielmahlzeiten" })
    .getByRole("link");
  await expect(links).toHaveCount(sheetOrder.length);
  const builderTitles = await links.locator("span:first-child").allInnerTexts();
  expect(builderTitles).toEqual(sheetOrder);

  await page.goto("print");
  const printTitles = await page
    .locator("section")
    .filter({
      has: page.getByRole("heading", { name: "Beispielmahlzeiten" }),
    })
    .locator("li > strong")
    .allInnerTexts();
  expect(printTitles.map((t) => t.replace(/ \(.*$/, ""))).toEqual(sheetOrder);
});
