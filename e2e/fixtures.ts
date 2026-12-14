import {
  clerk,
  clerkSetup,
  setupClerkTestingToken,
} from "@clerk/testing/playwright";
import { test as base } from "@playwright/test";

// Playwright only requests a testing token for tests that use this fixture.
export const test = base.extend<{ clerk: typeof clerk }>({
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
});

export { expect } from "@playwright/test";
