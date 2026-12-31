// Every outbound link on the page. Change a URL here, not in the components.
export const LINKS = {
  marketplace: 'https://aws.amazon.com/marketplace/pp/prodview-roxblles5okbc',
  signIn: 'https://app.meyi.ai',
  demo: 'https://www.meyicloud.com/contact-aws-consultation',
  talk: 'https://www.meyicloud.com/contact/book-appointment',
  company: 'https://www.meyicloud.com',
  privacy: 'https://www.meyicloud.com/privacy-policy',
  terms: 'https://www.meyicloud.com/terms',
} as const;

export const SITE = {
  url: 'https://meyi.ai', // no trailing slash: the canonical tag and sitemap both use this exact form
  name: 'Meyi Connect',
  title: 'Meyi Connect: AI agents for AWS monitoring, RCA and cost',
  description:
    'AI agents for AWS monitoring: group alarms into incidents, find root cause, scan security posture and cut cost. Read-only. Start free on Marketplace.',
  ogTitle: 'Meyi Connect — Your AWS, watched 24x7 by AI agents',
  ogDescription:
    'Fewer alarms, faster root cause, continuous security posture and AI cost analysis for AWS. Read-only, one CloudFormation stack.',
} as const;

/** Props for a link that leaves for AWS Marketplace (opens a new tab, as on the current site). */
export const external = { target: '_blank', rel: 'noopener' } as const;
