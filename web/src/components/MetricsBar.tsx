"use client";

import { useAppSelector } from "@/store/hooks";

function Metric({
  v,
  l,
  alert,
}: {
  v: number | string;
  l: string;
  alert?: boolean;
}) {
  return (
    <div className={`metric ${alert ? "alert" : ""}`}>
      <div className="v">{v}</div>
      <div className="l">{l}</div>
    </div>
  );
}

export default function MetricsBar() {
  const { data, connection } = useAppSelector((s) => s.metrics);

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>
          <span className={`live-dot ${connection}`} />
          Live metrics
        </h2>
        <span className="hint" style={{ margin: 0 }}>
          {connection === "live"
            ? `streaming · ${data?.events_per_min ?? 0} events/min`
            : connection}
        </span>
      </div>
      <div className="metrics">
        <Metric v={data?.open ?? "—"} l="Open" />
        <Metric v={data?.by_priority?.urgent ?? "—"} l="Urgent" />
        <Metric
          v={data?.sla_breached ?? "—"}
          l="SLA breached"
          alert={(data?.sla_breached ?? 0) > 0}
        />
        <Metric v={data?.resolved_today ?? "—"} l="Resolved today" />
        <Metric v={data?.total ?? "—"} l="Total" />
      </div>
    </div>
  );
}
