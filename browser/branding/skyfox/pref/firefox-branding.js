/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

pref("startup.homepage_override_url", "");
pref("startup.homepage_welcome_url", "");
pref("startup.homepage_welcome_url.additional", "");
pref("app.releaseNotesURL", "about:changelog");
pref("app.releaseNotesURL.aboutDialog", "about:changelog");
pref("app.releaseNotesURL.prompt", "about:changelog");
pref("app.update.interval", 86400);
pref("app.update.promptWaitTime", 86400);
pref("app.update.url.manual", "");
pref("app.update.url.details", "");
pref("app.update.checkInstallTime.days", 2);
pref("app.update.badgeWaitTime", 0);
pref("devtools.selfxss.count", 5);

// owner/name of the GitHub repo whose latest release About checks.
// Empty disables the check.
pref("skyfox.update.githubRepo", "SparksSkywere/skyfox");
pref("skyfox.update.autoCheck", true);
// SkyFox release version, compared with the GitHub release tag.
pref("skyfox.update.version", "1.2");

// Classic chrome. SkyFoxUI applies the toolbar layout once per profile.
pref("browser.aboutaddons.novaThemesPickerEnabled", false);
pref("skyfox.ui.classic", true);
pref("skyfox.ui.classicApplied", false);
pref("skyfox.ui.menubarAutohideMigrated", false);
pref("browser.tabs.inTitlebar", 0);
pref("browser.uidensity", 1);
pref("browser.toolbars.bookmarks.visibility", "always");
pref("sidebar.revamp", false);
pref("sidebar.animation.enabled", false);

// AI surfaces. browser.ml.enable does not hide the chatbot or translations.
pref("browser.ml.enable", false);
pref("browser.ai.control.default", "blocked");
pref("browser.ai.control.translations", "blocked");
pref("browser.ai.control.pdfjsAltText", "blocked");
pref("browser.ai.control.smartTabGroups", "blocked");
pref("browser.ai.control.linkPreviewKeyPoints", "blocked");
pref("browser.ai.control.sidebarChatbot", "blocked");
pref("browser.ai.control.smartWindow", "blocked");
pref("browser.ai.control.speechRecognition", "blocked");
pref("browser.preferences.aiControls", false);
pref("browser.preferences.experimental", false);
pref("browser.preferences.experimental.hidden", true);
pref("browser.preferences.moreFromMozilla", false);
// SkyFox ships a Nightly milestone, which turns the Firefox language installer off.
pref("intl.multilingual.enabled", true);
pref("intl.multilingual.downloadEnabled", true);
pref("intl.multilingual.liveReload", true);
pref("browser.ml.chat.enabled", false);
pref("browser.ml.chat.menu", false);
pref("browser.ml.chat.page", false);
pref("browser.ml.chat.sidebar", false);
pref("browser.ml.pageAssist.enabled", false);
pref("browser.translations.enable", false);
pref("browser.translations.select.enable", false);
pref("browser.translations.quickAction.enabled", false);
pref("browser.ml.linkPreview.enabled", false);
pref("browser.ml.linkPreview.optin", false);
pref("browser.tabs.groups.smart.enabled", false);
pref("browser.tabs.groups.smart.userEnabled", false);
pref("browser.tabs.groups.smart.optin", false);
pref("browser.smartwindow.enabled", false);
pref("browser.smartwindow.autoTabGrouping.enabled", false);
pref("pdfjs.enableGuessAltText", false);
pref("pdfjs.enableAltTextModelDownload", false);
pref("pdfjs.enableAltText", false);
// PDF files stay in the sandboxed viewer. Scripting, XFA forms, GPU paths,
// merging, adding files from disk, signature hardware and opening in another
// PDF app stay off.
pref("skyfox.protect.pdf", true);
pref("pdfjs.disabled", false);
pref("pdfjs.handleOctetStream", true);
pref("pdfjs.enableScripting", false);
pref("pdfjs.enableXfa", false);
pref("pdfjs.enableHWA", false);
pref("pdfjs.enableWebGPU", false);
pref("pdfjs.enableAutoLinking", false);
pref("pdfjs.enableSplitMerge", false);
pref("pdfjs.enableMerge", false);
pref("pdfjs.enableSignatureEditor", false);
pref("pdfjs.enableUpdatedAddImage", false);
pref("pdfjs.enablePermissions", false);
pref("pdfjs.enableNewAltTextWhenAddingImage", false);
pref("pdfjs.enableSignatureVerification", false);
pref("browser.download.openInSystemViewerContextMenuItem", false);
pref("browser.download.alwaysOpenInSystemViewerContextMenuItem", false);
pref("extensions.formautofill.useml", false);
pref("places.semanticHistory.featureGate", false);
pref("browser.urlbar.quicksuggest.mlEnabled", false);
pref("browser.newtabpage.activity-stream.discoverystream.sections.personalization.inferred.user.enabled", false);

// Telemetry, studies, and sponsored content. Bookmarks and history stay.
pref("toolkit.telemetry.unified", false);
pref("toolkit.telemetry.enabled", false);
pref("datareporting.policy.dataSubmissionEnabled", false);
pref("datareporting.healthreport.uploadEnabled", false);
pref("datareporting.usage.uploadEnabled", false);
pref("toolkit.telemetry.archive.enabled", false);
pref("toolkit.telemetry.shutdownPingSender.enabled", false);
pref("toolkit.telemetry.newProfilePing.enabled", false);
pref("toolkit.telemetry.firstShutdownPing.enabled", false);
pref("toolkit.telemetry.bhrPing.enabled", false);
pref("browser.search.serpEventTelemetryCategorization.enabled", false);
pref("browser.newtabpage.activity-stream.telemetry.privatePing.enabled", false);
pref("app.shield.optoutstudies.enabled", false);
pref("nimbus.rollouts.enabled", false);
pref("nimbus.telemetry.targetingContextEnabled", false);
pref("messaging-system.rsexperimentloader.collection_id", "");
pref("messaging-system.askForFeedback", false);
pref("browser.newtabpage.activity-stream.asrouter.useRemoteL10n", false);
pref("browser.newtabpage.activity-stream.asrouter.providers.message-groups", "{\"id\":\"message-groups\",\"enabled\":false,\"type\":\"remote-settings\",\"collection\":\"message-groups\",\"updateCycleInMs\":3600000}");
pref("browser.newtabpage.activity-stream.asrouter.providers.cfr", "{\"id\":\"cfr\",\"enabled\":false,\"type\":\"remote-settings\",\"collection\":\"cfr\",\"updateCycleInMs\":3600000}");
pref("browser.newtabpage.activity-stream.asrouter.providers.messaging-experiments", "{\"id\":\"messaging-experiments\",\"enabled\":false,\"type\":\"remote-experiments\",\"updateCycleInMs\":3600000}");
pref("extensions.getAddons.cache.enabled", false);
pref("extensions.systemAddon.update.enabled", false);
pref("browser.urlbar.trending.featureGate", false);
pref("browser.urlbar.suggest.trending", false);
pref("browser.urlbar.quicksuggest.enabled", false);
pref("browser.urlbar.quicksuggest.rustEnabled", false);
pref("browser.urlbar.merino.endpointURL", "");
pref("browser.urlbar.merino.ohttpConfigURL", "");
pref("browser.urlbar.merino.ohttpRelayURL", "");
pref("dap.ohttp.relayURL", "");
pref("toolkit.telemetry.updatePing.enabled", false);
pref("toolkit.telemetry.healthping.enabled", false);
pref("toolkit.telemetry.server", "");
pref("identity.fxaccounts.telemetry.clientAssociationPing.enabled", false);
pref("identity.fxaccounts.telemetry.clientInfoPing.enabled", false);
pref("browser.tabs.crashReporting.sendReport", false);
pref("browser.crashReports.onDemand", false);
pref("browser.vpn_promo.enabled", false);
pref("browser.promo.pin.enabled", false);
pref("browser.promo.relay.enabled", false);
pref("signon.firefoxRelay.feature", "disabled");
pref("browser.topsites.useRemoteSetting", false);
pref("browser.contentblocking.report.show_mobile_app", false);
pref("browser.discovery.enabled", false);
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.addons", false);
pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features", false);
pref("browser.uitour.enabled", false);
pref("browser.aboutwelcome.enabled", false);
pref("browser.referrals.enabled", false);
pref("browser.crashReports.unsubmittedCheck.enabled", false);
pref("browser.crashReports.unsubmittedCheck.autoSubmit2", false);
pref("browser.newtabpage.activity-stream.discoverystream.enabled", false);
pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
pref("browser.newtabpage.activity-stream.showSponsored", false);
pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("browser.newtabpage.activity-stream.unifiedAds.tiles.enabled", false);
pref("browser.newtabpage.activity-stream.unifiedAds.spocs.enabled", false);
pref("browser.newtabpage.activity-stream.unifiedAds.adsFeed.enabled", false);
pref("browser.topsites.contile.enabled", false);
pref("browser.newtabpage.sponsor-protection.enabled", false);

// Strict tracking, HTTPS-only, and fingerprinting protection.
// Resist Fingerprinting stays off: it spoofs screen size, timezone, and locale.
pref("browser.contentblocking.category", "strict");
pref("privacy.resistFingerprinting", false);
pref("privacy.globalprivacycontrol.enabled", true);
pref("dom.security.https_only_mode", true);

// Compiled website JavaScript is never writable and executable at once.
pref("javascript.options.content_process_write_protect_code", true);
// Nightly-only JavaScript experiment that release Firefox keeps off.
pref("javascript.options.experimental.legacy_regexp", false);

// Shutdown sanitizing stays off. History, cookies, passwords, and the session remain.
// The clearOnShutdown categories keep their upstream defaults for users who opt in.
pref("privacy.sanitize.sanitizeOnShutdown", false);
pref("browser.privatebrowsing.autostart", false);
pref("places.history.enabled", true);
pref("signon.rememberSignons", true);
pref("browser.sessionstore.resume_from_crash", true);

// Memory savings. Site isolation stays at the upstream default so each site
// gets its own content process.
pref("dom.ipc.processCount", 2);
// Tabs of the same site share one process and its loaded scripts.
pref("dom.ipc.processCount.webIsolated", 1);
pref("dom.ipc.processPrelaunch.enabled", false);
pref("dom.ipc.keepProcessesAlive.privilegedabout", 0);
pref("browser.sessionhistory.max_total_viewers", 1);
pref("dom.script_loader.experimental.navigation_cache", false);
pref("dom.memory.foreground_content_processes_have_larger_page_cache", false);
// The heap checker only feeds crash reports, which SkyFox does not build.
pref("memory.phc.enabled", false);
pref("dom.serviceWorkers.idle_timeout", 15000);
pref("browser.tabs.unloadOnLowMemory", true);
pref("browser.tabs.min_inactive_duration_before_unload", 600000);
pref("skyfox.memory.unloadIdleTabs", true);
pref("skyfox.memory.unloadIdleMinutes", 20);
// Sites or URLs that the tab timeout leaves loaded, one per line.
pref("skyfox.memory.unloadExclude", "");
pref("skyfox.memory.trimBackgroundTabs", true);
pref("browser.tabs.fadeOutUnloadedTabs", true);
pref("browser.tabs.remote.warmup.maxTabs", 1);
pref("browser.sessionstore.restore_pinned_tabs_on_demand", true);
pref("gfx.canvas.accelerated.cache-size", 64);
pref("gfx.canvas.accelerated.reserve-empty-cache", 8);
// Collect unused JavaScript data sooner and only compile functions that run.
pref("javascript.options.mem.gc_high_frequency_small_heap_growth", 200);
pref("javascript.options.mem.gc_high_frequency_large_heap_growth", 130);
pref("javascript.options.mem.gc_low_frequency_heap_growth", 130);
pref("javascript.options.mem.gc_allocation_threshold_mb", 16);
pref("javascript.options.mem.gc_malloc_threshold_base_mb", 24);
pref("javascript.options.mem.gc_min_empty_chunk_count", 0);
pref("javascript.options.gc_delay.first", 5000);
pref("javascript.options.gc_delay.full", 30000);
pref("dom.script_loader.delazification.strategy", 0);
pref("browser.contextual-password-manager.enabled", false);
pref("browser.urlbar.suggest.quickactions", false);
pref("browser.urlbar.suggest.calculator", false);
pref("browser.urlbar.unitConversion.enabled", false);
pref("browser.urlbar.richSuggestions.featureGate", false);
pref("browser.urlbar.resultExplanations.featureGate", false);
pref("browser.low_commit_space_threshold_mb", 200);
pref("browser.tabs.closeWindowWithLastTab", true);
pref("browser.cache.memory.capacity", 16384);
pref("image.mem.surfacecache.max_size_kb", 131072);
pref("image.mem.surfacecache.min_expiration_ms", 20000);
pref("image.mem.shared.unmap.min_expiration_ms", 20000);
pref("browser.cache.disk.max_chunks_memory_usage", 16384);
pref("browser.cache.disk.max_priority_chunks_memory_usage", 16384);
pref("gfx.canvas.accelerated.cache-items", 2048);
pref("gfx.canvas.accelerated.max-export-surface-memory", 134217728);
pref("gfx.canvas.accelerated.max-snapshot-pbo-memory", 16777216);
pref("media.memory_caches_combined_limit_kb", 131072);
// Streaming players buffer up to 150 MB of video by default.
pref("media.mediasource.eviction_threshold.video", 83886080);
pref("media.mediasource.eviction_threshold.audio", 10485760);
pref("javascript.options.mem.nursery.max_kb", 32768);
pref("javascript.options.mem.worker.nursery.max_kb", 16384);
pref("browser.pagethumbnails.capturing_disabled", true);
pref("browser.sessionstore.max_tabs_undo", 5);
pref("browser.sessionstore.max_windows_undo", 1);
pref("browser.sessionstore.persist_closed_tabs_between_sessions", false);
pref("browser.sessionstore.interval", 30000);
pref("media.autoplay.default", 0);
pref("media.autoplay.blocking_policy", 0);
pref("media.block-autoplay-until-in-foreground", true);
pref("media.eme.enabled", true);
pref("browser.eme.ui.enabled", true);
pref("media.gmp-provider.enabled", true);
pref("media.gmp-widevinecdm.visible", true);
pref("media.gmp-widevinecdm.enabled", true);
pref("media.hardware-video-decoding.enabled", true);
// The Nightly ffvpx hardware decoder resets NVIDIA GPUs between videos.
pref("media.ffvpx-hw.enabled", false);
pref("media.gpu-process-encoder", false);
// DirectComposition video overlays can freeze the whole window during
// playback (bug 1954406). Hardware decoding stays on.
pref("gfx.webrender.dcomp-video-hw-overlay-win", false);
pref("gfx.webrender.dcomp-video-sw-overlay-win", false);
// Nightly-only media experiments that release Firefox keeps off.
pref("media.audio.reuse-stream-on-seek", false);
pref("dom.media.muted-state.enabled", false);
pref("dom.audio_session.enabled", false);
pref("dom.audio_session.state_enabled", false);
pref("dom.audio_session.block_start_during_interrupt.enabled", false);
pref("media.mediacontrol.webaudio.activation.enabled", false);
pref("media.mp4.frame-ends-across-fragments.enabled", false);
pref("media.mediacapabilities.from-database", false);
pref("media.allowed-to-play.enabled", false);
pref("media.use-remote-encoder.video.platform", false);
// Last volume chosen on each site, in percent. -1 means none yet.
pref("skyfox.media.volume.youtube", -1);
pref("skyfox.media.volume.x", -1);
pref("skyfox.media.volumes", "{}");
pref("media.navigator.enabled", true);
pref("media.peerconnection.enabled", true);
pref("media.peerconnection.ice.default_address_only", true);
pref("media.setsinkid.enabled", true);
pref("media.navigator.permission.disabled", false);
pref("permissions.default.microphone", 0);
pref("permissions.default.camera", 0);
pref("privacy.fingerprintingProtection.overrides", "-MediaDevices");
pref("privacy.query_stripping.allow_list", "accounts.firefox.com,oauth.accounts.firefox.com,profile.accounts.firefox.com,api.accounts.firefox.com");
pref("urlclassifier.trackingSkipURLs", "*://accounts.firefox.com/*,*://*.accounts.firefox.com/*,*://token.services.mozilla.com/*,*://*.sync.services.mozilla.com/*,*://channelserver.services.mozilla.com/*,*://*.cdn.mozilla.net/*,*://aus5.mozilla.org/*,*://*.widevine.com/*");
pref("urlclassifier.features.socialtracking.skipURLs", "*://accounts.firefox.com/*,*://*.accounts.firefox.com/*");

// accounts.firefox.com completes Sync only when the user agent includes
// Firefox/. Keep the SkyFox token and add the Firefox compatibility token.
pref("general.useragent.compatMode.firefox", true);
// Canvas noise breaks the accounts sign-in captcha. The override key is the
// eTLD+1, and "*" covers the captcha iframe as well as the accounts page.
pref("privacy.fingerprintingProtection.granularOverrides", "[{\"firstPartyDomain\":\"firefox.com\",\"thirdPartyDomain\":\"*\",\"overrides\":\"-CanvasRandomization,-EfficientCanvasRandomization\"}]");
pref("signon.autofillForms", true);
pref("signon.generation.enabled", true);
pref("signon.management.page.breach-alerts.enabled", true);
pref("extensions.formautofill.addresses.enabled", true);
pref("extensions.formautofill.creditCards.enabled", true);

// Windows can stop delivering clicks when it thinks the window is covered.
pref("widget.windows.window_occlusion_tracking.enabled", false);
pref("browser.tabs.hoverPreview.enabled", false);
pref("browser.tabs.hoverPreview.showThumbnails", false);

// Shift+Esc process manager: show what each thread is doing, with the app icon.
pref("toolkit.aboutProcesses.showThreads", true);
pref("toolkit.aboutProcesses.showAllSubframes", true);
pref("toolkit.aboutProcesses.showProfilerIcons", true);

// Bundled search-config. Skip region lookups so the urlbar search buttons init.
pref("keyword.enabled", true);
pref("browser.search.region", "US");
pref("browser.region.network.url", "");
pref("browser.region.update.enabled", false);
pref("browser.search.update", true);
pref("browser.search.suggest.enabled", true);
pref("browser.urlbar.suggest.searches", true);
pref("browser.urlbar.showSearchSuggestionsFirst", true);
pref("browser.urlbar.suggest.history", true);
pref("browser.urlbar.suggest.bookmark", true);
pref("browser.urlbar.suggest.openpage", true);
pref("browser.urlbar.suggest.engines", true);
pref("browser.urlbar.suggest.topsites", true);
pref("browser.urlbar.suggest.recentsearches", true);
pref("browser.urlbar.autoFill", true);
pref("browser.urlbar.maxRichResults", 10);
pref("browser.urlbar.scotchBonnet.enableOverride", true);
pref("network.trr.mode", 0);
pref("skyfox.proxy.enabled", false);
pref("skyfox.proxy.type", "socks");
pref("skyfox.proxy.host", "");
pref("skyfox.proxy.port", 0);
pref("skyfox.proxy.applied", false);
pref("network.prefetch-next", false);
pref("network.dns.disablePrefetch", true);
pref("network.http.speculative-parallel-limit", 0);
pref("browser.urlbar.speculativeConnect.enabled", false);
pref("network.captive-portal-service.enabled", false);
pref("network.connectivity-service.enabled", false);
pref("browser.cache.disk.enable", true);
pref("browser.cache.memory.enable", true);

// First-run chrome that delays the first window.
pref("browser.aboutwelcome.experimentsGate.enabled", false);
pref("browser.aboutwelcome.experimentsGate.minDisplayMs", 0);
pref("termsofuse.bypassNotification", true);
pref("termsofuse.acceptedVersion", 4);
pref("browser.shell.checkDefaultBrowser", false);
pref("default-browser-agent.enabled", false);
pref("browser.startup.page", 1);
pref("browser.startup.homepage", "about:newtab");
pref("browser.newtabpage.enabled", false);
pref("skyfox.newtab.background.mode", "none");
pref("skyfox.newtab.background.file", "");
pref("skyfox.home.shortcuts", "[]");
pref("skyfox.home.migrated", false);
pref("browser.startup.homepage.abouthome_cache.enabled", false);
pref("browser.startup.preXulSkeletonUI", false);
pref("browser.newtab.preload", false);

// Built-in request blocking. No extension, no list updates, no extra process.
pref("skyfox.block.enabled", true);
pref("skyfox.block.standard", true);
pref("skyfox.block.vendors", "google,microsoft,apple,amazon,meta,twitter,twitch,reddit,tiktok,linkedin,pinterest,snapchat,networks");
pref("skyfox.block.vendorsMigrated", false);
pref("skyfox.block.custom", "");
pref("skyfox.block.allowSites", "");
pref("skyfox.block.videoAds", true);
pref("skyfox.block.sponsors", true);
pref("skyfox.youtube.dislikes", true);
pref("skyfox.block.searchAi", true);
pref("skyfox.privacy.heuristics", true);
pref("skyfox.privacy.widgets", true);
pref("skyfox.protect.dangerous", true);
pref("skyfox.protect.webrtc", false);
pref("skyfox.protect.battery", true);
pref("skyfox.protect.gamepad", false);
pref("dom.battery.enabled", false);

// Tabs, mouse and colour scheme.
pref("browser.tabs.opentabfor.middleclick", true);
pref("middlemouse.openNewWindow", false);
pref("general.autoScroll", true);
pref("skyfox.darkmode.force", true);
pref("layout.css.prefers-color-scheme.content-override", 2);
pref("browser.display.document_color_use", 0);
pref("browser.theme.content-theme", 2);
pref("browser.theme.toolbar-theme", 2);

pref("extensions.autoDisableScopes", 15);

// Activity Stream feeds stay off while the blank New Tab page is used.
pref("browser.newtabpage.activity-stream.feeds.topsites", false);
pref("browser.newtabpage.activity-stream.feeds.system.topsites", false);
pref("browser.newtabpage.activity-stream.feeds.section.highlights", false);
pref("browser.newtabpage.activity-stream.feeds.places", false);
pref("browser.newtabpage.activity-stream.showWeather", false);
pref("browser.newtabpage.activity-stream.newtabWallpapers.enabled", false);
pref("browser.newtabpage.activity-stream.feeds.telemetry", false);
pref("browser.newtabpage.activity-stream.feeds.favicon", false);
pref("browser.newtabpage.activity-stream.feeds.systemtick", false);
pref("browser.newtabpage.activity-stream.feeds.discoverystreamfeed", false);
pref("browser.newtabpage.activity-stream.feeds.sectionslayoutfeed", false);
pref("browser.newtabpage.activity-stream.feeds.wallpaperfeed", false);
pref("browser.newtabpage.activity-stream.feeds.weatherfeed", false);
pref("browser.newtabpage.activity-stream.feeds.adsfeed", false);
pref("browser.newtabpage.activity-stream.feeds.inferredpersonalizationfeed", false);
pref("browser.newtabpage.activity-stream.feeds.smartshortcutsfeed", false);
pref("browser.newtabpage.activity-stream.feeds.newtabattributionfeed", false);
pref("browser.newtabpage.activity-stream.feeds.newtabmessaging", false);
pref("browser.newtabpage.activity-stream.feeds.listsfeed", false);
pref("browser.newtabpage.activity-stream.feeds.privacyfeed", false);
pref("browser.newtabpage.activity-stream.feeds.recentsearchesfeed", false);
pref("browser.newtabpage.activity-stream.feeds.pictureofthedayfeed", false);
pref("browser.newtabpage.activity-stream.feeds.timerfeed", false);
pref("browser.newtabpage.activity-stream.feeds.travelfeed", false);
pref("browser.newtabpage.activity-stream.feeds.webnotificationsfeed", false);
pref("browser.newtabpage.activity-stream.feeds.stocksfeed", false);
pref("browser.newtabpage.activity-stream.feeds.extensionwidgetsfeed", false);
pref("browser.newtabpage.activity-stream.feeds.externalcomponentsfeed", false);
pref("browser.newtabpage.activity-stream.feeds.newtabinit", false);
pref("browser.newtabpage.activity-stream.feeds.startupcacheinit", false);
pref("browser.newtabpage.activity-stream.feeds.sections", false);

// Keep the Widevine DRM plugin up to date.
pref("media.gmp-widevinecdm.allow-chromium-update", true);
pref("media.gmp-widevinecdm-l1.allow-chromium-update", true);

// Phishing, malware, and dangerous download protection.
pref("browser.safebrowsing.malware.enabled", true);
pref("browser.safebrowsing.phishing.enabled", true);
pref("browser.safebrowsing.downloads.enabled", true);
// Without a Google API key the remote reputation check only leaks download
// metadata, so it stays off.
pref("browser.safebrowsing.downloads.remote.enabled", false);
pref("browser.safebrowsing.downloads.remote.block_potentially_unwanted", true);
pref("browser.safebrowsing.downloads.remote.block_uncommon", true);
pref("browser.safebrowsing.blockedURIs.enabled", true);

// Security hardening. Unofficial Nightly builds enable remote debugging and
// experimental features that release Firefox keeps off.
pref("devtools.debugger.remote-enabled", false, sticky);
pref("devtools.chrome.enabled", false, sticky);
pref("devtools.debugger.prompt-connection", true, sticky);
pref("browser.dom.window.dump.enabled", false, sticky);
pref("devtools.console.stdout.chrome", false, sticky);
pref("remote.experimental.enabled", false);
pref("dom.element.set-html-unsafe.run-scripts.enabled", false);
pref("dom.reporting.crash.enabled", false);
pref("network.ssl_tokens_cache_persistence", false);
pref("media.eme.mfcdm.origin-filter.enabled", 4);
pref("media.gmp-widevinecdm-l1.visible", false);
pref("media.gmp-widevinecdm-l1.enabled", false);
pref("media.getusermedia.browser.enabled", false);
pref("media.webspeech.recognition.enable", false);
pref("dom.speculation_rules.enabled", false);
pref("dom.webserial.enabled", false);
pref("dom.webmidi.enabled", false);
pref("network.lna.block_trackers", true);
pref("network.auth.subresource-http-auth-allow", 1);
pref("dom.security.https_only_mode_send_http_background_request", false);
pref("security.ssl.treat_unsafe_negotiation_as_broken", true);
pref("media.aboutwebrtc.hist.enabled", false);
pref("browser.safebrowsing.realTime.simulation.enabled", false);
pref("dom.security.unexpected_system_load_telemetry_enabled", false);
pref("browser.sessionstore.loglevel", "Warn");
pref("browser.sessionstore.log.appender.file.logOnSuccess", false);
pref("services.sync.log.appender.file.logOnSuccess", false);

// Keep SkyFox privacy defaults local; synced Firefox profiles would weaken them.
pref("services.sync.prefs.sync.app.shield.optoutstudies.enabled", false);
pref("services.sync.prefs.sync.browser.contentblocking.category", false);
pref("services.sync.prefs.sync.browser.contentblocking.features.strict", false);
pref("services.sync.prefs.sync.browser.crashReports.unsubmittedCheck.autoSubmit2", false);
pref("services.sync.prefs.sync.browser.newtabpage.activity-stream.asrouter.userprefs.cfr.addons", false);
pref("services.sync.prefs.sync.browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features", false);
pref("services.sync.prefs.sync.browser.newtabpage.activity-stream.showSponsored", false);
pref("services.sync.prefs.sync.browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("services.sync.prefs.sync.browser.newtabpage.activity-stream.feeds.topsites", false);
pref("services.sync.prefs.sync.browser.newtabpage.activity-stream.feeds.section.topstories", false);
pref("services.sync.prefs.sync.browser.newtabpage.activity-stream.feeds.section.highlights", false);
pref("services.sync.prefs.sync.browser.safebrowsing.downloads.enabled", false);
pref("services.sync.prefs.sync.browser.safebrowsing.downloads.remote.block_potentially_unwanted", false);
pref("services.sync.prefs.sync.browser.safebrowsing.malware.enabled", false);
pref("services.sync.prefs.sync.browser.safebrowsing.phishing.enabled", false);
pref("services.sync.prefs.sync.browser.search.update", false);
pref("services.sync.prefs.sync.browser.urlbar.suggest.quickactions", false);
pref("services.sync.prefs.sync.browser.urlbar.suggest.quicksuggest.all", false);
pref("services.sync.prefs.sync.browser.urlbar.suggest.quicksuggest.sponsored", false);
pref("services.sync.prefs.sync.browser.urlbar.quicksuggest.online.enabled", false);
pref("services.sync.prefs.sync.dom.security.https_only_mode", false);
pref("services.sync.prefs.sync.dom.security.https_only_mode_ever_enabled", false);
pref("services.sync.prefs.sync.dom.security.https_only_mode_ever_enabled_pbm", false);
pref("services.sync.prefs.sync.dom.security.https_only_mode_pbm", false);
pref("services.sync.prefs.sync.media.autoplay.default", false);
pref("services.sync.prefs.sync.network.cookie.cookieBehavior", false);
pref("services.sync.prefs.sync.nimbus.rollouts.enabled", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.cache", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown_v2.cache", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.cookies", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown_v2.cookiesAndStorage", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.downloads", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown_v2.downloads", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.formdata", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown_v2.formdata", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.history", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown_v2.historyFormDataAndDownloads", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown_v2.browsingHistoryAndDownloads", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.offlineApps", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.sessions", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown.siteSettings", false);
pref("services.sync.prefs.sync.privacy.clearOnShutdown_v2.siteSettings", false);
pref("services.sync.prefs.sync.privacy.donottrackheader.enabled", false);
pref("services.sync.prefs.sync.privacy.globalprivacycontrol.enabled", false);
pref("services.sync.prefs.sync.privacy.sanitize.sanitizeOnShutdown", false);
pref("services.sync.prefs.sync.privacy.trackingprotection.enabled", false);
pref("services.sync.prefs.sync.privacy.trackingprotection.harmfuladdon.enabled", false);
pref("services.sync.prefs.sync.privacy.trackingprotection.cryptomining.enabled", false);
pref("services.sync.prefs.sync.privacy.trackingprotection.fingerprinting.enabled", false);
pref("services.sync.prefs.sync.privacy.trackingprotection.pbmode.enabled", false);
pref("services.sync.prefs.sync.privacy.reduceTimerPrecision", false);
pref("services.sync.prefs.sync.privacy.resistFingerprinting.reduceTimerPrecision.microseconds", false);
pref("services.sync.prefs.sync.privacy.resistFingerprinting.reduceTimerPrecision.jitter", false);
pref("services.sync.prefs.sync.security.default_personal_cert", false);
pref("services.sync.prefs.sync.browser.safebrowsing.downloads.remote.enabled", false);
pref("services.sync.prefs.sync.browser.safebrowsing.downloads.remote.block_uncommon", false);
pref("services.sync.prefs.sync.browser.safebrowsing.blockedURIs.enabled", false);
pref("services.sync.prefs.sync.dom.security.https_only_mode_send_http_background_request", false);
pref("services.sync.prefs.sync.dom.webmidi.enabled", false);
pref("services.sync.prefs.sync.network.auth.subresource-http-auth-allow", false);
pref("services.sync.prefs.sync.devtools.chrome.enabled", false);
pref("services.sync.prefs.sync.devtools.debugger.remote-enabled", false);
pref("services.sync.prefs.sync.skyfox.protect.pdf", false);
pref("services.sync.prefs.sync.pdfjs.disabled", false);
pref("services.sync.prefs.sync.pdfjs.handleOctetStream", false);
pref("services.sync.prefs.sync.pdfjs.enableScripting", false);
pref("services.sync.prefs.sync.pdfjs.enableXfa", false);
pref("services.sync.prefs.sync.pdfjs.enableHWA", false);
pref("services.sync.prefs.sync.pdfjs.enableWebGPU", false);
pref("services.sync.prefs.sync.pdfjs.enableAutoLinking", false);
pref("services.sync.prefs.sync.pdfjs.enableSplitMerge", false);
pref("services.sync.prefs.sync.pdfjs.enableMerge", false);
pref("services.sync.prefs.sync.pdfjs.enableSignatureEditor", false);
pref("services.sync.prefs.sync.pdfjs.enableUpdatedAddImage", false);
pref("services.sync.prefs.sync.pdfjs.enablePermissions", false);
pref("services.sync.prefs.sync.pdfjs.enableAltText", false);
pref("services.sync.prefs.sync.pdfjs.enableAltTextModelDownload", false);
pref("services.sync.prefs.sync.pdfjs.enableGuessAltText", false);
pref("services.sync.prefs.sync.pdfjs.enableNewAltTextWhenAddingImage", false);
pref("services.sync.prefs.sync.pdfjs.enableSignatureVerification", false);
pref("services.sync.prefs.sync.browser.download.openInSystemViewerContextMenuItem", false);
pref("services.sync.prefs.sync.browser.download.alwaysOpenInSystemViewerContextMenuItem", false);
