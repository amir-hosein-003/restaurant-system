/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@restaurant/ui', '@restaurant/types'],
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost', port: '4000' },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
};

module.exports = nextConfig;
