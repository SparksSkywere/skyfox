# Development

SkyFox is a fork of Firefox. Most of the repository is the Firefox source tree, with tests, Mozilla documentation, mobile code and unused libraries removed. This page covers the parts that belong to SkyFox.

## Where things are

| Path | Contents |
| --- | --- |
| `Build.ps1` | Builds SkyFox on Windows and produces the installer. |
| `Build.sh` | Builds SkyFox on Linux or macOS and produces the package. |
| `build/mozconfig.skyfox` | Windows build configuration. |
| `build/mozconfig.skyfox.linux` | Linux build configuration. |
| `build/mozconfig.skyfox.macos` | macOS build configuration. |
| `browser/branding/skyfox/` | Name, icons, installer artwork and default preferences. |
| `browser/branding/skyfox/pref/firefox-branding.js` | SkyFox default preferences. |
| `browser/app/distribution/policies.json` | Locked policies that keep telemetry, studies and recommendations off. |
| `browser/components/BrowserComponents.manifest` | Starts and stops the SkyFox modules. |
| `browser/modules/SkyFox*.sys.mjs` | SkyFox features. |
| `browser/components/preferences/config/advertisement.mjs` | SkyFox controls on the Privacy settings page. |
| `browser/components/preferences/config/advanced.mjs` | SkyFox controls on the Tabs and browsing settings page. |
| `browser/components/preferences/config/appearance.mjs` | Classic layout, theme and New Tab controls. |
| `browser/themes/shared/skyfox-classic.css` | Classic layout styles. |
| `toolkit/themes/shared/skyfox-tokens.css` | Shared design values. |
| `browser/base/content/skyfox-changelog.*` | The `about:changelog` page. |
| `Assets/` | Master artwork. |
| `scripts/` | Helper scripts and block list sources. |

## Modules

| Module | Role |
| --- | --- |
| `SkyFoxBlock.sys.mjs` | Blocks ad, tracker and dangerous hosts, withholds cookies from suspected trackers, and keeps PDF files sandboxed in the viewer. |
| `SkyFoxBlockHosts.sys.mjs` | Generated host list. Edit `scripts/adlists/` or `scripts/Build-SkyFoxBlockHosts.py` instead. |
| `SkyFoxDangerHosts.sys.mjs` | Patterns for scam and fake-update sites. |
| `SkyFoxBlockChild.sys.mjs` | Site-specific ad handling. |
| `SkyFoxBlockParent.sys.mjs` | Fetches sponsor segments and dislike counts. |
| `SkyFoxVolumeChild.sys.mjs`, `SkyFoxVolumeParent.sys.mjs` | Remember and restore the volume chosen on each site. |
| `SkyFoxPrivacyChild.sys.mjs` | Replaces social widgets with a click-to-load button and hides search AI overviews. |
| `SkyFoxMemory.sys.mjs` | Unloads idle tabs and schedules memory cleanup. |
| `SkyFoxMemoryChild.sys.mjs` | Releases unused memory inside a content process. |
| `SkyFoxUI.sys.mjs` | Applies the classic toolbar layout, fills the status bar, and applies a user-supplied proxy. |
| `SkyFoxNewTabParent.sys.mjs`, `SkyFoxNewTabChild.sys.mjs` | Supply and paint the New Tab wallpaper and pinned shortcuts. |
| `GeckoProfileMigrator.sys.mjs`, `GeckoProfileCrypto.sys.mjs` | Import bookmarks, history, cookies, passwords and form history from Firefox and LibreWolf profiles. |

A new module must be listed in `browser/modules/moz.build`.

## Conventions

- Put new defaults in `browser/branding/skyfox/pref/firefox-branding.js` and name SkyFox preferences `skyfox.*`.
- Mark changes to Firefox files with a short `SkyFox` comment so they are easy to find when merging.
- Keep privacy the priority. New features should not send data anywhere unless the user can see and turn off that behavior.
- Code that runs in a content process must treat page data as untrusted. Check every message in the parent process.

## Making a change

1. Edit the source.
2. Run `Build.ps1` on Windows, or `./Build.sh` on Linux or macOS.
3. Test with the package in `Dist`.

Use the packaged build for testing. The unpackaged copy in `obj-skyfox\dist\bin` links to source files that sandboxed content processes cannot read, so some pages and Developer Tools fail there.

## Updating the block list

Replace the files in `scripts/adlists/`, then run:

```powershell
C:\mozilla-build\python3\python.exe scripts\Build-SkyFoxBlockHosts.py
```

Commit the regenerated `browser/modules/SkyFoxBlockHosts.sys.mjs`.

## Bringing in newer Firefox changes

```powershell
git fetch https://github.com/mozilla-firefox/firefox.git main
git merge FETCH_HEAD
```

Resolve conflicts in favor of the SkyFox privacy and performance changes. Files that SkyFox removed will come back as conflicts or new files, so check that tests and unused components stay out. Then rebuild and test browsing, video playback, Settings and Sync sign-in.

## Repository

SkyFox is developed only in [SparksSkywere/skyfox](https://github.com/SparksSkywere/skyfox). Changes are not submitted to Mozilla.
