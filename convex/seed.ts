import { v } from "convex/values";
import { utcToday } from "./calendar";
import { internalMutation } from "./_generated/server";

const examples = [
  ["Cordless drill", "Power tools", "Includes a spare battery."],
  ["Garden rake", "Garden", "Wide head for clearing leaves."],
  ["Stand mixer", "Kitchen", "Includes a dough hook."],
  ["Camping tent", "Camping", "Sleeps two people."],
  ["Circular saw", "Power tools", "Includes a guide rail."],
  ["Watering can", "Garden", "Holds five liters."],
  ["Pasta maker", "Kitchen", "Hand crank with two cutters."],
  ["Camping lantern", "Camping", "Rechargeable LED light."],
  ["Extension ladder", "Hand tools", "Extends to four meters."],
];

export const catalog = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    if (await ctx.db.query("listings").first()) {
      // Upgrade only the original demo loan in existing development databases.
      const legacy = await ctx.db
        .query("loans")
        .withIndex("by_request", (q) => q.eq("requestId", undefined))
        .collect();
      for (const loan of legacy) {
        const listing = await ctx.db.get(loan.listingId);
        if (
          listing?.ownerId !== "demo-lender" ||
          listing.name !== "Extension ladder"
        )
          continue;
        const requestId = await ctx.db.insert("borrowRequests", {
          listingId: loan.listingId,
          borrowerId: "demo-borrower",
          startDate: loan.startDate,
          endDate: loan.dueDate,
          status: "approved",
        });
        await ctx.db.patch(loan._id, { requestId });
      }
      return null;
    }

    for (const [name, category, description] of examples) {
      const listingId = await ctx.db.insert("listings", {
        ownerId: "demo-lender",
        name,
        category,
        description,
        condition: "Good",
        published: true,
      });
      if (name === "Extension ladder") {
        const today = utcToday();
        const requestId = await ctx.db.insert("borrowRequests", {
          listingId,
          borrowerId: "demo-borrower",
          startDate: today,
          endDate: today,
          status: "approved",
        });
        await ctx.db.insert("loans", {
          requestId,
          listingId,
          startDate: today,
          dueDate: today,
        });
      }
    }
    return null;
  },
});
