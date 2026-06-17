// AI triage workflow state. The actual multi-step side effect (call FastAPI,
// then patch the ticket in Django) lives in the saga — this slice is just the
// status the UI renders.
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Triage } from "@/lib/types";

type TriageStatus = "idle" | "running" | "applied" | "failed";

interface TriageState {
  status: TriageStatus;
  ticketId: number | null;
  result: Triage | null;
  error: string | null;
}

const initialState: TriageState = {
  status: "idle",
  ticketId: null,
  result: null,
  error: null,
};

const triageSlice = createSlice({
  name: "triage",
  initialState,
  reducers: {
    // Signal action consumed by the saga.
    triageRequested(
      s,
      a: PayloadAction<{ ticketId: number; title: string; description: string }>
    ) {
      s.status = "running";
      s.ticketId = a.payload.ticketId;
      s.result = null;
      s.error = null;
    },
    triageSucceeded(s, a: PayloadAction<Triage>) {
      s.status = "applied";
      s.result = a.payload;
    },
    triageFailed(s, a: PayloadAction<string>) {
      s.status = "failed";
      s.error = a.payload;
    },
    triageReset(s) {
      s.status = "idle";
      s.ticketId = null;
      s.result = null;
      s.error = null;
    },
  },
});

export const { triageRequested, triageSucceeded, triageFailed, triageReset } =
  triageSlice.actions;
export default triageSlice.reducer;
