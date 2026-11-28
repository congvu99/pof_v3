#!/bin/sh
# Chạy trên VPS qua SSH (job deploy-vps): thay container bằng image mới, kiểm /healthz,
# image mới lỗi thì chạy lại image cũ để site không chết.
# Dùng: sh -s -- <image> <container-name> < deploy/deploy-container.sh
set -eu

IMAGE="$1"
NAME="$2"
PORT_BIND="127.0.0.1:8080:8080"
HEALTH_RETRIES=20

PREVIOUS=$(docker inspect --format '{{.Config.Image}}' "$NAME" 2>/dev/null || true)

start_container() {
  docker run -d --name "$NAME" --restart unless-stopped \
    --cap-drop ALL --security-opt no-new-privileges \
    -p "$PORT_BIND" "$1" >/dev/null
}

is_healthy() {
  i=0
  while [ "$i" -lt "$HEALTH_RETRIES" ]; do
    if docker exec "$NAME" wget -q -O /dev/null http://127.0.0.1:8080/healthz 2>/dev/null; then
      return 0
    fi
    i=$((i + 1))
    sleep 1
  done
  return 1
}

docker rm -f "$NAME" >/dev/null 2>&1 || true
start_container "$IMAGE"
if is_healthy; then
  echo "Deployed $IMAGE"
  exit 0
fi

echo "Image mới không trả lời /healthz, quay lại image cũ" >&2
docker logs --tail 50 "$NAME" >&2 || true
docker rm -f "$NAME" >/dev/null
if [ -n "$PREVIOUS" ]; then
  start_container "$PREVIOUS"
  echo "Đã chạy lại $PREVIOUS" >&2
fi
exit 1
