import { expect, test } from "@playwright/test";

test("Catalog: Foods grouped by Block type with counts, tiers and labels", async ({
  page,
}) => {
  await page.goto("catalog");

  await expect(page.getByRole("heading", { name: "Katalog" })).toBeVisible();
  for (const name of ["P", "C", "F", "V", "S"])
    await expect(
      page.getByRole("heading", { name: new RegExp(`^${name} ·`) }),
    ).toBeVisible();

  const food = (name: string) =>
    page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name, exact: true }),
    });

  await expect(food("Vollmilch 3,5 %")).toContainText("½C + ½F");
  await expect(food("Vollmilch 3,5 %")).toContainText("200 ml");
  await expect(food("Frosta High Protein (Beutel)")).toContainText(
    "2½P + 2C + 1F",
  );
  await expect(food("Frosta High Protein (Beutel)")).toContainText(
    "Komposit · Produkt",
  );
  await expect(food("Lachs")).toContainText("Fettes Protein");
  await expect(food("Lachs")).toContainText("260 kcal");
  await expect(food("Lachs")).toContainText("26 g Protein");
  await expect(food("Mayo")).toContainText("Abmessen");
});

test("navigation between Builder and Catalog respects the base path", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Katalog" }).click();
  await expect(page).toHaveURL(/\/2p2c\/catalog\/?$/);
  await expect(page.getByRole("heading", { name: "Katalog" })).toBeVisible();

  await page.getByRole("link", { name: "Builder" }).click();
  await expect(page).toHaveURL(/\/2p2c\/?(\?.*)?$/);
  await expect(page.getByTestId("slots")).toBeVisible();
});

test("Catalog: filter chips and search narrow the list, with an empty state", async ({
  page,
}) => {
  await page.goto("catalog");
  // Interactive once the island has hydrated (Astro drops the `ssr` attribute).
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);

  const foods = page.getByTestId("catalog-food");
  const names = page.getByTestId("catalog-food").getByRole("heading");
  const total = await foods.count();
  expect(total).toBeGreaterThan(9);

  const chip = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await chip("P").click();
  await chip("herzhaft").click();
  await chip("schnell").click();
  await expect(chip("P")).toHaveAttribute("aria-pressed", "true");
  await expect(foods).toHaveCount(13);
  await expect(names).toContainText([
    "Putenbrust",
    "Thunfisch im eigenen Saft",
  ]);

  await page.getByRole("searchbox", { name: "Suche" }).fill("pute");
  await expect(names).toHaveText(["Putenbrust", "Putenbrust-Aufschnitt"]);

  await chip("schnell").click();
  await chip("Soße").click();
  await expect(foods).toHaveCount(0);
  await expect(page.getByTestId("catalog-empty")).toBeVisible();

  await page.getByRole("button", { name: "Filter zurücksetzen" }).click();
  await expect(page.getByRole("searchbox", { name: "Suche" })).toHaveValue("");
  await expect(foods).toHaveCount(total);
});

test("Catalog: the salzig chip filters by the tag derived from salt", async ({
  page,
}) => {
  await page.goto("catalog");
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);

  await page.getByRole("button", { name: "salzig", exact: true }).click();
  const names = page.getByTestId("catalog-food").getByRole("heading");
  await expect(
    names.filter({ hasText: "Cremiger Hirtenkäse (Lyttos)" }),
  ).toBeVisible();
  await expect(names.filter({ hasText: /^Feta$/ })).toHaveCount(0);
});

test("Catalog: the Vorrat filter shows the Pantry Foods and where they are kept", async ({
  page,
}) => {
  await page.goto("catalog");
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);

  const foods = page.getByTestId("catalog-food");
  const names = foods.getByRole("heading");
  const food = (name: string) =>
    foods.filter({ has: page.getByRole("heading", { name, exact: true }) });
  const chip = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const total = await foods.count();
  await expect(food("Reis")).not.toContainText("Regal");

  await chip("Vorrat").click();
  await expect(chip("Vorrat")).toHaveAttribute("aria-pressed", "true");
  await expect(foods).toHaveCount(29);
  await expect(food("Reis")).toContainText("Regal");
  await expect(food("Lachs")).toContainText("Tiefkühler");
  await expect(page.getByRole("heading", { name: /^[PCFVS] ·/ })).toHaveCount(
    5,
  );

  await chip("V").click();
  await expect(names).toHaveText(["Brokkoli", "Spinat", "Wokgemüse (TK)"]);

  await page.getByRole("button", { name: "Filter zurücksetzen" }).click();
  await expect(chip("Vorrat")).toHaveAttribute("aria-pressed", "false");
  await expect(foods).toHaveCount(total);
  await expect(food("Reis")).not.toContainText("Regal");
});
