import { v } from "convex/values";
import { query } from "./_generated/server";

export const check = query({
  args: {},
  returns: v.object({ authenticated: v.boolean() }),
  handler: async (ctx) => ({
    authenticated: (await ctx.auth.getUserIdentity()) !== null,
  }),
});
