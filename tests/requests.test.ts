import { convexTest } from "convex-test";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { api, internal } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");
const today = "2026-06-10";
const tomorrow = "2026-06-11";
const later = "2026-06-12";
const details = {
  name: "Drill",
  category: "Power tools",
  condition: "Good",
  description: "Spare battery",
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(today + "T23:59:59Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

async function setup() {
  const guest = convexTest({ schema, modules });
  const ana = guest.withIdentity({ subject: "ana" });
  const bruno = guest.withIdentity({ subject: "bruno", name: "Bruno" });
  const cara = guest.withIdentity({ subject: "cara" });
  const listingId = await ana.mutation(api.listings.create, details);
  const dates = { listingId, startDate: today, endDate: today };
  const loans = () => guest.run((ctx) => ctx.db.query("loans").collect());
  return { guest, ana, bruno, cara, listingId, dates, loans };
}

test("only participants see a pending single-day request and it reserves nothing", async () => {
  const { guest, ana, bruno, cara, dates, loans } = await setup();
  const id = await bruno.mutation(api.requests.submit, dates);
  const request = {
    id,
    name: "Drill",
    startDate: today,
    endDate: today,
    status: "pending",
  };
  expect(await ana.query(api.requests.incoming)).toStrictEqual([
    { ...request, borrower: "Bruno" },
  ]);
  expect(await bruno.query(api.requests.mine)).toMatchObject([request]);
  expect(await ana.query(api.requests.mine)).toEqual([]);
  expect(await bruno.query(api.requests.incoming)).toEqual([]);
  expect(await cara.query(api.requests.mine)).toEqual([]);
  expect(await cara.query(api.requests.incoming)).toEqual([]);
  expect(await loans()).toEqual([]);
  expect(await guest.query(api.catalog.availableToday)).toHaveLength(1);
  await expect(guest.query(api.requests.mine)).rejects.toThrow(
    "Sign in required",
  );
  await expect(guest.query(api.requests.incoming)).rejects.toThrow(
    "Sign in required",
  );
  await expect(guest.mutation(api.requests.submit, dates)).rejects.toThrow(
    "Sign in required",
  );
  await expect(ana.mutation(api.requests.submit, dates)).rejects.toThrow(
    "own tool",
  );
  const forged = { ...dates, borrowerId: "cara" };
  await expect(bruno.mutation(api.requests.submit, forged)).rejects.toThrow();
});

test("submission requires real calendar dates, today or later, in order", async () => {
  const { ana, bruno, dates } = await setup();
  for (const change of [
    { startDate: undefined },
    { endDate: undefined },
    { startDate: "" },
    { startDate: "2026-06-09" },
    { endDate: "2026-06-09" },
    { endDate: "2027-02-29" },
    { endDate: "2026-6-11" },
    { endDate: "2026-06-31" },
  ]) {
    await expect(
      bruno.mutation(api.requests.submit, {
        ...dates,
        ...change,
      } as typeof dates),
    ).rejects.toThrow();
  }
  expect(await ana.query(api.requests.incoming)).toEqual([]);
});

test("only the owner can decide once and a decline releases all dates", async () => {
  const { guest, ana, bruno, cara, dates, loans } = await setup();
  const id = await bruno.mutation(api.requests.submit, dates);
  for (const caller of [guest, bruno, cara]) {
    await expect(
      caller.mutation(api.requests.approve, { id }),
    ).rejects.toThrow();
    await expect(
      caller.mutation(api.requests.decline, { id }),
    ).rejects.toThrow();
  }
  expect(await ana.query(api.requests.incoming)).toMatchObject([
    { status: "pending" },
  ]);
  await ana.mutation(api.requests.decline, { id });
  await expect(ana.mutation(api.requests.approve, { id })).rejects.toThrow(
    "pending",
  );
  await expect(ana.mutation(api.requests.decline, { id })).rejects.toThrow(
    "pending",
  );
  expect(await loans()).toEqual([]);
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { status: "declined", loan: null },
  ]);
  expect(await ana.query(api.requests.incoming)).toMatchObject([
    { status: "declined" },
  ]);
  await cara.mutation(api.requests.submit, dates);
});

test("competing inclusive approvals create exactly one loan and leave the other request pending", async () => {
  const { ana, bruno, cara, dates, loans } = await setup();
  const first = await bruno.mutation(api.requests.submit, {
    ...dates,
    endDate: tomorrow,
  });
  const second = await cara.mutation(api.requests.submit, {
    ...dates,
    startDate: tomorrow,
    endDate: later,
  });
  const results = await Promise.allSettled(
    [first, second].map((id) => ana.mutation(api.requests.approve, { id })),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const [approved, pending] =
    results[0].status === "fulfilled" ? [first, second] : [second, first];
  await expect(
    ana.mutation(api.requests.approve, { id: approved }),
  ).rejects.toThrow("pending");
  await expect(
    ana.mutation(api.requests.decline, { id: approved }),
  ).rejects.toThrow("pending");
  await expect(
    ana.mutation(api.requests.approve, { id: pending }),
  ).rejects.toThrow("unavailable");
  expect(await loans()).toMatchObject([
    { requestId: approved, listingId: dates.listingId },
  ]);
  expect(await ana.query(api.requests.incoming)).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: approved, status: "approved" }),
      expect.objectContaining({ id: pending, status: "pending" }),
    ]),
  );
  await ana.mutation(api.requests.decline, { id: pending });
});

test("adjacent days are free, both endpoints are booked and a future loan leaves today free", async () => {
  const { guest, ana, bruno, cara, dates, loans } = await setup();
  const id = await bruno.mutation(api.requests.submit, {
    ...dates,
    startDate: tomorrow,
    endDate: later,
  });
  await ana.mutation(api.requests.approve, { id });
  expect(await loans()).toMatchObject([
    { requestId: id, startDate: tomorrow, dueDate: later },
  ]);
  expect(await guest.query(api.catalog.availableToday)).toHaveLength(1);
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { status: "approved", loan: { status: "Scheduled", dueDate: later } },
  ]);
  const next = "2026-06-13";
  for (const [startDate, endDate] of [
    [today, tomorrow],
    [later, next],
    [today, next],
    [tomorrow, tomorrow],
  ]) {
    await expect(
      cara.mutation(api.requests.submit, { ...dates, startDate, endDate }),
    ).rejects.toThrow("unavailable");
  }
  await cara.mutation(api.requests.submit, dates);
  await cara.mutation(api.requests.submit, {
    ...dates,
    startDate: next,
    endDate: next,
  });
  await guest.mutation(internal.calendar.midnight);
  vi.setSystemTime(new Date(tomorrow));
  await guest.mutation(internal.calendar.midnight);
  expect(
    await guest.run((ctx) => ctx.db.query("calendar").collect()),
  ).toMatchObject([{ day: tomorrow }]);
  expect(await guest.query(api.catalog.availableToday)).toEqual([]);
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { loan: { status: "Active" } },
  ]);
});

test("approval rechecks UTC dates and overdue loans even for non-overlapping requests", async () => {
  const { ana, bruno, cara, dates, loans } = await setup();
  const expired = await bruno.mutation(api.requests.submit, dates);
  const future = { ...dates, startDate: later, endDate: later };
  const blocked = await bruno.mutation(api.requests.submit, future);
  const id = await cara.mutation(api.requests.submit, dates);
  await ana.mutation(api.requests.approve, { id });
  vi.setSystemTime(new Date(tomorrow));
  await expect(
    ana.mutation(api.requests.approve, { id: expired }),
  ).rejects.toThrow("passed");
  await expect(
    ana.mutation(api.requests.approve, { id: blocked }),
  ).rejects.toThrow("overdue");
  await expect(cara.mutation(api.requests.submit, future)).rejects.toThrow(
    "overdue",
  );
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { status: "pending" },
    { status: "pending" },
  ]);
  expect(await loans()).toHaveLength(1);
});

test("deletion declines all pending requests, retains history and blocks submissions", async () => {
  const { ana, bruno, cara, dates, listingId, loans } = await setup();
  const id = await bruno.mutation(api.requests.submit, dates);
  await cara.mutation(api.requests.submit, dates);
  await ana.mutation(api.listings.remove, { id: listingId });
  expect(await ana.query(api.requests.incoming)).toMatchObject([
    { status: "declined" },
    { status: "declined" },
  ]);
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { name: "Drill", status: "declined" },
  ]);
  await expect(ana.mutation(api.requests.approve, { id })).rejects.toThrow();
  await expect(bruno.mutation(api.requests.submit, dates)).rejects.toThrow(
    "no longer",
  );
  expect(await loans()).toEqual([]);
});

test("only the lender can record a return once, releasing remaining days and losing loan access", async () => {
  const { guest, ana, bruno, cara, dates, listingId, loans } = await setup();
  const id = await bruno.mutation(api.requests.submit, {
    ...dates,
    endDate: later,
  });
  await ana.mutation(api.requests.approve, { id });
  const [tool] = await ana.query(api.listings.mine);
  const loan = { id: tool.loans[0].id };
  expect(tool.loans).toMatchObject([{ status: "Active" }]);
  await expect(
    ana.mutation(api.listings.remove, { id: listingId }),
  ).rejects.toThrow("outstanding");
  for (const caller of [guest, bruno, cara]) {
    await expect(
      caller.mutation(api.loans.markReturned, loan),
    ).rejects.toThrow();
  }
  expect(await guest.query(api.catalog.availableToday)).toEqual([]);
  await ana.mutation(api.loans.markReturned, loan);
  const [{ returnedAt }] = await loans();
  expect(returnedAt).toEqual(expect.any(Number));
  vi.setSystemTime(new Date(tomorrow));
  await expect(ana.mutation(api.loans.markReturned, loan)).rejects.toThrow();
  expect(await loans()).toMatchObject([{ returnedAt }]);
  expect(await guest.query(api.catalog.availableToday)).toHaveLength(1);
  expect(await ana.query(api.listings.mine)).toMatchObject([
    { loans: [], available: true },
  ]);
  expect(await ana.query(api.requests.incoming)).toStrictEqual([
    {
      id,
      name: "Drill",
      borrower: "Bruno",
      startDate: today,
      endDate: later,
      status: "approved",
    },
  ]);
  expect(await ana.query(api.requests.mine)).toEqual([]);
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { status: "approved", loan: { status: "Returned", dueDate: later } },
  ]);
  await cara.mutation(api.requests.submit, {
    ...dates,
    startDate: tomorrow,
    endDate: later,
  });
  await ana.mutation(api.listings.remove, { id: listingId });
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { status: "approved", loan: { status: "Returned" } },
  ]);
});

test("a removed tool permits overdue and active returns but stays hidden after its last return", async () => {
  const { guest, ana, bruno, cara, dates, listingId } = await setup();
  const first = await bruno.mutation(api.requests.submit, dates);
  const second = await cara.mutation(api.requests.submit, {
    ...dates,
    startDate: later,
    endDate: later,
  });
  await ana.mutation(api.requests.approve, { id: first });
  await ana.mutation(api.requests.approve, { id: second });
  const [
    {
      loans: [active, scheduled],
    },
  ] = await ana.query(api.listings.mine);
  await expect(
    ana.mutation(api.loans.markReturned, { id: scheduled.id }),
  ).rejects.toThrow("started");
  await guest.run((ctx) => ctx.db.patch(listingId, { published: false }));
  vi.setSystemTime(new Date(tomorrow));
  expect(await bruno.query(api.requests.mine)).toMatchObject([
    { loan: { status: "Overdue" } },
  ]);
  await ana.mutation(api.loans.markReturned, { id: active.id });
  expect(await ana.query(api.listings.mine)).toMatchObject([
    { published: false, loans: [{ status: "Scheduled" }] },
  ]);
  vi.setSystemTime(new Date(later));
  await ana.mutation(api.loans.markReturned, { id: scheduled.id });
  expect(await ana.query(api.listings.mine)).toEqual([]);
  expect(await guest.query(api.catalog.availableToday)).toEqual([]);
  expect((await bruno.query(api.catalog.all, {})).tools).toEqual([]);
  expect(await cara.query(api.requests.mine)).toMatchObject([
    { loan: { status: "Returned" } },
  ]);
});
