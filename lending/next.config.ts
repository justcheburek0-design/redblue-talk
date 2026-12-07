import type { NextConfig } from 'next'

const basePath = process.env.REDBLUE_BASE_PATH ?? '/redblue'

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
  env: {
    NEXT_PUBLIC_REDBLUE_BASE_PATH: basePath,
  },
}

export default nextConfig
