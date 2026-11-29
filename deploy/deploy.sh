#!/usr/bin/env bash
# git pull → build image (tag = commit) → thay container → đợi /healthz → lỗi thì quay về bản cũ.
# Chạy trên VPS bằng user deploy: bash deploy/deploy.sh  (FORCE=1 để build lại cùng commit)
# Site tĩnh, không có dữ liệu nên không có bước backup.
set -euo pipefail
cd "$(dirname "$0")/.."
exec 9>/tmp/pof-deploy.lock
flock -n 9 || { echo "deploy khác đang chạy"; exit 1; }

HEALTH_URL=http://127.0.0.1:8080/healthz
HEALTH_RETRIES=30

git pull --ff-only
TAG=$(git rev-parse --short HEAD)
PREV=$(cat .deployed-tag 2>/dev/null || true)
if [ "$TAG" = "$PREV" ] && [ -z "${FORCE:-}" ]; then echo "already at $TAG, nothing to deploy"; exit 0; fi

IMAGE_TAG=$TAG docker compose build web
IMAGE_TAG=$TAG docker compose up -d --no-build

for _ in $(seq 1 "$HEALTH_RETRIES"); do
  if docker compose exec -T web wget -q -O /dev/null "$HEALTH_URL" 2>/dev/null; then
    echo "$TAG" > .deployed-tag
    docker tag "pof:$TAG" pof:latest
    # Giữ bản đang chạy và bản trước đó để còn quay về bằng tay; xoá các bản cũ hơn cho đỡ đầy ổ.
    docker images pof --format '{{.Tag}}' | grep -vxE "latest|$TAG|${PREV:-none}" \
      | xargs -r -I{} docker rmi "pof:{}" >/dev/null 2>&1 || true
    echo "deploy ok: $TAG"; exit 0
  fi
  sleep 2
done

docker compose logs --tail 60 web
if [ -n "$PREV" ]; then
  IMAGE_TAG=$PREV docker compose up -d --no-build web
  echo "deploy FAILED ($TAG), rolled back to $PREV"
else
  echo "deploy FAILED ($TAG), chưa có bản cũ để quay về"
fi
exit 1
