"use client";

import { DEMO, REPO_URL } from "@/lib/config";

export default function DemoBadge() {
  if (!DEMO) return null;
  return (
    <a className="demo-badge" href={REPO_URL} target="_blank" rel="noreferrer">
      <span className="demo-dot" /> Demo mode · mock data · real Django + FastAPI
      source on GitHub ↗
    </a>
  );
}
