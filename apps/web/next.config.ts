import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["types"],
  bundlePagesRouterDependencies: true,
  logging: false,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["@mantine/core", "@mantine/hooks"],
    agentUpgrade: false
  },
  typedRoutes: true,
  devIndicators: false,
  agentRules: false
};

export default config;
