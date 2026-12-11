export interface NewHotReminder {
  key: string;
  title: string;
  releaseDate: string;
}

const STORAGE_KEY = "iblix:new-hot-reminders:v1";

export function readNewHotReminders(): NewHotReminder[] {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new Error("Saved reminders are unavailable in this browser.");
  }
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      Array.isArray(parsed) &&
      parsed.every(
        (item) =>
          item &&
          typeof item.key === "string" &&
          typeof item.title === "string" &&
          typeof item.releaseDate === "string",
      )
    ) {
      return parsed;
    }
  } catch {
    throw new Error("Saved reminders could not be read.");
  }

  throw new Error("Saved reminders have an invalid format.");
}

export function writeNewHotReminders(reminders: NewHotReminder[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  } catch {
    throw new Error("Could not save your reminder on this device.");
  }
}

export function reminderNotificationId(key: string): number {
  let hash = 5381;
  for (let index = 0; index < key.length; index += 1) {
    hash = ((hash << 5) + hash + key.charCodeAt(index)) | 0;
  }
  return (Math.abs(hash) % 2_000_000_000) + 1;
}

export function reminderNotificationDate(releaseDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(releaseDate);
  if (!match) return null;
  const [, year, month, day] = match;
  const at = new Date(Number(year), Number(month) - 1, Number(day), 9, 0, 0);
  if (
    at.getFullYear() !== Number(year) ||
    at.getMonth() !== Number(month) - 1 ||
    at.getDate() !== Number(day)
  ) {
    return null;
  }
  return at;
}
