/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      // Preserve printed QR links and reader bookmarks from Daniel's existing site.
      { source: "/qr", destination: "/bookresources", permanent: false },
      { source: "/welcome", destination: "/bookthankyou", permanent: false },
      { source: "/welcome/index.html", destination: "/bookthankyou", permanent: false },
      { source: "/extras", destination: "/bookresources", permanent: false },
      { source: "/index.html", destination: "/", permanent: false },
      { source: "/qr-code/index.html", destination: "/qr-code", permanent: false },
      // Cover voting and design-review URLs remain retired during the migration.
      { source: "/covers/:path*", destination: "/", permanent: false },
      { source: "/design-review.html", destination: "/", permanent: false },
      { source: "/design-review", destination: "/", permanent: false },
      { source: "/api/round-two-votes", destination: "/", permanent: false },
      { source: "/api/votes", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
