"use client";

import Link from "next/link";

import type { Ticket } from "@/lib/types";
import { Badge } from "./StatusBadge";

export default function TicketBoard({
  tickets,
  loading,
}: {
  tickets: Ticket[];
  loading: boolean;
}) {
  if (loading) return <p className="hint">Loading tickets…</p>;
  if (!tickets.length)
    return <p className="hint">No tickets match these filters.</p>;

  return (
    <div className="tickets">
      {tickets.map((t) => (
        <Link key={t.id} href={`/tickets/${t.id}`} className="ticket">
          <span className="id">#{t.id}</span>
          <div>
            <div className="title">{t.title}</div>
            <div className="meta">
              {t.requester_name} · {t.comment_count} comment
              {t.comment_count === 1 ? "" : "s"}
              {t.assignee ? ` · ${t.assignee.username}` : " · unassigned"}
            </div>
          </div>
          <Badge kind={t.priority} />
          <Badge kind={t.status} />
        </Link>
      ))}
    </div>
  );
}
