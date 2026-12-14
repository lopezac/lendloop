import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";

const modules = import.meta.glob("../convex/**/*.ts");

test("the health query reports a guest without an identity", async () => {
  const t = convexTest({ modules });
  expect(await t.query(api.health.check)).toEqual({ authenticated: false });
});

test("the health query confirms an identity without exposing its fields", async () => {
  const t = convexTest({ modules }).withIdentity({ subject: "test-user" });
  expect(await t.query(api.health.check)).toEqual({ authenticated: true });
});
