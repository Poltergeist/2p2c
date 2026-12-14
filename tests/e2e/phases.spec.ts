import { expect, test } from "@playwright/test";

const phaseSwitch = (page: import("@playwright/test").Page, name: string) =>
  page
    .getByRole("group", { name: "Phase" })
    .getByRole("button", { name, exact: true });
const mealSwitch = (page: import("@playwright/test").Page, name: string) =>
  page
    .getByRole("group", { name: "Mahlzeit" })
    .getByRole("button", { name, exact: true });

test("switching Phase keeps the Foods, swaps the Formula and is remembered", async ({
  page,
}) => {
  await page.goto(
    "./?phase=cut&meal=lunch&f=chicken-breast,chicken-breast,rice,rice,broccoli",
  );
  const status = page.getByTestId("status");
  await expect(status).toHaveText("Passt");

  await phaseSwitch(page, "Maintenance").click();

  await expect(phaseSwitch(page, "Maintenance")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("heading", { name: "Maintenance · Mittagessen" }),
  ).toBeVisible();
  await expect(status).toHaveText("1 C fehlt");
  await expect(page).toHaveURL(
    /\?phase=maintenance&meal=lunch&f=chicken-breast,chicken-breast,rice,rice,broccoli$/,
  );
  expect(await page.evaluate(() => localStorage.getItem("phase"))).toBe(
    "maintenance",
  );

  // Without a Phase in the URL, the remembered Phase applies.
  await page.goto("./");
  await expect(page).toHaveURL(/\?phase=maintenance&meal=lunch$/);
});

test("switching Meal swaps the Formula, with ranged Slots and fractions", async ({
  page,
}) => {
  await page.goto("./?phase=cut&meal=lunch&f=frosta-high-protein,broccoli");
  const status = page.getByTestId("status");
  await expect(status).toHaveText("½ P zu viel · +1 F extra");

  await mealSwitch(page, "Frühstück").click();

  await expect(page).toHaveURL(/\?phase=cut&meal=breakfast&f=/);
  await expect(status).toHaveText("½ P zu viel · +1 V extra");
  const slots = page.getByTestId("slots");
  await expect(slots.locator('[data-slot="over"]')).toHaveCount(1);

  // Cut Breakfast is 2P + 1–2C + 0–1F: required and optional Slots differ.
  await page
    .getByRole("button", { name: "Frosta High Protein (Beutel) entfernen" })
    .click();
  await expect(status).toHaveText("2 P fehlen · 1 C fehlt · +1 V extra");
  await expect(slots.locator('[data-slot="required-empty"]')).toHaveCount(3);
  await expect(slots.locator('[data-slot="optional-empty"]')).toHaveCount(2);
  // Meal switches never touch the remembered Phase.
  expect(await page.evaluate(() => localStorage.getItem("phase"))).toBeNull();
});

test("Diet break keeps its Phase and uses the Maintenance Formula", async ({
  page,
}) => {
  await page.goto("./?phase=diet-break&meal=dinner&f=salmon,whey-shake");

  await expect(
    page.getByRole("heading", { name: "Diet break · Abendessen" }),
  ).toBeVisible();
  await expect(page.getByTestId("status")).toHaveText("3 C fehlen · V fehlt");
  await expect(page).toHaveURL(/\?phase=diet-break&meal=dinner&f=/);
});

test("sauce over 100 kcal shows S over", async ({ page }) => {
  await page.goto(
    "./?phase=cut&meal=dinner&f=chicken-breast,chicken-breast,potatoes,potatoes,broccoli,cream-sauce",
  );

  await expect(page.getByTestId("status")).toHaveText(
    "S über 100 kcal (150 kcal)",
  );
  await expect(page.getByTestId("slot-s")).toHaveText("S 150 / 100 kcal");
});

test("a Phase from the URL applies only to that Meal and is never remembered", async ({
  page,
}) => {
  // Nothing remembered: switching Meal falls back to the default Phase.
  await page.goto("./?phase=diet-break&meal=dinner&f=salmon");
  await expect(
    page.getByRole("heading", { name: "Diet break · Abendessen" }),
  ).toBeVisible();
  await mealSwitch(page, "Frühstück").click();
  await expect(
    page.getByRole("heading", { name: "Cut · Frühstück" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\?phase=cut&meal=breakfast&f=salmon$/);
  expect(await page.evaluate(() => localStorage.getItem("phase"))).toBeNull();

  // An explicit switch is remembered; a later URL Phase falls back to it.
  await phaseSwitch(page, "Maintenance").click();
  await page.goto("./?phase=cut&meal=lunch");
  await expect(
    page.getByRole("heading", { name: "Cut · Mittagessen" }),
  ).toBeVisible();
  await mealSwitch(page, "Snack").click();
  await expect(
    page.getByRole("heading", { name: "Maintenance · Snack" }),
  ).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("phase"))).toBe(
    "maintenance",
  );
});
