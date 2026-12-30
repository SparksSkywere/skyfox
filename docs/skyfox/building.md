# Building SkyFox

Desktop Firefox runs on Windows 10 or later (x64 and ARM64), macOS 10.15 or later (Intel and Apple Silicon), and Linux x86_64 and ARM64. SkyFox follows the same desktop platforms. Build on the system you want to package.

## Windows

- Windows 10 or 11, x64 or ARM64
- Git
- About 60 GB of free disk space
- 16 GB of RAM or more is recommended
- An internet connection for the first build

Keep the source in a short path without spaces, such as `D:\skyfox`.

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

It then compiles SkyFox into `obj-skyfox` and writes the installer to `Dist\Installer.exe` and `Dist\SkyFox-windows-<arch>.exe`. A first build can take an hour or more. Later builds only recompile what changed.

## Linux and macOS

Install the Firefox build tools for that system, then:

```bash
git clone https://github.com/SparksSkywere/skyfox.git
cd skyfox
./Build.sh --bootstrap
```

`Build.sh` writes `Dist/SkyFox-linux-<arch>.tar.xz` on Linux and `Dist/SkyFox-macos-<arch>.dmg` on macOS.

A Windows machine cannot compile the macOS or Linux packages. Build those packages on each system, then copy the files into `Dist` if you want `Build.ps1 -All -Push` to upload every desktop package together.

## Options

### Build.ps1

| Option | Effect |
| --- | --- |
| `-Configuration Debug` | Builds a debug version. The default is `Release`. |
| `-Jobs 8` | Limits the number of parallel build jobs. The default is the number of CPU threads. |
| `-Clean` | Deletes `obj-skyfox` and starts over. |
| `-Bootstrap` | Runs the toolchain setup again. |
| `-Icons` | Regenerates the branding icons from `Assets\SkyFox.png` and replaces leftover Firefox artwork. |
| `-SkipBuild` | Copies the most recent installer from `obj-skyfox` to `Dist` without compiling. |
| `-VerboseBuild` | Prints every compiler command. |
| `-All` | Looks for Linux and macOS packages in `Dist` as well as the Windows installer. |
| `-Push` | Uploads every Windows, Linux and macOS package in `Dist` to the matching GitHub release. |

### Build.sh

| Option | Effect |
| --- | --- |
| `--debug` | Builds a debug version. |
| `--jobs 8` | Limits the number of parallel build jobs. |
| `--clean` | Deletes `obj-skyfox` and starts over. |
| `--bootstrap` | Runs the toolchain setup again. |
| `--icons` | Regenerates branding icons. Requires PowerShell. |
| `--skip-build` | Copies an existing package from `obj-skyfox` to `Dist`. |
| `--push` | Uploads every Windows, Linux and macOS package in `Dist` to the matching GitHub release. |

## Build configuration

`build/mozconfig.skyfox.common` sets the SkyFox name and branding and leaves out the crash reporter, Mozilla updater, tests and on-device AI runtime. Windows, Linux and macOS each have their own mozconfig that includes that file. The Windows mozconfig also leaves out the default browser agent and notification services.

## Helper scripts

| Script | Purpose |
| --- | --- |
| `scripts/Build-SkyFoxChangelog.py` | Bundles `CHANGELOG.md` into `about:changelog`. The build scripts run it automatically. |
| `scripts/Build-SkyFoxBlockHosts.py` | Regenerates the ad and tracker host list from `scripts/adlists/`. |
| `scripts/New-SkyFoxIcons.ps1` | Generates the icons and installer images from `Assets\SkyFox.png`. |
| `scripts/Replace-SkyFoxGraphics.ps1` | Replaces leftover Firefox logos and mascot artwork with the SkyFox fox. |
| `scripts/Stamp-PeIcon.ps1` | Replaces the icon of a Windows executable. |

Run the Python scripts with the Python that comes with MozillaBuild on Windows, or with the system Python on Linux and macOS.

## Troubleshooting

- **The build fails after pulling large changes.** Run `Build.ps1 -Clean` or `./Build.sh --clean`.
- **A toolchain is missing or out of date.** Run `Build.ps1 -Bootstrap` or `./Build.sh --bootstrap`.
- **The computer runs out of memory while building.** Lower `-Jobs` or `--jobs`.
- **Windows is updating the Windows SDK.** Wait for the update to finish before building.
- **Linux or macOS packages are missing from Dist.** Build them on those systems with `./Build.sh`.
