import type { NextConfig } from 'next';

const apiUrl = process.env.API_URL ?? 'http://localhost:4100';

const config: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ['@choviet/ui'],
  // The API is served under the page's own origin, so login cookies stay first-party.
  rewrites: async () => [
    { source: '/api/:path*', destination: `${apiUrl}/:path*` },
    { source: '/media/:path*', destination: `${apiUrl}/media/:path*` },
  ],
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    },
  ],
};

export default config;
