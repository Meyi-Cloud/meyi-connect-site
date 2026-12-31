import type { MetadataRoute } from 'next';
import { SITE } from '@/content/links';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  // lastModified is the build date; Google uses it and ignores changefreq/priority.
  return [{ url: SITE.url, lastModified: new Date() }]; // same form as the canonical tag
}
