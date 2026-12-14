import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { OwnerControls } from "../app/owner-controls";

test.each(["Scheduled", "Active", "Overdue"])(
  "%s loans prevent deletion in My listings",
  (status) => {
    const props = {
      loans: [{ status, startDate: "2026-06-01", dueDate: "2026-06-02" }],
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
    expect(removed).not.toContain("<button");
  },
);
