#!/bin/sh
cd "$(dirname "$0")"
npx --yes esbuild game.js --bundle --minify --format=esm --alias:three=./lib/three.module.js --outfile=dist/game.js && echo "{\"v\":\"$(date +%s)\"}" > version.json && echo built
