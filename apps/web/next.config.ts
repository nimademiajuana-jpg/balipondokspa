import type { NextConfig } from "next";
import { getApiBaseUrl } from "./src/lib/api-config";

const apiUrl = getApiBaseUrl();

const nextConfig: NextConfig = {
  env: {
    // Mode demo dipakai saat API_URL tidak tersedia (mis. deploy Vercel statis).
    NEXT_PUBLIC_DEMO_MODE: apiUrl ? "false" : "true",
  },
  async rewrites() {
    // Tanpa API_URL di produksi, jangan arahkan /api ke localhost:4000
    // (di Vercel itu menunjuk ke deployment sendiri dan gagal ECONNREFUSED).
    if (!apiUrl) return [];
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
