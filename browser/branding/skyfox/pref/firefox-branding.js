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

// owner/name. Empty until the GitHub repo exists. About dialog reads this.
pref("skyfox.update.githubRepo", "");
pref("skyfox.update.autoCheck", true);

// Proton chrome. Settings stay on classic menulists; the redesign
// dropdowns do not open. Occlusion tracking is off so clicks land.
pref("browser.nova.enabled", false);
pref("browser.newtabpage.activity-stream.nova.enabled", false);
pref("browser.aboutaddons.novaThemesPickerEnabled", false);

pref("browser.settings-redesign.enabled", false);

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
pref("extensions.ml.enabled", false);
pref("browser.preferences.aiControls", false);
pref("browser.preferences.experimental", false);
pref("browser.preferences.experimental.hidden", true);
pref("browser.preferences.moreFromMozilla", false);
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
pref("app.normandy.enabled", false);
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
pref("browser.urlbar.merino.endpointURL", "");
pref("browser.urlbar.merino.ohttpConfigURL", "");
pref("browser.urlbar.merino.ohttpRelayURL", "");
pref("dap.ohttp.relayURL", "");
pref("toolkit.telemetry.updatePing.enabled", false);
pref("toolkit.telemetry.healthping.enabled", false);
pref("toolkit.telemetry.server", "");
pref("app.normandy.api_url", "");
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
pref("privacy.trackingprotection.enabled", true);
pref("privacy.trackingprotection.socialtracking.enabled", true);
pref("privacy.trackingprotection.emailtracking.enabled", true);
pref("privacy.trackingprotection.cryptomining.enabled", true);
pref("privacy.trackingprotection.fingerprinting.enabled", true);
pref("privacy.query_stripping.enabled", true);
pref("privacy.query_stripping.enabled.pbmode", true);
pref("privacy.fingerprintingProtection", true);
pref("privacy.resistFingerprinting", false);
pref("privacy.globalprivacycontrol.enabled", true);
pref("dom.security.https_only_mode", true);
pref("network.cookie.cookieBehavior", 5);

// Shutdown sanitizing stays off. History, cookies, passwords, and the session remain.
pref("privacy.sanitize.sanitizeOnShutdown", false);
pref("browser.privatebrowsing.autostart", false);
pref("privacy.clearOnShutdown.history", false);
pref("privacy.clearOnShutdown.formdata", false);
pref("privacy.clearOnShutdown.downloads", false);
pref("privacy.clearOnShutdown.cookies", false);
pref("privacy.clearOnShutdown.sessions", false);
pref("privacy.clearOnShutdown.offlineApps", false);
pref("privacy.clearOnShutdown.siteSettings", false);
pref("privacy.clearOnShutdown_v2.historyFormDataAndDownloads", false);
pref("privacy.clearOnShutdown_v2.browsingHistoryAndDownloads", false);
pref("privacy.clearOnShutdown_v2.cookiesAndStorage", false);
pref("privacy.clearOnShutdown_v2.siteSettings", false);
pref("places.history.enabled", true);
pref("signon.rememberSignons", true);
pref("browser.sessionstore.resume_from_crash", true);

// Enough processes for chrome clicks, without a process per site.
pref("dom.ipc.processCount", 4);
pref("dom.ipc.processCount.webIsolated", 2);
pref("dom.ipc.processPrelaunch.enabled", false);
pref("dom.ipc.keepProcessesAlive.privilegedabout", 0);
pref("browser.sessionhistory.max_total_viewers", 2);
pref("browser.tabs.unloadOnLowMemory", true);
pref("browser.tabs.min_inactive_duration_before_unload", 600000);
pref("browser.low_commit_space_threshold_mb", 200);
pref("browser.tabs.closeWindowWithLastTab", true);
pref("browser.cache.memory.capacity", 16384);
pref("image.mem.surfacecache.max_size_kb", 32768);
pref("media.memory_cache_max_size", 4096);
pref("media.memory_caches_combined_limit_kb", 131072);
pref("media.memory_caches_combined_limit_pc_sysmem", 2);
pref("browser.pagethumbnails.capturing_disabled", true);
pref("browser.sessionstore.max_tabs_undo", 5);
pref("browser.sessionstore.max_windows_undo", 1);
pref("browser.sessionstore.persist_closed_tabs_between_sessions", false);
pref("browser.sessionstore.interval", 30000);
pref("media.autoplay.default", 0);
pref("media.autoplay.blocking_policy", 0);
pref("media.block-autoplay-until-in-foreground", false);
pref("media.eme.enabled", true);
pref("browser.eme.ui.enabled", true);
pref("media.gmp-provider.enabled", true);
pref("media.gmp-widevinecdm.visible", true);
pref("media.gmp-widevinecdm.enabled", true);
pref("media.hardware-video-decoding.enabled", true);
pref("media.navigator.enabled", true);
pref("media.peerconnection.enabled", true);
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

// Launch web/GPU/utility processes as skyfox.exe so Task Manager groups
// them under SkyFox and can show GPU Process / Web Content names.
pref("dom.ipc.alwaysUseParentBinary", true);

// Windows can stop delivering clicks when it thinks the window is covered.
pref("widget.windows.window_occlusion_tracking.enabled", false);
pref("browser.tabs.hoverPreview.enabled", false);
pref("browser.tabs.hoverPreview.showThumbnails", false);

// Shift+Esc process manager: show what each thread is doing, with the app icon.
pref("toolkit.aboutProcesses.showThreads", true);
pref("toolkit.aboutProcesses.showAllSubframes", true);
pref("toolkit.aboutProcesses.showProfilerIcons", true);

// Bundled search-config. Skip geoip so the urlbar search buttons init.
pref("keyword.enabled", true);
pref("browser.search.region", "US");
pref("browser.search.geoip.url", "");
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
pref("browser.fixup.alternate.enabled", true);
pref("network.proxy.type", 0);
pref("network.trr.mode", 0);
pref("network.prefetch-next", false);
pref("network.dns.disablePrefetch", true);
pref("network.http.speculative-parallel-limit", 0);
pref("network.predictor.enabled", false);
pref("network.predictor.enable-prefetch", false);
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
pref("browser.startup.page", 0);
pref("browser.startup.homepage", "about:blank");
pref("browser.newtabpage.enabled", false);
pref("skyfox.newtab.background.mode", "none");
pref("skyfox.newtab.background.file", "");
pref("browser.startup.homepage.abouthome_cache.enabled", false);
pref("browser.startup.preXulSkeletonUI", false);
pref("browser.newtab.preload", false);

// Built-in request blocking. No extension, no list updates, no extra process.
pref("skyfox.block.enabled", true);
pref("skyfox.block.standard", true);
pref("skyfox.block.vendors", "google,microsoft,apple,amazon,meta,twitter,twitch,reddit,networks");
pref("skyfox.block.custom", "");
pref("skyfox.block.videoAds", true);
pref("skyfox.block.sponsors", true);
pref("skyfox.youtube.dislikes", true);
pref("skyfox.block.searchAi", true);
pref("skyfox.privacy.heuristics", true);
pref("skyfox.privacy.widgets", true);
pref("skyfox.protect.dangerous", true);
pref("browser.tabs.opentabfor.middleclick", true);
pref("middlemouse.openNewWindow", false);
pref("general.autoScroll", true);
pref("skyfox.darkmode.force", true);
pref("layout.css.prefers-color-scheme.content-override", 2);
pref("browser.display.document_color_use", 0);
pref("browser.theme.content-theme", 2);
pref("browser.theme.toolbar-theme", 2);
pref("extensions.autoDisableScopes", 15);
pref("extensions.pocket.enabled", false);
pref("browser.pocket.enabled", false);
pref("browser.tabs.firefox-view", false);
pref("browser.tabs.firefox-view-next", false);
pref("browser.shopping.experience2023.enabled", false);
pref("browser.shopping.experience2023.optedIn", 2);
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

// Phishing, malware, and dangerous downloads stay blocked.
pref("media.gmp-widevinecdm.allow-chromium-update", true);
pref("media.gmp-widevinecdm-l1.allow-chromium-update", true);

pref("browser.safebrowsing.malware.enabled", true);
pref("browser.safebrowsing.phishing.enabled", true);
pref("browser.safebrowsing.downloads.enabled", true);
pref("browser.safebrowsing.downloads.remote.enabled", true);
pref("browser.safebrowsing.downloads.remote.block_potentially_unwanted", true);
pref("browser.safebrowsing.downloads.remote.block_uncommon", true);
pref("browser.safebrowsing.blockedURIs.enabled", true);
