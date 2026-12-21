import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  transpilePackages: ["@kobi/shared"],
  outputFileTracingRoot: new URL("../..", import.meta.url).pathname,
};

export default nextConfig;
