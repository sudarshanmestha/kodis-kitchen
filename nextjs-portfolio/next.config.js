/** @type {import('next').NextConfig} */
const nextConfig = {
  // Other lockfiles higher up the disk must not change the project root.
  turbopack: { root: __dirname },
  // Lets phones on the same Wi-Fi open the development server.
  allowedDevOrigins: ['192.168.*.*'],
}

module.exports = nextConfig
