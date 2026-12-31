#!/usr/bin/env bash
# Test, build and deploy the site to S3 + CloudFront from your own machine, in one command.
#
#   npm run release                  # asks before uploading
#   npm run release -- --yes         # no prompt (for scripted use)
#   npm run release -- --dry-run     # everything except the upload: checks AWS access, tests and builds
#
# Target: deploy.env (BUCKET, optional DISTRIBUTION_ID). Environment variables of the same name override it.
# If DISTRIBUTION_ID is empty, the distribution in front of the bucket is found automatically.
# Optional environment: AWS_PROFILE (for example after `aws sso login --profile <PROFILE>`).
#
# Needs: Node.js 20.9+, AWS CLI v2, and credentials allowed to write the site bucket and invalidate the
# distribution (see "Deploying from your machine" in README.md for a least-privilege policy).
set -euo pipefail
cd "$(dirname "$0")/.."

YES=0; DRY=0
for a in "$@"; do
  case "$a" in
    -y|--yes) YES=1 ;;
    --dry-run) DRY=1 ;;
    -h|--help) sed -n '2,13p' "$0"; exit 0 ;;
    *) echo "release: unknown option $a (try --help)" >&2; exit 2 ;;
  esac
done
export AWS_PAGER=""

step() { printf '
[1m== %s[0m
' "$*"; }
warn() { printf '[33mwarning: %s[0m
' "$*"; }
die() { printf '[31mrelease: %s[0m
' "$*" >&2; exit 1; }
START=$(date +%s)

# deploy.env fills in only what the environment has not set.
if [ -f deploy.env ]; then
  while IFS='=' read -r k v; do
    case "$k" in ''|\#*) continue ;; esac
    k=$(echo "$k" | tr -d '[:space:]'); v=$(echo "${v%%#*}" | tr -d '[:space:]')
    [ -z "${!k:-}" ] && export "$k=$v"
  done < deploy.env
fi

# ---------------------------------------------------------------- 1. preflight: fail fast, before the slow build
step "1/6 Preflight"
command -v node >/dev/null || die "Node.js not found (need 20.9 or newer)"
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>20||(a===20&&b>=9)?0:1)' \
  || die "Node.js $(node -v) is too old; Next.js needs 20.9 or newer. With nvm: nvm install 22 && nvm use 22"
command -v aws >/dev/null || die "AWS CLI v2 not found. Install: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html"
ARN=$(aws sts get-caller-identity --query Arn --output text 2>/dev/null)   || die "no valid AWS credentials. Run 'aws sso login' (or 'aws configure'), or set AWS_PROFILE"
echo "AWS identity: ${ARN##*:}" # role/user name only; the account ID is never printed

[ -n "${BUCKET:-}" ] || die "BUCKET is not set (deploy.env or environment)"
aws s3api head-bucket --bucket "$BUCKET" >/dev/null 2>&1 || die "cannot access bucket $BUCKET with these credentials"
REGION=$(aws s3api get-bucket-location --bucket "$BUCKET" --query LocationConstraint --output text 2>/dev/null || echo "")
case "$REGION" in ''|None|null) REGION=us-east-1 ;; EU) REGION=eu-west-1 ;; esac
export AWS_REGION="$REGION" # S3 calls go to the bucket's own region; CloudFront is global
echo "Bucket:       $BUCKET ($REGION)"

DOMAIN=${DOMAIN:-}
if [ -z "${DISTRIBUTION_ID:-}" ]; then
  echo "Finding the CloudFront distribution in front of $BUCKET"
  MATCH=$(aws cloudfront list-distributions --output text --query     "DistributionList.Items[?Comment=='$BUCKET' || contains(join(' ', Origins.Items[].DomainName), '$BUCKET.s3')].[Id,DomainName]" 2>/dev/null)     || die "could not list CloudFront distributions; set DISTRIBUTION_ID in deploy.env instead"
  N=$(printf '%s
' "$MATCH" | grep -c . || true)
  [ "$N" -eq 1 ] || die "found $N distributions for $BUCKET${MATCH:+: $(echo $MATCH)}. Set DISTRIBUTION_ID in deploy.env"
  read -r DISTRIBUTION_ID DOMAIN <<< "$MATCH"
  echo "Tip: pin it in deploy.env to skip this lookup: DISTRIBUTION_ID=$DISTRIBUTION_ID"
fi
[ -n "$DOMAIN" ] || DOMAIN=$(aws cloudfront get-distribution --id "$DISTRIBUTION_ID" --query Distribution.DomainName --output text 2>/dev/null || echo "")
[ "$DOMAIN" = "None" ] && DOMAIN=""
echo "Distribution: $DISTRIBUTION_ID${DOMAIN:+ ($DOMAIN)}"

# The upload removes files that are not in the new build. Without versioning, that cannot be undone.
VERSIONING=$(aws s3api get-bucket-versioning --bucket "$BUCKET" --query Status --output text 2>/dev/null || echo "unknown")
if [ "$VERSIONING" != "Enabled" ]; then
  warn "versioning is not enabled on $BUCKET (status: $VERSIONING). Files removed by this deploy, including"
  warn "the current site's, cannot be recovered. Recommended first: aws s3api put-bucket-versioning --bucket $BUCKET --versioning-configuration Status=Enabled"
fi

# ---------------------------------------------------------------- 2. dependencies
step "2/6 Dependencies"
if [ ! -d node_modules ]; then
  npm ci
elif npm ls --depth=0 >/dev/null 2>&1; then
  echo "node_modules matches package.json"
else
  die "node_modules does not match package.json. Run 'npm install' (on the same OS you build on), then retry"
fi

# Next.js compiles with a native binary per OS. node_modules installed on Windows only has the Windows one, so when
# releasing from WSL/Linux/macOS, add this platform's binary next to it. Unpacked directly (not 'npm install', which
# could prune the Windows binary and break the Windows dev server).
NEXT_VER=$(node -p "require('next/package.json').version")
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64)  SWC=linux-x64-gnu ;;
  Linux-aarch64) SWC=linux-arm64-gnu ;;
  Darwin-arm64)  SWC=darwin-arm64 ;;
  Darwin-x86_64) SWC=darwin-x64 ;;
  *) SWC="" ;; # Windows (Git Bash): the installed binary already matches
esac
case "$SWC" in linux-*) ldd --version 2>&1 | grep -qi musl && SWC=${SWC%-gnu}-musl ;; esac
if [ -n "$SWC" ] && [ ! -d "node_modules/@next/swc-$SWC" ]; then
  echo "Adding the Next.js compiler for this platform: @next/swc-$SWC@$NEXT_VER"
  TMP=$(mktemp -d)
  TGZ=$(cd "$TMP" && npm pack --silent "@next/swc-$SWC@$NEXT_VER") || die "could not download @next/swc-$SWC@$NEXT_VER"
  mkdir -p "node_modules/@next/swc-$SWC"
  tar -xzf "$TMP/$TGZ" -C "node_modules/@next/swc-$SWC" --strip-components=1
  rm -rf "$TMP"
fi

# ---------------------------------------------------------------- 3. tests and build
step "3/6 Typecheck and build"
npm run typecheck
npm run build # includes the JS size budget (scripts/check-budget.mjs)

step "4/6 Smoke test of the build"
node scripts/smoke.mjs

# ---------------------------------------------------------------- 4. confirm
FILES=$(find out -type f | wc -l | tr -d ' ')
SIZE=$(du -sh out | cut -f1)
echo
echo "Ready to publish $FILES files ($SIZE) to s3://$BUCKET and refresh distribution $DISTRIBUTION_ID."
if [ "$DRY" = 1 ]; then
  echo "Dry run: stopping before the upload."
  exit 0
fi
if [ "$YES" != 1 ]; then
  [ -t 0 ] || die "not running in a terminal; pass --yes to deploy without the prompt"
  read -r -p "This updates the live site. Type 'deploy' to continue: " ANSWER
  [ "$ANSWER" = "deploy" ] || die "cancelled, nothing was uploaded"
fi

# ---------------------------------------------------------------- 5. upload + invalidate
step "5/6 Upload to S3 and invalidate CloudFront"
BUCKET="$BUCKET" DISTRIBUTION_ID="$DISTRIBUTION_ID" bash scripts/deploy.sh

# ---------------------------------------------------------------- 6. check the live site
step "6/6 Check the deployed site"
if [ -n "$DOMAIN" ]; then
  node scripts/smoke.mjs "https://$DOMAIN" || die "deployed, but some live checks failed (see above). Fix the distribution settings, or roll back: README, Rollback"
else
  echo "Distribution domain unknown; skipped the live check"
fi

printf '\n\033[32mReleased in %ss.\033[0m\n' "$(( $(date +%s) - START ))"
