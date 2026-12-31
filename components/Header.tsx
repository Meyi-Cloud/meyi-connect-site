'use client';
// Fixed header. Over the story it is transparent and its ink follows the sky (StoryStage sets
// --head-ink and data-head on <html>); after the story it turns flat white.
import { useEffect, useRef, useState } from 'react';
import { LINKS, external } from '@/content/links';
import Logo from './Logo';

const NAV = [
  ['#top', 'How it works'],
  ['#usecases', 'Use cases'],
  ['#pricing', 'Pricing'],
  ['#access', 'Security'],
  ['#faq', 'FAQ'],
] as const;

export default function Header() {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={'site-head' + (open ? ' open' : '')}>
      <div className="wrap">
        <a className="brand" href="#top" aria-label="Meyi Connect home"><Logo />Meyi Connect</a>
        <nav id="pnav" aria-label="Primary">
          {NAV.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
          <a href={LINKS.signIn}>Sign in</a>
        </nav>
        <a className="btn" href={LINKS.marketplace} {...external}>Start Free</a>
        <button
          ref={btn}
          type="button"
          className="menu-btn"
          aria-controls="pnav"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(o => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>
    </header>
  );
}
