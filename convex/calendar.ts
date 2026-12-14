import { internalMutation, type QueryCtx } from "./_generated/server";

export function utcToday() {
  return new Date().toISOString().slice(0, 10);
}

// Reading this row makes open subscriptions refresh at midnight without
// trusting a client clock or rewriting every scheduled loan.
export async function currentDay(ctx: QueryCtx) {
  await ctx.db.query("calendar").first();
  return utcToday();
}

export const midnight = internalMutation({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db.query("calendar").first();
    const day = utcToday();
    if (row) await ctx.db.patch(row._id, { day });
    else await ctx.db.insert("calendar", { day });
  },
});
