# Releasing

SkyFox releases are published on the [releases page](https://github.com/SparksSkywere/skyfox/releases) of [SparksSkywere/skyfox](https://github.com/SparksSkywere/skyfox).

## 1. Set the version

Update `skyfox.update.version` in `browser/branding/skyfox/pref/firefox-branding.js`:

```js
pref("skyfox.update.version", "1.1");
```

The version shown in About SkyFox is the Firefox engine version. `skyfox.update.version` is the SkyFox release number.

## 2. Update the notes

Add a section for the release under **SkyFox** in `CHANGELOG.md`, and update the guides in `docs/skyfox/` if features changed.

## 3. Build and test

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\Build.ps1
```

Install `Dist\Installer.exe` and check that:

- SkyFox starts and opens new tabs and windows
- websites, video playback and search work
- the menus, Settings pages and `about:changelog` open
- the blocker still removes ads

## 4. Commit and push

Review what will be committed. Build output, installers, profiles and secrets are excluded by `.gitignore`.

```powershell
git add -A
git commit -m "Release SkyFox 1.1"
git push origin main
```

## 5. Publish

Tag the commit with the same version and attach the installer:

```powershell
gh release create v1.1 Dist\Installer.exe --repo SparksSkywere/skyfox --target main --title "SkyFox 1.1" --notes-file notes.md
```

Always pass `--repo SparksSkywere/skyfox`. The repository is a GitHub fork of Firefox, and without that flag `gh` can target Mozilla's repository.

## Update checks

About SkyFox can compare `skyfox.update.version` with the latest GitHub release tag. The check is off by default. To turn it on for a build, set:

```js
pref("skyfox.update.githubRepo", "SparksSkywere/skyfox");
```

A leading `v` on the tag is ignored. The check only reports that a newer release exists. Users install it themselves.
