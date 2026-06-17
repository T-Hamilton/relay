// Live metrics, fed by the redux-saga SSE subscription (see sagas.ts).
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Metrics } from "@/lib/types";

type Connection = "disconnected" | "connecting" | "live";

interface MetricsState {
  data: Metrics | null;
  connection: Connection;
}

const initialState: MetricsState = { data: null, connection: "disconnected" };

const metricsSlice = createSlice({
  name: "metrics",
  initialState,
  reducers: {
    // Signal action: the saga watches for this to open the SSE stream.
    metricsConnect() {},
    metricsConnecting(s) {
      s.connection = "connecting";
    },
    metricsReceived(s, a: PayloadAction<Metrics>) {
      s.data = a.payload;
      s.connection = "live";
    },
    metricsDisconnected(s) {
      s.connection = "disconnected";
    },
  },
});

export const {
  metricsConnect,
  metricsConnecting,
  metricsReceived,
  metricsDisconnected,
} = metricsSlice.actions;
export default metricsSlice.reducer;
