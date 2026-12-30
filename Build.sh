#!/usr/bin/env bash
# Builds SkyFox on Linux or macOS and writes packages under Dist/.
# Use Build.ps1 on Windows. --push uploads every Windows, Linux and macOS
# package in Dist, including x86_64 and ARM64 names.
set -euo pipefail

root="$(cd "$(dirname "$0")" && pwd)"
cd "$root"

configuration="Release"
bootstrap=0
icons=0
clean=0
skip_build=0
push=0
jobs="$(getconf _NPROCESSORS_ONLN 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4)"

usage() {
  cat <<'EOF'
Usage: ./Build.sh [options]

  --debug         Build a debug version
  --bootstrap     Run mach bootstrap
  --icons         Regenerate branding icons
  --clean         Delete obj-skyfox first
  --skip-build    Package from an existing obj-skyfox tree
  --jobs N        Parallel build jobs
  --push          Upload every Windows, Linux and macOS package in Dist
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --debug) configuration="Debug" ;;
    --bootstrap) bootstrap=1 ;;
    --icons) icons=1 ;;
    --clean) clean=1 ;;
    --skip-build) skip_build=1 ;;
    --jobs) jobs="$2"; shift ;;
    --push) push=1 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage; exit 1 ;;
  esac
  shift
done

os="$(uname -s)"
arch="$(uname -m)"
case "$os" in
  Linux)
    mozconfig="build/mozconfig.skyfox.linux"
    pkg_glob="*.tar.xz"
    dist_name="SkyFox-linux-${arch}.tar.xz"
    ;;
  Darwin)
    mozconfig="build/mozconfig.skyfox.macos"
    pkg_glob="*.dmg"
    dist_name="SkyFox-macos-${arch}.dmg"
    ;;
  *)
    echo "Build.sh supports Linux and macOS. Use Build.ps1 on Windows." >&2
    exit 1
    ;;
esac

if [[ "$configuration" == "Debug" ]]; then
  export SKYFOX_DEBUG=1
else
  unset SKYFOX_DEBUG || true
fi

export MOZCONFIG="$root/$mozconfig"
mkdir -p Dist

if [[ "$icons" -eq 1 ]]; then
  if command -v pwsh >/dev/null 2>&1; then
    pwsh -NoProfile -File scripts/New-SkyFoxIcons.ps1
    pwsh -NoProfile -File scripts/Replace-SkyFoxGraphics.ps1
  else
    echo "PowerShell is required to regenerate icons on this machine." >&2
    exit 1
  fi
fi

if [[ "$os" == "Darwin" ]]; then
  if [[ ! -f browser/branding/skyfox/firefox.icns || ! -f browser/branding/skyfox/document.icns ]]; then
    echo "Missing macOS icons. Run ./Build.sh --icons, or copy firefox.icns and document.icns into browser/branding/skyfox." >&2
    exit 1
  fi
  if [[ ! -f browser/branding/skyfox/fileBookmark.icns ]]; then
    cp -f browser/branding/skyfox/document.icns browser/branding/skyfox/fileBookmark.icns
  fi
  if command -v actool >/dev/null 2>&1 && [[ -f browser/branding/skyfox/default256.png ]]; then
    tmp="$(mktemp -d)"
    mkdir -p "$tmp/AppIcon.iconset"
    sips -z 16 16 browser/branding/skyfox/default16.png --out "$tmp/AppIcon.iconset/icon_16x16.png" >/dev/null
    sips -z 32 32 browser/branding/skyfox/default32.png --out "$tmp/AppIcon.iconset/icon_16x16@2x.png" >/dev/null
    sips -z 32 32 browser/branding/skyfox/default32.png --out "$tmp/AppIcon.iconset/icon_32x32.png" >/dev/null
    sips -z 64 64 browser/branding/skyfox/default64.png --out "$tmp/AppIcon.iconset/icon_32x32@2x.png" >/dev/null
    sips -z 128 128 browser/branding/skyfox/default128.png --out "$tmp/AppIcon.iconset/icon_128x128.png" >/dev/null
    sips -z 256 256 browser/branding/skyfox/default256.png --out "$tmp/AppIcon.iconset/icon_128x128@2x.png" >/dev/null
    sips -z 256 256 browser/branding/skyfox/default256.png --out "$tmp/AppIcon.iconset/icon_256x256.png" >/dev/null
    sips -z 512 512 browser/branding/skyfox/content/about-logo@2x.png --out "$tmp/AppIcon.iconset/icon_256x256@2x.png" >/dev/null
    sips -z 512 512 browser/branding/skyfox/content/about-logo@2x.png --out "$tmp/AppIcon.iconset/icon_512x512.png" >/dev/null
    iconutil -c icns "$tmp/AppIcon.iconset" -o browser/branding/skyfox/firefox.icns || true
    rm -rf "$tmp"
  fi
fi

if [[ "$clean" -eq 1 ]]; then
  rm -rf obj-skyfox
fi

if [[ "$skip_build" -eq 0 ]]; then
  if [[ "$bootstrap" -eq 1 ]]; then
    ./mach bootstrap --application-choice browser --no-agentic-tools
  fi
  python3 scripts/Build-SkyFoxChangelog.py
  ./mach build -j "$jobs"
  ./mach package
fi

package="$(ls -1t obj-skyfox/dist/$pkg_glob 2>/dev/null | head -n 1 || true)"
if [[ -z "$package" && "$os" == "Darwin" ]]; then
  package="$(ls -1t obj-skyfox/dist/*.tar 2>/dev/null | head -n 1 || true)"
  dist_name="SkyFox-macos-${arch}.tar"
fi
if [[ -z "$package" ]]; then
  echo "Package output missing under obj-skyfox/dist." >&2
  exit 1
fi
cp -f "$package" "Dist/$dist_name"
echo "Package: Dist/$dist_name"

if [[ "$push" -eq 1 ]]; then
  version="$(sed -n 's/.*skyfox.update.version", "\([^"]*\)".*/\1/p' browser/branding/skyfox/pref/firefox-branding.js | head -n 1)"
  tag="v${version}"
  files=()
  [[ -f Dist/Installer.exe ]] && files+=("Dist/Installer.exe")
  shopt -s nullglob
  files+=(Dist/SkyFox-windows-*.exe Dist/SkyFox-linux-*.tar.xz Dist/SkyFox-macos-*.dmg Dist/SkyFox-macos-*.tar)
  shopt -u nullglob
  if [[ ${#files[@]} -eq 0 ]]; then
    echo "No Dist packages to upload." >&2
    exit 1
  fi
  gh release upload "$tag" "${files[@]}" --repo SparksSkywere/skyfox --clobber
fi
