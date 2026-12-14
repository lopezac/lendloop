import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

test.use({ actionTimeout: 12_000 });
test.skip(
  !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  "Guest-only development",
);

test("Ana lends a drill to Bruno and confirms its return", async ({
  browser,
  page: ana,
  clerk,
  createAccount,
}) => {
  test.setTimeout(60_000);
  const bruno = await browser.newPage();
  const name = "Test drill " + randomUUID();
  const button = (page: Page, name: string) =>
    page.getByRole("button", { name, exact: true });
  const card = (page: Page) =>
    page.getByRole("listitem").filter({ hasText: name });
  async function signIn(page: Page) {
    const { email } = await createAccount();
    await page.goto("/");
    await clerk.signIn({ page, emailAddress: email });
    await expect(button(page, "My listings")).toBeVisible();
  }
  try {
    await signIn(ana);
    await signIn(bruno);
    await button(ana, "Incoming requests").click();
    await expect(ana.getByText("No incoming requests yet.")).toBeVisible();
    await button(ana, "List a tool").click();
    const dialog = ana.getByRole("dialog");
    await dialog.getByLabel("Tool name").fill(name);
    await dialog.getByLabel("Category").fill("Power tools");
    await dialog.getByLabel("Condition").fill("Good");
    await dialog.getByLabel("Description").fill("Includes a battery.");
    await button(ana, "Publish").click();
    await expect(card(ana)).toBeVisible();
    await button(ana, "Catalog").click();
    await expect(card(ana)).toBeVisible();
    await expect(card(ana).getByRole("button")).toHaveCount(0);

    const today = new Date().toISOString().slice(0, 10);
    async function requestToday() {
      await card(bruno).getByRole("button", { name: "Request" }).click();
      await expect(button(bruno, "Send request")).toBeDisabled();
      await bruno.getByLabel("Start date").fill(today);
      await bruno.getByLabel("End date").fill(today);
      await button(bruno, "Send request").click();
      await expect(
        bruno.getByRole("heading", { name: "My requests" }),
      ).toBeVisible();
      await expect(card(bruno).filter({ hasText: "Pending" })).toBeVisible();
    }
    await requestToday();
    await button(ana, "Incoming requests").click();
    await expect(card(ana)).toContainText("Pending");
    await expect(card(ana)).toContainText(today);
    await button(ana, "Approve").click();
    await expect(card(ana)).toContainText("Approved");
    await expect(card(ana).getByRole("button")).toHaveCount(0);
    await expect(card(bruno)).toContainText("Active");
    await expect(card(bruno)).toContainText("Due " + today);
    await button(ana, "My listings").click();
    await expect(card(ana)).toContainText("Active");
    await expect(button(ana, "Delete")).toBeDisabled();
    await button(ana, "Mark as returned").click();
    await button(ana, "Confirm return").click();
    await expect(card(ana)).not.toContainText("Active");
    await expect(card(ana)).toContainText("Available");
    await expect(card(bruno)).toContainText("Returned");
    await button(ana, "Incoming requests").click();
    await expect(card(ana)).toContainText("Approved");
    await expect(card(ana)).not.toContainText("Returned");
    await button(bruno, "Catalog").click();
    await requestToday();
    await button(ana, "Decline").click();
    await expect(card(bruno).filter({ hasText: "Declined" })).toBeVisible();
    await expect(card(ana).getByRole("button")).toHaveCount(0);
    await button(ana, "My listings").click();
    await button(ana, "Delete").click();
    await button(ana, "Confirm deletion").click();
    await expect(ana.getByText("You have no listings yet.")).toBeVisible();
    await bruno.reload();
    await button(bruno, "My requests").click();
    await expect(card(bruno).filter({ hasText: "Returned" })).toBeVisible();
  } finally {
    await bruno.close();
  }
});
