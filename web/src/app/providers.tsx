"use client";

import { useEffect, useRef } from "react";
import { Provider } from "react-redux";

import { makeStore, type AppStore } from "@/store";
import { bootstrapAuth } from "@/store/authSlice";

export default function Providers({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore | null>(null);
  if (storeRef.current === null) {
    storeRef.current = makeStore();
  }

  useEffect(() => {
    // Restore a saved token on first mount (thunk).
    storeRef.current?.dispatch(bootstrapAuth());
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
