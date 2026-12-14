import { randomUUID } from "node:crypto";
import { createClerkClient } from "@clerk/backend";
import {
  clerk,
  clerkSetup,
  setupClerkTestingToken,
} from "@clerk/testing/playwright";
import { test as base } from "@playwright/test";

// Playwright only requests a testing token for tests that use this fixture.
export const test = base.extend<{
  clerk: typeof clerk;
  createAccount: () => Promise<{ id: string; email: string; password: string }>;
}>({
  clerk: async ({ page }, provide) => {
    const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!publishableKey || !secretKey) {
      throw new Error("Set both Clerk development keys in .env.local.");
    }
    await clerkSetup({ publishableKey, secretKey, dotenv: false });
    await setupClerkTestingToken({ page });
    await provide(clerk);
  },
  createAccount: async ({}, provide) => {
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey?.startsWith("sk_test_")) {
      throw new Error("Use a Clerk development instance.");
    }
    const client = createClerkClient({ secretKey });
    const accounts: string[] = [];
    try {
      await provide(async () => {
        const email = `lendloop-${randomUUID()}+clerk_test@example.com`;
        const password = randomUUID() + "Aa1!";
        const user = await client.users.createUser({
          emailAddress: [email],
          password,
        });
        accounts.push(user.id);
        return { id: user.id, email, password };
      });
    } finally {
      await Promise.all(accounts.map((id) => client.users.deleteUser(id)));
    }
  },
});

export { expect } from "@playwright/test";
