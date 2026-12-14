import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";

export const currentUserId = query({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Sign in required");
    return identity.subject;
  },
});
