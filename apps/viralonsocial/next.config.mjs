/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  async redirects() {
    return [{ source: '/reddit', destination: '/?platform=reddit', permanent: false }];
  },
};

export default nextConfig;
