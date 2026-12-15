#!/bin/sh
set -eu

SOURCE=/usr/share/nginx/html
TARGET=/tmp/tilted-html
PUBLIC_URL=${TILTED_PUBLIC_URL:-}
SHARE_IMAGE_URL=${TILTED_SHARE_IMAGE_URL:-}

rm -rf "$TARGET"
mkdir -p "$TARGET"
cp -R "$SOURCE"/. "$TARGET"/

replace_attribute() {
  case "$2" in
    *[[:cntrl:]]*) echo "Social preview URLs cannot contain control characters." >&2; exit 1 ;;
  esac
  value=$(printf '%s' "$2" | sed 's/&/\&amp;/g; s/"/\&quot;/g; s/</\&lt;/g; s/>/\&gt;/g; s/[\\&|]/\\&/g')
  sed -i -E "/$1/s|content=\"[^\"]*\"|content=\"$value\"|" "$TARGET/index.html"
}

if [ -n "$PUBLIC_URL" ]; then
  replace_attribute 'property="og:url"' "$PUBLIC_URL"
  if [ -z "$SHARE_IMAGE_URL" ] && grep -Fq 'content="https://tilted.mrhallsclass.com/assets/tilted-cover.png"' "$TARGET/index.html"; then
    base=${PUBLIC_URL%%[?#]*}
    SHARE_IMAGE_URL=${base%/}/assets/tilted-cover.png
  fi
fi
if [ -n "$SHARE_IMAGE_URL" ]; then
  replace_attribute '(property="og:image(:secure_url)?"|name="twitter:image")' "$SHARE_IMAGE_URL"
fi
