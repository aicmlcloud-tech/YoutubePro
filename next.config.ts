import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@distube/ytdl-core",
    "fluent-ffmpeg",
    "ffmpeg-static",
  ],
  outputFileTracingIncludes: {
    "/api/download": [
      "./node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/ffmpeg-static/index.js",
    ],
  },
};

export default nextConfig;
