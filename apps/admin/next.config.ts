import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/admin",
  transpilePackages: ["@genz/shared", "@genz/firebase"],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      "@genz/shared": path.resolve(__dirname, "../../packages/shared/src/index.ts"),
      "@genz/firebase": path.resolve(__dirname, "../../packages/firebase/src/index.ts"),
    };
    return config;
  },
};

export default nextConfig;
