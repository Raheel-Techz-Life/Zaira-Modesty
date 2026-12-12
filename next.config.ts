import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }] },
  // The dashboard reads these to offer a one-click copy of pending database updates.
  outputFileTracingIncludes: { '/admin': ['./supabase/migrations/*.sql'] },
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};
export default nextConfig;
