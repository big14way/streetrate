import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every API route reads live rates at request time, so the routes are marked dynamic
  // and Cache Components (which forbids that route config) stays off.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
