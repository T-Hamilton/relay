// Backend base URLs. Both default to local dev; override via env for deploys.
export const DJANGO_API =
  process.env.NEXT_PUBLIC_DJANGO_API ?? "http://localhost:8000/api";
export const EDGE_API =
  process.env.NEXT_PUBLIC_EDGE_API ?? "http://localhost:8100";

export const TOKEN_KEY = "relay_token";

// Demo mode: run the real frontend (Redux/RTK/saga) against an in-browser mock
// instead of live Django/FastAPI, so it can be hosted statically. Set at build.
export const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "1";

// Repo + provenance shown in the demo badge.
export const REPO_URL = "https://github.com/T-Hamilton/relay";
