import { expect, test } from "@playwright/test";

// Seam 3: the whole user journey on the production build under /2p2c.
test("journey: Example meal → add a Food → Status changes → Catalog filter → Print", async ({
  page,
}) => {
  // Open an Example meal by its link.
  await page.goto(
    "./?phase=cut&meal=dinner&f=frosta-schlemmerfilet,potatoes,potatoes,broccoli,skyr-dip",
  );
  await expect(
    page.getByRole("heading", { name: "Cut · Abendessen" }),
  ).toBeVisible();
  // Interactive once the island has hydrated (Astro drops the `ssr` attribute).
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  const status = page.getByTestId("status");
  await expect(status).toHaveText("½ P fehlt · +1 F extra");

  // Add a Food via the global picker.
  await page.getByTestId("add-food").click();
  const picker = page.getByRole("dialog");
  await picker.getByTestId("picker-search").fill("whey");
  await picker
    .getByRole("button", { name: "Whey-Shake hinzufügen", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(status).toHaveText("½ P zu viel · +1 F extra");
  await expect(page).toHaveURL(/f=.*skyr-dip,whey-shake$/);

  // Catalog: apply a filter.
  await page.getByRole("link", { name: "Katalog" }).click();
  await expect(page).toHaveURL(/\/2p2c\/catalog\/?$/);
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  const foods = page.getByTestId("catalog-food");
  const total = await foods.count();
  await page.getByRole("button", { name: "V", exact: true }).click();
  await expect(foods.first()).toBeVisible();
  expect(await foods.count()).toBeLessThan(total);
  await expect(
    foods.getByRole("heading", { name: "Brokkoli", exact: true }),
  ).toBeVisible();

  // Print.
  await page.getByRole("link", { name: "Drucken" }).click();
  await expect(page).toHaveURL(/\/2p2c\/print\/?$/);
  await expect(
    page.getByRole("heading", { name: "Meal Blocks – Spickzettel" }),
  ).toBeVisible();
});

test("home-screen install: manifest and icons are linked, served and parse", async ({
  page,
  request,
}) => {
  await page.goto("./");

  const href = "/2p2c/manifest.webmanifest";
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    href,
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/2p2c/apple-touch-icon.png",
  );
  await expect(
    page.locator('meta[name="theme-color"]').first(),
  ).toHaveAttribute("content", /^#/);

  const res = await request.get(href);
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest).toMatchObject({
    name: "Meal Blocks",
    start_url: "/2p2c/",
    scope: "/2p2c/",
    display: "standalone",
  });
  expect(manifest.short_name).toBeTruthy();
  expect(manifest.theme_color).toMatch(/^#/);
  expect(manifest.background_color).toMatch(/^#/);

  const sizes = (manifest.icons as { sizes: string; purpose?: string }[]).map(
    (icon) => `${icon.sizes}${icon.purpose === "maskable" ? " maskable" : ""}`,
  );
  expect(sizes).toEqual(
    expect.arrayContaining(["192x192", "512x512", "512x512 maskable"]),
  );
  for (const icon of manifest.icons as { src: string }[]) {
    const img = await request.get(icon.src);
    expect(img.ok(), icon.src).toBe(true);
    expect(img.headers()["content-type"]).toBe("image/png");
  }
  const apple = await request.get("/2p2c/apple-touch-icon.png");
  expect(apple.ok()).toBe(true);
});
