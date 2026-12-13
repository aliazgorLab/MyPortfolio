// Enforce single-worker compilation on Windows to prevent concurrent mkdir EPERM race conditions
process.env.NEXT_CPU_NUM = "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 85, 90],
  },
  // Submissions check which local screenshots exist on disk; ship them with the server functions.
  outputFileTracingIncludes: {
    "/": ["./public/images/projects/**"],
    "/work/[slug]": ["./public/images/projects/**"],
  },
  // Case studies moved from CMS slugs to content/projects.js slugs.
  // ("protocolzero" kept its slug; "racdox-design" and "deadlock-ai" have no case study and 404.)
  async redirects() {
    return [
      { source: "/work/iiuc-cover-generator", destination: "/work/iiuc", permanent: true },
      { source: "/work/osmentor-ai", destination: "/work/osmentor", permanent: true },
    ];
  },
};

export default nextConfig;
