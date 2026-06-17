"use client";

import { useEffect } from "react";
import Link from "next/link";

import Filters from "@/components/Filters";
import MetricsBar from "@/components/MetricsBar";
import Nav from "@/components/Nav";
import TicketBoard from "@/components/TicketBoard";
import { useGetTicketsQuery } from "@/store/api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { metricsConnect } from "@/store/metricsSlice";

export default function Dashboard() {
  const dispatch = useAppDispatch();
  const token = useAppSelector((s) => s.auth.token);
  const filters = useAppSelector((s) => s.filters);

  // Open the FastAPI SSE stream (handled by the saga).
  useEffect(() => {
    dispatch(metricsConnect());
  }, [dispatch]);

  const { data, isLoading } = useGetTicketsQuery(filters);

  return (
    <main className="container">
      <Nav />
      <MetricsBar />
      <div className="panel">
        <div className="panel-head">
          <h2>Tickets</h2>
          <Filters />
        </div>
        {!token && (
          <p className="hint">
            Viewing seeded data read-only.{" "}
            <Link href="/login">Log in</Link> as <code>agent / relay12345</code>{" "}
            to edit status and run AI triage.
          </p>
        )}
        <TicketBoard tickets={data ?? []} loading={isLoading} />
      </div>
    </main>
  );
}
