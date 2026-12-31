import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { SITE } from '@/content/links';
import './styles/fonts.generated.css';
import './styles/base.css';
import './styles/story.css';
import './styles/sections.css';

// Plus Jakarta Sans (free, SIL Open Font License) stands in for the licensed Gordita: a similar geometric sans.
// It is downloaded at build time and served from our own origin (no Google request at runtime).
// Gordita, once its licensed files are in public/fonts/, is used first (see scripts/fonts.mjs).
const sans = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: SITE.url }, // Next prints the root without a slash; the sitemap uses the same form
  icons: { icon: { url: '/assets/favicon.svg', type: 'image/svg+xml' }, apple: { url: '/assets/apple-touch-icon.png', sizes: '180x180' } },
  openGraph: {
    type: 'website', url: SITE.url, siteName: SITE.name, title: SITE.ogTitle, description: SITE.ogDescription,
    images: [{ url: '/assets/og-meyi-connect.jpg', width: 1200, height: 630, alt: 'Meyi Connect: your AWS, watched 24x7 by AI agents' }],
  },
  twitter: { card: 'summary_large_image', title: SITE.ogTitle, description: SITE.ogDescription, images: ['/assets/og-meyi-connect.jpg'] },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#071a49' };

// Runs before first paint: marks JavaScript as available, so the sticky 3D story layout applies.
// Without it the chapters read as plain stacked sections.
const BOOT = "document.documentElement.classList.add('js');document.documentElement.dataset.head='story';";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
