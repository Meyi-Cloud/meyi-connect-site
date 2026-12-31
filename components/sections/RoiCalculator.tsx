'use client';
// ROI estimate from the visitor's own inputs. Same formulas as the current site:
//   hours back / month   = engineers × weekly hours × 4.33 × time saved
//   engineering recovered = hours back × hourly rate
//   AWS waste removed     = monthly spend × waste share
import { useState } from 'react';
import { LINKS, external } from '@/content/links';

const usd = (n: number) => '$' + Math.round(n).toLocaleString('en-US');

type Key = 'spend' | 'engineers' | 'rate' | 'hours' | 'triage' | 'waste';
const SLIDERS: { k: Key; label: string; min: number; max: number; step: number; fmt: (v: number) => string; group: 0 | 1 }[] = [
  { k: 'spend', label: 'Monthly AWS spend', min: 500, max: 500000, step: 500, fmt: usd, group: 0 },
  { k: 'engineers', label: 'SRE / DevOps engineers', min: 1, max: 30, step: 1, fmt: String, group: 0 },
  { k: 'rate', label: 'Loaded cost per engineer hour', min: 10, max: 200, step: 5, fmt: usd, group: 0 },
  { k: 'hours', label: 'Hours per engineer per week on alarms and RCA', min: 1, max: 30, step: 1, fmt: v => `${v} h`, group: 0 },
  { k: 'triage', label: 'Triage and RCA time you expect to save', min: 0, max: 80, step: 5, fmt: v => `${v}%`, group: 1 },
  { k: 'waste', label: 'Share of AWS spend you expect is waste', min: 0, max: 40, step: 1, fmt: v => `${v}%`, group: 1 },
];

export default function RoiCalculator() {
  const [v, setV] = useState<Record<Key, number>>({ spend: 5000, engineers: 4, rate: 60, hours: 8, triage: 25, waste: 8 });
  const [price, setPrice] = useState(99);

  const hoursBack = (v.engineers * v.hours * 4.33 * v.triage) / 100;
  const eng = hoursBack * v.rate, aws = (v.spend * v.waste) / 100, monthly = eng + aws;
  const roi = price > 0 ? (monthly / price).toFixed(1) + '×' : 'Add a price';
  const payback = price > 0 && monthly > 0 ? Math.max(1, Math.round(price / (monthly / 30))) + ' days' : '—';

  const slider = (s: (typeof SLIDERS)[number]) => (
    <div className="field" key={s.k}>
      <div className="field-top"><label htmlFor={`roi-${s.k}`}>{s.label}</label><output htmlFor={`roi-${s.k}`}>{s.fmt(v[s.k])}</output></div>
      <input
        id={`roi-${s.k}`} type="range" min={s.min} max={s.max} step={s.step} value={v[s.k]}
        style={{ ['--p' as string]: ((v[s.k] - s.min) / (s.max - s.min)) * 100 + '%' }}
        onChange={e => setV(o => ({ ...o, [s.k]: Number(e.target.value) }))}
      />
    </div>
  );

  return (
    <section className="sec roi" id="roi">
      <div className="wrap">
        <p className="kicker">ROI calculator</p>
        <h2>Run the numbers on your own AWS.</h2>
        <p className="lead">Enter your team and spend, set the improvement you expect, then prove it on your real accounts with the Free plan.</p>
        <div className="calc">
          <div className="calc-in">
            <p className="label">Your team and spend</p>
            {SLIDERS.filter(s => s.group === 0).map(slider)}
            <p className="label">Your assumptions</p>
            {SLIDERS.filter(s => s.group === 1).map(slider)}
            <div className="field">
              <label htmlFor="roi-price">Meyi Connect plan price per month (USD)</label>
              <input id="roi-price" className="num" type="number" min={0} step={1} value={price} onChange={e => setPrice(Number(e.target.value) || 0)} />
              <span className="hint">Free $0 · Basic $29 · Pro $99 · Advanced custom. See <a href="#pricing">pricing</a>.</span>
            </div>
          </div>
          <div className="calc-out" aria-live="polite">
            <p className="label">Your estimated return</p>
            <p className="muted">Value per year</p>
            <p className="annual">{usd(monthly * 12)}</p>
            <p className="muted">{usd(monthly)} per month</p>
            <dl>
              <div><dt>SRE hours back</dt><dd>{Math.round(hoursBack).toLocaleString('en-US')} h / mo</dd></div>
              <div><dt>Engineering cost recovered</dt><dd>{usd(eng)} / mo</dd></div>
              <div><dt>AWS waste removed</dt><dd>{usd(aws)} / mo</dd></div>
              <div><dt>ROI multiple</dt><dd className="hot">{roi}</dd></div>
              <div><dt>Payback period</dt><dd className="hot">{payback}</dd></div>
            </dl>
            <a className="btn" href={LINKS.marketplace} {...external}>Prove it for free</a>
            <p className="fine">Estimate only, built from your inputs. Hours back = engineers × weekly hours × 4.33 × time saved. AWS waste removed = monthly spend × waste share.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
