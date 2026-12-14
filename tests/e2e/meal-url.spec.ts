import { expect, test } from "@playwright/test";

test("a Meal URL restores the Meal, and every change is written back to the URL", async ({
  page,
}) => {
  await page.goto(
    "./?phase=cut&meal=lunch&f=chicken-breast,rice,chicken-breast,broccoli",
  );

  const status = page.getByTestId("status");
  await expect(status).toHaveText("1 C fehlt");
  await expect(
    page.getByRole("button", { name: "Hähnchenbrust entfernen" }),
  ).toHaveCount(2);

  await page.getByRole("button", { name: "C wählen" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Reis hinzufügen" })
    .click();
  await expect(status).toHaveText("Passt");
  await expect(page).toHaveURL(
    /\/2p2c\/\?phase=cut&meal=lunch&f=chicken-breast,rice,chicken-breast,broccoli,rice$/,
  );

  await page.reload();
  await expect(status).toHaveText("Passt");

  // A Phase from the URL is applied but not remembered.
  expect(await page.evaluate(() => localStorage.getItem("phase"))).toBeNull();
});

test("an empty Builder writes the default Phase and Meal to the URL", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page).toHaveURL(/\/2p2c\/\?phase=cut&meal=lunch$/);
});

test("unknown Food IDs are skipped with a visible notice", async ({ page }) => {
  await page.goto("./?phase=cut&meal=lunch&f=tuna,unicorn-steak");

  await expect(page.getByTestId("unknown-notice")).toContainText(
    "unicorn-steak",
  );
  await expect(
    page.getByRole("button", { name: "Thunfisch im eigenen Saft entfernen" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/f=tuna$/);
});

test("Share uses the Web Share API when available", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { shared: ShareData[] };
    w.shared = [];
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        w.shared.push(data);
      },
    });
  });
  await page.goto("./?phase=cut&meal=lunch&f=tuna");

  await page.getByRole("button", { name: "Teilen" }).click();

  await expect
    .poll(() =>
      page.evaluate(
        () => (window as unknown as { shared: ShareData[] }).shared[0]?.url,
      ),
    )
    .toMatch(/^http:\/\/localhost:\d+\/2p2c\/\?phase=cut&meal=lunch&f=tuna$/);
});

test("Share falls back to copying the link, with confirmation", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { copied: string[] };
    w.copied = [];
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          w.copied.push(text);
        },
      },
    });
  });
  await page.goto("./?phase=cut&meal=lunch&f=rice");

  await page.getByRole("button", { name: "Teilen" }).click();

  await expect(page.getByText("Link kopiert")).toBeVisible();
  expect(
    await page.evaluate(
      () => (window as unknown as { copied: string[] }).copied,
    ),
  ).toEqual([expect.stringMatching(/\/2p2c\/\?phase=cut&meal=lunch&f=rice$/)]);
});
