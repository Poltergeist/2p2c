import { expect, test } from "@playwright/test";

test("Print: linked as 'Drucken' and static (no island)", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Drucken" }).click();
  await expect(page).toHaveURL(/\/2p2c\/print\/?$/);
  await expect(
    page.getByRole("heading", { name: "Meal Blocks – Spickzettel" }),
  ).toBeVisible();
  await expect(page.locator("astro-island")).toHaveCount(0);
});

test("Print: the cheat sheet generated from the data", async ({ page }) => {
  await page.goto("print");
  const section = (name: string) =>
    page.locator("section").filter({
      has: page.getByRole("heading", { name, exact: true }),
    });
  const row = (name: string) =>
    page.getByRole("row", { name: new RegExp(`^${name}`) });

  for (const block of ["P", "C", "F", "V", "S"])
    await expect(
      page.getByRole("heading", { name: new RegExp(`^${block} ·`) }),
    ).toBeVisible();
  await expect(row("Vollmilch 3,5 %")).toContainText("½C + ½F");
  await expect(row("Lachs")).toContainText("1P + 1F");

  const formulas = section("Formeln");
  await expect(
    formulas.getByRole("row").filter({ hasText: "Frühstück" }),
  ).toContainText(["2P + 1–2C (+ 0–1F)", "2P + 2C + 1F"].join(""));
  await expect(
    formulas.getByRole("row").filter({ hasText: "Snack" }),
  ).toContainText("1P (+ V)");
  await expect(
    formulas.getByRole("row").filter({ hasText: "Flex" }),
  ).toContainText("250 kcal250–300 kcal");
  await expect(
    formulas.getByRole("row").filter({ hasText: "Tagessumme" }),
  ).toContainText("7P + 9C + ~2F");

  await expect(section("Komposits")).toContainText(
    "Frosta High Protein (Beutel)",
  );
  await expect(section("Komposits")).toContainText("2½P + 2C + 1F");
  await expect(section("Komposits")).toContainText("1 g Protein / 10 kcal");
  await expect(section("Regeln")).toContainText("C ist der Hebel");
  // Note bodies are Markdown, rendered to HTML.
  await expect(
    section("Regeln").locator("strong", { hasText: "Protein bleibt fix." }),
  ).toBeVisible();
  await expect(page.locator("main")).not.toContainText("**");
  await expect(section("Beispielmahlzeiten")).toContainText(
    "Als Overnight Oats ansetzen",
  );
  await expect(section("Praxis")).toContainText("Reis vorkochen");
  await expect(section("Praxis")).toContainText(
    "Höchstens eine sehr salzige Mahlzeit am Tag, die anderen unter 1,5 g.",
  );
});

test("Print: no navigation, Block-type colours kept, two A4 pages", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "page.pdf is Chromium-only");
  await page.goto("print");
  await page.emulateMedia({ media: "print" });

  await expect(page.getByRole("navigation")).toBeHidden();
  const badge = page.getByRole("heading", { name: /^F ·/ }).locator("span");
  await expect(badge).toHaveCSS("print-color-adjust", "exact");

  const pdf = await page.pdf({
    format: "A4",
    preferCSSPageSize: true,
    printBackground: true,
  });
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? [];
  expect(pages).toHaveLength(2);
});

test("Print: the Vorrat list, grouped by Block type and storage", async ({
  page,
}) => {
  await page.goto("print");
  const pantry = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Vorrat", exact: true }),
  });

  await expect(pantry.getByRole("columnheader")).toHaveText([
    "Block-Typ",
    "Regal",
    "Tiefkühler",
  ]);
  await expect(pantry.getByRole("rowheader")).toHaveText([
    "P · Protein",
    "C · Kohlenhydrate",
    "F · Fett",
    "V · Gemüse",
    "S · Soße",
  ]);
  await expect(pantry.getByRole("listitem")).toHaveCount(28);
  await expect(
    pantry.getByRole("row", { name: /^P ·/ }).getByRole("cell"),
  ).toHaveText([
    /Thunfisch im eigenen Saft.*Whey-Shake/,
    /Hähnchenbrust.*Lachs/,
  ]);
});
