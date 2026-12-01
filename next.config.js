/** @type {import('next').NextConfig} */
const isCapacitorBuild = process.env.CAPACITOR_BUILD === 'true';

const nextConfig = {
  reactStrictMode: true,
  ...(isCapacitorBuild
    ? {
        output: 'export',
        trailingSlash: true,
      }
    : {}),
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;
