import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Project rules live in the root CLAUDE.md, so Next.js must not generate AGENTS.md here.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
