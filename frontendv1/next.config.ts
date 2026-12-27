import type { NextConfig } from "next";

const backendOrigin = process.env.RAFTER_BACKEND_ORIGIN?.trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(backendOrigin
    ? {
        async rewrites() {
          return [
            {
              source: "/api/v1/:path*",
              destination: `${backendOrigin}/api/v1/:path*`,
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
