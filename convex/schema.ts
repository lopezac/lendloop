import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  listings: defineTable({
    ownerId: v.string(),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
    published: v.boolean(),
  }).index("by_published", ["published"]),

  loans: defineTable({
    listingId: v.id("listings"),
    startDate: v.string(),
    dueDate: v.string(),
    returnedAt: v.optional(v.number()),
  }).index("by_return_and_start", ["returnedAt", "startDate"]),
});
