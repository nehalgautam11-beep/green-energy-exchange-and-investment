import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  outputFileTracingIncludes: {
    "/*": ["./node_modules/mongodb/**/*"],
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
