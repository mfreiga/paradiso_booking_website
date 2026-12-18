import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // How long the browser reuses a page it already loaded or prefetched.
    // `static` also covers the fully prefetched admin tabs (default 5 min —
    // too long for bookings that come in from customers). 30 s keeps tab
    // switching instant; the app's own saves refresh affected pages right away.
    staleTimes: { dynamic: 30, static: 30 },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // No framing by other sites (clickjacking, especially on /intern).
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          // Private manage/review links must never leak to other sites via Referer.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
