"use client";

import type { Ticket } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { triageRequested } from "@/store/triageSlice";

export default function TriagePanel({ ticket }: { ticket: Ticket }) {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.token);
  const triage = useAppSelector((s) => s.triage);

  const isThis = triage.ticketId === ticket.id;
  const running = isThis && triage.status === "running";

  return (
    <div className="panel triage">
      <div className="panel-head">
        <h2>AI triage</h2>
      </div>
      <p className="hint">
        Classify priority &amp; category via the FastAPI service (saga workflow),
        then apply it back to the ticket.
      </p>
      <button
        className="btn"
        disabled={!token || running}
        onClick={() =>
          dispatch(
            triageRequested({
              ticketId: ticket.id,
              title: ticket.title,
              description: ticket.description,
            })
          )
        }
      >
        {running ? "Analyzing…" : "Run AI triage"}
      </button>
      {!token && (
        <p className="hint" style={{ marginTop: 10 }}>
          Log in to run triage.
        </p>
      )}
      {isThis && triage.status === "failed" && (
        <p className="error">{triage.error}</p>
      )}
      {isThis && triage.result && (
        <div className="result">
          <div className="kv">
            <b>Category</b>
            <span>{triage.result.category}</span>
          </div>
          <div className="kv">
            <b>Suggested priority</b>
            <span>{triage.result.priority}</span>
          </div>
          <div className="kv">
            <b>Confidence</b>
            <span>{Math.round(triage.result.confidence * 100)}%</span>
          </div>
          <div className="kv">
            <b>Summary</b>
            <span style={{ maxWidth: 180, textAlign: "right" }}>
              {triage.result.summary}
            </span>
          </div>
          <div style={{ marginTop: 10 }}>
            <span className="src-pill">source: {triage.result.source}</span>
            {triage.status === "applied" && (
              <span
                className="src-pill"
                style={{ marginLeft: 6, color: "var(--accent-2)" }}
              >
                applied to ticket
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
