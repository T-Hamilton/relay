// In-browser mock backend for the hosted demo. Mirrors the Django seed + the
// FastAPI metrics/triage logic, so the real frontend (RTK Query, thunk, saga)
// runs unchanged with no servers. The genuine backends live in django-api/ and
// fastapi-svc/ and are linked from the demo badge.
import type {
  Comment,
  Metrics,
  Priority,
  Status,
  Tag,
  Ticket,
  Triage,
} from "./types";

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();
const hoursFromNow = (h: number) => new Date(now + h * 3_600_000).toISOString();

const TAG_COLORS: Record<string, string> = {
  billing: "#f0a35e",
  bug: "#ef5b6f",
  api: "#5b8def",
  auth: "#a974f0",
  performance: "#43c59e",
  onboarding: "#6cc24a",
};
const tag = (name: string, id: number): Tag => ({
  id,
  name,
  color: TAG_COLORS[name] ?? "#5b8def",
});

const REQUESTERS = [
  "Dana Whitfield", "Marcus Lee", "Priya Nair", "Tom Alvarez", "Sasha Kim",
  "Ben Okafor", "Lena Frost", "Owen Park", "Mira Castellano", "Jules Reyes",
];
const AGENTS = ["agent", "rblake", "nmccoy"];
const COMMENTS = [
  "Thanks for the report — reproduced on staging, digging in now.",
  "Can you share the account ID and a rough timestamp?",
  "Looks related to this morning's deploy, checking the rollback.",
  "Escalating to the platform team, this is hitting multiple customers.",
  "Workaround posted; permanent fix tracked for next sprint.",
];

interface Seed {
  title: string;
  tag: string;
  priority: Priority;
  status: Status;
  ageH: number;
  slaH: number; // hours from creation until SLA due
  comments: number;
}

const SEED: Seed[] = [
  { title: "Login returns 500 after password reset", tag: "auth", priority: "urgent", status: "open", ageH: 3, slaH: 4, comments: 2 },
  { title: "Invoice PDF totals don't match dashboard", tag: "billing", priority: "high", status: "in_progress", ageH: 9, slaH: 8, comments: 3 },
  { title: "Webhook deliveries delayed ~10 minutes", tag: "api", priority: "high", status: "open", ageH: 5, slaH: 8, comments: 1 },
  { title: "CSV export times out on large accounts", tag: "performance", priority: "medium", status: "waiting", ageH: 26, slaH: 24, comments: 2 },
  { title: "SSO redirect loop on Safari", tag: "auth", priority: "high", status: "open", ageH: 11, slaH: 8, comments: 0 },
  { title: "Rate limit headers missing on v2 endpoints", tag: "api", priority: "low", status: "open", ageH: 40, slaH: 72, comments: 1 },
  { title: "Onboarding checklist won't mark complete", tag: "onboarding", priority: "medium", status: "in_progress", ageH: 18, slaH: 24, comments: 2 },
  { title: "Duplicate charge on annual upgrade", tag: "billing", priority: "urgent", status: "open", ageH: 2, slaH: 4, comments: 1 },
  { title: "Search returns stale results for ~30s", tag: "performance", priority: "medium", status: "waiting", ageH: 30, slaH: 24, comments: 0 },
  { title: "Mobile app crashes opening attachments", tag: "bug", priority: "high", status: "open", ageH: 7, slaH: 8, comments: 2 },
  { title: "API key rotation revokes the wrong key", tag: "api", priority: "urgent", status: "in_progress", ageH: 6, slaH: 4, comments: 3 },
  { title: "Dark mode unreadable on report cards", tag: "bug", priority: "low", status: "resolved", ageH: 50, slaH: 72, comments: 1 },
  { title: "Seat count off by one after invite", tag: "billing", priority: "medium", status: "resolved", ageH: 60, slaH: 24, comments: 2 },
  { title: "Password reset email lands in spam", tag: "auth", priority: "low", status: "waiting", ageH: 44, slaH: 72, comments: 0 },
  { title: "Dashboard charts blank on first load", tag: "bug", priority: "medium", status: "open", ageH: 13, slaH: 24, comments: 1 },
  { title: "Bulk import skips rows silently", tag: "onboarding", priority: "high", status: "in_progress", ageH: 8, slaH: 8, comments: 2 },
];

let tagId = 0;
let commentId = 0;
function build(seed: Seed, i: number): Ticket {
  const id = i + 1;
  const created = hoursAgo(seed.ageH);
  const comments: Comment[] = Array.from({ length: seed.comments }, (_, c) => ({
    id: ++commentId,
    ticket: id,
    author_name: AGENTS[c % AGENTS.length],
    body: COMMENTS[(i + c) % COMMENTS.length],
    created_at: hoursAgo(Math.max(0, seed.ageH - (c + 1))),
  }));
  return {
    id,
    title: seed.title,
    description: `Reported by a customer. ${seed.title}. Steps to reproduce attached.`,
    status: seed.status,
    priority: seed.priority,
    requester_name: REQUESTERS[i % REQUESTERS.length],
    assignee:
      seed.status === "open"
        ? null
        : {
            id: (i % AGENTS.length) + 1,
            username: AGENTS[i % AGENTS.length],
            first_name: "",
            last_name: "",
          },
    tags: [tag(seed.tag, ++tagId)],
    sla_due_at: hoursFromNow(seed.slaH - seed.ageH),
    created_at: created,
    updated_at: created,
    comments,
    comment_count: comments.length,
  };
}

export const tickets: Ticket[] = SEED.map(build);

// ── query helpers (used by the mock RTK Query baseQuery) ────────────────────
export function listTickets(f: {
  status?: string;
  priority?: string;
  search?: string;
}): Ticket[] {
  const q = (f.search ?? "").toLowerCase();
  return tickets.filter(
    (t) =>
      (!f.status || t.status === f.status) &&
      (!f.priority || t.priority === f.priority) &&
      (!q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.requester_name.toLowerCase().includes(q))
  );
}

export function getTicket(id: number): Ticket | undefined {
  return tickets.find((t) => t.id === id);
}

export function updateTicket(id: number, patch: Partial<Ticket>): Ticket {
  const t = tickets.find((x) => x.id === id);
  if (!t) throw new Error("not found");
  Object.assign(t, patch, { updated_at: new Date().toISOString() });
  return { ...t };
}

export function addComment(id: number, body: string): Comment {
  const t = tickets.find((x) => x.id === id)!;
  const comment: Comment = {
    id: ++commentId,
    ticket: id,
    author_name: "agent",
    body,
    created_at: new Date().toISOString(),
  };
  t.comments.push(comment);
  t.comment_count = t.comments.length;
  return comment;
}

// ── metrics (mirrors Django /metrics/summary) ───────────────────────────────
export function computeMetrics(tick: number): Metrics {
  const open = tickets.filter((t) => t.status !== "resolved");
  const by_priority: Record<string, number> = { low: 0, medium: 0, high: 0, urgent: 0 };
  open.forEach((t) => (by_priority[t.priority] += 1));
  const by_status: Record<string, number> = { open: 0, in_progress: 0, waiting: 0, resolved: 0 };
  tickets.forEach((t) => (by_status[t.status] += 1));
  const nowMs = Date.now();
  return {
    total: tickets.length,
    open: open.length,
    by_status,
    by_priority,
    sla_breached: open.filter(
      (t) => t.sla_due_at && new Date(t.sla_due_at).getTime() < nowMs
    ).length,
    resolved_today: tickets.filter((t) => t.status === "resolved").length,
    generated_at: new Date().toISOString(),
    tick,
    events_per_min: 8 + (tick * 7) % 23,
  };
}

// ── triage (mirrors FastAPI mock heuristic) ─────────────────────────────────
const KEYWORDS: Record<string, string[]> = {
  billing: ["invoice", "charge", "billing", "payment", "refund", "seat", "upgrade"],
  auth: ["login", "sso", "password", "auth", "token", "redirect", "2fa"],
  api: ["api", "webhook", "endpoint", "rate limit", "key"],
  performance: ["slow", "timeout", "latency", "delay", "stale", "performance"],
  bug: ["crash", "error", "500", "blank", "broken", "fails", "fail"],
};
const URGENT = ["500", "crash", "duplicate charge", "cannot login", "revoke", "data loss"];
const HIGH = ["multiple customers", "production", "blocked", "delayed"];

export function triage(title: string, description: string): Triage {
  const text = `${title}\n${description}`.toLowerCase();
  const scored = Object.entries(KEYWORDS).map(
    ([cat, kws]) => [cat, kws.filter((k) => text.includes(k)).length] as const
  );
  let best = scored.reduce((a, b) => (b[1] > a[1] ? b : a));
  let category = best[1] === 0 ? "bug" : best[0];

  let priority: Priority = "medium";
  if (URGENT.some((s) => text.includes(s))) priority = "urgent";
  else if (category === "billing" || category === "auth" || HIGH.some((s) => text.includes(s)))
    priority = "high";

  const matched = scored.reduce((n, [, c]) => n + c, 0);
  const first = (description.trim() || title.trim()).split(/(?<=[.!?])\s+/)[0];
  return {
    category,
    priority,
    summary: first.length > 140 ? first.slice(0, 140) + "…" : first,
    suggested_tags: [category],
    confidence: Math.round(Math.min(0.95, 0.5 + 0.12 * matched) * 100) / 100,
    source: "mock",
  };
}
