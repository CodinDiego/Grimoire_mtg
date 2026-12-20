#!/usr/bin/env bash
# Personnalise le projet Android généré par Capacitor : icônes, version.
set -euo pipefail
cd "$(dirname "$0")"
RES=android/app/src/main/res
for d in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  mkdir -p "$RES/mipmap-$d"
  cp "res/mipmap-$d/ic_launcher.png" "$RES/mipmap-$d/ic_launcher.png"
  cp "res/mipmap-$d/ic_launcher_round.png" "$RES/mipmap-$d/ic_launcher_round.png"
  cp "res/mipmap-$d/ic_launcher.png" "$RES/mipmap-$d/ic_launcher_foreground.png"
done
# Icônes adaptatives remplacées par nos PNG
rm -rf "$RES/mipmap-anydpi-v26"
# Numéro de version
VERSION="${APP_VERSION:-1.0.0}"
CODE="${APP_VERSION_CODE:-1}"
sed -i -E "s/versionCode [0-9]+/versionCode ${CODE}/; s/versionName \"[^\"]*\"/versionName \"${VERSION}\"/" android/app/build.gradle
echo "Projet Android prêt (version ${VERSION}, code ${CODE})"
