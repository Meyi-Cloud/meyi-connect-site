// Server-rendered sections that need no JavaScript.
import { COMPARE, PLANS } from '@/content/pricing';
import { FAQ } from '@/content/faq';
import { LINKS, external } from '@/content/links';
import Logo from '../Logo';
import PlanBlocks from './PlanBlocks';

export function CustomerLogos() {
  return (
    <section className="logos" aria-labelledby="logos-h">
      <div className="wrap">
        <p id="logos-h">Trusted by teams running on AWS</p>
        <ul>
          <li><img className="lg-well" src="/assets/customer-well-labs.png" alt="Well Labs" width={758} height={208} loading="lazy" decoding="async" /></li>
          <li><img className="lg-netlink" src="/assets/customer-netlink-testlabs.webp" alt="Netlink Testlabs" width={238} height={108} loading="lazy" decoding="async" /></li>
          <li><img className="lg-seren" src="/assets/customer-serendipity.webp" alt="Serendipity" width={180} height={52} loading="lazy" decoding="async" /></li>
        </ul>
      </div>
    </section>
  );
}

export function Access() {
  return (
    <section className="sec access" id="access">
      <div className="wrap split">
        <div>
          <p className="kicker">Security and trust</p>
          <h2>It reads your AWS. It never touches your workloads.</h2>
          <p className="lead">One CloudFormation stack in your management account rolls a read-only role out to the member accounts you choose. Nothing is installed on your servers.</p>
        </div>
        <dl className="facts">
          <div><dt>View-only IAM role</dt><dd>AWS managed ViewOnlyAccess and SecurityAudit policies, plus scoped CloudWatch Logs reads for root cause analysis. Explicit denies block reads that return data, such as instance attributes and database log files. No write permissions.</dd></div>
          <div><dt>Your External ID, short sessions</dt><dd>The role can only be assumed with your unique External ID, in sessions of one hour or less. You choose which member accounts get it.</dd></div>
          <div><dt>Encrypted, kept as long as you choose</dt><dd>Encrypted in transit and at rest. Stored credentials are encrypted with AES-256-GCM. Retention of 30, 90 or 180 days, depending on your plan.</dd></div>
          <div><dt>Visible in your CloudTrail</dt><dd>Every API call we make shows up in your own AWS CloudTrail. Your team decides what to change.</dd></div>
        </dl>
      </div>
    </section>
  );
}

const AWS_SOURCES: [string, string][] = [
  ['Amazon CloudWatch', 'Alarms, metrics, logs'], ['AWS CloudTrail', 'API and login events'],
  ['AWS Config', 'Configuration changes'], ['Amazon GuardDuty', 'Threat findings'],
  ['AWS Security Hub', 'Security findings'], ['AWS Health', 'Service events'],
  ['CUR 2.0 & Athena', 'Cost and usage'], ['AWS Organizations', 'Multi-account'],
];
const ALERT_SOURCES = ['Datadog', 'Grafana', 'Prometheus', 'Webhooks'];
const CHANNELS = ['Slack', 'Microsoft Teams', 'Email', 'WhatsApp'];

export function Integrations() {
  return (
    <section className="sec soft integrations" id="integrations">
      <div className="wrap split">
        <div>
          <p className="kicker">Works with your stack</p>
          <h2>No agents. No re-tagging. Nothing to install.</h2>
          <p className="lead">The same CloudFormation stack sets up the CUR 2.0 cost export, so cost analysis needs no extra setup. Alerts from other tools feed the same incident queue.</p>
        </div>
        <div className="sources">
          <h3>AWS services</h3>
          <dl className="src-aws">
            {AWS_SOURCES.map(([name, what]) => (
              <div key={name}><dt>{name}</dt><dd>{what}</dd></div>
            ))}
          </dl>
          <h3>Other alert sources</h3>
          <ul className="src-row">{ALERT_SOURCES.map(n => <li key={n}>{n}</li>)}</ul>
          <h3>Notifications</h3>
          <ul className="src-row">{CHANNELS.map(n => <li key={n}>{n}</li>)}</ul>
        </div>
        <p className="note">Cost analysis covers every service on your bill. Monitoring covers any AWS service that publishes CloudWatch alarms, including EC2, RDS, ECS, EKS, Lambda and S3.</p>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section className="sec soft pricing" id="pricing">
      <div className="wrap">
        <p className="kicker">Pricing</p>
        <h2>Pick a plan by the size of your estate.</h2>
        <p className="lead">Start free through <a href={LINKS.marketplace} {...external}>AWS Marketplace</a> and upgrade when you need more. Each block below is one AWS account.</p>
        <div className="plans">
          {PLANS.map(p => (
            <article className={'plan' + (p.featured ? ' featured' : '')} key={p.name}>
              <PlanBlocks plan={p.name} />
              <div className="plan-name"><h3>{p.name}</h3>{p.featured && <span className="pop">Most popular</span>}</div>
              <p className="price">{p.price}{p.per && <small> {p.per}</small>}</p>
              <p className="sub">{p.sub}</p>
              <p className="scope"><b>{p.accounts}</b><br />{p.scope}</p>
              <p className="sum">{p.summary}</p>
              <a className={'btn' + (p.featured ? '' : ' alt')} href={p.href} {...(p.href === LINKS.marketplace ? external : {})}>{p.cta}</a>
            </article>
          ))}
        </div>
        <details className="compare">
          <summary>Compare every feature</summary>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Features by plan</caption>
              <thead><tr><th scope="col">Feature</th>{PLANS.map(p => <th scope="col" key={p.name}>{p.name}</th>)}</tr></thead>
              <tbody>
                {COMPARE.map(([f, ...cells]) => (
                  <tr key={f}>
                    <th scope="row">{f}</th>
                    {cells.map((c, i) => <td key={i}>{c === '—' ? <span className="na" aria-label="Not included">—</span> : c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        <p className="fine">INR prices exclude GST. Plan limits may change; the app always shows your current limits.</p>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="sec faq" id="faq">
      <div className="wrap split">
        <div>
          <p className="kicker">FAQ</p>
          <h2>Questions engineering leaders ask.</h2>
          <p className="lead">Want help building the business case? <a href={LINKS.talk}>Talk to a Cloud Expert</a>.</p>
        </div>
        <div className="qa">
          {FAQ.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// AWS Partner badges. Rules (meyi-core:aws-badges): AWS-issued artwork only, never altered; standard
// variant on this light background; tier before competency; equal height on one baseline; at least
// 150px wide on screen; clear space around each; Meyi Cloud logo kept separate with a rule line.
const BADGES = [
  ['aws-advanced-tier-services.svg', 'AWS Advanced Tier Services Partner'],
  ['aws-cloud-operations-competency.svg', 'AWS Cloud Operations Services Competency'],
  ['aws-smb-services-competency.svg', 'AWS Small and Medium Business Services Competency'],
  ['aws-ai-services-competency.svg', 'AWS AI Services Competency'],
] as const;

export function Credentials() {
  return (
    <section className="sec cred" id="credentials" aria-labelledby="cred-h">
      <div className="wrap">
        <div className="maker">
          <img src="/assets/meyicloud-logo.png" alt="Meyi Cloud" width={1000} height={300} loading="lazy" decoding="async" />
          <h2 id="cred-h">Built by Meyi Cloud, an AWS Advanced Tier Services Partner</h2>
          <p>With the AWS Cloud Operations Services Competency, the AWS Small and Medium Business Services Competency and the AWS AI Services Competency.</p>
        </div>
        <ul className="badges">
          {BADGES.map(([file, alt]) => <li key={file}><img src={`/assets/${file}`} alt={alt} width={160} height={160} loading="lazy" decoding="async" /></li>)}
        </ul>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="end">
      <div className="wrap">
        <h2>Give tonight’s shift to the agents.</h2>
        <p>Start free. Read-only access, one CloudFormation stack, nothing to install on your servers.</p>
        <div className="row">
          <a className="btn" href={LINKS.marketplace} {...external}>Start Free</a>
          <a className="btn alt" href={LINKS.talk}>Talk to a Cloud Expert</a>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <a className="brand" href="#top" aria-label="Meyi Connect home"><Logo />Meyi Connect</a>
            <p>Agentic AI for AWS operations, by Meyi Cloud.</p>
            <p className="small">Puducherry, India</p>
          </div>
          <nav aria-label="Product">
            <p className="label">Product</p>
            <a href="#top">How it works</a><a href="#usecases">Use cases</a><a href="#roi">ROI calculator</a><a href="#pricing">Pricing</a>
          </nav>
          <nav aria-label="Trust">
            <p className="label">Trust</p>
            <a href="#access">Security</a><a href="#credentials">AWS credentials</a><a href="#faq">FAQ</a><a href={LINKS.signIn}>Sign in</a>
          </nav>
          <nav aria-label="Company">
            <p className="label">Company</p>
            <a href={LINKS.company}>Meyi Cloud</a><a href={LINKS.talk}>Contact</a><a href={LINKS.privacy}>Privacy</a><a href={LINKS.terms}>Terms</a>
          </nav>
        </div>
        <p className="legal">© 2026 Meyi Cloud Solutions Private Limited. Amazon Web Services, AWS and AWS Marketplace are trademarks of Amazon.com, Inc. or its affiliates. ROI figures on this page are visitor estimates; customer results vary.</p>
      </div>
    </footer>
  );
}
