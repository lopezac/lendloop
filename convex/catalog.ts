import { v } from "convex/values";
import { query } from "./_generated/server";

export const availableToday = query({
  args: {},
  returns: v.array(v.object({ name: v.string(), category: v.string() })),
  handler: async (ctx) => {
    const today = new Date().toISOString().slice(0, 10);
    // A started loan blocks the tool until return, even past its due date.
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_return_and_start", (q) =>
        q.eq("returnedAt", undefined).lte("startDate", today),
      )
      .collect();
    const unavailable = new Set(loans.map((loan) => loan.listingId));

    const listings = await ctx.db
      .query("listings")
      .withIndex("by_published", (q) => q.eq("published", true))
      .collect();
    return listings
      .filter((listing) => !unavailable.has(listing._id))
      .map(({ name, category }) => ({ name, category }));
  },
});
