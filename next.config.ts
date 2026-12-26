import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  outputFileTracingExcludes: { '/**': ['./node_modules/@electric-sql/**', './.data/**'] },
  // Every app screen is the same page. The browser decides which one to draw.
  async rewrites() {
    return [{ source: '/app/:path+', destination: '/app' }];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
      ],
    }, {
      source: '/photos/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }],
    }];
  },
};

export default config;
