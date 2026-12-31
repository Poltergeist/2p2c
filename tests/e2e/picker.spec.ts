import { expect, test, type Page } from "@playwright/test";

const ready = (page: Page) =>
  // Interactive once the island has hydrated (Astro drops the `ssr` attribute).
  expect(page.locator("astro-island[ssr]")).toHaveCount(0);

const rowNames = (page: Page) =>
  page
    .getByTestId("picker-food")
    .evaluateAll((rows) => rows.map((row) => row.getAttribute("aria-label")));

test("tapping a Slot opens a bottom sheet of that Block type; picking twice fills two Slots", async ({
  page,
}) => {
  await page.goto("./?phase=cut&meal=lunch");
  await ready(page);

  const opener = page.getByRole("button", { name: "P wählen" });
  await opener.click();
  const sheet = page.getByRole("dialog", { name: "P · Protein wählen" });
  await expect(sheet).toBeVisible();
  // Focus moves into the sheet, not onto the search (no keyboard pop-up on phones).
  await expect(sheet.getByRole("button", { name: "Fertig" })).toBeFocused();

  const chicken = sheet.getByRole("button", {
    name: "Hähnchenbrust hinzufügen",
  });
  await expect(chicken).toContainText("120 g roh");
  await expect(chicken).toContainText("130 kcal");
  await expect(chicken).toContainText("1P");
  // Only Foods counting P.
  await expect(
    sheet.getByRole("button", { name: "Reis hinzufügen" }),
  ).toHaveCount(0);

  await chicken.click();
  await chicken.click();
  await expect(chicken).toContainText("2×");
  await expect(page).toHaveURL(/f=chicken-breast,chicken-breast$/);

  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(
    page.getByTestId("slots").locator('[data-slot="filled"]'),
  ).toHaveCount(2);
  await expect(page.getByTestId("status")).toHaveText("2 C fehlen · V fehlt");
});

test("search in the sheet matches names and aliases", async ({ page }) => {
  await page.goto("./?phase=cut&meal=lunch");
  await ready(page);

  await page.getByRole("button", { name: "P wählen" }).click();
  const search = page.getByRole("dialog").getByRole("searchbox");
  await search.fill("pute");
  expect(await rowNames(page)).toEqual([
    "Putenbrust hinzufügen",
    "Putenbrust-Aufschnitt hinzufügen",
  ]);

  await search.fill("zzz");
  await expect(page.getByTestId("picker-food")).toHaveCount(0);
  await expect(page.getByText("Keine Lebensmittel gefunden.")).toBeVisible();
});

test("global add searches across all Foods", async ({ page }) => {
  await page.goto("./?phase=cut&meal=lunch");
  await ready(page);

  await page.getByRole("button", { name: "Lebensmittel hinzufügen" }).click();
  const sheet = page.getByRole("dialog", { name: "Lebensmittel hinzufügen" });
  await sheet.getByRole("searchbox").fill("brokkoli");
  await sheet.getByRole("button", { name: "Brokkoli hinzufügen" }).click();
  await sheet.getByRole("searchbox").fill("lachs");
  await sheet.getByRole("button", { name: "Lachs hinzufügen" }).click();
  await sheet.getByRole("button", { name: "Fertig" }).click();

  await expect(page).toHaveURL(/f=broccoli,salmon$/);
  await expect(page.getByTestId("status")).toHaveText(
    "1 P fehlt · 2 C fehlen · +1 F extra",
  );
});

test("the S sheet offers pesto as filling F", async ({ page }) => {
  await page.goto("./?phase=cut&meal=lunch");
  await ready(page);

  await page.getByTestId("slot-s").click();
  const pesto = page
    .getByRole("dialog")
    .getByRole("button", { name: "Pesto hinzufügen" });
  await expect(pesto).toContainText("füllt F");
  await expect(
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Mayo hinzufügen", exact: true }),
  ).not.toContainText("füllt F");
});

test("after a sweet pick, sweet Foods come first; nothing is hidden", async ({
  page,
}) => {
  await page.goto("./?phase=cut&meal=breakfast");
  await ready(page);

  await page.getByRole("button", { name: "P wählen" }).click();
  const before = await rowNames(page);
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "C wählen" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Haferflocken hinzufügen" })
    .click();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "P wählen" }).click();
  const after = await rowNames(page);
  expect(after.slice(0, 5).sort()).toEqual(
    [
      "High-Protein-Grießpudding (Milsani) hinzufügen",
      "Magerquark hinzufügen",
      "Proteinpudding hinzufügen",
      "Skyr hinzufügen",
      "Whey-Shake hinzufügen",
    ].sort(),
  );
  expect([...after].sort()).toEqual([...before].sort());
});

test("tapping a filled chip removes that Food", async ({ page }) => {
  await page.goto("./?phase=cut&meal=lunch&f=tuna,rice,tuna");
  await ready(page);

  await page.getByRole("button", { name: "Reis entfernen" }).click();
  await expect(page).toHaveURL(/f=tuna,tuna$/);
  await expect(page.getByTestId("status")).toHaveText("2 C fehlen · V fehlt");
});
