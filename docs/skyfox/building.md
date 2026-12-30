# Building SkyFox

## Requirements

- 64-bit Windows 10 or 11
- Git
- About 60 GB of free disk space for the source, the build output and the toolchains
- 16 GB of RAM or more is recommended
- An internet connection for the first build

Keep the source in a short path without spaces, such as `D:\skyfox`.

## Build

```powershell
git clone https://github.com/SparksSkywere/skyfox.git
cd skyfox
powershell -NoProfile -ExecutionPolicy Bypass -File .\Build.ps1
```

On the first run, `Build.ps1` installs anything that is missing:

- MozillaBuild
- Visual Studio 2022 Build Tools with C++ and ATL
- Rust
- the Firefox build toolchains in `%USERPROFILE%\.mozbuild`

It then compiles SkyFox into `obj-skyfox` and writes the installer to `Dist\Installer.exe`. A first build can take an hour or more. Later builds only recompile what changed.

## Options

| Option | Effect |
| --- | --- |
| `-Configuration Debug` | Builds a debug version. The default is `Release`. |
| `-Jobs 8` | Limits the number of parallel build jobs. The default is the number of CPU threads. |
| `-Clean` | Deletes `obj-skyfox` and starts over. |
| `-Bootstrap` | Runs the toolchain setup again. |
| `-Icons` | Regenerates the branding icons from `Assets\SkyFox.png`. |
| `-SkipBuild` | Copies the most recent installer from `obj-skyfox` to `Dist` without compiling. |
| `-VerboseBuild` | Prints every compiler command. |

## Build configuration

`build/mozconfig.skyfox` sets the SkyFox name and branding and leaves out the crash reporter, Mozilla updater, tests, default browser agent, notification services and on-device AI runtime.

## Helper scripts

| Script | Purpose |
| --- | --- |
| `scripts/Build-SkyFoxChangelog.py` | Bundles `CHANGELOG.md` into `about:changelog`. `Build.ps1` runs it automatically. |
| `scripts/Build-SkyFoxBlockHosts.py` | Regenerates the ad and tracker host list from `scripts/adlists/`. |
| `scripts/New-SkyFoxIcons.ps1` | Generates the icons and installer images from `Assets\SkyFox.png`. |
| `scripts/Stamp-PeIcon.ps1` | Replaces the icon of a Windows executable. |

Run the Python scripts with the Python that comes with MozillaBuild:

```powershell
C:\mozilla-build\python3\python.exe scripts\Build-SkyFoxBlockHosts.py
```

## Troubleshooting

- **The build fails after pulling large changes.** Run `Build.ps1 -Clean`.
- **A toolchain is missing or out of date.** Run `Build.ps1 -Bootstrap`.
- **The computer runs out of memory while building.** Lower `-Jobs`.
- **Windows is updating the Windows SDK.** Wait for the update to finish before building.
