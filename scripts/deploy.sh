#!/usr/bin/env bash
# Uploads out/ to the site bucket with the right Cache-Control per path, then invalidates CloudFront.
#
#   BUCKET=<bucket-name> DISTRIBUTION_ID=<distribution-id> scripts/deploy.sh
#
# Cache rules:
#   _next/static/*   content-hashed names      public, max-age=31536000, immutable
#   assets/*, fonts/* media and badges         public, max-age=604800  (rename a file when you change it)
#   everything else  HTML, RSC payloads, robots, sitemap   public, max-age=0, must-revalidate
set -euo pipefail
: "${BUCKET:?Set BUCKET}" "${DISTRIBUTION_ID:?Set DISTRIBUTION_ID}"
cd "$(dirname "$0")/.."
OUT=out
[ -f "$OUT/index.html" ] || { echo "out/index.html missing: run npm run build first" >&2; exit 1; }

IMMUTABLE="public, max-age=31536000, immutable"
WEEK="public, max-age=604800"
REVALIDATE="public, max-age=0, must-revalidate"
S3="aws s3 sync --only-show-errors"

# Types the CLI may not know on every platform.
typed() { # <src> <dest> <cache-control>
  $S3 "$1" "$2" --exclude "*" --include "*.woff2" --content-type font/woff2 --cache-control "$3"
  $S3 "$1" "$2" --exclude "*" --include "*.webp" --content-type image/webp --cache-control "$3"
}

echo "1/4 hashed build files"
$S3 "$OUT/_next/static" "s3://$BUCKET/_next/static" --exclude "*.woff2" --exclude "*.webp" --cache-control "$IMMUTABLE"
typed "$OUT/_next/static" "s3://$BUCKET/_next/static" "$IMMUTABLE"

echo "2/4 media"
for d in assets fonts; do
  [ -d "$OUT/$d" ] || continue
  $S3 "$OUT/$d" "s3://$BUCKET/$d" --exclude "*.woff2" --exclude "*.webp" --cache-control "$WEEK" --delete
  typed "$OUT/$d" "s3://$BUCKET/$d" "$WEEK"
done

echo "3/4 pages"
# Uploaded last, so a page never points at build files that are not there yet.
# Old hashed files under _next/static are kept: a visitor holding the previous page can still load them.
# Bucket versioning keeps every earlier deploy for 90 days (see infra/site.yml).
$S3 "$OUT" "s3://$BUCKET" --exclude "_next/static/*" --exclude "assets/*" --exclude "fonts/*" --cache-control "$REVALIDATE" --delete

echo "4/4 invalidate"
ID=$(aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths "/*" --query Invalidation.Id --output text)
aws cloudfront wait invalidation-completed --distribution-id "$DISTRIBUTION_ID" --id "$ID"
echo "Deployed. Invalidation $ID complete."
