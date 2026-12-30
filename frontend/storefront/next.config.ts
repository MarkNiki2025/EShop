import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: new URL("../..", import.meta.url).pathname,
  transpilePackages: ["@eshop/shared"],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default withNextIntl(nextConfig);
