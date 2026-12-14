import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const details = {
  name: "Plane",
  category: "Hand tools",
  condition: "Good",
  description: "Sharp blade",
};

function setup() {
  const guest = convexTest({ schema, modules });
  return {
    guest,
    ana: guest.withIdentity({ subject: "ana" }),
    bruno: guest.withIdentity({ subject: "bruno" }),
  };
}

test("guests cannot use member operations and only owners can change their listings", async () => {
  const { guest, ana, bruno } = setup();
  const id = await ana.mutation(api.listings.create, details);
  const forged = { ...details, ownerId: "bruno" };
  await expect(ana.mutation(api.listings.create, forged)).rejects.toThrow();
  await expect(guest.query(api.catalog.all, {})).rejects.toThrow(
    "Sign in required",
  );
  await expect(guest.query(api.listings.mine)).rejects.toThrow(
    "Sign in required",
  );
  await expect(guest.mutation(api.listings.create, details)).rejects.toThrow(
    "Sign in required",
  );
  for (const user of [guest, bruno]) {
    await expect(
      user.mutation(api.listings.edit, { id, ...details, name: "Taken" }),
    ).rejects.toThrow();
    await expect(user.mutation(api.listings.remove, { id })).rejects.toThrow();
  }
  expect(await bruno.query(api.listings.mine)).toEqual([]);
  expect(await ana.query(api.listings.mine)).toMatchObject([
    { id, ...details },
  ]);
  await ana.mutation(api.listings.edit, {
    id,
    ...details,
    name: "  Block plane  ",
  });
  expect(
    (await bruno.query(api.catalog.all, { category: "Garden" })).tools,
  ).toEqual([]);
  expect(
    (await bruno.query(api.catalog.all, { category: "Hand tools" })).tools,
  ).toStrictEqual([
    { ...details, id, name: "Block plane", available: true, canRequest: true },
  ]);
  await ana.mutation(api.listings.remove, { id });
  expect(await guest.query(api.catalog.availableToday)).toEqual([]);
  expect((await ana.query(api.catalog.all, {})).tools).toEqual([]);
  expect(await ana.query(api.listings.mine)).toEqual([]);
  await expect(
    ana.mutation(api.listings.edit, { id, ...details }),
  ).rejects.toThrow();
});

test.each(Object.keys(details))(
  "create and edit validate %s",
  async (field) => {
    const { ana } = setup();
    const id = await ana.mutation(api.listings.create, details);
    for (const value of ["   ", "x".repeat(501)]) {
      const invalid = { ...details, [field]: value };
      await expect(
        ana.mutation(api.listings.create, invalid),
      ).rejects.toThrow();
      await expect(
        ana.mutation(api.listings.edit, { id, ...invalid }),
      ).rejects.toThrow();
    }
    expect(await ana.query(api.listings.mine)).toMatchObject([
      { id, ...details },
    ]);
  },
);

test("removed tools stay visible only to their owner until the final return", async () => {
  const { ana, bruno, guest } = setup();
  const id = await ana.mutation(api.listings.create, details);
  const loan = await guest.run(async (ctx) => {
    await ctx.db.patch(id, { published: false });
    return ctx.db.insert("loans", {
      listingId: id,
      startDate: "2099-01-01",
      dueDate: "2099-01-02",
    });
  });
  expect((await bruno.query(api.catalog.all, {})).tools).toEqual([]);
  expect(await bruno.query(api.listings.mine)).toEqual([]);
  expect(await ana.query(api.listings.mine)).toMatchObject([
    {
      id,
      published: false,
      available: false,
      loans: [{ status: "Scheduled" }],
    },
  ]);
  await guest.run((ctx) => ctx.db.patch(loan, { returnedAt: Date.now() }));
  expect(await ana.query(api.listings.mine)).toEqual([]);
});
