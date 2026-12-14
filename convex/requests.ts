import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { currentDay, utcToday } from "./calendar";
import { outstanding, loanStatus } from "./loans";
import { requireIdentity, requireUser } from "./session";

const dates = { startDate: v.string(), endDate: v.string() };

function isDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

async function checkAvailability(
  ctx: QueryCtx,
  listing: Doc<"listings">,
  { startDate, endDate }: { startDate: string; endDate: string },
) {
  const today = utcToday();
  if (!listing.published)
    throw new ConvexError("This listing is no longer available.");
  if (!isDay(startDate) || !isDay(endDate))
    throw new ConvexError("Enter valid start and end dates.");
  if (startDate < today) throw new ConvexError("The start date has passed.");
  if (endDate < startDate)
    throw new ConvexError("The end date cannot precede the start date.");
  for await (const loan of outstanding(ctx, listing._id)) {
    if (loan.startDate > endDate) break;
    if (loan.dueDate < today) throw new ConvexError("This tool is overdue.");
    if (loan.dueDate >= startDate)
      throw new ConvexError("This tool is unavailable on those dates.");
  }
}

export const submit = mutation({
  args: { listingId: v.id("listings"), ...dates },
  handler: async (ctx, args) => {
    const user = await requireIdentity(ctx);
    const listing = await ctx.db.get(args.listingId);
    if (!listing) throw new ConvexError("Listing not found.");
    if (listing.ownerId === user.subject)
      throw new ConvexError("You cannot request your own tool.");
    await checkAvailability(ctx, listing, args);
    return ctx.db.insert("borrowRequests", {
      ...args,
      borrowerId: user.subject,
      borrowerName: user.name?.trim() || user.givenName?.trim(),
      status: "pending",
    });
  },
});

function summary(
  { _id: id, startDate, endDate, status }: Doc<"borrowRequests">,
  name: string,
) {
  return { id, name, startDate, endDate, status };
}

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const borrower = await requireUser(ctx);
    const today = await currentDay(ctx);
    const requests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", borrower))
      .order("desc")
      .collect();
    return Promise.all(
      requests.map(async (request) => {
        const listing = await ctx.db.get(request.listingId);
        if (!listing) throw new Error("Missing listing");
        const loan =
          request.status === "approved"
            ? await ctx.db
                .query("loans")
                .withIndex("by_request", (q) => q.eq("requestId", request._id))
                .unique()
            : null;
        return {
          ...summary(request, listing.name),
          loan: loan && {
            dueDate: loan.dueDate,
            status: loanStatus(loan, today),
          },
        };
      }),
    );
  },
});

export const incoming = query({
  args: {},
  handler: async (ctx) => {
    const owner = await requireUser(ctx);
    const listings = await ctx.db
      .query("listings")
      .withIndex("by_owner", (q) => q.eq("ownerId", owner))
      .collect();
    const groups = await Promise.all(
      listings.map(async (listing) => {
        const requests = await ctx.db
          .query("borrowRequests")
          .withIndex("by_listing_status", (q) => q.eq("listingId", listing._id))
          .collect();
        return requests.map((request) => ({
          request,
          name: listing.name,
        }));
      }),
    );
    return groups
      .flat()
      .sort((a, b) => b.request._creationTime - a.request._creationTime)
      .map(({ request, name }) => ({
        ...summary(request, name),
        borrower: request.borrowerName || request.borrowerId,
      }));
  },
});

async function pendingForOwner(ctx: QueryCtx, id: Id<"borrowRequests">) {
  const owner = await requireUser(ctx);
  const request = await ctx.db.get(id);
  const listing = request && (await ctx.db.get(request.listingId));
  if (!request || !listing || listing.ownerId !== owner)
    throw new ConvexError("Request unavailable or not yours.");
  if (request.status !== "pending")
    throw new ConvexError("This request is no longer pending.");
  return { request, listing };
}

export const approve = mutation({
  args: { id: v.id("borrowRequests") },
  handler: async (ctx, { id }) => {
    const { request, listing } = await pendingForOwner(ctx, id);
    // Reading the outstanding loan range in this transaction makes competing
    // approvals conflict even when they update different request documents.
    await checkAvailability(ctx, listing, request);
    await ctx.db.patch(id, { status: "approved" });
    await ctx.db.insert("loans", {
      requestId: id,
      listingId: request.listingId,
      startDate: request.startDate,
      dueDate: request.endDate,
    });
  },
});

export const decline = mutation({
  args: { id: v.id("borrowRequests") },
  handler: async (ctx, { id }) => {
    await pendingForOwner(ctx, id);
    await ctx.db.patch(id, { status: "declined" });
  },
});
