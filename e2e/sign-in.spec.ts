import { randomUUID } from "node:crypto";
import { createClerkClient } from "@clerk/backend";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api";
import { expect, test } from "./fixtures";

test.skip(
  !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  "Guest-only development",
);

const signIn = "Sign in to lend or borrow";

test("canceling sign-in leaves a guest with read-only access", async ({
  page,
  clerk,
}) => {
  await page.goto("/");
  await clerk.loaded({ page });
  const button = page.getByRole("button", { name: signIn });
  await button.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(button).toBeVisible();
  await expect(page.getByText("Cordless drill")).toBeVisible();
  expect(await page.evaluate(() => Boolean(window.Clerk.session))).toBe(false);

  const client = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  await expect(client.query(api.session.currentUserId)).rejects.toThrow(
    "Sign in required",
  );
});

test("Convex recognizes the same user who signs in through Clerk", async ({
  page,
  clerk,
}) => {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey?.startsWith("sk_test_")) {
    throw new Error("Use a Clerk development instance.");
  }
  const client = createClerkClient({ secretKey });
  const email = `lendloop-${randomUUID()}+clerk_test@example.com`;
  const password = randomUUID() + "Aa1!";
  const user = await client.users.createUser({
    emailAddress: [email],
    password,
  });
  try {
    await page.goto("/");
    await clerk.loaded({ page });
    await page.getByRole("button", { name: signIn }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/email address/i).fill(email);
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();
    await dialog.getByLabel("Password", { exact: true }).fill(password);
    await dialog.getByRole("button", { name: "Continue", exact: true }).click();
    const signedIn = page.getByText("Signed in", { exact: true });
    const code = dialog.getByRole("textbox", {
      name: "Enter verification code",
    });
    await expect(code.or(signedIn)).toBeVisible();
    if (await code.isVisible()) {
      // Clerk's development code for +clerk_test addresses on new devices.
      await code.fill("424242");
    }
    await expect(signedIn).toBeVisible();
    await expect(page.getByText("Cordless drill")).toBeVisible();

    const token = await page.evaluate(() => window.Clerk.session?.getToken());
    if (!token) throw new Error("Missing Clerk session token");
    const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
    convex.setAuth(token);
    expect(await convex.query(api.session.currentUserId)).toBe(user.id);

    const cards = page.getByRole("listitem");
    const drill = cards.filter({ hasText: "Cordless drill" });
    const ladder = cards.filter({ hasText: "Extension ladder" });
    await expect(drill).toContainText("Available today");
    await expect(ladder).toContainText("Unavailable today");
    await expect(ladder.getByRole("button")).toHaveCount(0);
    const category = page.getByRole("combobox", { name: "Category" });
    await category.selectOption("Hand tools");
    await expect(drill).toHaveCount(0);
    await expect(ladder).toContainText("Unavailable today");
    await category.selectOption("");
    await expect(drill).toBeVisible();

    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const name = "Test plane " + randomUUID();
    await button("My listings").click();
    await expect(ladder).toHaveCount(0);
    await button("List a tool").click();
    await page.getByLabel("Tool name").fill(name);
    await page.getByLabel("Category").fill("Hand tools");
    await page.getByLabel("Condition").fill("Good");
    await page.getByLabel("Description").fill("   ");
    await expect(button("Publish")).toBeDisabled();
    await page.getByLabel("Description").fill("Sharp blade");
    await button("Publish").click();
    await expect(page.getByText(name)).toBeVisible();
    await button("Catalog").click();
    await expect(page.getByText(name)).toBeVisible();
    await button("My listings").click();
    await button("Edit").click();
    await page.getByLabel("Condition").fill("Excellent");
    await button("Save changes").click();
    await expect(cards).toContainText("Excellent");
    await page.reload();
    await expect(cards.filter({ hasText: name })).toContainText("Excellent");
    await button("My listings").click();
    await button("Delete").click();
    await button("Confirm deletion").click();
    await expect(page.getByText("You have no listings yet.")).toBeVisible();
    await button("Catalog").click();
    await expect(drill).toBeVisible();
    await expect(page.getByText(name)).toHaveCount(0);

    await clerk.signOut({ page });
    await expect(page.getByRole("button", { name: signIn })).toBeVisible();
  } finally {
    await client.users.deleteUser(user.id);
  }
});
