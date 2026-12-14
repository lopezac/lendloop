import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import { requireUser } from "./session";

export const all = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, { category }) => {
    await requireUser(ctx);
    const { listings, unavailable } = await publishedToday(ctx);
    return {
      categories: [...new Set(listings.map((tool) => tool.category))].sort(),
      tools: listings
        .filter((tool) => !category || tool.category === category)
        .map(({ _id: id, name, category, condition, description }) => ({
          id,
          name,
          category,
          condition,
          description,
          available: !unavailable.has(id),
        })),
    };
  },
});

export const availableToday = query({
  args: {},
  returns: v.array(v.object({ name: v.string(), category: v.string() })),
  handler: async (ctx) => {
    const { listings, unavailable } = await publishedToday(ctx);
    return listings
      .filter((listing) => !unavailable.has(listing._id))
      .map(({ name, category }) => ({ name, category }));
  },
});

async function publishedToday(ctx: QueryCtx) {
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
  return { listings, unavailable };
}
