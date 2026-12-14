import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import type { Id } from "../convex/_generated/dataModel";
import { OwnerControls } from "../app/owner-controls";

test.each(["Scheduled", "Active", "Overdue"])(
  "%s loans prevent deletion in My listings",
  (status) => {
    const props = {
      loans: [
        {
          id: "loan" as Id<"loans">,
          status,
          startDate: "2026-06-01",
          dueDate: "2026-06-02",
        },
      ],
      onReturn: vi.fn(),
      onEdit: vi.fn(),
      onDelete: vi.fn(),
    };
    const html = renderToStaticMarkup(
      createElement(OwnerControls, { ...props, published: true }),
    );
    expect(html).toContain(status);
    expect(html).toContain("Starts 2026-06-01");
    expect(html).toContain("Due 2026-06-02");
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Delete/);
    const removed = renderToStaticMarkup(
      createElement(OwnerControls, { ...props, published: false }),
    );
    expect(removed).toContain("Removed");
    expect(removed).not.toContain("Edit");
    expect(removed).not.toContain("Delete");
    for (const view of [html, removed]) {
      expect(view.includes("Mark as returned")).toBe(status !== "Scheduled");
    }
  },
);
