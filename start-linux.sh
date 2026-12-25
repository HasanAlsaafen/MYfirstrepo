#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"
mkdir -p bin

if ! command -v curl >/dev/null || ! command -v ffmpeg >/dev/null; then
  echo "Installing curl and ffmpeg (needs your sudo password)..."
  sudo apt-get update && sudo apt-get install -y curl ffmpeg
fi

case "$(uname -m)" in
  x86_64) node_arch=x64; ytdlp_file=yt-dlp_linux ;;
  aarch64) node_arch=arm64; ytdlp_file=yt-dlp_linux_aarch64 ;;
  *) echo "Unsupported processor: $(uname -m)"; exit 1 ;;
esac

node_ok() { command -v node >/dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ]; }

export PATH="$PWD/bin/node/bin:$PATH"
if ! node_ok; then
  echo "Downloading Node.js into this folder..."
  base=https://nodejs.org/dist/latest-v22.x
  line=$(curl -fsSL "$base/SHASUMS256.txt" | grep "linux-$node_arch.tar.gz\$")
  file=${line##* }
  curl -fL -o "bin/$file" "$base/$file"
  (cd bin && echo "$line" | sha256sum -c -)
  rm -rf bin/node && mkdir bin/node
  tar -xzf "bin/$file" -C bin/node --strip-components=1
  rm "bin/$file"
  hash -r
fi

if [ -x bin/yt-dlp ]; then
  echo "Checking for yt-dlp updates..."
  bin/yt-dlp -U || true
else
  echo "Downloading yt-dlp..."
  curl -fL -o bin/yt-dlp.tmp "https://github.com/yt-dlp/yt-dlp/releases/latest/download/$ytdlp_file"
  chmod +x bin/yt-dlp.tmp
  mv bin/yt-dlp.tmp bin/yt-dlp
fi

[ -d node_modules ] || npm ci --omit=dev

export YTDLP_PATH="$PWD/bin/yt-dlp"
echo
echo "Keep this window open while you use the app. Press Ctrl+C to stop."
(sleep 3; xdg-open http://localhost:3000 >/dev/null 2>&1 || true) &
exec node server.js --lan
