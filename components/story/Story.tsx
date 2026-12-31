// "One night on shift": eight chapters over a 3D model of an AWS estate.
// The chapter text is server-rendered HTML, so search engines, screen readers and visitors without
// JavaScript get the whole story. StoryStage adds the sticky 3D stage, the clock and the scroll behaviour.
import { LINKS, external } from '@/content/links';
import StoryStage from './StoryStage';

export default function Story() {
  return (
    <section className="story" id="top" aria-label="One night with Meyi Connect">
      <StoryStage>
        <article className="ch">
          <div className="wrap">
            <h1>Your AWS, watched 24x7 by AI agents.</h1>
            <p>Meyi Connect cuts alarm noise, finds the root cause, scans your security posture and spots savings. Every finding lands in one incident queue.</p>
            <div className="row">
              <a className="btn" href={LINKS.marketplace} {...external}>Start Free</a>
              <a className="btn alt" href={LINKS.demo}>Book a demo</a>
            </div>
            <p className="quiet">Read-only IAM role. No agents on your servers. Scroll to follow one night on shift.</p>
          </div>
        </article>

        <article className="ch" data-off="">
          <div className="wrap">
            <p className="when">02:06</p>
            <h2>Twelve alarms in ninety seconds.</h2>
            <p>The load balancer, the checkout API and the orders database all call for help at once. Nobody can tell which one started it.</p>
          </div>
        </article>

        <article className="ch" data-off="">
          <div className="wrap">
            <p className="when">02:07</p>
            <h2>One incident to look at.</h2>
            <p>The alert pipeline groups all twelve and holds back repeats while the incident is open.</p>
            <div className="ticket">
              <b>Checkout API latency above SLO in prod</b>
              <dl>
                <div><dt>Incident</dt><dd>INC-2048</dd></div>
                <div><dt>Priority</dt><dd>P1</dd></div>
                <div><dt>Owner</dt><dd>On-call SRE</dd></div>
                <div><dt>SLA left</dt><dd>14:59</dd></div>
              </dl>
            </div>
          </div>
        </article>

        <article className="ch" data-off="">
          <div className="wrap">
            <p className="when">02:09</p>
            <h2>The RCA Agent follows the trail.</h2>
            <p>It queries CloudWatch Logs, walks the topology from load balancer to containers to database, and matches a deployment made a minute before the first alarm.</p>
          </div>
        </article>

        <article className="ch" data-off="">
          <div className="wrap">
            <p className="when">02:11</p>
            <h2>Root cause found, fix attached.</h2>
            <div className="ticket">
              <b>orders DB: connections saturated after the 02:05 deploy</b>
              A new query on orders.customer_id has no index.
              <dl><div><dt>Suggested action</dt><dd>Add the index, then review max_connections</dd></div></dl>
            </div>
            <p>On-call gets it by email, Slack or Microsoft Teams with the runbook and the evidence.</p>
          </div>
        </article>

        <article className="ch" data-off="">
          <div className="wrap">
            <p className="when">04:00</p>
            <h2>Then the nightly scan checks every door.</h2>
            <p>One is open: sg-web allows SSH on port 22 from anywhere. It joins the same queue, ranked by severity and mapped to 44 compliance frameworks.</p>
          </div>
        </article>

        <article className="ch" data-off="">
          <div className="wrap">
            <p className="when">06:00</p>
            <h2>And the waste gets measured.</h2>
            <p>Six api-worker servers have stayed under 15% CPU for 30 days. The Cost Analysis Agent shows the size they need. Your team decides what to change.</p>
          </div>
        </article>

        <article className="ch" data-off="">
          <div className="wrap">
            <p className="when">08:00</p>
            <h2>Your team starts the day with a short list.</h2>
            <div className="nums">
              <div><b>80%</b><span>fewer alarms reaching engineers</span></div>
              <div><b>30 min</b><span>faster resolution</span></div>
              <div><b>10–80%</b><span>AWS savings</span></div>
              <div><b>44</b><span>frameworks in every posture scan</span></div>
            </div>
            <p className="quiet">Alarm, resolution and savings figures are reported by Meyi Connect customers. Your results depend on your environment.</p>
          </div>
        </article>
      </StoryStage>
    </section>
  );
}
