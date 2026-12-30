/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Built-in request blocker. Runs as a content policy in every process and
// as an HTTP observer in the parent process.

import { isDangerHost } from "resource:///modules/SkyFoxDangerHosts.sys.mjs";

const ENABLED_PREF = "skyfox.block.enabled";
const STANDARD_PREF = "skyfox.block.standard";
const VENDORS_PREF = "skyfox.block.vendors";
const CUSTOM_PREF = "skyfox.block.custom";
const ALLOW_SITES_PREF = "skyfox.block.allowSites";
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
  meta: ["an.facebook.com", "pixel.facebook.com", "ads.facebook.com"],
  twitter: [
    "ads-twitter.com",
    "ads.twitter.com",
    "analytics.twitter.com",
    "ads-api.twitter.com",
    "static.ads-twitter.com",
  ],
  twitch: ["ads.twitch.tv", "ad.twitch.tv", "countess.twitch.tv"],
  reddit: ["alb.reddit.com", "events.redditmedia.com", "pixel.reddit.com"],
  tiktok: [
    "ads.tiktok.com",
    "analytics.tiktok.com",
    "analytics-sg.tiktok.com",
    "business-api.tiktok.com",
  ],
  linkedin: ["ads.linkedin.com", "px.ads.linkedin.com", "snap.licdn.com"],
  pinterest: ["ads.pinterest.com", "ct.pinterest.com", "trk.pinterest.com"],
  snapchat: ["tr.snapchat.com", "sc-static.net", "ads.snapchat.com"],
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
  "awswaf.com",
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

const SEARCH_AI_PATHS = [
  "/async/folae",
  "/async/folsrch",
  "/async/folif",
  "/async/folwr",
];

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
  "/ad_break",
  "/api/stats/qoe?adformat",
  "/static/doubleclick",
  "/instream/ad",
];

const SHARED_PLATFORM_SUFFIXES = [
  "amazonaws.com",
  "jsdelivr.net",
  "azureedge.net",
  "azurewebsites.net",
];

const DEFAULT_VENDORS = Object.keys(VENDOR_HOSTS).join(",");
const LEGACY_LEARNED_FILE = "skyfox-learned.json";
const COOKIEBLOCK_THRESHOLD = 2;
const HEURISTIC_LIMIT = 500;
const PREF_BRANCHES = [
  "skyfox.block.",
  "skyfox.privacy.",
  "skyfox.protect.",
  "skyfox.media.",
];
const OBSERVER_TOPICS = [
  "http-on-modify-request",
  "http-on-examine-response",
  "sanitizer-sanitization-complete",
];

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

const CLEAN_HOST = /^[a-z0-9_-][a-z0-9._-]*\.[a-z0-9_-]+$/;

function cleanHost(raw) {
  if (!raw) {
    return "";
  }
  if (CLEAN_HOST.test(raw)) {
    return raw.startsWith("www.") ? raw.slice(4) : raw;
  }
  let host = raw.trim().toLowerCase().replace(/^\*\./, "").replace(/\.$/, "");
  if (host.startsWith("www.")) {
    host = host.slice(4);
  }
  if (!/^[a-z0-9._-]+$/.test(host) || !host.includes(".")) {
    return "";
  }
  return host;
}

function pathOf(uri) {
  try {
    return uri.pathQueryRef.toLowerCase();
  } catch (e) {
    return "";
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

let standardList = null;

// The standard list is searched in place. Building a Set of it in every
// content process costs several megabytes each.
function loadStandardList() {
  if (standardList) {
    return standardList;
  }
  const { SKYFOX_BLOCK_HOSTS: text } = ChromeUtils.importESModule(
    "resource:///modules/SkyFoxBlockHosts.sys.mjs"
  );
  let count = 0;
  for (let i = text.indexOf("\n"); i != -1; i = text.indexOf("\n", i + 1)) {
    count++;
  }
  let starts = new Uint32Array(count + 1);
  let at = 0;
  for (let i = 0; i < count; i++) {
    starts[i] = at;
    at = text.indexOf("\n", at) + 1;
  }
  starts[count] = at;
  standardList = {
    has(host) {
      let lo = 0;
      let hi = count - 1;
      while (lo <= hi) {
        let mid = (lo + hi) >> 1;
        let start = starts[mid];
        let end = starts[mid + 1] - 1;
        let len = end - start;
        let n = Math.min(len, host.length);
        let diff = 0;
        for (let i = 0; i < n; i++) {
          diff = text.charCodeAt(start + i) - host.charCodeAt(i);
          if (diff) {
            break;
          }
        }
        if (!diff) {
          diff = len - host.length;
        }
        if (!diff) {
          return true;
        }
        if (diff < 0) {
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      return false;
    },
  };
  return standardList;
}

export const SkyFoxBlock = {
  QueryInterface: ChromeUtils.generateQI(["nsIObserver"]),
  _started: false,
  _hosts: null,
  _prefs: null,
  _cookieblock: new Set(),
  _seen: new Map(),

  ensureReady() {
    if (!this._hosts) {
      this.rebuild();
      if (
        !this._started &&
        Services.appinfo.processType != Ci.nsIXULRuntime.PROCESS_TYPE_DEFAULT
      ) {
        this._started = true;
        for (let branch of PREF_BRANCHES) {
          Services.prefs.addObserver(branch, this);
        }
      }
    }
  },

  init() {
    if (this._started) {
      return;
    }
    this._started = true;
    try {
      if (Services.prefs.prefIsLocked("toolkit.telemetry.enabled")) {
        Services.prefs.unlockPref("toolkit.telemetry.enabled");
      }
      Services.prefs.setBoolPref("toolkit.telemetry.enabled", false);
    } catch (e) {}
    this.migrateWindowsDarkMode();
    this.migratePrivacy();
    this.migrateVendors();
    IOUtils.remove(PathUtils.join(PathUtils.profileDir, LEGACY_LEARNED_FILE), {
      ignoreAbsent: true,
    }).catch(Cu.reportError);
    for (let topic of OBSERVER_TOPICS) {
      Services.obs.addObserver(this, topic);
    }
    for (let branch of PREF_BRANCHES) {
      Services.prefs.addObserver(branch, this);
    }
    try {
      ChromeUtils.registerWindowActor("SkyFoxBlock", {
        parent: {
          esModuleURI: "resource:///modules/SkyFoxBlockParent.sys.mjs",
        },
        child: {
          esModuleURI: "resource:///modules/SkyFoxBlockChild.sys.mjs",
          events: {
            DOMDocElementInserted: {},
          },
        },
        allFrames: true,
        safeForUntrustedWebProcess: true,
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
          "https://x.com/*",
          "https://twitter.com/*",
          "https://www.twitter.com/*",
        ],
      });
    } catch (e) {
      Cu.reportError(e);
    }
    try {
      ChromeUtils.registerWindowActor("SkyFoxVolume", {
        parent: {
          esModuleURI: "resource:///modules/SkyFoxVolumeParent.sys.mjs",
        },
        child: {
          esModuleURI: "resource:///modules/SkyFoxVolumeChild.sys.mjs",
          events: {
            DOMDocElementInserted: {},
          },
        },
        allFrames: true,
        safeForUntrustedWebProcess: true,
        matches: ["http://*/*", "https://*/*"],
      });
    } catch (e) {
      Cu.reportError(e);
    }
    if (Services.appinfo.processType == Ci.nsIXULRuntime.PROCESS_TYPE_DEFAULT) {
      this.applyProtection();
    }
    try {
      ChromeUtils.registerWindowActor("SkyFoxPrivacy", {
        child: {
          esModuleURI: "resource:///modules/SkyFoxPrivacyChild.sys.mjs",
          events: {
            DOMDocElementInserted: {},
            DOMContentLoaded: {},
          },
        },
        allFrames: false,
        safeForUntrustedWebProcess: true,
        matches: ["http://*/*", "https://*/*"],
      });
    } catch (e) {
      Cu.reportError(e);
    }
  },

  uninit() {
    if (!this._started) {
      return;
    }
    this._started = false;
    for (let topic of OBSERVER_TOPICS) {
      Services.obs.removeObserver(this, topic);
    }
    for (let branch of PREF_BRANCHES) {
      Services.prefs.removeObserver(branch, this);
    }
    try {
      ChromeUtils.unregisterWindowActor("SkyFoxBlock");
      ChromeUtils.unregisterWindowActor("SkyFoxVolume");
      ChromeUtils.unregisterWindowActor("SkyFoxPrivacy");
    } catch (e) {}
    this._hosts = null;
  },

  rebuild() {
    let standard = Services.prefs.getBoolPref(STANDARD_PREF, true)
      ? loadStandardList()
      : null;
    let removed = new Set(ALLOW_HOSTS);
    let hosts = {
      has: host => !!standard && !removed.has(host) && standard.has(host),
    };
    let explicit = new Set();

    let vendors = Services.prefs.getStringPref(VENDORS_PREF, DEFAULT_VENDORS);
    let enabled = new Set(
      vendors
        .split(",")
        .map(v => v.trim())
        .filter(Boolean)
    );
    for (let [id, list] of Object.entries(VENDOR_HOSTS)) {
      if (enabled.has(id)) {
        for (let host of list) {
          explicit.add(host);
        }
      } else {
        for (let host of list) {
          removed.add(host);
        }
      }
    }

    for (let line of Services.prefs
      .getStringPref(CUSTOM_PREF, "")
      .split(/[\s,]+/)) {
      let host = cleanHost(line);
      if (host) {
        explicit.add(host);
      }
    }

    for (let host of ALLOW_HOSTS) {
      explicit.delete(host);
    }
    this._hosts = hosts;
    this._explicit = explicit;
    this._allowSites = new Set();
    for (let line of Services.prefs
      .getStringPref(ALLOW_SITES_PREF, "")
      .split(/[\s,]+/)) {
      let host = cleanHost(line.replace(/^https?:\/\//i, "").split("/")[0]);
      if (host) {
        this._allowSites.add(host);
      }
    }
    this._prefs = {
      ads: Services.prefs.getBoolPref(ENABLED_PREF, true),
      danger: Services.prefs.getBoolPref(DANGER_PREF, true),
      video: Services.prefs.getBoolPref(VIDEO_PREF, true),
      searchAi: Services.prefs.getBoolPref(SEARCH_AI_PREF, true),
      webrtc: Services.prefs.getBoolPref("skyfox.protect.webrtc", false),
      battery: Services.prefs.getBoolPref("skyfox.protect.battery", true),
      gamepad: Services.prefs.getBoolPref("skyfox.protect.gamepad", false),
      pdf: Services.prefs.getBoolPref("skyfox.protect.pdf", true),
      heuristics: Services.prefs.getBoolPref(HEURISTIC_PREF, true),
      google: enabled.has("google"),
    };
    if (Services.appinfo.processType == Ci.nsIXULRuntime.PROCESS_TYPE_DEFAULT) {
      this.applyProtection();
    }
  },

  applyProtection() {
    try {
      Services.prefs.setBoolPref(
        "media.peerconnection.enabled",
        !Services.prefs.getBoolPref("skyfox.protect.webrtc", false)
      );
      Services.prefs.setBoolPref(
        "dom.battery.enabled",
        !Services.prefs.getBoolPref("skyfox.protect.battery", true)
      );
      Services.prefs.setBoolPref(
        "dom.gamepad.enabled",
        !Services.prefs.getBoolPref("skyfox.protect.gamepad", false)
      );
      this.applyPdfSandbox(
        Services.prefs.getBoolPref("skyfox.protect.pdf", true)
      );
    } catch (e) {
      Cu.reportError(e);
    }
  },

  setLockedBoolPref(pref, value, lock) {
    try {
      if (Services.prefs.prefIsLocked(pref)) {
        Services.prefs.unlockPref(pref);
      }
      Services.prefs.setBoolPref(pref, value);
      if (lock) {
        Services.prefs.lockPref(pref);
      }
    } catch (e) {
      Cu.reportError(e);
    }
  },

  applyPdfSandbox(lockPdf) {
    // Keep PDFs in the sandboxed viewer. handleOctetStream must stay on,
    // otherwise those files download and can open in another PDF app.
    this.setLockedBoolPref("pdfjs.disabled", false, lockPdf);
    this.setLockedBoolPref("pdfjs.handleOctetStream", true, lockPdf);
    this.setLockedBoolPref("pdfjs.enableScripting", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableXfa", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableHWA", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableWebGPU", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableAutoLinking", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableSplitMerge", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableMerge", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableSignatureEditor", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enableUpdatedAddImage", !lockPdf, lockPdf);
    this.setLockedBoolPref("pdfjs.enablePermissions", false, lockPdf);
    this.setLockedBoolPref("pdfjs.enableAltText", false, lockPdf);
    this.setLockedBoolPref("pdfjs.enableAltTextModelDownload", false, lockPdf);
    this.setLockedBoolPref("pdfjs.enableGuessAltText", false, lockPdf);
    this.setLockedBoolPref(
      "pdfjs.enableNewAltTextWhenAddingImage",
      false,
      lockPdf
    );
    this.setLockedBoolPref("pdfjs.enableSignatureVerification", false, lockPdf);
    this.setLockedBoolPref(
      "browser.download.openInSystemViewerContextMenuItem",
      !lockPdf,
      lockPdf
    );
    this.setLockedBoolPref(
      "browser.download.alwaysOpenInSystemViewerContextMenuItem",
      !lockPdf,
      lockPdf
    );
    if (lockPdf) {
      this.keepPdfInViewer();
    }
  },

  keepPdfInViewer() {
    try {
      let mime = Cc["@mozilla.org/mime;1"].getService(Ci.nsIMIMEService);
      let handler = mime.getFromTypeAndExtension("application/pdf", "pdf");
      handler.alwaysAskBeforeHandling = false;
      handler.preferredAction = Ci.nsIHandlerInfo.handleInternally;
      Cc["@mozilla.org/uriloader/handler-service;1"]
        .getService(Ci.nsIHandlerService)
        .store(handler);
    } catch (e) {
      Cu.reportError(e);
    }
  },

  migrateVendors() {
    if (Services.prefs.getBoolPref("skyfox.block.vendorsMigrated", false)) {
      return;
    }
    Services.prefs.setBoolPref("skyfox.block.vendorsMigrated", true);
    let current = Services.prefs
      .getStringPref(VENDORS_PREF, DEFAULT_VENDORS)
      .split(",")
      .map(v => v.trim())
      .filter(Boolean);
    let next = new Set(current);
    for (let id of ["tiktok", "linkedin", "pinterest", "snapchat"]) {
      next.add(id);
    }
    Services.prefs.setStringPref(
      VENDORS_PREF,
      Object.keys(VENDOR_HOSTS)
        .filter(id => next.has(id))
        .join(",")
    );
  },

  migratePrivacy() {
    if (Services.prefs.getBoolPref("skyfox.privacy.strictMigrated", false)) {
      return;
    }
    Services.prefs.setBoolPref("skyfox.privacy.strictMigrated", true);
    if (
      Services.prefs.getStringPref("browser.contentblocking.category", "") ==
      "standard"
    ) {
      let { ContentBlockingPrefs } = ChromeUtils.importESModule(
        "moz-src:///browser/components/protections/ContentBlockingPrefs.sys.mjs"
      );
      ContentBlockingPrefs.switchingCategory = true;
      try {
        Services.prefs.clearUserPref("browser.contentblocking.category");
        ContentBlockingPrefs.setPrefExpectations();
        ContentBlockingPrefs.setPrefsToCategory("strict", null, false);
      } finally {
        ContentBlockingPrefs.switchingCategory = false;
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
    if (topic == "sanitizer-sanitization-complete") {
      this._cookieblock.clear();
      this._seen.clear();
      return;
    }

    let channel;
    try {
      channel = subject.QueryInterface(Ci.nsIHttpChannel);
    } catch (e) {
      return;
    }

    if (topic == "http-on-modify-request") {
      this.rewriteSearchAi(channel);
      if (this.shouldCancel(channel)) {
        try {
          channel.cancel(this.cancelCode(channel));
        } catch (e) {}
        return;
      }
      if (this._cookieblock.size) {
        this.stripTrackingHeaders(channel);
      }
      return;
    }

    if (topic == "http-on-examine-response") {
      this.noteThirdParty(channel);
    }
  },

  cancelCode(channel) {
    if (this.isDangerous(hostOf(channel.URI))) {
      return Cr.NS_ERROR_MALWARE_URI;
    }
    return Cr.NS_BINDING_ABORTED;
  },

  rewriteSearchAi(channel) {
    this.ensureReady();
    if (!this._prefs.searchAi) {
      return;
    }
    try {
      if (channel.loadInfo?.loadingPrincipal?.isSystemPrincipal) {
        return;
      }
      if (
        channel.loadInfo?.externalContentPolicyType !==
        Ci.nsIContentPolicy.TYPE_DOCUMENT
      ) {
        return;
      }
      let next = this.plainSearchURI(channel.URI);
      if (next) {
        channel.redirectTo(next);
      }
    } catch (e) {}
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
    if (!uri || (!uri.schemeIs("http") && !uri.schemeIs("https"))) {
      return false;
    }
    this.ensureReady();

    let host = hostOf(uri);
    if (this.isTelemetryHost(host)) {
      return true;
    }
    try {
      if (loadInfo?.loadingPrincipal?.isSystemPrincipal) {
        return false;
      }
    } catch (e) {}

    host = cleanHost(host);
    if (!host) {
      return false;
    }
    if (this.isDangerous(host)) {
      return true;
    }
    if (this.siteAllowsAds(this.pageHost(loadInfo))) {
      return false;
    }

    let path = pathOf(uri);
    let documentLoad =
      loadInfo?.externalContentPolicyType === Ci.nsIContentPolicy.TYPE_DOCUMENT;
    if (
      this._prefs.searchAi &&
      !documentLoad &&
      this.isSearchAi(path, host, uri)
    ) {
      return true;
    }
    if (!this._prefs.ads || documentLoad) {
      return false;
    }

    if (this._prefs.video && this.isVideoAd(path, host)) {
      return true;
    }
    if (this._prefs.google && this.isGoogleDisplayAd(path, host)) {
      return true;
    }
    return this.hostBlocked(host);
  },

  isDangerous(host) {
    host = cleanHost(host);
    return !!(
      host &&
      this._prefs?.danger &&
      isDangerHost(host) &&
      !this.isAllowed(host)
    );
  },

  pageHost(loadInfo) {
    try {
      let uris = [
        loadInfo?.browsingContext?.top?.currentURI,
        loadInfo?.loadingPrincipal?.URI,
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

  siteAllowsAds(host) {
    host = cleanHost(host);
    if (!host || !this._allowSites) {
      return false;
    }
    let cur = host;
    while (cur) {
      if (this._allowSites.has(cur)) {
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

  isSearchAi(path, host, uri) {
    if (SEARCH_AI_HOSTS.has(host)) {
      return true;
    }
    if (host == "bing.com" || host.endsWith(".bing.com")) {
      return (
        path.includes("/chat") ||
        path.includes("/turing") ||
        path.includes("/sydney") ||
        path.includes("/copilot")
      );
    }
    if (this.isGoogleHost(host)) {
      return (
        SEARCH_AI_PATHS.some(p => path.includes(p)) ||
        path.includes("asearch=arc")
      );
    }
    return false;
  },

  isGoogleHost(host) {
    return /(^|\.)google\.[a-z.]+$/.test(host);
  },

  plainSearchURI(uri) {
    if (!uri?.schemeIs("https") && !uri?.schemeIs("http")) {
      return null;
    }
    let host = cleanHost(hostOf(uri));
    if (!this.isGoogleHost(host)) {
      return null;
    }
    let path = "";
    try {
      path = uri.filePath;
    } catch (e) {
      return null;
    }
    if (path != "/search") {
      return null;
    }
    let params;
    try {
      let query = uri.query || "";
      params = new URLSearchParams(
        query.startsWith("?") ? query.slice(1) : query
      );
    } catch (e) {
      return null;
    }
    if (!params.get("q")) {
      return null;
    }
    let changed = false;
    if (params.get("udm") == "50") {
      params.delete("udm");
      changed = true;
    }
    if (!params.has("udm") && !params.has("tbm")) {
      params.set("udm", "14");
      changed = true;
    }
    if (!changed) {
      return null;
    }
    try {
      return Services.io.newURI(
        uri.prePath + uri.filePath + "?" + params.toString()
      );
    } catch (e) {
      return null;
    }
  },

  isVideoAd(path, host) {
    if (
      host == "youtube.com" ||
      host.endsWith(".youtube.com") ||
      host == "youtu.be" ||
      host.endsWith(".youtube-nocookie.com")
    ) {
      return VIDEO_AD_PATHS.some(p => path.includes(p));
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

  isGoogleDisplayAd(path, host) {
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
    return (
      path.includes("/pagead/ads") ||
      path.includes("/pagead/js/adsbygoogle") ||
      path.includes("/aclk?")
    );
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

  // Heuristics only withhold cookies from third parties that set them across
  // several sites. Nothing is persisted or hard-blocked, so a page cannot
  // poison the list into taking another site down.
  noteThirdParty(channel) {
    this.ensureReady();
    if (!this._prefs.heuristics) {
      return;
    }
    let loadInfo = channel.loadInfo;
    if (
      !loadInfo ||
      loadInfo.originAttributes.privateBrowsingId ||
      loadInfo.loadingPrincipal?.isSystemPrincipal ||
      !loadInfo.isThirdPartyContextToTopWindow
    ) {
      return;
    }
    if (!headerOf(channel, "Set-Cookie")) {
      return;
    }
    let third = cleanHost(hostOf(channel.URI));
    let first = this.firstPartyHost(channel);
    if (
      !third ||
      !first ||
      this._cookieblock.has(third) ||
      this.isAllowed(third) ||
      isSharedPlatform(third)
    ) {
      return;
    }
    let firstSite = baseDomain(first) || first;
    if (firstSite == baseDomain(third)) {
      return;
    }
    let firsts = this._seen.get(third);
    if (!firsts) {
      if (this._seen.size >= HEURISTIC_LIMIT) {
        this._seen.delete(this._seen.keys().next().value);
      }
      firsts = new Set();
      this._seen.set(third, firsts);
    }
    firsts.add(firstSite);
    if (firsts.size >= COOKIEBLOCK_THRESHOLD) {
      this._cookieblock.add(third);
      if (this._cookieblock.size > HEURISTIC_LIMIT) {
        this._cookieblock.delete(this._cookieblock.values().next().value);
      }
      this._seen.delete(third);
    }
  },

  stripTrackingHeaders(channel) {
    try {
      let loadInfo = channel.loadInfo;
      if (
        !this._prefs?.heuristics ||
        loadInfo?.loadingPrincipal?.isSystemPrincipal ||
        !loadInfo?.isThirdPartyContextToTopWindow
      ) {
        return;
      }
    } catch (e) {
      return;
    }
    let host = cleanHost(hostOf(channel.URI));
    if (!host || !this._cookieblock.has(host) || this.isAllowed(host)) {
      return;
    }
    try {
      channel.setRequestHeader("Cookie", "", false);
    } catch (e) {}
    try {
      channel.setRequestHeader("Referer", "", false);
    } catch (e) {}
  },

  hostBlocked(host) {
    if (!host || !this._hosts) {
      return false;
    }
    host = cleanHost(host);
    if (!host) {
      return false;
    }
    // An explicitly chosen subdomain (such as bat.bing.com) wins over an
    // allowed parent domain; the standard list never does.
    let allowed = this.isAllowed(host);
    let cur = host;
    while (cur) {
      if (ALLOW_HOSTS.has(cur)) {
        return false;
      }
      if (this._explicit.has(cur)) {
        return true;
      }
      if (
        !allowed &&
        this._hosts.has(cur) &&
        !SHARED_PLATFORM_SUFFIXES.includes(cur)
      ) {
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
};

export function SkyFoxContentPolicy() {}

SkyFoxContentPolicy.prototype = {
  classDescription: "SkyFox request policy",
  contractID: "@skyfox/content-policy;1",
  classID: Components.ID("{7c3e9a12-4b8f-4e6d-9c1a-2f8d0b4e7a31}"),
  QueryInterface: ChromeUtils.generateQI(["nsIContentPolicy"]),

  shouldLoad(contentLocation, loadInfo) {
    try {
      // Top-level documents are left to the HTTP observer so dangerous
      // sites get the malware error page.
      if (
        loadInfo?.externalContentPolicyType ===
        Ci.nsIContentPolicy.TYPE_DOCUMENT
      ) {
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
