import type { Metadata } from "next";

import "./globals.css";
import DemoBadge from "@/components/DemoBadge";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "Relay — Support & Ops Console",
  description:
    "Full-stack demo: Next.js + Redux (RTK Query, thunk, saga) over a Django REST core and a FastAPI async edge service.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
        <DemoBadge />
      </body>
    </html>
  );
}
