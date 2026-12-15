#!/bin/sh
set -eu

IMAGE=${1:-tilted:verify}
NAME="tilted-verify-$$"
PUBLIC_URL='https://tilted.example.test/?class=4&theme="blue"'
SHARE_IMAGE_URL='https://tilted.example.test/assets/cover.png?crop=8|9&alt=<Tilted>'

cleanup() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

docker build -t "$IMAGE" .
docker run --rm -d \
  --name "$NAME" \
  --read-only \
  --tmpfs /tmp:size=32m,mode=1777 \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  -e "TILTED_PUBLIC_URL=$PUBLIC_URL" \
  -e "TILTED_SHARE_IMAGE_URL=$SHARE_IMAGE_URL" \
  -p 127.0.0.1::8080 \
  "$IMAGE" >/dev/null

PORT=$(docker port "$NAME" 8080/tcp | sed 's/.*://')
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if curl --fail --silent "http://127.0.0.1:$PORT/healthz" >/dev/null; then
    break
  fi
  sleep 1
done

curl --fail --silent "http://127.0.0.1:$PORT/healthz" | grep -q '^ok$'
BASE="http://127.0.0.1:$PORT"
INDEX=$(curl --fail --silent "$BASE/")
ENTRY=$(printf '%s' "$INDEX" | grep -oE 'assets/build/index-[a-zA-Z0-9_-]+\.js' | head -n1)
test -n "$ENTRY" || { echo "No fingerprinted entry bundle in index.html" >&2; exit 1; }

require_header() {
  if ! printf '%s\n' "$headers" | grep -Eqi "^$1"; then
    printf 'Missing or invalid header matching %s on %s\n' "$1" "$path" >&2
    exit 1
  fi
}

for path in / /index.html /sw.js /site.webmanifest /assets/tilted-cover.png "/$ENTRY" /assets/build/missing.js; do
  headers=$(curl --silent --show-error --dump-header - --output /dev/null -H 'Accept-Encoding: gzip' "$BASE$path" | tr -d '\r')
  for field in Content-Security-Policy Permissions-Policy Referrer-Policy X-Content-Type-Options X-Frame-Options; do
    require_header "$field:"
  done
  if [ "$path" = /assets/build/missing.js ]; then
    require_header "HTTP/.* 404"
    require_header "Cache-Control: .*no-store"
    continue
  fi
  require_header "HTTP/.* 200"
  test "$(printf '%s' "$headers" | grep -ic '^Cache-Control:')" = 1
  case "$path" in
    /|/index.html|/sw.js)
      require_header "Cache-Control: .*no-store"
      require_header "Cache-Control: .*max-age=0"
      ;;
    /site.webmanifest)
      require_header "Content-Type: application/manifest\+json"
      ;;
    /assets/tilted-cover.png)
      require_header "Cache-Control: .*must-revalidate"
      ;;
    "/$ENTRY")
      require_header "Cache-Control: .*max-age=31536000, immutable"
      require_header "Content-Encoding: gzip"
      require_header "Vary: Accept-Encoding"
      ;;
  esac
done

printf '%s' "$INDEX" | grep -Fq 'property="og:url" content="https://tilted.example.test/?class=4&amp;theme=&quot;blue&quot;"'
for attribute in 'property="og:image"' 'property="og:image:secure_url"' 'name="twitter:image"'; do
  printf '%s' "$INDEX" | grep -F "$attribute" | grep -Fq 'content="https://tilted.example.test/assets/cover.png?crop=8|9&amp;alt=&lt;Tilted&gt;"'
done
printf '%s\n' "Container verification passed on port $PORT."
