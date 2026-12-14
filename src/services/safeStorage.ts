export function getBrowserStorage(storage?: Storage): Storage | null {
  if (storage) {
    return storage;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readStorageEntry(storage: Storage | null, key: string):
  { ok: true; value: string | null } | { ok: false } {
  if (!storage) return { ok: false };
  try {
    return { ok: true, value: storage.getItem(key) };
  } catch {
    return { ok: false };
  }
}

export function readStoredValue(storage: Storage | null, key: string): string | null {
  const entry = readStorageEntry(storage, key);
  return entry.ok ? entry.value : null;
}

export function removeStoredValue(storage: Storage | null, key: string): boolean {
  if (!storage) return false;
  try {
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function writeStoredValue(storage: Storage | null, key: string, value: string): boolean {
  try {
    storage?.setItem(key, value);
    return storage !== null;
  } catch {
    return false;
  }
}

export function canUseBrowserStorage(storage?: Storage): boolean {
  const browserStorage = getBrowserStorage(storage);
  if (!browserStorage) {
    return false;
  }
  const key = "tilted.storageCheck";
  if (!writeStoredValue(browserStorage, key, "ok")) {
    return false;
  }
  removeStoredValue(browserStorage, key);
  return true;
}
