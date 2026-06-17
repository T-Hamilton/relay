"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import Nav from "@/components/Nav";
import { Badge } from "@/components/StatusBadge";
import TriagePanel from "@/components/TriagePanel";
import type { Status } from "@/lib/types";
import {
  useAddCommentMutation,
  useGetTicketQuery,
  useUpdateTicketMutation,
} from "@/store/api";
import { useAppSelector } from "@/store/hooks";

const STATUSES: Status[] = ["open", "in_progress", "waiting", "resolved"];

export default function TicketDetailClient() {
  const params = useParams();
  const id = Number(params.id);
  const token = useAppSelector((s) => s.auth.token);
  const { data: ticket, isLoading } = useGetTicketQuery(id);
  const [updateTicket] = useUpdateTicketMutation();
  const [addComment] = useAddCommentMutation();
  const [comment, setComment] = useState("");

  if (isLoading || !ticket) {
    return (
      <main className="container">
        <Nav />
        <p className="hint">Loading…</p>
      </main>
    );
  }

  return (
    <main className="container">
      <Nav />
      <p className="hint">
        <Link href="/">← Back to dashboard</Link>
      </p>
      <div className="detail-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>#{ticket.id}</h2>
            <div style={{ display: "flex", gap: 8 }}>
              <Badge kind={ticket.priority} />
              <Badge kind={ticket.status} />
            </div>
          </div>
          <h3 style={{ marginTop: 0 }}>{ticket.title}</h3>
          <p style={{ color: "var(--muted)" }}>{ticket.description}</p>

          <div className="field-row">
            <label>Status</label>
            <select
              className="input"
              style={{ width: "auto" }}
              value={ticket.status}
              disabled={!token}
              onChange={(e) =>
                updateTicket({
                  id: ticket.id,
                  patch: { status: e.target.value as Status },
                })
              }
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {!token && (
              <span className="hint" style={{ margin: 0 }}>
                (log in to edit)
              </span>
            )}
          </div>
          <div className="field-row">
            <label>Requester</label>
            <span>{ticket.requester_name}</span>
          </div>

          <h4>Comments ({ticket.comments.length})</h4>
          <div className="comments">
            {ticket.comments.map((c) => (
              <div className="comment" key={c.id}>
                <div className="who">{c.author_name}</div>
                <div className="body">{c.body}</div>
                <div className="when">
                  {new Date(c.created_at).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
          {token && (
            <form
              style={{ marginTop: 12 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (comment.trim()) {
                  addComment({ id: ticket.id, body: comment });
                  setComment("");
                }
              }}
            >
              <textarea
                rows={2}
                placeholder="Add a comment…"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button className="btn" type="submit" style={{ marginTop: 8 }}>
                Comment
              </button>
            </form>
          )}
        </div>

        <TriagePanel ticket={ticket} />
      </div>
    </main>
  );
}
