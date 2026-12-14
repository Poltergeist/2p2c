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
  await expect(food("Mayo")).toContainText("abmessen");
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
