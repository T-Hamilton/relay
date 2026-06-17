// redux-saga — for the side effects RTK Query/thunks don't model well:
//  1. a long-lived SSE subscription to the FastAPI metrics stream
//  2. a multi-step "triage" workflow (call FastAPI, then patch Django)
import { eventChannel, type EventChannel } from "redux-saga";
import { call, cancelled, put, take, takeLatest } from "redux-saga/effects";

import { EDGE_API } from "@/lib/config";
import type { Metrics, Triage } from "@/lib/types";
import { api } from "./api";
import {
  metricsConnect,
  metricsConnecting,
  metricsDisconnected,
  metricsReceived,
} from "./metricsSlice";
import {
  triageFailed,
  triageRequested,
  triageSucceeded,
} from "./triageSlice";

// ── 1. Live metrics over SSE ────────────────────────────────────────────────
function createMetricsChannel(url: string): EventChannel<Metrics> {
  return eventChannel<Metrics>((emit) => {
    const source = new EventSource(url);
    source.onmessage = (event: MessageEvent) => {
      try {
        emit(JSON.parse(event.data) as Metrics);
      } catch {
        /* ignore malformed frames */
      }
    };
    // EventSource auto-reconnects on error; keep the channel open.
    return () => source.close();
  });
}

function* metricsSaga() {
  yield put(metricsConnecting());
  const channel: EventChannel<Metrics> = yield call(
    createMetricsChannel,
    `${EDGE_API}/metrics/stream`
  );
  try {
    while (true) {
      const data: Metrics = yield take(channel);
      yield put(metricsReceived(data));
    }
  } finally {
    const wasCancelled: boolean = yield cancelled();
    if (wasCancelled) channel.close();
    yield put(metricsDisconnected());
  }
}

// ── 2. AI triage workflow ───────────────────────────────────────────────────
function* triageWorkflow(action: ReturnType<typeof triageRequested>) {
  const { ticketId, title, description } = action.payload;
  try {
    const res: Response = yield call(fetch, `${EDGE_API}/triage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    });
    if (!res.ok) throw new Error(`triage service returned ${res.status}`);
    const result: Triage = yield call([res, res.json]);
    yield put(triageSucceeded(result));

    // Apply the AI's priority suggestion back to the Django record.
    // Reusing the RTK Query mutation gives us its optimistic update + cache sync.
    yield put(
      api.endpoints.updateTicket.initiate({
        id: ticketId,
        patch: { priority: result.priority },
      }) as unknown as { type: string }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "triage failed";
    yield put(triageFailed(message));
  }
}

export default function* rootSaga() {
  yield takeLatest(metricsConnect.type, metricsSaga);
  yield takeLatest(triageRequested.type, triageWorkflow);
}
