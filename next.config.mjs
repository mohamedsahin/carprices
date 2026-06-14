/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  experimental: {
    // The build prerenders hundreds of DB-backed model pages. With the default
    // ~23 parallel workers, the burst of connections overwhelms Neon's pooler
    // (P1001 "can't reach database"). Cap concurrency and retry transient
    // failures so the build is deterministic.
    staticGenerationRetryCount: 3,
    staticGenerationMaxConcurrency: 4,
    staticGenerationMinPagesPerWorker: 80,
  },
};

export default nextConfig;
