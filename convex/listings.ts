import { ConvexError, v } from "convex/values";
import { validationError, type Details } from "../listing-fields";
import type { Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireUser } from "./session";

const fields = {
  name: v.string(),
  category: v.string(),
  condition: v.string(),
  description: v.string(),
};

function clean(details: Details) {
  const error = validationError(details);
  if (error) throw new ConvexError(error);
  return {
    name: details.name.trim(),
    category: details.category.trim(),
    condition: details.condition.trim(),
    description: details.description.trim(),
  };
}

async function requireOwner(ctx: QueryCtx, id: Id<"listings">) {
  const user = await requireUser(ctx);
  const listing = await ctx.db.get(id);
  if (!listing?.published || listing.ownerId !== user)
    throw new ConvexError("Listing unavailable or not yours.");
}

function outstanding(ctx: QueryCtx, id: Id<"listings">) {
  return ctx.db
    .query("loans")
    .withIndex("by_listing_return_start", (q) =>
      q.eq("listingId", id).eq("returnedAt", undefined),
    );
}

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const owner = await requireUser(ctx);
    const today = new Date().toISOString().slice(0, 10);
    const listings = await ctx.db
      .query("listings")
      .withIndex("by_owner", (q) => q.eq("ownerId", owner))
      .order("desc")
      .collect();
    const tools = await Promise.all(
      listings.map(
        async ({
          _id: id,
          name,
          category,
          condition,
          description,
          published,
        }) => {
          const loans = (await outstanding(ctx, id).collect()).map(
            ({ startDate, dueDate }) => ({
              startDate,
              dueDate,
              status:
                startDate > today
                  ? "Scheduled"
                  : dueDate < today
                    ? "Overdue"
                    : "Active",
            }),
          );
          return {
            id,
            name,
            category,
            condition,
            description,
            published,
            loans,
            available:
              published && loans.every((loan) => loan.startDate > today),
          };
        },
      ),
    );
    return tools.filter((tool) => tool.published || tool.loans.length > 0);
  },
});

export const create = mutation({
  args: fields,
  handler: async (ctx, details) => {
    const ownerId = await requireUser(ctx);
    return ctx.db.insert("listings", {
      ...clean(details),
      ownerId,
      published: true,
    });
  },
});

export const edit = mutation({
  args: { id: v.id("listings"), ...fields },
  handler: async (ctx, { id, ...details }) => {
    await requireOwner(ctx, id);
    await ctx.db.patch(id, clean(details));
  },
});

export const remove = mutation({
  args: { id: v.id("listings") },
  handler: async (ctx, { id }) => {
    await requireOwner(ctx, id);
    if (await outstanding(ctx, id).first())
      throw new ConvexError("Cannot delete a listing with outstanding loans.");
    await ctx.db.patch(id, { published: false });
  },
});
