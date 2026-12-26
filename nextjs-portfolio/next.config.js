/** @type {import('next').NextConfig} */
const nextConfig = {
  // Other lockfiles higher up the disk must not change the project root.
  turbopack: { root: __dirname },
}

module.exports = nextConfig
