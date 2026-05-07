import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Environment variables exposed to the browser
  env: {
    NEXT_PUBLIC_CHAIN_ID: process.env.CHAIN_ID || '9999',
    NEXT_PUBLIC_0G_KV_RPC: process.env.OG_KV_RPC || 'https://rpc.0g.ai',
    NEXT_PUBLIC_0G_LOG_RPC: process.env.OG_LOG_RPC || 'https://rpc.0g.ai',
    NEXT_PUBLIC_0G_COMPUTE_ENDPOINT: process.env.OG_COMPUTE_ENDPOINT || 'https://compute.0g.ai',
  },
};

export default nextConfig;
