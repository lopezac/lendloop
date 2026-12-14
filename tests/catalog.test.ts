import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const listing = {
  ownerId: "ana",
  name: "Cordless drill",
  category: "Power tools",
  condition: "Good",
  description: "Includes a spare battery.",
  published: true,
};
const publicFields = { name: "Cordless drill", category: "Power tools" };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-10T00:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

test("the public catalog exposes only name and category for available listings", async () => {
  const t = convexTest({ schema, modules });
  await t.run(async (ctx) => {
    await ctx.db.insert("listings", listing);
    await ctx.db.insert("listings", {
      ...listing,
      name: "Saw",
      published: false,
    });
    const listingId = await ctx.db.insert("listings", {
      ...listing,
      name: "Sander",
    });
    await ctx.db.insert("loans", {
      listingId,
      startDate: "2026-06-10",
      dueDate: "2026-06-12",
    });
  });

  expect(await t.query(api.catalog.availableToday)).toStrictEqual([
    publicFields,
  ]);
});

test.each([
  {
    scenario: "due today",
    startDate: "2026-06-09",
    dueDate: "2026-06-10",
    available: false,
  },
  {
    scenario: "overdue",
    startDate: "2026-06-08",
    dueDate: "2026-06-09",
    available: false,
  },
  {
    scenario: "future",
    startDate: "2026-06-11",
    dueDate: "2026-06-12",
    available: true,
  },
  {
    scenario: "returned",
    startDate: "2026-06-09",
    dueDate: "2026-06-12",
    available: true,
  },
])(
  "availability for a loan that is $scenario",
  async ({ scenario, startDate, dueDate, available }) => {
    const t = convexTest({ schema, modules });
    await t.run(async (ctx) => {
      const listingId = await ctx.db.insert("listings", listing);
      await ctx.db.insert("loans", {
        listingId,
        startDate,
        dueDate,
        returnedAt: scenario === "returned" ? Date.now() : undefined,
      });
    });
    expect(await t.query(api.catalog.availableToday)).toStrictEqual(
      available ? [publicFields] : [],
    );
    const ana = t.withIdentity({ subject: "ana" });
    expect((await ana.query(api.catalog.all, {})).tools).toMatchObject([
      { ...publicFields, available, canRequest: false },
    ]);
    const bruno = t.withIdentity({ subject: "bruno" });
    expect((await bruno.query(api.catalog.all, {})).tools).toMatchObject([
      { available, canRequest: scenario !== "overdue" },
    ]);
    const [mine] = await ana.query(api.listings.mine);
    expect(mine.available).toBe(available);
    expect(mine.loans).toStrictEqual(
      scenario === "returned"
        ? []
        : [
            {
              id: expect.any(String),
              startDate,
              dueDate,
              status:
                scenario === "future"
                  ? "Scheduled"
                  : scenario === "overdue"
                    ? "Overdue"
                    : "Active",
            },
          ],
    );
    if (scenario !== "returned") {
      await expect(
        ana.mutation(api.listings.remove, { id: mine.id }),
      ).rejects.toThrow("outstanding");
    } else {
      await ana.mutation(api.listings.remove, { id: mine.id });
      expect(await ana.query(api.listings.mine)).toEqual([]);
    }
  },
);

test("seeding twice leaves one set of examples and hides the borrowed ladder", async () => {
  const t = convexTest({ schema, modules });
  expect(await t.query(api.catalog.availableToday)).toEqual([]);
  await t.mutation(internal.seed.catalog);
  await t.mutation(internal.seed.catalog);
  const tools = await t.query(api.catalog.availableToday);
  expect(tools).toHaveLength(8);
  expect(tools).toContainEqual(publicFields);
  expect(tools.some(({ name }) => name === "Extension ladder")).toBe(false);
});

test("seeding upgrades the original ladder loan once and leaves other loans alone", async () => {
  const t = convexTest({ schema, modules });
  const { ladder, drill } = await t.run(async (ctx) => {
    const dates = { startDate: "2026-06-01", dueDate: "2026-06-02" };
    const ladderId = await ctx.db.insert("listings", {
      ...listing,
      name: "Extension ladder",
      ownerId: "demo-lender",
    });
    const drillId = await ctx.db.insert("listings", listing);
    return {
      ladder: await ctx.db.insert("loans", { ...dates, listingId: ladderId }),
      drill: await ctx.db.insert("loans", { ...dates, listingId: drillId }),
    };
  });
  await t.mutation(internal.seed.catalog);
  await t.mutation(internal.seed.catalog);
  await t.run(async (ctx) => {
    const requests = await ctx.db.query("borrowRequests").collect();
    expect(requests).toMatchObject([
      {
        status: "approved",
        borrowerId: "demo-borrower",
        startDate: "2026-06-01",
        endDate: "2026-06-02",
      },
    ]);
    expect((await ctx.db.get(ladder))?.requestId).toEqual(requests[0]._id);
    expect((await ctx.db.get(drill))?.requestId).toBeUndefined();
  });
});
