import { expect, test } from "./fixtures";

test("guests can browse only tools available today", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("LendLoop", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Borrow what you need. Lend what you don’t.",
    }),
  ).toBeVisible();

  const catalog = page.getByRole("list", { name: "Available today" });
  const drill = catalog
    .getByRole("listitem")
    .filter({ hasText: "Cordless drill" });
  await expect(drill.getByText("Power tools", { exact: true })).toBeVisible();
  await expect(catalog.getByText("Garden rake")).toBeVisible();
  await expect(page.getByText("Extension ladder")).toHaveCount(0);
  await expect(catalog.getByRole("button")).toHaveCount(0);
  await expect(catalog.getByRole("link")).toHaveCount(0);
});
