import { expect, test } from "./fixtures";

test("the home page connects to the development backend as a guest", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "LendLoop" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText(
    "Connected to Convex · Guest",
  );
});

if (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
  test("Clerk loads with a development testing token", async ({
    page,
    clerk,
  }) => {
    await page.goto("/");
    await clerk.loaded({ page });
  });
}
