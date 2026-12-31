'use client';
// The 1-minute product tour. The video downloads only when the visitor presses play (preload="none"),
// and pauses when it scrolls out of view. Without JavaScript the native controls are shown instead.
import { useEffect, useRef, useState } from 'react';

export default function ProductTour() {
  const vid = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'ssr' | 'cover' | 'playing' | 'ended'>('ssr');

  useEffect(() => {
    setState('cover');
    const v = vid.current!;
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.paused) v.pause(); }, { threshold: 0.2 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const play = () => {
    const v = vid.current!;
    setState('playing');
    v.play().catch(() => setState('cover'));
  };

  return (
    <section className="sec tour" id="tour">
      <div className="wrap">
        <p className="kicker">See it work</p>
        <h2>From alarm storm to root cause, in one queue.</h2>
        <p className="lead">A one-minute tour from a flood of alarms to a likely root cause, a fix and an alert to your on-call team. Security and cost findings arrive in the same queue.</p>
        <div className="vid">
          <video
            ref={vid}
            controls={state === 'ssr' || state === 'playing'}
            preload="none"
            playsInline
            width={1920}
            height={1080}
            poster="/assets/meyi-connect-product-tour-poster.webp"
            aria-label="Meyi Connect product tour, one minute, with on-screen captions"
            onPlay={() => setState('playing')}
            onEnded={() => setState('ended')}
          >
            <source src="/assets/meyi-connect-product-tour.mp4" type="video/mp4" />
            <a href="/assets/meyi-connect-product-tour.mp4">Download the Meyi Connect product tour (MP4)</a>
          </video>
          {(state === 'cover' || state === 'ended') && (
            <button type="button" className="vid-play" onClick={play}>
              <span className="ring" aria-hidden="true">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z" /></svg>
              </span>
              {state === 'ended' ? 'Watch again' : 'Watch the 1-minute tour'}
            </button>
          )}
        </div>
        <p className="fine center">Captions are on screen, so it works with the sound off.</p>
      </div>
    </section>
  );
}
