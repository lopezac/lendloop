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
  })
    .index("by_published", ["published"])
    .index("by_owner", ["ownerId"]),

  borrowRequests: defineTable({
    listingId: v.id("listings"),
    borrowerId: v.string(),
    borrowerName: v.optional(v.string()),
    startDate: v.string(),
    endDate: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
    ),
  })
    .index("by_borrower", ["borrowerId"])
    .index("by_listing_status", ["listingId", "status"]),

  loans: defineTable({
    // Older local databases can still have the original seed loan.
    requestId: v.optional(v.id("borrowRequests")),
    listingId: v.id("listings"),
    startDate: v.string(),
    dueDate: v.string(),
    returnedAt: v.optional(v.number()),
  })
    .index("by_request", ["requestId"])
    .index("by_return_and_start", ["returnedAt", "startDate"])
    .index("by_listing_return_start", ["listingId", "returnedAt", "startDate"]),

  calendar: defineTable({ day: v.string() }),
});
