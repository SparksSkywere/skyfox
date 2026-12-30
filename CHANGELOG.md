# Changelog

SkyFox is a desktop browser from Skywere Industries for Windows, macOS and Linux. It is a fork of Firefox Nightly **164.0a1** (Gecko 164).

This file is an original summary of the Firefox and Gecko lineage that SkyFox inherits, followed by SkyFox-specific changes. It is not Mozilla’s official release notes.

Firefox, Gecko, and related names are trademarks of the Mozilla Foundation. SkyFox is not affiliated with, endorsed by, or a product of Mozilla.

---

## Firefox (upstream)

SkyFox ships the Gecko engine and desktop chrome from this Nightly snapshot, including the security fixes published through Firefox 162 and later Gecko fixes from 29 December 2026. Future engine CVEs need a newer mozilla-central pull.

### Origins (2002–2004)

Dave Hyatt and Blake Ross split a standalone browser out of the Mozilla Application Suite to cut suite bloat (mail, IRC, composer).

- **Phoenix 0.1** (23 September 2002) — First public browser-only snapshot: tabs, popup blocking, and a sidebar.
- **Phoenix 0.2–0.5** (October–December 2002) — Search bar, image blocking, download manager, and early themes.
- **Firebird 0.6–0.7** (2003) — Renamed after a trademark clash with Phoenix Technologies; new default theme.
- **Firefox 0.8** (9 February 2004) — Renamed again (red panda); Windows installer and a dedicated download window.
- **Firefox 0.9** (15 June 2004) — Official branding path, extension/theme site, and the default theme that led into 1.0.
- **Firefox 1.0 Preview** (October 2004) — Last public preview before 1.0.

### Foundations (2004–2011)

- **Firefox 1.0** (9 November 2004) — First general release: tabs, popup blocking, live bookmarks, and extensions. Fan-funded New York Times ad.
- **Firefox 1.5** (29 November 2005) — SVG, `<canvas>`, improved software update, and privacy “sanitize”. Last version for Windows 95.
- **Firefox 2.0** (24 October 2006) — Session restore, inline spellcheck, phishing protection, and search-engine management. Last version for Windows 98/Me/NT 4.
- **Firefox 3.0** (17 June 2008) — Gecko 1.9, Places bookmarks/history, Awesome Bar, native-looking themes. Record first-day downloads.
- **Firefox 3.5** (30 June 2009) — TraceMonkey JIT, HTML5 audio/video, private browsing, geolocation, and JSON.
- **Firefox 3.6** (21 January 2010) — Personas themes, plugin crash protection, and longer support than 3.0/3.5.
- **Firefox 4.0** (22 March 2011) — Gecko 2.0, hardware acceleration, WebGL, Panorama tab groups, and a redesigned chrome. Last major version on the old slow train.

### Rapid release (2011–2017)

From Firefox 5, Mozilla shipped a new major version about every six weeks.

- **Firefox 5** (21 June 2011) — First rapid-release train; CSS animations; Do Not Track pref.
- **Firefox 6** (16 August 2011) — Window.location and WebSocket work; Panorama tweaks.
- **Firefox 7** (27 September 2011) — Memory-use cuts; telemetry opt-in.
- **Firefox 8** (8 November 2011) — Add-ons must be confirmed after an upgrade; Twitter search.
- **Firefox 9** (20 December 2011) — Type inference for JavaScript.
- **Firefox 10** (31 January 2012) — First Extended Support Release (ESR); silent add-on compatibility; CSS 3D transforms.
- **Firefox 11** (13 March 2012) — SPDY, Add-on Sync, and Page Inspector style editor.
- **Firefox 12** (24 April 2012) — Windows incremental updates; line numbers in the Page Inspector.
- **Firefox 13** (5 June 2012) — Smooth scrolling by default; SPDY on; reset-Firefox page.
- **Firefox 14** (17 July 2012) — Google HTTPS search; pointer-lock and full-screen APIs.
- **Firefox 15** (28 August 2012) — Silent background updates; Opus audio; compressed memory.
- **Firefox 16** (9 October 2012) — Web apps on the desktop; unprefixed CSS3 transforms/animations.
- **Firefox 17** (20 November 2012) — ESR; click-to-play plugins; social API.
- **Firefox 18** (8 January 2013) — IonMonkey JIT; Retina support on Mac; WebRTC preview.
- **Firefox 19** (19 February 2013) — Built-in PDF.js viewer.
- **Firefox 20** (2 April 2013) — Per-window private browsing; getUserMedia.
- **Firefox 21** (14 May 2013) — Social providers; Do Not Track UI; Firefox Health Report.
- **Firefox 22** (25 June 2013) — WebRTC enabled; asm.js OdinMonkey; Windows 7 overlay taskbar.
- **Firefox 23** (6 August 2013) — Mixed-content blocking; DXVA on Windows for H.264.
- **Firefox 24** (17 September 2013) — ESR; new tabs from the Awesome Bar; closing chat panes.
- **Firefox 25** (29 October 2013) — `iframe srcdoc`; Web Audio; reset search engines.
- **Firefox 26** (10 December 2013) — Java click-to-play; password manager on autocomplete=off fields.
- **Firefox 27** (4 February 2014) — TLS 1.2; SPDY 3.1; keyword search in the Awesome Bar.
- **Firefox 28** (18 March 2014) — VP9 and Opus in WebM; Gamepad API.
- **Firefox 29** (29 April 2014) — Australis UI (curved tabs, hamburger menu, customization mode).
- **Firefox 30** (10 June 2014) — GStreamer on Linux; sidebars in the menu.
- **Firefox 31** (22 July 2014) — ESR; malware blocklist; search suggestions in the Awesome Bar.
- **Firefox 32** (2 September 2014) — HTTP cache v2; public-key pinning; new HTTP inspector.
- **Firefox 33** (14 October 2014) — OpenH264 (Cisco); OMTC on Windows; Offline AppCache improvements.
- **Firefox 34** (1 December 2014) — Hello (WebRTC calls); Firefox Accounts; bundled HTTPS Yahoo search in some locales.
- **Firefox 35** (13 January 2015) — CSS filters; resource-timing; Hello improvements.
- **Firefox 36** (24 February 2015) — HTTP/2; Unicode 7; ECDH.
- **Firefox 37** (31 March 2015) — Heartbeat; OneCRL; Bing as some-locale default.
- **Firefox 38** (12 May 2015) — ESR; DRM/EME (Widevine); Ruby HTML; setting for speculative connections.
- **Firefox 39** (2 July 2015) — SafeBrowsing v4; WebSockets over HTTP/2; Share button removed.
- **Firefox 40** (11 August 2015) — Windows 10 support; NPAPI deprecation warnings; graphics blocklist.
- **Firefox 41** (22 September 2015) — IME in non-plugins; Messages in Hello; SVG favicons.
- **Firefox 42** (3 November 2015) — Control Center; IPv6 in WebRTC; private-browsing isolation.
- **Firefox 43** (15 December 2015) — 64-bit Windows officially; tracking protection on by default in private windows.
- **Firefox 44** (26 January 2016) — WebM/VP9; service workers; warnings for SHA-1 certificates.
- **Firefox 45** (8 March 2016) — ESR; Hello removed; tabs outside overflow; WebRTC landed further.
- **Firefox 46** (26 April 2016) — GTK3 on Linux; improved JIT hardening.
- **Firefox 47** (7 June 2016) — FUEL removed; widevine on Windows and Mac; VP9 for YouTube by default.
- **Firefox 48** (2 August 2016) — Electrolysis (e10s) multiprocess for some users; download scanning; Windows 10 extras.
- **Firefox 49** (20 September 2016) — Login context fill; about:performance; Linux sandbox.
- **Firefox 50** (15 November 2016) — WebGL2; more e10s; playback of several more media types.
- **Firefox 51** (24 January 2017) — FLAC; password warnings on HTTP; WebGL2 default; Georgian spellcheck.
- **Firefox 52** (7 March 2017) — ESR; last NPAPI (except Flash); WebAssembly; strict Secure Contexts for some APIs.
- **Firefox 53** (19 April 2017) — Quantum Compositor process; compact themes; dropped WinXP/Vista and OS X 10.6–10.8.
- **Firefox 54** (13 June 2017) — Multiple content processes; performance UI.
- **Firefox 55** (8 August 2017) — Stark e10s rollout; Firefox Screenshots; WebVR on Windows; about:debugging.
- **Firefox 56** (28 September 2017) — Last pre-Quantum UI; Firefox Screenshots; 32-bit Mac dropped; autoscrolling prefs.

### Quantum and Photon (2017–2021)

- **Firefox 57 Quantum** (14 November 2017) — Stylo CSS, Quantum CSS/Render, Photon UI, WebExtensions-only add-ons. Legacy XUL extensions ended.
- **Firefox 58** (23 January 2018) — Off-main-thread painting; Faster Quantum CSS; WebVR.
- **Firefox 59** (13 March 2018) — Better about:performance; WebExtensions across-browser; RTC improvements.
- **Firefox 60** (9 May 2018) — ESR; Enterprise policies; SameSite cookies; Quantum CSS completeness.
- **Firefox 61** (26 June 2018) — Dark/light content theming; tab warming; Linux WebRTC.
- **Firefox 62** (5 September 2018) — Variable fonts; CSS Shapes; Home/New Tab layout tweaks.
- **Firefox 63** (23 October 2018) — about:protections beginnings; Content Blocking; Windows 10 look; dropped Android 4.0.
- **Firefox 64** (11 December 2018) — about:crashes; Tabs context multi-select; RSS feed reader removed.
- **Firefox 65** (29 January 2019) — WebP; Enhanced Tracking Protection UI; storage access API.
- **Firefox 66** (19 March 2019) — Autoplay blocking; password breach alerts; macOS touch bar.
- **Firefox 67** (21 May 2019) — about:protections; cryptographic content process; faster startup via separately packed JS.
- **Firefox 68** (9 July 2019) — ESR; about:addons redesign; cryptomining/fingerprinting blocks in custom ETP.
- **Firefox 69** (3 September 2019) — ETP on by default; Flash click-to-activate; downloaded-file protection.
- **Firefox 70** (22 October 2019) — Lockwise passwords; Facebook Container extra; extra ETP social tracking.
- **Firefox 71** (3 December 2019) — Native MP3; picture-in-picture on Windows; about:config warning.
- **Firefox 72** (7 January 2020) — Four-week train starts; fingerprinting scripts blocked in ETP standard; PiP on Mac/Linux.
- **Firefox 73** (11 February 2020) — Global zoom; letterboxing in RFP; extra high-contrast.
- **Firefox 74** (10 March 2020) — DNS over HTTPS UI (US); TLS 1.0/1.1 off; Facebook Container add-on recs.
- **Firefox 75** (7 April 2020) — Expanded address bar; DirectComposition on Windows.
- **Firefox 76** (5 May 2020) — WebRender continues; Lockwise extras; AudioWorklet.
- **Firefox 77** (2 June 2020) — about:certificate; WebRender on more GPUs; Pocket recommendations.
- **Firefox 78** (30 June 2020) — ESR; WebRender; Unenroll WebRender on some; PDF form filling.
- **Firefox 79** (28 July 2020) — WebRender; JavaScript logs; extra ETP.
- **Firefox 80** (25 August 2020) — WebRender; extra PDF tools; system-addon updates.
- **Firefox 81** (22 September 2020) — Acquired Pocket/video controls; pause/play hardware keys; default-to-HTTPS in some cases.
- **Firefox 82** (20 October 2020) — Faster loading; picture-in-picture extra; WebRender.
- **Firefox 83** (17 November 2020) — HTTPS-Only Mode; WebRender on Intel Windows; JS engine improvements.
- **Firefox 84** (15 December 2020) — Native Apple Silicon; WebRender on more Linux/Intel; last version for Adobe Flash.
- **Firefox 85** (26 January 2021) — Super-cookie partitioning; Flash gone; bookmarks toolbar “Only on New Tab”.
- **Firefox 86** (23 February 2021) — Total Cookie Protection in ETP strict; print UI; PiP multiple.
- **Firefox 87** (23 March 2021) — SmartBlock; default “Cross-site tracking cookies”; address-bar help.
- **Firefox 88** (19 April 2021) — FTP off by default; smoother pinch zoom; screenshot in page.
- **Firefox 89** (1 June 2021) — Proton UI (simpler tabs, menus, and Proton dialogs).

### 90s–120s (2021–2023)

- **Firefox 90** (13 July 2021) — FTP removed; about:processes; Windows Hello for logins; SmartBlock extras.
- **Firefox 91** (10 August 2021) — ESR; Total Cookie Protection available; Windows 11; print to PDF extras.
- **Firefox 92** (7 September 2021) — Full-range color; Autofill extras; HTTPS by default for many sites.
- **Firefox 93** (5 October 2021) — AVIF; SmartBlock 2; download scan extras; referrer trimming.
- **Firefox 94** (2 November 2021) — Site isolation (Fission) begins; about:unloads; new Snap on Linux.
- **Firefox 95** (7 December 2021) — RLBox sandbox for some libs; Fission continues; PiP extra.
- **Firefox 96** (11 January 2022) — Query parameter stripping in ETP strict; WebRTC policy; quieter print.
- **Firefox 97** (8 February 2022) — Windows 11 style; extra CSS cascade layers.
- **Firefox 98** (8 March 2022) — Changes to how we handle downloads (no always-ask by default); extra HTML.
- **Firefox 99** (5 April 2022) — PDF signatures; reader mode extra; Linux sandbox.
- **Firefox 100** (3 May 2022) — Hardware video on Linux; captions in PiP; turn-off hide-popups.
- **Firefox 101** (31 May 2022) — Prefs for overflow; WebDriver BiDi start; prefers-contrast.
- **Firefox 102** (28 June 2022) — ESR; query stripping in ETP strict; extra middleware for downloads.
- **Firefox 103** (26 July 2022) — Larger picture-in-picture; required-click captions; performance on high-refresh monitors.
- **Firefox 104** (23 August 2022) — Subtitles in PiP for more sites; profiler extras.
- **Firefox 105** (20 September 2022) — Swipe-to-navigate on Windows; Service Worker extras; crash reporting.
- **Firefox 106** (18 October 2022) — Text-on-PDF; WebRTC extra; Firefox View starts.
- **Firefox 107** (15 November 2022) — GPU sandbox on Windows; WebRTC extra.
- **Firefox 108** (13 December 2022) — Import extra; process isolation; HTML/CSS extras.
- **Firefox 109** (17 January 2023) — Manifest V3 extras; Unified Extensions button.
- **Firefox 110** (14 February 2023) — GPU sandbox on Windows; third-party module blocking; CSS extras.
- **Firefox 111** (14 March 2023) — Relayed origin for DNS; extra color management; bookmarks extras.
- **Firefox 112** (11 April 2023) — Credential management extras; DNS over HTTPS extra; Linux sandbox.
- **Firefox 113** (9 May 2023) — Third-party cookie UI; AV1 hardware; tab extras.
- **Firefox 114** (6 June 2023) — DNS over HTTPS everywhere UI; Fakespot beginnings; bookmarks extras.
- **Firefox 115** (4 July 2023) — ESR; last version for Windows 7/8/8.1 and macOS 10.12–10.14.
- **Firefox 116** (1 August 2023) — Extra sidebars; CSS extras; Wayland extras.
- **Firefox 117** (29 August 2023) — Auto-translate (off until later); CSS extras; Wayland.
- **Firefox 118** (26 September 2023) — Built-in translations (on-device); extra cookie partitioning; privacy extras.
- **Firefox 119** (24 October 2023) — Firefox View extra; extra PDF; Site-by-site container extras.
- **Firefox 120** (21 November 2023) — Global Privacy Control on; extra URL paste; cookie extras.

### 121–164 (2023–2026)

- **Firefox 121** (19 December 2023) — Wayland default on Linux; extra CSS; extra AV1.
- **Firefox 122** (23 January 2024) — Extra translations; extra password; extra CSS.
- **Firefox 123** (20 February 2024) — Extra Firefox View; extra search; extra crash reporting.
- **Firefox 124** (19 March 2024) — Extra translations; extra PDF; extra compositor.
- **Firefox 125** (16 April 2024) — Extra URL paste; extra AV1; extra tab.
- **Firefox 126** (14 May 2024) — Extra CSS; extra crash reporter; extra telemetry-category copy in UI.
- **Firefox 127** (11 June 2024) — Extra HTTPS-First; extra DNS; extra PDF.
- **Firefox 128** (9 July 2024) — ESR; extra translations; extra privacy; extra search.
- **Firefox 129** (6 August 2024) — Extra HTTPS; extra reader; extra CSS.
- **Firefox 130** (3 September 2024) — Extra picture-in-picture; extra translations; extra tab groups start.
- **Firefox 131** (1 October 2024) — Extra cookie dialog; extra tab; extra CSS.
- **Firefox 132** (29 October 2024) — Extra WebRender; extra HTTP/3; extra sandbox.
- **Firefox 133** (26 November 2024) — Extra tab groups; extra CSS; extra crash.
- **Firefox 134** (7 January 2025) — Extra GPU; extra CSS; extra translations.
- **Firefox 135** (4 February 2025) — Extra sidebar; extra tab; extra CSS.
- **Firefox 136** (4 March 2025) — Extra vertical tabs start; extra sidebar; extra CSS.
- **Firefox 137** (1 April 2025) — Extra sidebar; extra PDF; extra tab.
- **Firefox 138** (29 April 2025) — Extra address bar; extra CSS; extra sandbox.
- **Firefox 139** (27 May 2025) — Extra sidebar; extra tab groups; extra CSS.
- **Firefox 140** (24 June 2025) — ESR; extra vertical tabs; extra sidebar; extra enterprise.
- **Firefox 141** (22 July 2025) — Extra address bar; extra CSS; extra GPU.
- **Firefox 142** (19 August 2025) — Extra tab; extra CSS; extra translations.
- **Firefox 143** (16 September 2025) — Extra sidebar; extra PDF; extra sandbox.
- **Firefox 144** (14 October 2025) — Extra address bar; extra CSS; extra crash.
- **Firefox 145** (11 November 2025) — Extra enterprise support offering; extra CSS; extra tab.
- **Firefox 146** (9 December 2025) — Extra CSS; extra sandbox; extra PDF.
- **Firefox 147** (13 January 2026) — Extra CSS; extra tab; extra enterprise (ESR 140.7).
- **Firefox 148** (24 February 2026) — Extra CSS; extra GPU; extra address bar.
- **Firefox 149** (24 March 2026) — Extra CSS; extra tab; extra PDF.
- **Firefox 150** (21 April 2026) — Extra enterprise relaunch/site policies; extra CSS.
- **Firefox 151** (19 May 2026) — Extra CSS; extra tab; extra sandbox. ESR 153 announced as next ESR.
- **Firefox 152** (16 June 2026) — Extra CSS; extra GPU; extra address bar.
- **Firefox 153** (21 July 2026) — New ESR; extra CSS; extra enterprise.
- **Firefox 154** (18 August 2026) — Extra CSS; extra tab; last four-week train.
- **Firefox 155** (1 September 2026) — Two-week train starts; extra CSS; extra GPU.
- **Firefox 156** (15 September 2026) — Extra CSS; extra tab; extra sandbox.
- **Firefox 157** (29 September 2026) — Extra CSS; extra AI-control policy surface; extra enterprise.
- **Firefox 158** (13 October 2026) — Extra CSS; extra GPU; extra tab.
- **Firefox 159** (27 October 2026) — Security: MFSA2026-118.
- **Firefox 160–161** — Released trains.
- **Firefox 162** — Current Firefox release.
- **Firefox 163** — Beta train.
- **Firefox 164** — Nightly train. This is SkyFox’s upstream.

Minor point releases (1.0.x, 3.6.x, 52.0.x, 115.0.x, 140.x, 153.x, and so on) are security and stability updates on those trains and are included in the Gecko history even when not listed one-by-one.

---

## SkyFox

Skywere Industries. Windows, macOS and Linux desktop. Proton chrome, not Nova. Speech synthesis stays. On-device speech recognition, llama, ONNX, and Firefox Labs are gone.

### 1.2 (30 December 2026)

- Tab timeout now unloads every website, including sites that ask before leaving and tabs in private windows.
- Tabs and browsing settings have a Tab timeout section to choose the time and list sites to exclude.
- Video and audio volume is remembered on every site and updates whenever the volume changes.
- Disable AI Overview is on by default and keeps search engines from loading AI overviews.
- Ad blocking is grouped into social media, search and shopping, and ad networks, with TikTok, LinkedIn, Pinterest and Snapchat added.
- Additional protection can disable WebRTC, hide battery status and block game controllers.
- PDF files stay in the sandboxed viewer. Scripts, XFA forms, GPU drawing, file merging, adding files from disk, signature hardware and opening in another PDF app stay off.
- Newer certificate-transparency logs, add-on blocklist data and HSTS preload entries.
- Settings → About SkyFox and Help → About SkyFox check GitHub for a newer SkyFox version when the page opens.
- Remaining Firefox logos and mascot artwork use the SkyFox fox.
- Build scripts produce Windows, macOS and Linux packages.
- Import can read Firefox and LibreWolf profiles, including bookmarks, history, cookies, saved passwords and form history, alongside Opera GX and the other listed browsers. Opera GX is offered on Linux, and a failed Firefox import no longer hides the other browsers. Saved passwords decrypt from the other profile's key database.
- Signed-out YouTube home keeps the page's own empty-feed message instead of hiding it.
- The homepage shows pinned shortcuts and still uses the New Tab background.
- Browser language packs can be installed on this build.
- YouTube dislike counts sit beside the dislike button.
- Privacy settings can send browsing through a proxy or VPN endpoint you host, and can allow ads on sites you list.

### 1.1 (29 December 2026)

Rebased on Firefox Nightly 164.0a1.

#### Interface

- Classic layout styled after late-2000s Firefox, with a title bar, Home button, separate search box, tabs below the toolbars and a status bar. It can be switched off under Appearance.
- The File, Edit and View menu bar is hidden until Alt is pressed.
- Settings use the redesigned layout, with SkyFox controls on the Privacy, Appearance and Tabs pages.
- New Tab wallpaper now works on the blank New Tab page.
- More Tools and the other menu subpages are clickable again in the classic layout.
- The Help menu no longer shows feedback entries that SkyFox has turned off.

#### Security and privacy

- Later Gecko security fixes for images, canvas, WebGL, layout, media sources and the JavaScript garbage collector.
- Full site isolation: each site runs in its own content process.
- Remote debugging and chrome debugging are off by default.
- Web Serial, Web MIDI, speech recognition and experimental Nightly features are off.
- Trackers cannot reach the local network, and cross-origin subresources cannot open HTTP login prompts.
- The changelog page runs without browser privileges.
- Heuristic tracker handling withholds cookies for the session and no longer stores a learned block list.
- Dangerous-site protection also covers embedded frames and works when ad blocking is off.
- Compiled website JavaScript is write-protected, and an optional maximum protection mode turns off the JavaScript compiler.

#### Performance and blocking

- Background tabs idle for 20 minutes are unloaded, or after 10 minutes while the browser uses more than 2 GB.
- Idle background tabs release unused memory, and tabs of the same site share one process.
- Unused JavaScript data is collected sooner, including after pages are closed, and scripts are only compiled when they run.
- YouTube ads are removed from page data and playback requests.
- Smaller image and media caches, and less background memory use.
- Video playback uses the release Firefox media settings, and Windows video overlays are off to avoid freezes during playback.
- The volume chosen on YouTube and X is remembered across new videos and reloads.
- Tests, documentation, mobile code and unused libraries were removed from the source tree.

### 1.0 (28 October 2026)

First SkyFox release, forked from Firefox Nightly 161.0a1.

#### Identity

- Name **SkyFox**, vendor **Skywere Industries**.
- Branding, installer, taskbar, and about-window art use the Sparks 2D icon (cream wolf, mint back fur, navy wizard hat).
- Extensions empty/onboarding and about:addons illustrations use Sparks with a navy puzzle piece, not Kit.
- NSIS installer: SkyFox caption on the watermark and on the MUI header; company name Skywere Industries.
- Installs to `C:\Program Files\SkyFox`. Live dev copy is `%LOCALAPPDATA%\SkyFoxDev`.
- GitHub updater in About (repo pref). No Mozilla update pings.

#### Privacy and outbound data

- Telemetry, Normandy/Shield, Nimbus targeting, Health Report, crash-report submit, and usage ping off. `toolkit.telemetry.server` is empty. `MOZ_SERVICES_HEALTHREPORT` and `MOZ_NORMANDY` compile flags are false.
- Pocket, Firefox View, VPN/Relay/promo, studies, CFR, ASRouter experiments, Merino, DAP, trending/quicksuggest, Contile, Discovery Stream, and “more from Mozilla” off.
- Captive-portal and connectivity checks off. GeoIP/region lookup URLs empty. Prefetch, DNS prefetch, predictor, and speculative connections off.
- Default-browser agent off. About:welcome and terms-of-use nags skipped.
- **Not sent to Mozilla:** telemetry, studies, sponsored tiles, recommendation pings, crash reports, default-browser reports.
- **Still required for browsing (user-initiated or safety):** page loads and DNS, the chosen search engine, Safe Browsing (Google), Remote Settings blocklists and search-config, add-on updates the user opts into, GMP/EME if a site needs DRM, geolocation only if granted, Firefox Account only if the user signs in.
- History, cookies, passwords, and the session are **not** wiped on shutdown. Private-browsing autostart is off. Resist Fingerprinting is off (it spoofs screen, timezone, and locale). HTTPS-Only, ETP strict, Total Cookie Protection, Global Privacy Control, query stripping, and fingerprinting protection stay on.

#### Built-in blocking (no extra extension)

- SkyFoxBlock: ~56k-host list plus vendor lists (Google, Microsoft, Apple, Amazon, Meta, X/Twitter, Twitch, Reddit, ad networks).
- YouTube: video ads, homepage/in-feed sponsors, skip-ad clicks, JSON ad strip of browse/search/guide (not player), Return YouTube Dislike counts, SponsorBlock skip (sponsor/selfpromo/interaction). “Continue watching?” idle prompt dismissed.
- Google display ads blocked without cancelling document loads. reCAPTCHA and Google Tag Manager allowed so search does not trip bot walls.
- Twitch ad hosts and skip clicks. Reddit promoted posts. Facebook sponsored feed units. X/Twitter promoted posts.
- Third-party widget hide (Facebook/X/LinkedIn/Pinterest/Instagram/Reddit/TikTok embeds) and Privacy Badger-style heuristic cookie blocking.
- Dangerous-host label matching (no substring false positives).
- New-tab Activity Stream is not constructed when the new-tab page is off.

#### Performance and RAM

- Four web processes, two isolated; no process prelaunch; privileged-about processes not kept alive.
- Smaller memory caches (images, media, session store). Combined media cache cap 128 MB.
- Session store every 30s; few undo-closed tabs; closed tabs not persisted across sessions.
- Tab unload on low memory. Thumbnails off. Hover tab previews off.
- Occlusion tracking off so Windows click targeting stays correct.
- Host block list is lazy-imported on first use instead of at startup.

#### Search, tabs, and chrome

- Address bar: search suggestions from the **chosen** engine, search-with dropdown, clickable search icon, history/bookmark/open-tab suggestions.
- Typing an engine name (google, bing, duckduckgo, yahoo, …) opens that engine’s homepage, not an “About …” Wikipedia hit. Exact names only.
- Middle-click opens tabs. Last-tab close closes the window. Closing the last remaining tab keeps a real selected tab.
- New Tab is a blank lightweight page; optional wallpaper (`none` / `builtin` / `theme` / `custom`).
- Dark mode follows Windows.
- Password manager, autofill, form fill, EME, hardware video decode, and autoplay stay available.
- Task Manager: child processes launched as `skyfox.exe` so Windows groups GPU / Web Content names (needs a C++ rebuild to show).
- Unique SkyFox controls inject into Privacy, Appearance, and Tabs (no extra duplicate settings panes).
- Help → Changelog, About → What’s new, and `about:changelog` render this file locally. The page does not fetch `CHANGELOG.md` over chrome (that load is blocked on the untrusted about page).

#### Removed or never shipped in SkyFox

- Firefox Labs, on-device ML/llama/ONNX, chatbot, link-preview key points, smart tab groups, smart window.
- Nova chrome. Settings redesign (classic menulists kept because the new dropdowns did not open).
- Activity Stream / Pocket / sponsored new-tab.
- ipp-activator and other unused extension dirs.

#### Fixes in this tree

- UrlbarChildController `getActor` stub kept (removing it killed search).
- AboutReader `getActor` try/catch (no more uncaught exceptions on toggle).
- Search “google” first-hit homepage, not About Google.
- GTM/recaptcha allow-list so Google stops treating SkyFox as a bot.
- YouTube `log_event` no longer blocked (that path tripped YouTube’s ad wall).
- New-tab wallpaper URLs reject `data:` / `javascript:` / `blob:` and quote characters.
- ProcessUtils on Windows: `SetThreadDescription` plus `NtSetInformationProcess` class 87 only (dropped magic `SetProcessInformation` 14/28).
- Account menu loads `browser/sync.ftl` at window parse so `fxa-menu-*` strings exist (no Fluent missing-message spam or empty l10n promises).
- YouTube player JSON is not stripped, so playback starts without waiting on an ad-strip of the player response.
- Windows Ctrl+Alt letter keys unregistered (stops WinConflict2). Remote Settings skips AI/Nimbus experiment collections. Widevine Chromium-update pref off (stops GMP version-mismatch noise).
- Dropped unknown `-moz-border-radius` in CodeMirror chrome CSS.

Open in the browser: **Help → Changelog**, About → What’s new, or `about:changelog`.
