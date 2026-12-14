import { v } from "convex/values";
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
    if (await ctx.db.query("listings").first()) return null;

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
        const today = new Date().toISOString().slice(0, 10);
        await ctx.db.insert("loans", {
          listingId,
          startDate: today,
          dueDate: today,
        });
      }
    }
    return null;
  },
});
