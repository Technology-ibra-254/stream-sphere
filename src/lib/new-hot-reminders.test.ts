import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readNewHotReminders,
  reminderNotificationDate,
  reminderNotificationId,
  writeNewHotReminders,
} from "./new-hot-reminders";

describe("New & Hot reminders", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("persists reminder choices on this device", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const reminders = [{ key: "movie:42", title: "Example", releaseDate: "2027-01-15" }];
    writeNewHotReminders(reminders);
    expect(readNewHotReminders()).toEqual(reminders);
  });

  it("schedules for 9am local time and rejects invalid release dates", () => {
    const date = reminderNotificationDate("2027-01-15");
    expect(date?.getFullYear()).toBe(2027);
    expect(date?.getMonth()).toBe(0);
    expect(date?.getDate()).toBe(15);
    expect(date?.getHours()).toBe(9);
    expect(reminderNotificationDate("2027-02-30")).toBeNull();
    expect(reminderNotificationDate("unknown")).toBeNull();
  });

  it("produces stable notification ids for each media item", () => {
    expect(reminderNotificationId("movie:42")).toBe(reminderNotificationId("movie:42"));
    expect(reminderNotificationId("movie:42")).not.toBe(reminderNotificationId("tv:42"));
  });
});
