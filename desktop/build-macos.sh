#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
BUILD="${1:-$ROOT/build-macos}"
mkdir -p "$BUILD"
BUILD="$(cd "$BUILD" && pwd)"
APP="$BUILD/Paperdesk.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$BUILD/cache"
cp desktop/Info.plist "$APP/Contents/Info.plist"
for ARCH in arm64 x86_64; do
  swiftc -module-cache-path "$BUILD/cache" -target "$ARCH-apple-macosx12.0" \
    -framework AppKit -framework PDFKit -framework UniformTypeIdentifiers \
    desktop/Paperdesk.swift -o "$BUILD/Paperdesk-$ARCH"
done
lipo -create "$BUILD/Paperdesk-arm64" "$BUILD/Paperdesk-x86_64" -output "$APP/Contents/MacOS/Paperdesk"
swiftc -module-cache-path "$BUILD/cache" desktop/make-icon.swift -o "$BUILD/make-icon"
mkdir -p "$BUILD/icon-raw"
"$BUILD/make-icon" "$BUILD/icon-raw"
python3 desktop/make-icns.py "$BUILD/icon-raw" "$APP/Contents/Resources/Paperdesk.icns"
cp LICENSE "$APP/Contents/Resources/LICENSE.txt"
xattr -cr "$APP"
codesign --force --deep --sign - "$APP"
echo "Built $APP"
