// Backend base URLs. Both default to local dev; override via env for deploys.
export const DJANGO_API =
  process.env.NEXT_PUBLIC_DJANGO_API ?? "http://localhost:8000/api";
export const EDGE_API =
  process.env.NEXT_PUBLIC_EDGE_API ?? "http://localhost:8100";

export const TOKEN_KEY = "relay_token";
