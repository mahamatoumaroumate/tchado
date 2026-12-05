import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    serverActions: { bodySizeLimit: "50mb" },
  },
  images: {
  remotePatterns: [
    { protocol: "https", hostname: "picsum.photos" },
    { protocol: "https", hostname: "fastly.picsum.photos" },
    {
      protocol: "https",
      hostname: `${process.env.AMAZON_S3_BUCKET}.s3.${process.env.AMAZON_S3_REGION}.amazonaws.com`,
    },
  ],
},
  cacheComponents: true,
  async redirects() {
    return [{ source: "/", destination: "/fr", permanent: false }];
  },
  partialPrefetching: true,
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
