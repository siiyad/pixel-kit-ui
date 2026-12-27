import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: path.resolve('.'),
  },
  allowedDevOrigins: ['127.0.0.1'],
};

export default nextConfig;
