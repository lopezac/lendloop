import { ConvexError, v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";

export async function requireIdentity(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Sign in required");
  return identity;
}

export async function requireUser(ctx: QueryCtx) {
  return (await requireIdentity(ctx)).subject;
}

export const currentUserId = query({
  args: {},
  returns: v.string(),
  handler: requireUser,
});
