import {
  applyDemoAction, createDemoSession, DEMO_STORAGE_KEY, isDemoSession,
  type DemoAction, type DemoRole, type DemoSession,
} from "./demo";

export type DemoStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type DemoSnapshot = {
  ready: boolean;
  session: DemoSession | null;
  now: number;
  notice: string | null;
  storageWarning: string | null;
};

export const INITIAL_DEMO_SNAPSHOT: DemoSnapshot = {
  ready: false, session: null, now: 0, notice: null, storageWarning: null,
};

export function createDemoStore({
  storage,
  clock = Date.now,
  newId = () => crypto.randomUUID(),
}: {
  storage: DemoStorage;
  clock?: () => number;
  newId?: () => string;
}) {
  let snapshot = INITIAL_DEMO_SNAPSHOT;
  let memoryOnly = false;
  const listeners = new Set<() => void>();
  const publish = (next: DemoSnapshot) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
  };
  const storageFailure = () => {
    memoryOnly = true;
    return "Penyimpanan browser tidak tersedia. Demo tetap bisa dicoba, tetapi perubahan mungkin hilang saat refresh.";
  };
  const removeStored = () => {
    // A full quota can block writes while removal still works. Always attempt
    // removal so ending/expiring a memory-fallback demo cannot resurrect a copy.
    try { storage.removeItem(DEMO_STORAGE_KEY); } catch { return storageFailure(); }
    return snapshot.storageWarning;
  };

  const restore = () => {
    const now = clock();
    let session = snapshot.session;
    let notice = snapshot.notice;
    let storageWarning = snapshot.storageWarning;
    if (!memoryOnly) {
      try {
        const raw = storage.getItem(DEMO_STORAGE_KEY);
        if (raw === null) {
          session = null;
        } else {
          const stored: unknown = JSON.parse(raw);
          if (!isDemoSession(stored) || stored.startedAt > now) {
            session = null;
            notice = "Data demo tersimpan tidak valid. Silakan mulai demo baru.";
            storageWarning = removeStored();
          } else {
            session = stored;
          }
        }
      } catch (error) {
        if (error instanceof SyntaxError) {
          session = null;
          notice = "Data demo tersimpan rusak. Silakan mulai demo baru.";
          storageWarning = removeStored();
        } else {
          storageWarning = storageFailure();
        }
      }
    }
    if (session && now >= session.expiresAt) {
      session = null;
      notice = "Waktu demo 20 menit telah habis. Mulai lagi untuk mendapatkan data contoh yang bersih.";
      storageWarning = removeStored();
    }
    publish({ ready: true, session, now, notice, storageWarning });
    return session;
  };

  const save = (session: DemoSession) => {
    let storageWarning = snapshot.storageWarning;
    if (!memoryOnly) {
      try { storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(session)); }
      catch { storageWarning = storageFailure(); }
    }
    publish({ ready: true, session, now: clock(), notice: null, storageWarning });
  };

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    restore,
    start: (role?: DemoRole) => {
      if (role !== undefined && !["admin", "user"].includes(role)) {
        throw new Error("Peran demo tidak valid.");
      }
      const active = restore();
      if (!active) save({ ...createDemoSession(clock(), newId), role: role ?? "admin" });
      else if (role && active.role !== role) {
        save(applyDemoAction(active, { type: "switch-role", role }, clock(), newId));
      }
    },
    end: () => {
      const storageWarning = removeStored();
      publish({
        ready: true, session: null, now: clock(),
        notice: "Demo telah diakhiri. Perubahan sementara sudah dihapus.", storageWarning,
      });
    },
    dispatch: (action: DemoAction) => {
      // Read the latest persisted copy before writing, including changes in other tabs.
      const session = restore();
      if (!session) throw new Error("Sesi demo berakhir. Silakan mulai demo baru.");
      save(applyDemoAction(session, action, clock(), newId));
    },
  };
}

export type DemoStore = ReturnType<typeof createDemoStore>;
