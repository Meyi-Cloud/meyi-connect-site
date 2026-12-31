// Plan prices and limits. They follow the defaults in the Meyi Connect product
// (backend/src/services/plans/plans.catalog.mjs). Update the FAQ answer in content/faq.ts and the
// ROI hint in components/sections/RoiCalculator.tsx when prices change.
import { LINKS } from './links';

export type Plan = {
  name: string;
  price: string;
  per?: string;
  sub: string;
  scope: string;
  accounts: string;
  summary: string;
  cta: string;
  href: string;
  featured?: boolean;
};

export const PLANS: Plan[] = [
  { name: 'Free', price: '$0', per: 'per month', sub: 'Free forever', scope: 'AWS spend up to $300 / month', accounts: '1 AWS account',
    summary: 'Incidents, alerts and the RCA Agent. 4 posture scans, 5 AI runbooks and 2 architecture diagrams a month. Up to 3 users, email alerts.',
    cta: 'Start free', href: LINKS.marketplace },
  { name: 'Basic', price: '$29', per: 'per month', sub: 'or ₹2,500 + GST / month', scope: 'AWS spend up to $5,000 / month', accounts: 'Up to 5 AWS accounts',
    summary: 'Adds the cost module with a monthly AI cost analysis, 25 uptime monitors, weekly scans, SLA policies, workflows and Slack. Up to 10 users.',
    cta: 'Choose Basic', href: LINKS.marketplace },
  { name: 'Pro', price: '$99', per: 'per month', sub: 'or ₹8,000 + GST / month', scope: 'AWS spend up to $10,000 / month', accounts: 'Up to 20 AWS accounts',
    summary: 'Adds weekly AI cost analysis, daily scans, incident groups, Microsoft Teams and bring-your-own AI provider. Up to 25 users, 180-day retention.',
    cta: 'Choose Pro', href: LINKS.marketplace, featured: true },
  { name: 'Advanced', price: 'Custom', sub: 'Priced to your setup', scope: 'No AWS spend cap', accounts: 'Unlimited AWS accounts',
    summary: 'Adds unlimited daily AI cost analysis, unlimited users, monitors and workflows, WhatsApp alerts and dedicated support from Meyi Cloud.',
    cta: 'Talk to us', href: LINKS.talk },
];

/** Feature comparison table: [feature, Free, Basic, Pro, Advanced]. '—' renders as "not included". */
export const COMPARE: [string, string, string, string, string][] = [
  ['Price (USD)', '$0', '$29 / month', '$99 / month', 'Custom'],
  ['Price (INR)', '₹0', '₹2,500 + GST / month', '₹8,000 + GST / month', 'Custom'],
  ['Monthly AWS spend', 'Up to $300', 'Up to $5,000', 'Up to $10,000', 'No cap'],
  ['AWS member accounts', '1', 'Up to 5', 'Up to 20', 'Unlimited'],
  ['Users · teams', '3 · 1', '10 · 3', '25 · 10', 'Unlimited'],
  ['Incidents, alerts and RCA Agent', '✓', '✓', '✓', '✓'],
  ['Alert sources', '2', '5', '20', 'Unlimited'],
  ['AI-written runbooks / month', '5', '25', '100', 'Unlimited'],
  ['Architecture diagrams / month', '2', '10', '50', 'Unlimited'],
  ['Security posture scans / month', '4, on request', '24, weekly schedule', '48, daily schedule', '96, daily schedule'],
  ['Cost module and reports', '—', '✓', '✓', '✓'],
  ['AI cost analyses / month', '—', '1, monthly', '5, weekly', 'Unlimited, daily'],
  ['Uptime monitors', '—', '25, every 60 s', '100, every 30 s', 'Unlimited, every 20 s'],
  ['SLA policies', '—', '✓', '✓', '✓'],
  ['Workflows', '—', '3', '20', 'Unlimited'],
  ['Incident groups', '—', '—', '✓', '✓'],
  ['Alert channels', 'Email', 'Email, Slack', 'Email, Slack, Teams', 'Email, Slack, Teams, WhatsApp'],
  ['Bring your own AI provider', '—', '—', '✓', '✓'],
  ['Data retention', 'Up to 90 days', 'Up to 90 days', 'Up to 180 days', 'Up to 180 days'],
  ['Support', 'Email', 'Email', 'Priority email', 'Dedicated'],
];
