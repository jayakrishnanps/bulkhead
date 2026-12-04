const STORAGE_PREFIX = "bulkhead:";

export type LevelProgress = {
  cleared: boolean;
  best: number;
};

function storageKey(levelId: string): string {
  return STORAGE_PREFIX + levelId;
}

function isProgress(value: unknown): value is LevelProgress {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if (!("cleared" in value) || !("best" in value)) {
    return false;
  }
  return typeof value.cleared === "boolean" && typeof value.best === "number";
}

export function loadProgress(levelId: string): LevelProgress | null {
  try {
    const raw = window.localStorage.getItem(storageKey(levelId));
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isProgress(parsed)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveResult(
  levelId: string,
  cleared: boolean,
  total: number,
): void {
  const previous = loadProgress(levelId);
  const progress: LevelProgress = {
    cleared: (previous?.cleared ?? false) || cleared,
    best: Math.max(previous?.best ?? 0, total),
  };
  try {
    window.localStorage.setItem(storageKey(levelId), JSON.stringify(progress));
  } catch {
    return;
  }
}
