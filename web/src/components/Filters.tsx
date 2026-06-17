"use client";

import { setPriority, setSearch, setStatus } from "@/store/filtersSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

export default function Filters() {
  const dispatch = useAppDispatch();
  const f = useAppSelector((s) => s.filters);

  return (
    <div className="filters">
      <input
        placeholder="Search tickets…"
        value={f.search}
        onChange={(e) => dispatch(setSearch(e.target.value))}
      />
      <select value={f.status} onChange={(e) => dispatch(setStatus(e.target.value))}>
        <option value="">All statuses</option>
        <option value="open">Open</option>
        <option value="in_progress">In progress</option>
        <option value="waiting">Waiting</option>
        <option value="resolved">Resolved</option>
      </select>
      <select
        value={f.priority}
        onChange={(e) => dispatch(setPriority(e.target.value))}
      >
        <option value="">All priorities</option>
        <option value="urgent">Urgent</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>
    </div>
  );
}
