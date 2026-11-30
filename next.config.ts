import type { NextConfig } from "next";

const nextConfig: NextConfig = {

  allowedDevOrigins: ["192.168.0.136"],

  images: {
    unoptimized: true,
  },
};

export default nextConfig;
