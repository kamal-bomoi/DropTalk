import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["types"],
  bundlePagesRouterDependencies: true,
  logging: false,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["@mantine/core", "@mantine/hooks"]
  },
  typedRoutes: true,
  devIndicators: false,
  agentRules: false
};

export default config;
