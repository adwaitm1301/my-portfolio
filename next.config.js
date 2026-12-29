/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // the old Impact page is now the open source part of the homepage
  async redirects() {
    return [{ source: '/impact', destination: '/#open-source', permanent: true }]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'framerusercontent.com',
      },
    ],
  },
}

module.exports = nextConfig
