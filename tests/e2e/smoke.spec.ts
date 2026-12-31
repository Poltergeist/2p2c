import { expect, test } from "@playwright/test";

test("Builder: picking Foods for Cut × Lunch updates totals and Status", async ({
  page,
}) => {
  // Relative path keeps the /2p2c base from baseURL.
  await page.goto("./");

  await expect(
    page.getByRole("heading", { name: "Cut · Mittagessen" }),
  ).toBeVisible();
  const status = page.getByTestId("status");
  await expect(status).toHaveText("2 P fehlen · 2 C fehlen · V fehlt");

  // Interactive once the island has hydrated (Astro drops the `ssr` attribute).
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  const picker = page.getByRole("dialog");
  const pick = (name: string) =>
    picker.getByRole("button", { name: `${name} hinzufügen` }).click();

  await page.getByRole("button", { name: "P wählen" }).click();
  await pick("Hähnchenbrust");
  await pick("Hähnchenbrust");
  await picker.getByRole("button", { name: "Fertig" }).click();
  await page.getByRole("button", { name: "C wählen" }).click();
  await pick("Reis");
  await pick("Reis");
  await page.keyboard.press("Escape");

  await expect(status).toHaveText("V fehlt");
  await expect(page.getByTestId("kcal")).toHaveText("≈ 540 kcal");

  await page.getByTestId("add-food").click();
  await pick("Brokkoli");
  await page.keyboard.press("Escape");
  await expect(status).toHaveText("Passt");

  await page.getByRole("button", { name: "Reis entfernen" }).first().click();
  await expect(status).toHaveText("1 C fehlt");
});

test("assets load under the /2p2c base path", async ({ page }) => {
  const failed: string[] = [];
  page.on("response", (res) => {
    if (res.status() >= 400) failed.push(res.url());
  });
  await page.goto("./");
  await expect(page.getByTestId("slots")).toBeVisible();
  expect(failed).toEqual([]);
});

test("Builder: the salt total and level update with the picked Foods, not the Status", async ({
  page,
}) => {
  const salt = page.getByTestId("salt");
  const status = page.getByTestId("status");
  const open = (foods: string) =>
    page.goto(`./?phase=cut&meal=lunch&f=${foods}`);

  await open("chicken-breast,chicken-breast,rice,rice,broccoli");
  await expect(salt).toHaveText("≈ 0,5 g Salz (ohne Zusalzen)");
  await expect(status).toHaveText("Passt");

  await open("chicken-breast,chicken-breast,rice,rice,broccoli,teriyaki");
  await expect(salt).toHaveText("≈ 2,6 g Salz (ohne Zusalzen) · sehr salzig");
  await expect(status).toHaveText("Passt");

  await page
    .getByRole("button", { name: "Hähnchenbrust entfernen" })
    .first()
    .click();
  await expect(salt).toHaveText("≈ 2,4 g Salz (ohne Zusalzen) · salzig");
});
