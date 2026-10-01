import { describe, expect, it } from "vitest";
import { filterVisibleNotifications } from "./notification-visibility";

describe("filterVisibleNotifications", () => {
  it("hides notifications that the current user dismissed and keeps unread state intact", () => {
    const notifications = [
      { id: "n1", title: "Keep", body: "Visible", created_at: "2024-01-01T00:00:00Z", read: false },
      { id: "n2", title: "Hide", body: "Dismissed", created_at: "2024-01-01T00:00:00Z", read: true },
      { id: "n3", title: "Also keep", body: "Visible too", created_at: "2024-01-01T00:00:00Z", read: false },
    ] as const;

    const visible = filterVisibleNotifications(notifications, new Set(["n2"]));

    expect(visible.map((item) => item.id)).toEqual(["n1", "n3"]);
    expect(visible[0].read).toBe(false);
  });
});
