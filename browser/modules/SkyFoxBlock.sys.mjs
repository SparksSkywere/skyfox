/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { isDangerHost } from "resource:///modules/SkyFoxDangerHosts.sys.mjs";

const ENABLED_PREF = "skyfox.block.enabled";
const STANDARD_PREF = "skyfox.block.standard";
const VENDORS_PREF = "skyfox.block.vendors";
const CUSTOM_PREF = "skyfox.block.custom";
const VIDEO_PREF = "skyfox.block.videoAds";
const SEARCH_AI_PREF = "skyfox.block.searchAi";
const HEURISTIC_PREF = "skyfox.privacy.heuristics";
const DANGER_PREF = "skyfox.protect.dangerous";

const VENDOR_HOSTS = {
  google: [
    "doubleclick.net",
    "googleadservices.com",
    "googlesyndication.com",
    "googletagservices.com",
    "google-analytics.com",
    "adservice.google.com",
    "2mdn.net",
    "googleads.g.doubleclick.net",
  ],
  microsoft: [
    "bat.bing.com",
    "ads.microsoft.com",
    "clarity.ms",
    "bingads.microsoft.com",
  ],
  apple: [
    "iadsdk.apple.com",
    "ads.apple.com",
    "api-adservices.apple.com",
    "metrics.apple.com",
  ],
  amazon: ["amazon-adsystem.com", "advertising.amazon.com"],
  meta: [
    "an.facebook.com",
    "pixel.facebook.com",
    "ads.facebook.com",
  ],
  twitter: [
    "ads-twitter.com",
    "ads.twitter.com",
    "analytics.twitter.com",
    "ads-api.twitter.com",
    "static.ads-twitter.com",
  ],
  twitch: ["ads.twitch.tv", "ad.twitch.tv", "countess.twitch.tv"],
  reddit: ["alb.reddit.com", "events.redditmedia.com", "pixel.reddit.com"],
  networks: [
    "taboola.com",
    "outbrain.com",
    "criteo.com",
    "criteo.net",
    "pubmatic.com",
    "rubiconproject.com",
    "openx.net",
    "casalemedia.com",
    "smartadserver.com",
    "doubleverify.com",
    "moatads.com",
    "scorecardresearch.com",
    "quantserve.com",
    "hotjar.com",
    "mixpanel.com",
    "adnxs.com",
    "adsrvr.org",
  ],
};

const ALLOW_HOSTS = new Set([
  "google.com",
  "googleapis.com",
  "gstatic.com",
  "googlevideo.com",
  "gvt1.com",
  "gvt2.com",
  "youtube.com",
  "youtubei.googleapis.com",
  "ytimg.com",
  "youtu.be",
  "youtube-nocookie.com",
  "suggestqueries.google.com",
  "clients1.google.com",
  "clients.l.google.com",
  "encrypted-tbn0.gstatic.com",
  "recaptcha.net",
  "www.recaptcha.net",
  "googletagmanager.com",
  "www.googletagmanager.com",
  "sponsor.ajay.app",
  "returnyoutubedislikeapi.com",
  "bing.com",
  "duckduckgo.com",
  "search.yahoo.com",
  "accounts.firefox.com",
  "firefox.com",
  "services.mozilla.com",
  "cdn.mozilla.net",
  "hcaptcha.com",
  "arkoselabs.com",
  "funcaptcha.com",
  "firefoxusercontent.com",
  "aus5.mozilla.org",
  "widevine.com",
]);

const SEARCH_AI_HOSTS = new Set([
  "gemini.google.com",
  "copilot.microsoft.com",
  "edgeservices.bing.com",
  "sydney.bing.com",
]);

const SEARCH_AI_PATHS = ["/async/folae"];

const VIDEO_AD_PATHS = [
  "/pagead",
  "/ptracking",
  "/api/stats/ads",
  "/api/stats/atr",
  "/get_midroll",
  "/pcs/activeview",
  "/pcs/view",
  "/ad_data",
  "/youtubei/v1/player/ad",
  "/youtubei/v1/next/ad",
  "/adview",
  "/pagead/adview",
  "/pagead/conversion",
  "/pagead/interaction",
  "/pagead/viewthroughconversion",
  "/pagead/1p-user-list",
  "/get_midroll_",
  "/ad_break",
  "/api/stats/qoe?adformat",
  "/get_midroll_info",
  "/youtubei/v1/player/ad_break",
  "/static/doubleclick",
  "/instream/ad",
];

const VIDEO_AD_QUERIES = [
  "oad=",
  "ctier=l",
  "ctier=a",
  "source=youtube_live_ad",
  "yt_pt=oaff",
  "xtags=ac%3dad",
  "xtags=ac=ad",
  "&aitags=",
  "d_ad=",
  "adformat=",
  "adunit=",
];

const AD_OBJECT_KEYS = [
  "adPlacements",
  "playerAds",
  "adSlots",
  "adBreakHeartbeatParams",
  "adParams",
];

const SHARED_PLATFORM_SUFFIXES = [
  "amazonaws.com",
  "jsdelivr.net",
  "azureedge.net",
  "azurewebsites.net",
];

const DEFAULT_VENDORS = Object.keys(VENDOR_HOSTS).join(",");
const LEGACY_VENDORS = "google,microsoft,apple,amazon,meta,twitter,networks";
const LEARNED_FILE = "skyfox-learned.json";
const HEURISTIC_THRESHOLD = 3;
const COOKIEBLOCK_THRESHOLD = 2;
const TRACKING_TYPES = new Set([
  Ci.nsIContentPolicy.TYPE_IMAGE,
  Ci.nsIContentPolicy.TYPE_IMAGESET,
  Ci.nsIContentPolicy.TYPE_PING,
  Ci.nsIContentPolicy.TYPE_CSP_REPORT,
  Ci.nsIContentPolicy.TYPE_BEACON,
]);

function isSharedPlatform(host) {
  host = cleanHost(host);
  if (!host) {
    return false;
  }
  return SHARED_PLATFORM_SUFFIXES.some(
    suffix => host == suffix || host.endsWith("." + suffix)
  );
}

function hostOf(uri) {
  try {
    return uri.asciiHost.toLowerCase();
  } catch (e) {
    return "";
  }
}

function cleanHost(raw) {
  let host = raw.trim().toLowerCase().replace(/^\*\./, "").replace(/\.$/, "");
  if (host.startsWith("www.")) {
    host = host.slice(4);
  }
  if (!/^[a-z0-9.-]+$/.test(host) || !host.includes(".")) {
    return "";
  }
  return host;
}

function pathOf(uri) {
  try {
    return uri.pathQueryRef.toLowerCase();
  } catch (e) {
    try {
      return uri.path.toLowerCase();
    } catch (err) {
      return "";
    }
  }
}

function baseDomain(host) {
  host = cleanHost(host);
  if (!host) {
    return "";
  }
  try {
    return Services.eTLD.getBaseDomainFromHost(host);
  } catch (e) {
    return host;
  }
}

function headerOf(channel, name) {
  try {
    return channel.getResponseHeader(name);
  } catch (e) {
    return "";
  }
}

export const SkyFoxBlock = {
  QueryInterface: ChromeUtils.generateQI(["nsIObserver"]),
  _started: false,
  _hosts: null,
  _learned: new Set(),
  _cookieblock: new Set(),
  _seen: new Map(),
  _saveTimer: null,

  ensureReady() {
    if (!this._hosts) {
      this.rebuild();
    }
  },

  init() {
    if (this._started) {
      return;
    }
    this._started = true;
    this.migrateWindowsDarkMode();
    this.loadLearned();
    Services.obs.addObserver(this, "http-on-opening-request");
    Services.obs.addObserver(this, "http-on-modify-request");
    Services.obs.addObserver(this, "http-on-examine-response");
    Services.obs.addObserver(this, "http-on-examine-cached-response");
    try {
      Services.prefs.addObserver("skyfox.block.", this);
      Services.prefs.addObserver("skyfox.privacy.", this);
      Services.prefs.addObserver("skyfox.protect.", this);
    } catch (e) {}
    try {
      ChromeUtils.registerWindowActor("SkyFoxBlock", {
        child: {
          esModuleURI: "resource:///modules/SkyFoxBlockChild.sys.mjs",
          events: {
            DOMWindowCreated: {},
            DOMDocElementInserted: {},
            DOMContentLoaded: {},
            pageshow: {},
          },
        },
        allFrames: true,
        matches: [
          "*://*.youtube.com/*",
          "*://youtube.com/*",
          "*://youtu.be/*",
          "*://*.youtube-nocookie.com/*",
          "*://*.youtubekids.com/*",
          "*://*.twitch.tv/*",
          "*://twitch.tv/*",
          "*://*.reddit.com/*",
          "*://reddit.com/*",
          "*://*.facebook.com/*",
          "*://facebook.com/*",
          "*://*.x.com/*",
          "*://x.com/*",
          "*://*.twitter.com/*",
          "*://twitter.com/*",
        ],
      });
    } catch (e) {}
    try {
      ChromeUtils.registerWindowActor("SkyFoxPrivacy", {
        child: {
          esModuleURI: "resource:///modules/SkyFoxPrivacyChild.sys.mjs",
          events: {
            DOMContentLoaded: {},
          },
        },
        allFrames: true,
        matches: ["http://*/*", "https://*/*"],
      });
    } catch (e) {}
  },

  uninit() {
    if (!this._started) {
      return;
    }
    this._started = false;
    try {
      Services.obs.removeObserver(this, "http-on-opening-request");
      Services.obs.removeObserver(this, "http-on-modify-request");
      Services.obs.removeObserver(this, "http-on-examine-response");
      Services.obs.removeObserver(this, "http-on-examine-cached-response");
      Services.prefs.removeObserver("skyfox.block.", this);
      Services.prefs.removeObserver("skyfox.privacy.", this);
      Services.prefs.removeObserver("skyfox.protect.", this);
    } catch (e) {}
    this.flushLearned();
    this._hosts = null;
  },

  rebuild() {
    let hosts = new Set();
    if (Services.prefs.getBoolPref(STANDARD_PREF, true)) {
      const { SKYFOX_BLOCK_HOSTS } = ChromeUtils.importESModule(
        "resource:///modules/SkyFoxBlockHosts.sys.mjs"
      );
      for (let host of SKYFOX_BLOCK_HOSTS) {
        hosts.add(host);
      }
    }

    let vendors = Services.prefs.getStringPref(VENDORS_PREF, DEFAULT_VENDORS);
    if (vendors == LEGACY_VENDORS) {
      vendors = DEFAULT_VENDORS;
      try {
        Services.prefs.setStringPref(VENDORS_PREF, vendors);
      } catch (e) {}
    }
    let enabled = new Set(
      vendors
        .split(",")
        .map(v => v.trim())
        .filter(Boolean)
    );
    for (let [id, list] of Object.entries(VENDOR_HOSTS)) {
      if (enabled.has(id)) {
        for (let host of list) {
          hosts.add(host);
        }
      } else {
        for (let host of list) {
          hosts.delete(host);
        }
      }
    }

    for (let line of Services.prefs
      .getStringPref(CUSTOM_PREF, "")
      .split(/[\s,]+/)) {
      let host = cleanHost(line);
      if (host) {
        hosts.add(host);
      }
    }

    for (let host of ALLOW_HOSTS) {
      hosts.delete(host);
    }
    this._hosts = hosts;
  },

  async loadLearned() {
    try {
      let path = PathUtils.join(PathUtils.profileDir, LEARNED_FILE);
      let data = await IOUtils.readJSON(path);
      if (Array.isArray(data?.blocked)) {
        for (let host of data.blocked) {
          let clean = cleanHost(host);
          if (clean && !this.isAllowed(clean)) {
            this._learned.add(clean);
          }
        }
      }
      if (data?.seen && typeof data.seen == "object") {
        for (let [third, firsts] of Object.entries(data.seen)) {
          let clean = cleanHost(third);
          if (!clean || !Array.isArray(firsts)) {
            continue;
          }
          this._seen.set(clean, new Set(firsts.map(cleanHost).filter(Boolean)));
        }
      }
      this.refreshHeuristicSets();
    } catch (e) {}
  },

  scheduleSaveLearned() {
    if (this._saveTimer) {
      return;
    }
    this._saveTimer = true;
    lazySetTimeout(() => {
      this._saveTimer = null;
      this.flushLearned();
    }, 2000);
  },

  async flushLearned() {
    try {
      let seen = {};
      for (let [third, firsts] of this._seen) {
        seen[third] = [...firsts];
      }
      await IOUtils.writeJSON(
        PathUtils.join(PathUtils.profileDir, LEARNED_FILE),
        { blocked: [...this._learned], seen },
        { tmpPath: PathUtils.join(PathUtils.profileDir, LEARNED_FILE + ".tmp") }
      );
    } catch (e) {}
  },

  refreshHeuristicSets() {
    this._cookieblock.clear();
    for (let [third, firsts] of this._seen) {
      if (this.isAllowed(third) || this._learned.has(third)) {
        continue;
      }
      if (firsts.size >= COOKIEBLOCK_THRESHOLD) {
        this._cookieblock.add(third);
      }
    }
  },

  migrateWindowsDarkMode() {
    if (Services.prefs.getBoolPref("skyfox.darkmode.windowsMigrated", false)) {
      return;
    }
    Services.prefs.setBoolPref("skyfox.darkmode.windowsMigrated", true);
    if (!Services.prefs.getBoolPref("skyfox.darkmode.force", true)) {
      return;
    }
    Services.prefs.setIntPref(
      "layout.css.prefers-color-scheme.content-override",
      2
    );
    Services.prefs.setIntPref("browser.display.document_color_use", 0);
    Services.prefs.setIntPref("browser.theme.content-theme", 2);
    Services.prefs.setIntPref("browser.theme.toolbar-theme", 2);
    try {
      Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
      Services.prefs.clearUserPref("browser.display.background_color");
      Services.prefs.clearUserPref("browser.display.foreground_color");
    } catch (e) {}
  },

  observe(subject, topic) {
    if (topic == "nsPref:changed") {
      this.rebuild();
      return;
    }
    if (!Services.prefs.getBoolPref(ENABLED_PREF, true)) {
      return;
    }

    let channel;
    try {
      channel = subject.QueryInterface(Ci.nsIHttpChannel);
    } catch (e) {
      return;
    }

    if (
      topic == "http-on-opening-request" ||
      topic == "http-on-modify-request"
    ) {
      if (this.shouldCancel(channel)) {
        try {
          channel.cancel(this.cancelCode(channel));
        } catch (e) {}
        return;
      }
      if (topic == "http-on-opening-request") {
        return;
      }
      this.stripTrackingHeaders(channel);
      return;
    }

    if (
      topic != "http-on-examine-response" &&
      topic != "http-on-examine-cached-response"
    ) {
      return;
    }
    this.noteThirdParty(channel);
    if (
      !Services.prefs.getBoolPref(VIDEO_PREF, true) ||
      !this.shouldStripYoutube(channel.URI) ||
      !this.responseIsText(channel)
    ) {
      return;
    }
    this.attachAdStripper(channel);
  },

  cancelCode(channel) {
    if (this.isDangerousDocument(channel)) {
      return Cr.NS_ERROR_MALWARE_URI;
    }
    return Cr.NS_BINDING_ABORTED;
  },

  shouldCancel(channel) {
    return this.shouldReject(channel.URI, channel.loadInfo);
  },

  isTelemetryHost(host) {
    host = cleanHost(host);
    return (
      host == "incoming.telemetry.mozilla.org" ||
      host == "telemetry.mozilla.org" ||
      host.endsWith(".telemetry.mozilla.org") ||
      host == "crash-reports.mozilla.com" ||
      host.endsWith(".crash-reports.mozilla.com")
    );
  },

  shouldReject(uri, loadInfo) {
    this.ensureReady();
    if (!uri || (!uri.schemeIs("http") && !uri.schemeIs("https"))) {
      return false;
    }

    let host = hostOf(uri);
    if (this.isTelemetryHost(host)) {
      return true;
    }
    try {
      if (loadInfo?.loadingPrincipal?.isSystemPrincipal) {
        return false;
      }
    } catch (e) {}

    let isDocument =
      loadInfo &&
      loadInfo.externalContentPolicyType === Ci.nsIContentPolicy.TYPE_DOCUMENT;

    if (isDocument) {
      return this.isDangerousDocument({ URI: uri, loadInfo });
    }

    let path = pathOf(uri);
    if (
      path.includes("/complete/search") ||
      path.includes("/osjson.aspx") ||
      path.includes("/ac/?") ||
      path.includes("suggestqueries")
    ) {
      return false;
    }

    if (
      Services.prefs.getBoolPref(VIDEO_PREF, true) &&
      this.isVideoAd(uri, host)
    ) {
      return true;
    }
    if (this.isGoogleDisplayAd(uri, host)) {
      return true;
    }
    if (this.isAllowed(host)) {
      return (
        Services.prefs.getBoolPref(SEARCH_AI_PREF, true) &&
        this.isSearchAi(uri, host)
      );
    }

    if (
      Services.prefs.getBoolPref(SEARCH_AI_PREF, true) &&
      this.isSearchAi(uri, host)
    ) {
      return true;
    }
    return this.hostBlocked(host);
  },

  isDangerousDocument(channel) {
    if (!Services.prefs.getBoolPref(DANGER_PREF, true)) {
      return false;
    }
    let host = cleanHost(hostOf(channel.URI));
    return !!(host && isDangerHost(host) && !this.isAllowed(host));
  },

  isAllowed(host) {
    host = cleanHost(host);
    if (!host) {
      return false;
    }
    let cur = host;
    while (cur) {
      if (ALLOW_HOSTS.has(cur)) {
        return true;
      }
      let dot = cur.indexOf(".");
      if (dot == -1) {
        break;
      }
      cur = cur.slice(dot + 1);
    }
    return false;
  },

  isSearchAi(uri, host) {
    host = cleanHost(host);
    if (SEARCH_AI_HOSTS.has(host)) {
      return true;
    }
    if (host == "bing.com" || host.endsWith(".bing.com")) {
      let path = pathOf(uri);
      return (
        path.includes("/chat") ||
        path.includes("/turing") ||
        path.includes("/sydney")
      );
    }
    if (host == "google.com" || host.endsWith(".google.com")) {
      let path = pathOf(uri);
      return SEARCH_AI_PATHS.some(p => path.includes(p));
    }
    return false;
  },

  isVideoAd(uri, host) {
    host = cleanHost(host);
    let path = pathOf(uri);
    if (
      host == "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host == "youtu.be" ||
      host.endsWith(".youtube-nocookie.com")
    ) {
      return VIDEO_AD_PATHS.some(p => path.includes(p));
    }
    if (host == "googlevideo.com" || host.endsWith(".googlevideo.com")) {
      return VIDEO_AD_QUERIES.some(q => path.includes(q));
    }
    if (host == "twitch.tv" || host.endsWith(".twitch.tv")) {
      return (
        host == "ads.twitch.tv" ||
        host == "ad.twitch.tv" ||
        path.includes("/v1/ads") ||
        path.includes("/ads/v1")
      );
    }
    return false;
  },

  isGoogleDisplayAd(uri, host) {
    host = cleanHost(host);
    if (
      host == "googlesyndication.com" ||
      host.endsWith(".googlesyndication.com") ||
      host == "doubleclick.net" ||
      host.endsWith(".doubleclick.net") ||
      host == "2mdn.net" ||
      host.endsWith(".2mdn.net") ||
      host == "ads.google.com" ||
      host.startsWith("adservice.google.")
    ) {
      return true;
    }
    let path = pathOf(uri);
    return (
      path.includes("/pagead/ads") ||
      path.includes("/pagead/js/adsbygoogle") ||
      path.includes("/aclk?")
    );
  },

  shouldStripYoutube(uri) {
    return this.isYoutubeFeedPayload(uri);
  },

  isYoutubeFeedPayload(uri) {
    let host = hostOf(uri);
    let path = pathOf(uri);
    let youtube =
      host == "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host == "youtubei.googleapis.com" ||
      host.endsWith(".youtube-nocookie.com");
    if (!youtube) {
      return false;
    }
    return (
      path.includes("/youtubei/v1/browse") ||
      path.includes("/youtubei/v1/search") ||
      path.includes("/youtubei/v1/guide")
    );
  },

  responseIsText(channel) {
    let ct = headerOf(channel, "Content-Type").toLowerCase();
    return (
      !ct ||
      ct.includes("json") ||
      ct.includes("html") ||
      ct.includes("javascript") ||
      ct.includes("text/")
    );
  },

  attachAdStripper(channel) {
    try {
      try {
        channel.QueryInterface(Ci.nsIEncodedChannel);
        channel.applyConversion = true;
      } catch (e) {}
      channel.QueryInterface(Ci.nsITraceableChannel);
      let listener = new YoutubeAdStripper();
      listener.next = channel.setNewListener(listener);
    } catch (e) {}
  },

  firstPartyHost(channel) {
    try {
      let li = channel.loadInfo;
      let uris = [
        li?.browsingContext?.top?.currentURI,
        li?.browsingContext?.currentURI,
        li?.loadingPrincipal?.URI,
        channel.referrerInfo?.originalReferrer,
      ];
      for (let uri of uris) {
        let host = hostOf(uri);
        if (host) {
          return cleanHost(host);
        }
      }
    } catch (e) {}
    return "";
  },

  noteThirdParty(channel) {
    if (!Services.prefs.getBoolPref(HEURISTIC_PREF, true)) {
      return;
    }
    let third = cleanHost(hostOf(channel.URI));
    let first = this.firstPartyHost(channel);
    if (
      !third ||
      !first ||
      this.isAllowed(third) ||
      isSharedPlatform(third) ||
      this._learned.has(third)
    ) {
      return;
    }
    if (baseDomain(first) == baseDomain(third)) {
      return;
    }
    let type = channel.loadInfo?.externalContentPolicyType;
    let setCookie = !!headerOf(channel, "Set-Cookie");
    if (!setCookie && (!type || !TRACKING_TYPES.has(type))) {
      return;
    }
    let firsts = this._seen.get(third);
    if (!firsts) {
      firsts = new Set();
      this._seen.set(third, firsts);
    }
    let before = firsts.size;
    firsts.add(baseDomain(first) || first);
    if (firsts.size == before) {
      return;
    }
    if (firsts.size >= HEURISTIC_THRESHOLD) {
      this._learned.add(third);
      this._cookieblock.delete(third);
    }
    this.refreshHeuristicSets();
    this.scheduleSaveLearned();
  },

  stripTrackingHeaders(channel) {
    try {
      if (channel.loadInfo?.loadingPrincipal?.isSystemPrincipal) {
        return;
      }
    } catch (e) {}
    let host = cleanHost(hostOf(channel.URI));
    if (!host || this.isAllowed(host) || this.isTelemetryHost(host)) {
      return;
    }
    if (!this.inSet(this._cookieblock, host) && !this.hostBlocked(host)) {
      return;
    }
    try {
      channel.setRequestHeader("Cookie", "", false);
    } catch (e) {}
    try {
      channel.setRequestHeader("Referer", "", false);
    } catch (e) {}
  },

  inSet(set, host) {
    let cur = cleanHost(host);
    while (cur) {
      if (set.has(cur) && !SHARED_PLATFORM_SUFFIXES.includes(cur)) {
        return true;
      }
      let dot = cur.indexOf(".");
      if (dot == -1) {
        break;
      }
      cur = cur.slice(dot + 1);
      if (cur.indexOf(".") == -1) {
        break;
      }
    }
    return false;
  },

  hostBlocked(host) {
    if (!host || !this._hosts) {
      return false;
    }
    host = cleanHost(host);
    if (!host || this.isAllowed(host)) {
      return false;
    }
    if (this.inSet(this._hosts, host)) {
      return true;
    }
    if (isSharedPlatform(host)) {
      return false;
    }
    if (this.inSet(this._learned, host)) {
      return Services.prefs.getBoolPref(HEURISTIC_PREF, true);
    }
    return false;
  },

  learnedCount() {
    return this._learned.size;
  },
};

const HOME_AD_KEYS = [
  "adSlotRenderer",
  "promotedSparklesWebRenderer",
  "promotedSparklesTextSearchRenderer",
  "promotedVideoRenderer",
  "compactPromotedVideoRenderer",
  "inFeedAdLayoutRenderer",
  "brandVideoShelfRenderer",
  "primetimePromoRenderer",
  "displayAdRenderer",
  "adHoverTextButtonRenderer",
  "brandAdRenderer",
  "videoMastheadAdRenderer",
  "companionAdRenderer",
  "instreamVideoAdRenderer",
  "statementBannerRenderer",
  "adBreakServiceRenderer",
  "reelPlayerAdRenderer",
  "adBreakRenderer",
  "adsEngagementPanelContentRenderer",
  "playerLegacyDesktopWatchAdsRenderer",
  "adPlacementRenderer",
];

function isHomeAdItem(item) {
  if (!item || typeof item != "object") {
    return false;
  }
  if (HOME_AD_KEYS.some(key => key in item)) {
    return true;
  }
  let nested =
    item.richItemRenderer?.content ||
    item.richSectionRenderer?.content ||
    item.itemSectionRenderer;
  if (nested && typeof nested == "object") {
    if (HOME_AD_KEYS.some(key => key in nested)) {
      return true;
    }
    if (nested.content && HOME_AD_KEYS.some(key => key in nested.content)) {
      return true;
    }
  }
  return false;
}

function stripAdObject(obj) {
  if (!obj || typeof obj != "object") {
    return;
  }
  if (Array.isArray(obj)) {
    for (let i = obj.length - 1; i >= 0; i--) {
      if (isHomeAdItem(obj[i])) {
        obj.splice(i, 1);
      } else {
        stripAdObject(obj[i]);
      }
    }
    return;
  }
  for (let key of AD_OBJECT_KEYS) {
    if (key in obj) {
      obj[key] = [];
    }
  }
  for (let key of HOME_AD_KEYS) {
    if (key in obj) {
      delete obj[key];
    }
  }
  if (obj.playerConfig) {
    delete obj.playerConfig.adRequestConfig;
    delete obj.playerConfig.ads;
    delete obj.playerConfig.daiConfig;
  }
  if (obj.adBreakHeartbeatParams) {
    delete obj.adBreakHeartbeatParams;
  }
  if (obj.playerResponse) {
    stripAdObject(obj.playerResponse);
  }
  if (obj.watchNextResponse) {
    stripAdObject(obj.watchNextResponse);
  }
  if (obj.contents) {
    stripAdObject(obj.contents);
  }
  if (obj.onResponseReceivedActions) {
    stripAdObject(obj.onResponseReceivedActions);
  }
  if (obj.onResponseReceivedEndpoints) {
    stripAdObject(obj.onResponseReceivedEndpoints);
  }
  if (obj.frameworkUpdates) {
    stripAdObject(obj.frameworkUpdates);
  }
}

function findJsonEnd(text, start) {
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    let c = text[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (c == "\\") {
        esc = true;
        continue;
      }
      if (c == '"') {
        inStr = false;
      }
      continue;
    }
    if (c == '"') {
      inStr = true;
      continue;
    }
    if (c == "{") {
      depth++;
    } else if (c == "}") {
      depth--;
      if (depth == 0) {
        return i;
      }
    }
  }
  return -1;
}

function stripEmbeddedJson(html, marker) {
  let start = html.indexOf(marker);
  if (start == -1) {
    return html;
  }
  let brace = html.indexOf("{", start);
  if (brace == -1) {
    return html;
  }
  let end = findJsonEnd(html, brace);
  if (end == -1) {
    return html;
  }
  try {
    let json = JSON.parse(html.slice(brace, end + 1));
    stripAdObject(json);
    return html.slice(0, brace) + JSON.stringify(json) + html.slice(end + 1);
  } catch (e) {
    return html;
  }
}

function stripYoutubeAdPayload(text) {
  if (!text) {
    return text;
  }
  text = text.replace(/^\uFEFF/, "").replace(/^\)\]\}(')?\n?/, "");
  let trimmed = text.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      let json = JSON.parse(text);
      stripAdObject(json);
      return JSON.stringify(json);
    } catch (e) {
      return text;
    }
  }
  text = stripEmbeddedJson(text, "ytInitialPlayerResponse");
  return stripEmbeddedJson(text, "ytInitialData");
}

function YoutubeAdStripper() {
  this.chunks = [];
  this.next = null;
}

YoutubeAdStripper.prototype = {
  QueryInterface: ChromeUtils.generateQI([
    "nsIStreamListener",
    "nsIRequestObserver",
  ]),

  onStartRequest(request) {
    this.next?.onStartRequest(request);
  },

  onDataAvailable(request, inputStream, offset, count) {
    let bin = Cc["@mozilla.org/binaryinputstream;1"].createInstance(
      Ci.nsIBinaryInputStream
    );
    bin.setInputStream(inputStream);
    this.chunks.push(bin.readBytes(count));
  },

  onStopRequest(request, status) {
    let data = this.chunks.join("");
    if (Components.isSuccessCode(status)) {
      try {
        try {
          data = decodeURIComponent(escape(data));
        } catch (e) {}
        data = stripYoutubeAdPayload(data);
      } catch (e) {}
    }
    try {
      let stream = Cc["@mozilla.org/io/string-input-stream;1"].createInstance(
        Ci.nsIStringInputStream
      );
      if (stream.setUTF8Data) {
        stream.setUTF8Data(data);
      } else {
        stream.setData(data, data.length);
      }
      try {
        request
          .QueryInterface(Ci.nsIHttpChannel)
          .setResponseHeader("Content-Length", String(data.length), false);
      } catch (e) {}
      this.next?.onDataAvailable(request, stream, 0, data.length);
    } catch (e) {}
    this.next?.onStopRequest(request, status);
  },
};

export function SkyFoxContentPolicy() {}

SkyFoxContentPolicy.prototype = {
  classDescription: "SkyFox request policy",
  contractID: "@skyfox/content-policy;1",
  classID: Components.ID("{7c3e9a12-4b8f-4e6d-9c1a-2f8d0b4e7a31}"),
  QueryInterface: ChromeUtils.generateQI(["nsIContentPolicy"]),

  shouldLoad(contentLocation, loadInfo) {
    try {
      if (!Services.prefs.getBoolPref(ENABLED_PREF, true)) {
        return Ci.nsIContentPolicy.ACCEPT;
      }
      if (SkyFoxBlock.shouldReject(contentLocation, loadInfo)) {
        return Ci.nsIContentPolicy.REJECT_REQUEST;
      }
    } catch (e) {}
    return Ci.nsIContentPolicy.ACCEPT;
  },

  shouldProcess() {
    return Ci.nsIContentPolicy.ACCEPT;
  },
};

function lazySetTimeout(fn, ms) {
  let timer = Cc["@mozilla.org/timer;1"].createInstance(Ci.nsITimer);
  timer.initWithCallback(
    () => {
      fn();
    },
    ms,
    Ci.nsITimer.TYPE_ONE_SHOT
  );
  return timer;
}
