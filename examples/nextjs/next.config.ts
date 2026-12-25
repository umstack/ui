import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@umstack/core', '@umstack/react'],
}

export default nextConfig
