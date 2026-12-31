# Meyi Connect site (meyi.ai)

The Meyi Connect landing page: a scroll-driven 3D story ("One night on shift") followed by access, product tour, use cases, integrations, ROI calculator, pricing, FAQ and AWS credentials.

Built with Next.js as a **static export**: `npm run build` writes plain files to `out/`, which are uploaded to a private S3 bucket and served by CloudFront. Nothing runs on a server.

## Commands

Node 20.9 or newer.

```sh
npm ci              # install
npm run dev         # local dev server at http://localhost:3000
npm run build       # static export to out/, then the JS budget check
npm run preview     # serve out/ like CloudFront does, at http://localhost:4173
npm run typecheck
```

To test the 3D quality tiers on a real phone, open the page with `?q=low`, `?q=mid` or `?q=high`.

## Where things are

| Path | What it holds |
|---|---|
| `app/layout.tsx` | `<head>`: title, description, Open Graph, fonts, the pre-paint `js` class |
| `app/page.tsx` | Section order |
| `app/styles/` | `base.css` (tokens, buttons, header), `story.css` (the 3D story), `sections.css` (everything after it) |
| `content/` | **Copy, links and prices.** `links.ts` (every URL), `pricing.ts`, `faq.tsx`, `use-cases.json` |
| `components/story/Story.tsx` | The eight chapter texts (server-rendered HTML) |
| `components/story/StoryStage.tsx` | Scroll → story time, chapter fades, clock, header colour; lazy-loads the scene |
| `components/story/timeline.ts` | Chapter names, clock times, sky colours, easing helpers |
| `components/story/scene/` | three.js scene: `estate.ts` (the model), `actors.ts` (agents, alarms, scan), `index.ts` (camera shots, labels, per-frame update), `quality.ts` (device tiers, frame-rate step-down) |
| `components/sections/` | All other sections. `PlanBlocks.tsx` draws the pricing pictures as SVG at build time |
| `public/assets/` | Video, poster, badges, logos, OG image |
| `infra/site.yml` | CloudFormation for a **new** environment (not production): S3, CloudFront, headers, certificate, DNS, deploy role |
| `deploy.env` | Production deploy target: bucket name and (optional) distribution ID. No secrets |
| `scripts/` | `release.sh` (test, build, deploy), `deploy.sh` (upload + invalidate), `smoke.mjs` (output checks), `check-budget.mjs`, `serve.mjs`, `fonts.mjs` |

## Common changes

- **Prices or plan limits:** `content/pricing.ts`, the first FAQ answer in `content/faq.tsx`, and the hint under the price field in `components/sections/RoiCalculator.tsx`. Limits follow `backend/src/services/plans/plans.catalog.mjs` in the product.
- **A link:** `content/links.ts`.
- **A use-case tab:** add an entry to `content/use-cases.json`; the tab appears automatically.
- **Story text:** `components/story/Story.tsx`. Label text and timing over the model: `TAGS` in `components/story/scene/index.ts`. Camera positions: `SHOT` in the same file.
- **The tour video:** replace `public/assets/meyi-connect-product-tour.mp4` and regenerate the poster from its first scene. Rename both files when they change (they are cached for a week).

## Gordita

The brand typeface is Gordita, which is licensed. Put the woff2 files in `public/fonts/` as `gordita-regular.woff2`, `gordita-medium.woff2`, `gordita-bold.woff2` and `gordita-black.woff2`, then rebuild. `scripts/fonts.mjs` picks them up. Without them the page uses **Plus Jakarta Sans** (free, SIL Open Font License), a similar geometric sans, self-hosted through `next/font`. The site has no Gordita licence, so Plus Jakarta Sans is the working typeface.

## How the story behaves

- **No JavaScript:** the eight chapters render as stacked sections with their times; everything is readable.
- **No WebGL**, or the scene fails: chapters, clock and sky colour still work over a plain background.
- **Reduced motion:** the story snaps to whole chapters, the camera stops drifting, and the scene redraws only when the chapter changes.
- **Performance:** three.js loads after first paint in its own chunk. Rendering stops when the story is off screen or the tab is hidden. Each device starts at a quality tier (pixel ratio, shadows, spotlights, curve detail) and steps down if frames run slow.

## Hosting (AWS)

Production runs on an **existing** S3 bucket and CloudFront distribution, `meyiconnect-website-prod`. The target lives in `deploy.env` (names only, no secrets).

### Deploying from your machine

One command tests, builds and publishes:

```sh
npm run release              # preflight, typecheck, build, smoke test, then asks before uploading
npm run release -- --dry-run # everything except the upload
npm run release -- --yes     # no prompt
```

What it does, in order:
1. **Preflight**, before the slow build:
   - Checks the AWS CLI, your credentials and access to the bucket, and detects the bucket's region.
   - Finds the CloudFront distribution in front of the bucket, by origin or comment. Pin the ID it prints in `deploy.env` to skip this step.
   - Warns if bucket versioning is off.
   - Prints your role or user name, never the account ID.
2. Installs dependencies if `package-lock.json` changed.
3. Runs the typecheck and the build, which includes the JS size budget.
4. Runs a **smoke test** of `out/` (`scripts/smoke.mjs`): the page, title, description, canonical, single `<h1>`, social image size, structured data, the 404 status, robots, the sitemap and key assets.
5. Asks you to type `deploy`, then uploads with `scripts/deploy.sh` and invalidates CloudFront.
6. Runs the same smoke test against the live CloudFront domain. Missing security headers show as warnings.

Works from WSL, Linux, macOS or Git Bash on Windows. Needs **Node.js 20.9+ in the same environment** (WSL has its own Node: `nvm install 22`) and AWS CLI v2. When run outside Windows, the script adds that platform's Next.js compiler next to the Windows one, so the Windows dev server keeps working. Sign in with short-lived credentials: `aws sso login --profile <PROFILE>`, then `AWS_PROFILE=<PROFILE> npm run release`. Prefer that over long-lived access keys, and require MFA. `BUCKET` and `DISTRIBUTION_ID` set in the environment override `deploy.env`.

**Turn on bucket versioning before the first release.** The upload deletes files that are not in the new build, including the current site's. With versioning, every earlier deploy can be restored:

```sh
aws s3api put-bucket-versioning --bucket meyiconnect-website-prod --versioning-configuration Status=Enabled
```

Permissions for a deployer, scoped to this site:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "SiteBucket", "Effect": "Allow",
      "Action": ["s3:ListBucket", "s3:GetBucketLocation", "s3:GetBucketVersioning"],
      "Resource": "arn:aws:s3:::meyiconnect-website-prod" },
    { "Sid": "SiteObjects", "Effect": "Allow", "Action": ["s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::meyiconnect-website-prod/*" },
    { "Sid": "SiteDistribution", "Effect": "Allow",
      "Action": ["cloudfront:CreateInvalidation", "cloudfront:GetInvalidation", "cloudfront:GetDistribution"],
      "Resource": "arn:aws:cloudfront::<ACCOUNT_ID>:distribution/<DISTRIBUTION_ID>" }
  ]
}
```

Once `DISTRIBUTION_ID` is pinned in `deploy.env`, that is all a deployer needs. The automatic lookup also needs `cloudfront:ListDistributions`. AWS only grants that action on `"Resource": "*"`, so pin the ID rather than grant it. `sts:GetCallerIdentity` needs no permission. Every upload is recorded in CloudTrail under the deployer's identity.

`npm run smoke` runs the smoke test alone against `out/`. `node scripts/smoke.mjs https://<domain>` runs it against any deployed copy.

### Distribution settings this site expects

Check these on the existing distribution. The live smoke test reports what is off.

- **Default root object:** `index.html`.
- **Missing pages:** custom error responses for 403 and 404 → `/404.html` with response code **404**. A private bucket returns 403 for a missing key.
- **Origin access:** the bucket private with Block Public Access on, read by CloudFront through **Origin Access Control**, not public website hosting.
- **Viewer protocol:** redirect HTTP to HTTPS, TLS 1.2 or newer, compression on.
- **Response headers policy:** HSTS, CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. The values are in `infra/site.yml` (`SecurityHeaders`).
- **Logging:** CloudFront standard logs and CloudTrail on, and the bucket encrypted at rest (SSE-S3 or SSE-KMS).

**Rollback:** with versioning on, restore the earlier object versions and invalidate `/*`. Or deploy an earlier build.

### GitHub Actions (optional)

`.github/workflows/deploy.yml` deploys on every push to `main` with short-lived OIDC credentials (no stored keys). In the GitHub environment `production`, set `SITE_BUCKET=meyiconnect-website-prod`, `CLOUDFRONT_DISTRIBUTION_ID`, and `AWS_DEPLOY_ROLE_ARN`: a role that trusts GitHub's OIDC provider for this repository's `production` environment and has the permissions above.

### `infra/site.yml`: new environments only

The CloudFormation template creates a complete new setup: bucket, distribution, headers, certificate, DNS and deploy role. Use it for a new environment such as staging. **Do not deploy it for production.** It would create a second bucket and distribution, and its DNS records would clash with the existing ones for `meyi.ai`.

## Checks before publishing

- `npm run check` passes (types, build, JS budget, smoke test).
- The page works at 390px and desktop widths, with JavaScript off, with reduced motion on, and by keyboard alone.
- Frame rate on a real mid-range Android phone and an older iPhone.
