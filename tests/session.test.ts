import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");

test("Convex denies guests access to the current user", async () => {
  const t = convexTest({ schema, modules });
  await expect(t.query(api.session.currentUserId)).rejects.toThrow(
    "Sign in required",
  );
});

test("Convex identifies the caller from the authenticated session", async () => {
  const t = convexTest({ schema, modules }).withIdentity({ subject: "ana" });
  expect(await t.query(api.session.currentUserId)).toBe("ana");
});
