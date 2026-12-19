"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { createDemoStore, INITIAL_DEMO_SNAPSHOT, type DemoStore } from "@/lib/demo-store";
import { DEMO_STORAGE_KEY } from "@/lib/demo";

const DemoContext = createContext<DemoStore | null>(null);

export default function DemoProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createDemoStore({
    storage: {
      getItem: (key) => window.localStorage.getItem(key),
      setItem: (key, value) => window.localStorage.setItem(key, value),
      removeItem: (key) => window.localStorage.removeItem(key),
    },
  }));

  useEffect(() => {
    store.restore();
    const onStorage = (event: StorageEvent) => {
      if (event.key === DEMO_STORAGE_KEY || event.key === null) store.restore();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") store.restore();
    };
    const restore = () => { store.restore(); };
    const timer = window.setInterval(restore, 1000);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", restore);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", restore);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [store]);

  return <DemoContext.Provider value={store}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const store = useContext(DemoContext);
  if (!store) throw new Error("DemoProvider is required");
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, () => INITIAL_DEMO_SNAPSHOT);
  return { ...state, startDemo: store.start, endDemo: store.end, dispatch: store.dispatch };
}
