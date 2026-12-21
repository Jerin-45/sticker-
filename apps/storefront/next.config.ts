import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
  async rewrites() {
    // In local development, proxy /admin* on port 3000 to the admin dev server
    // so single-domain routing (/admin/login, /admin/settings) works locally too.
    // On Vercel production, top-level vercel.json services rewrites handle /admin*.
    if (process.env.NODE_ENV !== "development") {
      return [];
    }
    const adminOrigin = process.env.LOCAL_ADMIN_ORIGIN || "http://localhost:3001";
    return [
      {
        source: "/admin",
        destination: `${adminOrigin}/admin`,
      },
      {
        source: "/admin/:path*",
        destination: `${adminOrigin}/admin/:path*`,
      },
    ];
  },
};

export default nextConfig;
