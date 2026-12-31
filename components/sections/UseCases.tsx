'use client';
// Use-case tabs. All five panels are in the HTML (inactive ones hidden), so their text is indexable.
// Keyboard: arrow keys move between tabs, Home/End jump to the first/last.
import { useRef, useState, type KeyboardEvent } from 'react';
import data from '@/content/use-cases.json';

type UseCase = (typeof data)[keyof typeof data];
const KEYS = Object.keys(data) as (keyof typeof data)[];

export default function UseCases() {
  const [cur, setCur] = useState(KEYS[0]);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent, i: number) => {
    const n = KEYS.length;
    const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault(); setCur(KEYS[j]); tabs.current[j]?.focus();
  };

  return (
    <section className="sec soft usecases" id="usecases">
      <div className="wrap">
        <p className="kicker">Use cases</p>
        <h2>Put AI agents to work on your AWS.</h2>
        <div role="tablist" aria-label="Use cases" className="tabrail">
          {KEYS.map((k, i) => (
            <button
              key={k}
              ref={el => { tabs.current[i] = el; }}
              type="button"
              role="tab"
              id={`uc-tab-${k}`}
              aria-controls={`uc-panel-${k}`}
              aria-selected={cur === k}
              tabIndex={cur === k ? 0 : -1}
              onClick={() => setCur(k)}
              onKeyDown={e => onKey(e, i)}
            >
              {data[k].label}
            </button>
          ))}
        </div>
        {KEYS.map(k => <Panel key={k} id={k} p={data[k]} hidden={cur !== k} />)}
      </div>
    </section>
  );
}

function Panel({ id, p, hidden }: { id: string; p: UseCase; hidden: boolean }) {
  return (
    <div role="tabpanel" id={`uc-panel-${id}`} aria-labelledby={`uc-tab-${id}`} hidden={hidden} className="uc-panel" style={{ ['--pc' as string]: p.color }}>
      <div className="uc-copy">
        <p className="agent">{p.agent}</p>
        <h3>{p.title}</h3>
        <p>{p.desc}</p>
        <ul>{p.benefits.map(b => <li key={b}>{b}</li>)}</ul>
      </div>
      <div className="mock" aria-label="Example screen, illustrative data">
        <div className="mock-bar"><span>app.meyi.ai / {p.path}</span><span className="live">live</span></div>
        <div className="mock-body">
          <div className="mock-row"><span className="mono">{p.mockLabel}</span><span className="pill">{p.mockTag}</span></div>
          <b>{p.mockTitle}</b>
          <span className="muted">{p.mockBody}</span>
          <div className="fix"><span>Suggested action</span><b>{p.mockFix}</b></div>
          <span className="mono">Illustrative · &lt;ACCOUNT_ID&gt; · &lt;REGION&gt;</span>
        </div>
      </div>
    </div>
  );
}
