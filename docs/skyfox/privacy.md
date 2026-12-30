# Privacy and security

## Turned off

- Telemetry, usage pings, the Health Report and crash reporting
- Studies, experiments and remote rollouts
- Sponsored shortcuts, sponsored stories and sponsored search suggestions
- Extension and feature recommendations
- Mozilla's updater and the default browser agent
- Captive portal checks, connectivity checks and region lookups
- Link prefetching, DNS prefetching and speculative connections
- Built-in AI features, on-device AI models and translations

Mozilla telemetry and crash report servers are also blocked outright.

## Turned on

| Protection | Default |
| --- | --- |
| Enhanced Tracking Protection | Strict |
| HTTPS-Only Mode | On |
| Global Privacy Control | On |
| Fingerprinting protection | On |
| Tracking parameters removed from links | On |
| Safe Browsing for phishing, malware and downloads | On |
| Site isolation | Each site in its own process |
| Compiled website JavaScript write protection | On |
| Remote debugging and browser chrome debugging | Off |
| Web Serial, Web MIDI and speech recognition | Off |
| PDF sandbox: scripts, XFA forms, GPU drawing, merging, adding files from disk, signature hardware and opening in another PDF app | On |

Trackers cannot reach devices on your local network, and content from another site cannot open an HTTP login prompt.

Resist Fingerprinting is off because it changes the screen size, time zone and language that websites see.

History, cookies, passwords and your session are kept when SkyFox closes. You can choose to clear them in **Settings → Privacy and security**.

## Built-in blocking

The ad and tracker list ships inside SkyFox. It is never downloaded or updated in the background.

- Requests to listed hosts are blocked when a page loads content from them.
- A site listed under **Show ads on these sites** can load ads. Other sites stay blocked.
- YouTube, Twitch, Reddit, Facebook and X have extra handling for ads and promoted posts.
- Social widgets from other sites wait for a click before they load.
- Third parties that set cookies across several sites lose their cookies and referrers for the rest of the session.

## Services SkyFox still contacts

| Service | When | What is sent |
| --- | --- | --- |
| Websites and DNS | When you browse | The requests needed to load the page |
| Your search engine | When you search or type in the address bar | Your search text, for suggestions and results |
| Google Safe Browsing | In the background | Requests for updated lists of dangerous sites. Downloads are checked locally. |
| Mozilla Remote Settings | In the background | Requests for security blocklists, certificate data and search engine settings. Experiment, messaging, telemetry and AI data is skipped. |
| SponsorBlock | When you watch YouTube | A short hash prefix of the video ID |
| Return YouTube Dislike | When you watch YouTube | The video ID |
| Widevine | When a site needs DRM | Requests to download or update the playback plugin |
| Add-ons | When you install or update an extension | Requests to the extension's update server |
| Language packs | When you install a browser language | Requests to Mozilla's add-on service |
| Your proxy or VPN endpoint | Only if you turn on Private connection | The browsing traffic you send through that address |
| Mozilla account and Sync | Only if you sign in | Your account and synced data |
| GitHub | When you open About SkyFox in Settings or Help | A request for the latest release |

SponsorBlock and Return YouTube Dislike are not contacted in private windows. Both can be turned off in **Settings → Privacy and security**.

## Sync

Signing in to a Mozilla account is optional. Privacy and security preferences are excluded from Sync, so settings from another Firefox installation cannot turn these protections off.

## Reporting a problem

See the [security policy](../../SECURITY.md).
