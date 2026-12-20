import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@genz/shared", "@genz/firebase"],
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
};

export default nextConfig;
