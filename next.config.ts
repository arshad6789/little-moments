import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Parent folders may hold their own lockfile; this project is the root.
  turbopack: { root: __dirname },
};

export default config;
