// JSON-LD for search engines and AI answer engines: who makes Meyi Connect, what it is, its public prices and the FAQ.
// Built from the same content files as the page, so the two cannot drift apart. Only facts shown on the page are used
// (no ratings or review counts). JSON-LD is data, not script, so the CSP does not need to allow it.
import { FAQ } from '@/content/faq';
import { LINKS, SITE } from '@/content/links';
import { PLANS } from '@/content/pricing';

const ORG_ID = `${LINKS.company}/#organization`;

const data = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: 'Meyi Cloud',
      url: LINKS.company,
      logo: `${SITE.url}/assets/meyicloud-logo.png`,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE.url}/#website`,
      url: `${SITE.url}/`,
      name: SITE.name,
      publisher: { '@id': ORG_ID },
    },
    {
      '@type': 'SoftwareApplication',
      name: SITE.name,
      url: `${SITE.url}/`,
      description: SITE.description,
      applicationCategory: 'BusinessApplication',
      applicationSubCategory: 'Cloud operations, AWS monitoring and cost management',
      operatingSystem: 'Web',
      image: `${SITE.url}/assets/og-meyi-connect.jpg`,
      publisher: { '@id': ORG_ID },
      // Plans with a published USD price (Advanced is custom-priced, so it is left out).
      offers: PLANS.filter(p => /^\$\d/.test(p.price)).map(p => ({
        '@type': 'Offer',
        name: p.name,
        price: p.price.replace('$', ''),
        priceCurrency: 'USD',
        description: `${p.accounts}, ${p.scope}`,
        url: LINKS.marketplace,
      })),
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map(f => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.text ?? String(f.a) },
      })),
    },
  ],
};

// "<" is escaped so no answer text can ever close the script tag.
const json = JSON.stringify(data).replace(/</g, '\\u003c');

export default function StructuredData() {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
