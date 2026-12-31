// Exported as out/404.html. CloudFront returns it, with status 404, for any path that is not in the bucket.
import type { Metadata } from 'next';
import Logo from '@/components/Logo';
import { LINKS, external } from '@/content/links';

export const metadata: Metadata = { title: 'Page not found — Meyi Connect', robots: { index: false } };

export default function NotFound() {
  return (
    <main className="nf">
      <a className="brand" href="/"><Logo />Meyi Connect</a>
      <p className="when">04:04</p>
      <h1>Nothing on this path.</h1>
      <p>The page you asked for isn’t here. The agents checked.</p>
      <div className="row">
        <a className="btn" href="/">Back to the home page</a>
        <a className="btn alt" href={LINKS.marketplace} {...external}>Start Free</a>
      </div>
    </main>
  );
}
