# Releasing

SkyFox releases are published on the [releases page](https://github.com/SparksSkywere/skyfox/releases) of [SparksSkywere/skyfox](https://github.com/SparksSkywere/skyfox).

## 1. Set the version

Update `skyfox.update.version` in `browser/branding/skyfox/pref/firefox-branding.js`:

```js
pref("skyfox.update.version", "1.2");
```

The version shown in About SkyFox is the Firefox engine version. `skyfox.update.version` is the SkyFox release number.

## 2. Update the notes

Add a section for the release under **SkyFox** in `CHANGELOG.md`, and update the guides in `docs/skyfox/` if features changed.

## 3. Build and test

Build each desktop package on the matching system:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Build.ps1
```

```bash
./Build.sh
```

Copy `SkyFox-windows-*.exe`, `SkyFox-linux-*.tar.xz` and `SkyFox-macos-*.dmg` (or `.tar`) into `Dist` with `Installer.exe`. Build each CPU architecture Firefox supports on that system: Windows x64 and ARM64, Linux x86_64 and ARM64, macOS Intel and Apple Silicon.

Check that:

- SkyFox starts and opens new tabs and windows
- websites, video playback and search work
- the menus, Settings pages and `about:changelog` open
- the blocker still removes ads
- a PDF opens in the sandboxed viewer without running scripts or opening in another app

## 4. Commit and push

Review what will be committed. Build output, installers, profiles and secrets are excluded by `.gitignore`.

```powershell
git add -A
git commit -m "Release SkyFox 1.2"
git push origin main
```

## 5. Publish

Tag the commit with the same version and attach every desktop package:

```powershell
gh release create v1.2 Dist\Installer.exe Dist\SkyFox-windows-x86_64.exe Dist\SkyFox-linux-x86_64.tar.xz Dist\SkyFox-linux-aarch64.tar.xz Dist\SkyFox-macos-x86_64.dmg Dist\SkyFox-macos-arm64.dmg --repo SparksSkywere/skyfox --target main --title "SkyFox 1.2" --notes-file notes.md
```

To upload packages that are already in `Dist` to an existing release:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Build.ps1 -SkipBuild -All -Push
```

Always pass `--repo SparksSkywere/skyfox`. The repository is a GitHub fork of Firefox, and without that flag `gh` can target Mozilla's repository.

## Update checks

Settings → About SkyFox and Help → About SkyFox compare `skyfox.update.version` with the latest GitHub release tag when the page opens. From 1.2 the check uses `SparksSkywere/skyfox`. A leading `v` on the tag is ignored. The check only reports that a newer release exists. Users install it themselves.

SkyFox 1.1 leaves `skyfox.update.githubRepo` empty, so that build does not check GitHub until the pref is set to `SparksSkywere/skyfox`.
