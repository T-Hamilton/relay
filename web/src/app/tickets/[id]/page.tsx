// Server wrapper: pre-renders the seeded ticket pages so the app can be
// exported as static files (Cloudflare Pages). The interactive UI lives in
// the client component.
import { tickets } from "@/lib/demo";
import TicketDetailClient from "./TicketDetailClient";

export function generateStaticParams() {
  return tickets.map((t) => ({ id: String(t.id) }));
}

// Only the pre-rendered seed ids exist in the static export.
export const dynamicParams = false;

export default function Page() {
  return <TicketDetailClient />;
}
