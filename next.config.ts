import type { NextConfig } from "next";

const nextConfig: NextConfig = {

  allowedDevOrigins: ["172.16.1.124"],

  images: {
    unoptimized: true,
  },
};

export default nextConfig;
