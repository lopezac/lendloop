import { ConvexError, v } from "convex/values";
import { utcToday } from "./calendar";
import { requireUser } from "./session";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, type QueryCtx } from "./_generated/server";

export function outstanding(ctx: QueryCtx, id: Id<"listings">) {
  return ctx.db
    .query("loans")
    .withIndex("by_listing_return_start", (q) =>
      q.eq("listingId", id).eq("returnedAt", undefined),
    );
}

export function loanStatus(
  loan: Pick<Doc<"loans">, "startDate" | "dueDate" | "returnedAt">,
  today: string,
) {
  if (loan.returnedAt !== undefined) return "Returned";
  if (loan.startDate > today) return "Scheduled";
  return loan.dueDate < today ? "Overdue" : "Active";
}

export const markReturned = mutation({
  args: { id: v.id("loans") },
  handler: async (ctx, { id }) => {
    const lender = await requireUser(ctx);
    const loan = await ctx.db.get(id);
    const listing = loan && (await ctx.db.get(loan.listingId));
    if (!loan || loan.returnedAt !== undefined || listing?.ownerId !== lender)
      throw new ConvexError("Loan unavailable or not yours.");
    if (loan.startDate > utcToday())
      throw new ConvexError("This loan has not started yet.");
    await ctx.db.patch(id, { returnedAt: Date.now() });
  },
});
