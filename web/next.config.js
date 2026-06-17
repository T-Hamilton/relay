/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The demo build is exported as static files (for Cloudflare Pages).
  // Local/Docker dev runs the normal Next server.
  output: process.env.NEXT_OUTPUT === "export" ? "export" : undefined,
  images: { unoptimized: true },
  trailingSlash: true,
};

module.exports = nextConfig;
