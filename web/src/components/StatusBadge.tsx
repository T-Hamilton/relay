"use client";

import type { Priority, Status } from "@/lib/types";

const LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  waiting: "Waiting",
  resolved: "Resolved",
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export function Badge({ kind }: { kind: Status | Priority }) {
  const color = `var(--${kind})`;
  return (
    <span className="badge" style={{ borderColor: color, color }}>
      <span className="dot" style={{ background: color }} />
      {LABELS[kind] ?? kind}
    </span>
  );
}
