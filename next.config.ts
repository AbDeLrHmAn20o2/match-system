import type { NextConfig } from "next";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
let appHost = "";
try {
  if (appUrl) {
    appHost = new URL(appUrl).hostname;
  }
} catch {
  appHost = "";
}

const nextConfig: NextConfig = {
  allowedDevOrigins: ["localhost", "127.0.0.1", appHost].filter(Boolean),
};

export default nextConfig;
