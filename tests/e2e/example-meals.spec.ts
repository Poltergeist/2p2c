import { expect, test } from "@playwright/test";
import { loadExampleMeals } from "../../src/data/load";
import { MEAL_LABEL } from "../../src/domain/labels";
import { MEALS } from "../../src/domain/url-state";

test("the empty Builder offers the selected Meal's Example meals as Meal links", async ({
  page,
}) => {
  await page.goto("./?phase=cut&meal=lunch");

  const examples = page.getByRole("navigation", { name: "Beispielmahlzeiten" });
  await expect(examples.getByRole("listitem")).toHaveCount(
    loadExampleMeals().filter((example) => example.meal === "lunch").length,
  );
  await expect(
    examples.getByRole("link", { name: /^Hähnchen-Reis-Wok/ }),
  ).toHaveAttribute(
    "href",
    "/2p2c/?phase=cut&meal=lunch&f=chicken-breast,chicken-breast,rice,rice,wok-vegetables,teriyaki",
  );
});

test("opening an Example meal yields an editable Meal", async ({ page }) => {
  await page.goto("./?phase=cut&meal=snack");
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

test("switching the Meal switches the Example meals with their notes, in sheet (YAML) order", async ({
  page,
}) => {
  await page.goto("./");
  // The Recipe link beside an Example meal is not part of its text here.
  const titles = page
    .getByRole("navigation", { name: "Beispielmahlzeiten" })
    .locator("li > a:first-child");
  const mealSwitch = page.getByRole("group", { name: "Mahlzeit" });

  for (const meal of MEALS) {
    await mealSwitch.getByRole("button", { name: MEAL_LABEL[meal] }).click();
    await expect(titles).toHaveText(
      loadExampleMeals()
        .filter((example) => example.meal === meal)
        .map((example) => [example.title, example.note].join("")),
    );
  }
});

test("Print lists all Example meals in sheet (YAML) order", async ({
  page,
}) => {
  await page.goto("print");
  const printTitles = await page
    .locator("section")
    .filter({
      has: page.getByRole("heading", { name: "Beispielmahlzeiten" }),
    })
    .locator("li > strong")
    .allInnerTexts();
  expect(printTitles.map((t) => t.replace(/ \(.*$/, ""))).toEqual(
    loadExampleMeals().map((example) => example.title),
  );
});
