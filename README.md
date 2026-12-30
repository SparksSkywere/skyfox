<p align="center">
  <img src="Assets/SkyFox.png" alt="SkyFox" width="128">
</p>

<h1 align="center">SkyFox</h1>

<p align="center">A private, lightweight Windows web browser from Skywere Industries.</p>

SkyFox is an independent fork of Firefox Nightly 164.0a1. It keeps the Gecko engine and Firefox extension support, and changes the browser around them: telemetry and sponsored content are off, ad and tracker blocking is built in, memory use is kept down, and the interface has a classic late-2000s layout.

**[Download SkyFox](https://github.com/SparksSkywere/skyfox/releases)** · [Documentation](docs/skyfox/README.md) · [Changelog](CHANGELOG.md)

## Features

- **Privacy first.** Telemetry, studies, crash reporting and sponsored content are disabled. Strict tracking protection, HTTPS-Only Mode and Global Privacy Control are on by default.
- **Built-in blocking.** Over 56,000 ad and tracker hosts are blocked without an extension, with extra handling for YouTube, Twitch, Reddit, Facebook and X.
- **Lower memory use.** Idle background tabs are unloaded, and unused JavaScript and page memory is released.
- **Hardened defaults.** Each site runs in its own process, compiled website JavaScript is write-protected, and remote debugging is off.
- **Classic layout.** A title bar, Home button, separate search box, tabs below the toolbars and a status bar. The modern layout is one checkbox away.
- **No built-in AI.** Chatbots, on-device AI models and translation features are turned off.

## Install

1. Download the installer from the [releases page](https://github.com/SparksSkywere/skyfox/releases).
2. Run it. SkyFox installs to `C:\Program Files\SkyFox`.

SkyFox is built for 64-bit Windows. The installer is not code-signed, so Windows SmartScreen may ask you to confirm before it runs.

SkyFox does not update itself. To upgrade, download and run the installer for the new release. Your profile is kept.

## Build from source

```powershell
git clone https://github.com/SparksSkywere/skyfox.git
cd skyfox
powershell -NoProfile -ExecutionPolicy Bypass -File .\Build.ps1
```

The installer is written to `Dist\Installer.exe`. See [Building SkyFox](docs/skyfox/building.md) for requirements and options.

## Documentation

| Guide | Contents |
| --- | --- |
| [Using SkyFox](docs/skyfox/usage.md) | Layout, settings, ad blocking and memory controls |
| [Privacy and security](docs/skyfox/privacy.md) | What is blocked and what still connects to the internet |
| [Building SkyFox](docs/skyfox/building.md) | Requirements, build options and helper scripts |
| [Development](docs/skyfox/development.md) | Where the SkyFox code lives and how to maintain it |
| [Releasing](docs/skyfox/releasing.md) | How a SkyFox release is prepared and published |
| [Changelog](CHANGELOG.md) | Changes in each release |

## License

SkyFox is based on Mozilla Firefox and is distributed under the Mozilla Public License 2.0 and the other licenses listed in [LICENSE](LICENSE) and `about:license`.

Firefox and Gecko are trademarks of the Mozilla Foundation. SkyFox is not affiliated with, endorsed by, or a product of Mozilla.
