# Using SkyFox

## Install and upgrade

Download the package for your system from the [releases page](https://github.com/SparksSkywere/skyfox/releases).

### Windows

Run `Installer.exe`. SkyFox installs to `C:\Program Files\SkyFox` and stores your profile in `%APPDATA%\SkyFox\Profiles`.

The installer is not code-signed. If Windows SmartScreen appears, choose **More info** and then **Run anyway**, after checking that the file came from the official releases page.

To upgrade, close SkyFox and run the installer for that release. To remove SkyFox, uninstall it from **Settings → Apps**.

### macOS

Open the `.dmg` and copy SkyFox to Applications. The first launch may need Control-click, then Open, because the build is not notarized.

### Linux

Extract the `.tar.xz` archive and run `skyfox` from the extracted folder.

```bash
tar -xJf SkyFox-linux-x86_64.tar.xz
cd skyfox
./skyfox
```

SkyFox does not install updates by itself. **Settings → About SkyFox** and **Help → About SkyFox** check GitHub when the page opens and say when a newer release is available. Bookmarks, history, passwords and settings stay in your profile.

## Classic layout

SkyFox starts with a layout inspired by late-2000s Firefox:

- a separate title bar
- a Home button and a separate search box beside the address bar
- the bookmarks toolbar always visible
- tabs below the toolbars
- a status bar along the bottom of the window

Press **Alt** to show the File, Edit and View menu bar.

To use the modern layout, open **Settings → Appearance** and clear **Classic layout**.

## Appearance and New Tab

**Settings → Appearance** also has:

- **Installed themes**, to switch between the themes you have installed.
- **New Tab background**, with None, the Sparks wallpaper, a background that matches your theme, or an image of your own.

The homepage and new tabs open the SkyFox page. Pin a shortcut there with a name and an `https` address, and remove it with the × button. The background choice still applies. A custom wallpaper is copied into your profile.

**File → Import From Another Browser** can import from Firefox, LibreWolf, Opera GX, Chrome, Edge, Brave, Vivaldi, Opera, Arc, Chromium and Safari when that browser's profile is on this computer. Firefox and LibreWolf can bring bookmarks, history, cookies, saved passwords and form history. A profile protected by a primary password cannot give up its saved passwords until that password is removed in the other browser. **Settings → Account and sync → Import browser data** opens the same importer.

**Settings → Languages** can install a browser language pack.

## Ad blocking and privacy extras

Open **Settings → Privacy and security** and find **SkyFox ads and extras**.

**Strict privacy** and **Standard privacy** switch the tracking protection level and turn the main SkyFox protections back on.

### SkyFox extras

| Setting | What it does |
| --- | --- |
| Withhold cookies from trackers seen on several sites | Removes cookies and referrers from requests to third parties that set cookies across several sites. This list is kept only for the current session. |
| Replace social buttons with a click-to-load prompt | Embedded social widgets load only after you click them. |
| Warn on dangerous or deceptive sites | Blocks sites whose names match known scam patterns. |

SkyFox also remembers the volume you set on a site, including YouTube and X, and uses that level again when the next video or audio starts. Changing the volume updates the remembered level.

### JavaScript protection

| Setting | What it does |
| --- | --- |
| Lock down compiled JavaScript code in websites | Keeps compiled website code from being writable while it can run. On by default. |
| Maximum JavaScript protection | Turns off the JavaScript compiler and WebAssembly. Websites run several times slower. Off by default. |

Both settings apply to sites opened after you change them.

### Additional protection

| Setting | What it does |
| --- | --- |
| Disable WebRTC | Stops websites from opening real-time audio, video and data connections. Browser video calls will not work while this is on. Off by default. |
| Hide battery status from websites | Websites cannot read the battery level. On by default. |
| Block game controllers on websites | Stops pages from seeing connected controllers. Off by default. |
| Sandbox PDF files in the viewer | PDF files stay in SkyFox. Scripts, XFA forms, GPU drawing, file merging, adding files from disk, signature hardware and opening in another PDF app stay off. On by default. |

While WebRTC stays available, SkyFox also keeps pages from seeing the computer's local network address through WebRTC.

### Advertisements

| Setting | What it does |
| --- | --- |
| Block advertisements | The main switch. The other advertisement settings, ad loaders and custom hosts only apply while it is on. |
| Standard ad-server list | Uses the bundled list of more than 56,000 ad and tracker hosts. |
| Block in-player video ads | Removes or skips video ads on YouTube and similar sites. |
| Skip YouTube sponsor segments and cards | Skips sponsor, self-promotion and interaction segments using SponsorBlock. |
| Show YouTube dislike counts | Shows counts from Return YouTube Dislike. |
| Disable AI Overview | Keeps Google, Bing, DuckDuckGo and Yahoo from loading AI overviews and AI Mode. On by default. Google searches open the plain web results. |

**Block social media ads**, **Block search, shopping and device ads**, and **Block ad networks and trackers** turn each group off together. The sites under a group can also be turned off one at a time. Social media covers Meta, X / Twitter, Reddit, TikTok, LinkedIn, Pinterest, Snapchat and Twitch.

**Custom hosts** blocks extra domains and their subdomains when a page loads content from them. Enter one domain per line, such as `ads.example.com`. Opening a blocked domain directly in the address bar still works.

**Show ads on these sites** lists sites where ads and promoted posts may load, one domain per line. Blocking stays on for other sites. Dangerous-site blocking still applies.

**Private connection** sends browsing through a proxy or VPN endpoint you host. Turn it on, choose SOCKS5 or HTTP, and enter the host and port. A local Tor proxy you run can be entered as a SOCKS5 address. SkyFox does not provide the exit. Turning the setting off returns the connection to the system proxy.

If a site stops working, try turning off the matching ad loader or **Block advertisements**.

## Tabs and memory

Open **Settings → Tabs and browsing** and find **SkyFox tabs**.

- **Close the window when the last tab is closed.**
- **Unload inactive tabs when memory is low.**
- **Free unused JavaScript and page memory from background tabs and closed pages.**

### Tab timeout

**Tab timeout**, on the same page, unloads background tabs you have not used for a set time.

- **Unload unused background tabs** turns the timeout on or off.
- **Unload after (minutes)** sets how long a tab can sit unused. The default is 20 minutes.
- **Never unload these sites** lists sites and URLs to leave alone, one per line. `example.com` covers that site and its subdomains. `https://example.org/inbox` covers only that part of the site.

The timeout applies to every website, including private windows. Pinned tabs and tabs that are playing sound, showing picture-in-picture or in a call stay loaded.

An unloaded tab reloads when you select it. Unsaved work on a page can be lost, so add sites where you keep drafts open to the exclusion list.

## Search

Typing `google`, `bing`, `duckduckgo`, `ddg` or `yahoo` on its own in the address bar opens that search engine's homepage.

Search suggestions come from your chosen search engine. You can turn them off in **Settings → Search**.

## Sync

Sign in with a Mozilla account from the account button or **Settings → Account and sync** to sync bookmarks, history, passwords and tabs. SkyFox keeps its privacy and security settings local, so a synced Firefox profile does not weaken them.

## Useful pages

| Page | Purpose |
| --- | --- |
| `about:changelog` | The SkyFox changelog. Also under **Help → Changelog**. |
| `about:processes` | Task Manager. Also **Shift+Esc**. |
| `about:support` | Troubleshooting information. |
| `about:config` | Advanced preferences. |
| `about:addons` | Extensions and themes. |

## Advanced preferences

These can be changed in `about:config`.

| Preference | Default | Meaning |
| --- | --- | --- |
| `skyfox.memory.unloadIdleMinutes` | `20` | Minutes before an idle background tab is unloaded. |
| `skyfox.memory.unloadExclude` | empty | Sites and URLs the tab timeout leaves loaded. |
| `skyfox.ui.classic` | `true` | Use the classic layout. |
| `skyfox.newtab.background.mode` | `none` | `none`, `builtin`, `theme` or `custom`. |
| `skyfox.block.custom` | empty | Extra hosts to block. |
| `skyfox.block.allowSites` | empty | Sites where ads may show. |
| `skyfox.home.shortcuts` | `[]` | Pinned homepage shortcuts. |
| `skyfox.proxy.enabled` | `false` | Send browsing through the proxy host you entered. |
| `skyfox.proxy.type` | `socks` | `socks` or `http`. |
| `skyfox.proxy.host` | empty | Proxy or VPN host you supply. |
| `skyfox.proxy.port` | `0` | Proxy or VPN port you supply. |
| `skyfox.update.githubRepo` | `SparksSkywere/skyfox` | `owner/name` of the GitHub repository that About SkyFox checks for a newer release. Empty turns the check off. |
