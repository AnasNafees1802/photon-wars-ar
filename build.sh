#!/bin/sh
cd "$(dirname "$0")"
V=$(date +%s)
npx --yes esbuild game.js --bundle --minify --format=esm --alias:three=./lib/three.module.js --outfile=dist/game.js || exit 1
echo "{\"v\":\"$V\"}" > version.json
sed -i "s/__B='[0-9]*'/__B='$V'/; s#dist/game.js?v=[0-9]*#dist/game.js?v=$V#; s#peerjs.min.js?v=[0-9]*#peerjs.min.js?v=$V#" index.html
echo built $V
