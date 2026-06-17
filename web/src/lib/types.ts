export type Status = "open" | "in_progress" | "waiting" | "resolved";
export type Priority = "low" | "medium" | "high" | "urgent";

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface UserRef {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
}

export interface Comment {
  id: number;
  ticket: number;
  author_name: string;
  body: string;
  created_at: string;
}

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  requester_name: string;
  assignee: UserRef | null;
  tags: Tag[];
  sla_due_at: string | null;
  created_at: string;
  updated_at: string;
  comments: Comment[];
  comment_count: number;
}

export interface Metrics {
  total: number;
  open: number;
  by_status: Record<string, number>;
  by_priority: Record<string, number>;
  sla_breached: number;
  resolved_today: number;
  generated_at: string;
  tick?: number;
  events_per_min?: number;
  error?: string;
}

export interface Triage {
  category: string;
  priority: Priority;
  summary: string;
  suggested_tags: string[];
  confidence: number;
  source: "mock" | "llm";
}
