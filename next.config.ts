import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  turbopack: { root: process.cwd() },
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
