import type { NextConfig } from 'next';

// Static export: `next build` writes plain files to out/, which are synced to S3 and served by CloudFront.
// Nothing here may need a server: no API routes, no ISR, no middleware, no image optimiser.
const config: NextConfig = {
  output: 'export',
  trailingSlash: false,          // out/index.html and out/404.html; CloudFront serves index.html as the root object
  images: { unoptimized: true }, // no optimiser on S3; assets in public/ are already sized and compressed
  poweredByHeader: false,
  reactStrictMode: true,
};

export default config;
