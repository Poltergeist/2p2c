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

  await page.getByRole("button", { name: "Hähnchenbrust hinzufügen" }).click();
  await page.getByRole("button", { name: "Hähnchenbrust hinzufügen" }).click();
  await page.getByRole("button", { name: "Reis hinzufügen" }).click();
  await page.getByRole("button", { name: "Reis hinzufügen" }).click();

  await expect(status).toHaveText("V fehlt");
  await expect(page.getByTestId("kcal")).toHaveText("≈ 540 kcal");

  await page.getByRole("button", { name: "Brokkoli hinzufügen" }).click();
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
