/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const SKIP_BUTTONS = [
  ".ytp-skip-ad-button",
  ".ytp-ad-skip-button",
  ".ytp-ad-skip-button-modern",
  ".ytp-ad-skip-button-container button",
  ".ytp-ad-overlay-close-button",
  "button.ytp-skip-ad-button",
  ".ytp-skip-ad-button__text",
  ".ytp-ad-skip-button-text",
  "button[id^='skip-button']",
];

const HIDE_SELECTORS = [
  "ytd-ad-slot-renderer",
  "ytd-display-ad-renderer",
  "ytd-promoted-sparkles-web-renderer",
  "ytd-promoted-sparkles-text-search-renderer",
  "ytd-promoted-video-renderer",
  "ytd-compact-promoted-item-renderer",
  "ytd-in-feed-ad-layout-renderer",
  "ytd-brand-video-shelf-renderer",
  "ytd-merch-shelf-renderer",
  "ytd-player-legacy-desktop-watch-ads-renderer",
  "ytd-banner-promo-renderer",
  "ytd-statement-banner-renderer",
  "ytd-primetime-promo-renderer",
  "ytd-feed-nudge-renderer",
  "ytd-video-masthead-ad-v3-renderer",
  "ytd-search-pyv-renderer",
  "ytd-ad-slot-renderer",
  "ytm-promoted-sparkles-web-renderer",
  "ytm-companion-ad-renderer",
  "ytd-enforcement-message-view-model",
  "#masthead-ad",
  "#player-ads",
  "#offer-module",
  ".ytp-paid-content-overlay",
  ".ytp-suggested-action",
  ".ytp-ad-overlay-container",
  ".ytp-ad-text-overlay",
  ".ytp-ad-player-overlay",
  ".ytp-ad-module",
  "ytd-rich-item-renderer:has(ytd-ad-slot-renderer)",
  "ytd-rich-item-renderer:has(ytd-display-ad-renderer)",
  "ytd-rich-item-renderer:has(ytd-promoted-sparkles-web-renderer)",
  "ytd-rich-item-renderer:has(.ytwAdBadgeViewModelHost)",
  "ytd-rich-item-renderer:has(.badge-style-type-ad)",
  "ytd-rich-item-renderer:has([aria-label='Sponsored'])",
  "ytd-rich-item-renderer:has([aria-label='Sponsored. '])",
  "ytd-rich-shelf-renderer:has(ytd-promoted-sparkles-web-renderer)",
  "yt-lockup-view-model:has(.ytwAdBadgeViewModelHost)",
  "yt-lockup-view-model:has(.badge-shape-wiz--thumbnail-badge)",
  "ytd-engagement-panel-section-list-renderer[target-id='engagement-panel-ads']",
];

const TWITCH_SKIP = [
  "button[data-a-target='player-overlay-skip-ad']",
  "button[data-a-target='player-skip-ad-button']",
  "[data-a-target='video-ad-countdown'] button",
];

const SITE_HIDE = {
  twitch: [
    ".video-ads",
    ".player-ad-overlay",
    "[data-a-target='video-ad-label']",
    "[data-a-target='video-ad-countdown']",
    "[data-test-selector='ad-banner-default-component']",
    "[data-a-target='player-overlay-click-handler']:has([data-a-target='video-ad-label'])",
  ],
  reddit: [
    "shreddit-ad-post",
    "shreddit-comments-page-ad",
    "[data-testid='promoted-post']",
    ".promotedlink",
    "aside.promoted",
    "article:has([data-promoted='true'])",
    "div[id^='t3_'][data-promoted='true']",
  ],
  facebook: [
    "div[role='article']:has(a[aria-label='Sponsored'])",
    "div[role='article']:has(span[aria-label='Sponsored'])",
    "div[data-pagelet*='FeedUnit']:has([aria-label='Sponsored'])",
  ],
  twitter: [
    "[data-testid='placementTracking']",
    "div[data-testid='cellInnerDiv']:has([data-testid='promotedIndicator'])",
    "div[data-testid='cellInnerDiv']:has([data-testid='placementTracking'])",
  ],
};

const FEED_SCAN = {
  reddit: [
    "shreddit-post, shreddit-ad-post, article, .promotedlink, [data-testid='post-container']",
    "[data-testid='ad-post'], [data-promoted='true'], .promoted-tag, shreddit-ad-post",
  ],
  facebook: [
    "div[role='article']",
    "a[aria-label='Sponsored'], span[aria-label='Sponsored']",
  ],
  twitter: [
    "div[data-testid='cellInnerDiv']",
    "[data-testid='promotedIndicator'], [data-testid='placementTracking']",
  ],
};

const SPONSOR_CATEGORIES = ["sponsor", "selfpromo", "interaction"];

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
  "videoMastheadAdRenderer",
  "companionAdRenderer",
  "instreamVideoAdRenderer",
  "adBreakServiceRenderer",
  "reelPlayerAdRenderer",
  "playerLegacyDesktopWatchAdsRenderer",
  "adPlacementRenderer",
];

const HOOK_URL = "resource:///modules/SkyFoxVideoHook.js";
let gHookScript = null;
ChromeUtils.compileScript(HOOK_URL)
  .then(script => {
    gHookScript = script;
  })
  .catch(() => {});

function installHookSync(win) {
  let raw = Cu.waiveXrays(win);
  if (raw.__sfVideoHook) {
    return true;
  }
  if (gHookScript) {
    gHookScript.executeInGlobal(raw);
    return true;
  }
  Services.scriptloader.loadSubScript(HOOK_URL, raw);
  return true;
}

function stripAds(obj) {
  if (!obj || typeof obj != "object") {
    return;
  }
  if (Array.isArray(obj)) {
    for (let i = obj.length - 1; i >= 0; i--) {
      let item = obj[i];
      if (item && HOME_AD_KEYS.some(key => key in item)) {
        obj.splice(i, 1);
      } else {
        stripAds(item);
      }
    }
    return;
  }
  try {
    for (let key of [
      "adPlacements",
      "playerAds",
      "adSlots",
      "adBreakHeartbeatParams",
      "adParams",
    ]) {
      if (key in obj) {
        obj[key] = [];
      }
    }
    if (obj.playerResponse) {
      stripAds(obj.playerResponse);
    }
    if (obj.watchNextResponse) {
      stripAds(obj.watchNextResponse);
    }
    if (obj.contents) {
      stripAds(obj.contents);
    }
    if (obj.onResponseReceivedActions) {
      stripAds(obj.onResponseReceivedActions);
    }
  } catch (e) {}
}

function videoIdFromWin(win) {
  try {
    let url = new win.URL(win.location.href);
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.replace(/^\//, "").split("/")[0];
    }
    return url.searchParams.get("v") || "";
  } catch (e) {
    return "";
  }
}

function formatCount(n) {
  if (n >= 1e6) {
    return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  }
  if (n >= 1e3) {
    return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  }
  return String(n);
}

function siteKind(win) {
  let host = "";
  try {
    host = win.location.hostname.toLowerCase();
  } catch (e) {
    return "";
  }
  if (
    host == "youtu.be" ||
    host.endsWith(".youtube.com") ||
    host == "youtube.com" ||
    host.endsWith(".youtube-nocookie.com") ||
    host.endsWith(".youtubekids.com")
  ) {
    return "youtube";
  }
  if (host == "twitch.tv" || host.endsWith(".twitch.tv")) {
    return "twitch";
  }
  if (host == "reddit.com" || host.endsWith(".reddit.com")) {
    return "reddit";
  }
  if (host == "facebook.com" || host.endsWith(".facebook.com")) {
    return "facebook";
  }
  if (
    host == "x.com" ||
    host.endsWith(".x.com") ||
    host == "twitter.com" ||
    host.endsWith(".twitter.com")
  ) {
    return "twitter";
  }
  return "";
}

export class SkyFoxBlockChild extends JSWindowActorChild {
  #timer = null;
  #videoId = "";
  #segments = [];
  #dislikes = null;
  #hooked = false;
  #observed = false;
  #kind = "";

  handleEvent(event) {
    let win = this.contentWindow;
    if (!win) {
      return;
    }
    this.#kind = siteKind(win);
    if (this.#kind == "youtube") {
      this.#handleYoutube(event, win);
      return;
    }
    if (!this.#kind || event.type == "DOMWindowCreated") {
      return;
    }
    if (!win.document?.documentElement) {
      return;
    }
    this.#injectSiteStyle(win.document, this.#kind);
    if (this.#kind == "twitch") {
      this.#armSite(win);
    } else {
      this.#hideFeedAds(win.document, this.#kind);
    }
  }

  #handleYoutube(event, win) {
    if (event.type == "DOMWindowCreated" || event.type == "DOMDocElementInserted") {
      this.#installPageHooks(win);
      if (event.type == "DOMWindowCreated") {
        return;
      }
    }
    if (!win.document?.documentElement) {
      return;
    }
    this.#installPageHooks(win);
    this.#stripInitial(win);
    this.#injectHideStyle(win.document);
    this.#loadVideoData(win);
    this.#arm(win);
    if (!this.#observed) {
      this.#observed = true;
      let root =
        win.document.querySelector("ytd-app, ytm-app") ||
        win.document.documentElement;
      let obs = new win.MutationObserver(() => this.#arm(win));
      obs.observe(root, {
        childList: true,
        subtree: false,
      });
      win.addEventListener("yt-navigate-finish", () => {
        this.#stripInitial(win);
        this.#loadVideoData(win);
        this.#arm(win);
      });
    }
  }

  #installPageHooks(win) {
    if (!Services.prefs.getBoolPref("skyfox.block.videoAds", true)) {
      return;
    }
    try {
      this.#hooked = installHookSync(win);
    } catch (e) {
      this.#hooked = false;
    }
  }

  #stripInitial(win) {
    if (!Services.prefs.getBoolPref("skyfox.block.videoAds", true)) {
      return;
    }
    try {
      let raw = Cu.waiveXrays(win);
      stripAds(raw.ytInitialPlayerResponse);
      stripAds(raw.ytInitialData);
    } catch (e) {}
  }

  #injectHideStyle(doc) {
    if (doc.getElementById("skyfox-yt-hide")) {
      return;
    }
    let style = doc.createElement("style");
    style.id = "skyfox-yt-hide";
    style.textContent =
      HIDE_SELECTORS.join(",") +
      "{display:none !important;visibility:hidden !important;height:0 !important;margin:0 !important;padding:0 !important;}";
    doc.documentElement.appendChild(style);
  }

  #injectSiteStyle(doc, kind) {
    let id = "skyfox-site-hide";
    if (doc.getElementById(id)) {
      return;
    }
    let sels = SITE_HIDE[kind];
    if (!sels?.length) {
      return;
    }
    let style = doc.createElement("style");
    style.id = id;
    style.textContent =
      sels.join(",") +
      "{display:none !important;visibility:hidden !important;height:0 !important;margin:0 !important;padding:0 !important;}";
    doc.documentElement.appendChild(style);
  }

  #armSite(win) {
    if (this.#timer) {
      return;
    }
    this.#timer = win.setTimeout(() => {
      this.#timer = null;
      this.#tickSite(win);
    }, 1500);
  }

  #tickSite(win) {
    let doc = win.document;
    if (!doc || !this.#kind) {
      return;
    }
    if (!Services.prefs.getBoolPref("skyfox.block.videoAds", true)) {
      return;
    }
    if (this.#kind == "twitch") {
      this.#killTwitchAd(doc);
    } else {
      this.#hideFeedAds(doc, this.#kind);
    }
    this.#armSite(win);
  }

  #killTwitchAd(doc) {
    for (let sel of TWITCH_SKIP) {
      try {
        doc.querySelector(sel)?.click();
      } catch (e) {}
    }
  }

  #hideFeedAds(doc, kind) {
    let scan = FEED_SCAN[kind];
    if (!scan) {
      return;
    }
    for (let node of doc.querySelectorAll(scan[0])) {
      if (node.dataset.skyfoxHidden == "1") {
        continue;
      }
      if (node.matches(scan[1]) || node.querySelector(scan[1])) {
        node.dataset.skyfoxHidden = "1";
        node.style.setProperty("display", "none", "important");
      }
    }
  }

  #loadVideoData(win) {
    let id = videoIdFromWin(win);
    if (id == this.#videoId) {
      return;
    }
    this.#videoId = id;
    this.#segments = [];
    this.#dislikes = null;
    if (id) {
      this.#loadSegments(id);
      this.#loadDislikes(id);
    }
  }

  #loadSegments(id) {
    if (!Services.prefs.getBoolPref("skyfox.block.sponsors", true)) {
      return;
    }
    let url =
      "https://sponsor.ajay.app/api/skipSegments?videoID=" +
      encodeURIComponent(id) +
      "&categories=" +
      encodeURIComponent(JSON.stringify(SPONSOR_CATEGORIES));
    fetch(url)
      .then(res => (res.ok ? res.json() : []))
      .then(data => {
        if (!Array.isArray(data) || this.#videoId != id) {
          return;
        }
        this.#segments = data
          .map(item => ({
            start: Number(item.segment?.[0]),
            end: Number(item.segment?.[1]),
          }))
          .filter(seg => Number.isFinite(seg.start) && Number.isFinite(seg.end));
      })
      .catch(() => {});
  }

  #loadDislikes(id) {
    if (!Services.prefs.getBoolPref("skyfox.youtube.dislikes", true)) {
      return;
    }
    fetch(
      "https://returnyoutubedislikeapi.com/votes?videoId=" +
        encodeURIComponent(id)
    )
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!data || this.#videoId != id) {
          return;
        }
        let count = Number(data.dislikes);
        if (Number.isFinite(count)) {
          this.#dislikes = count;
        }
      })
      .catch(() => {});
  }

  #arm(win) {
    if (this.#timer) {
      return;
    }
    this.#timer = win.setTimeout(() => {
      this.#timer = null;
      this.#tick(win);
    }, this.#adShowing(win.document) ? 80 : 1000);
  }

  #adShowing(doc) {
    return !!doc?.querySelector(
      ".html5-video-player.ad-showing, .html5-video-player.ad-interrupting"
    );
  }

  #tick(win) {
    let doc = win.document;
    if (!doc) {
      return;
    }
    if (Services.prefs.getBoolPref("skyfox.block.videoAds", true)) {
      this.#killPlayerAd(doc);
      this.#dismissIdle(doc);
    }
    if (
      Services.prefs.getBoolPref("skyfox.block.sponsors", true) &&
      this.#segments.length
    ) {
      let video = doc.querySelector(
        "video.html5-main-video, .html5-video-player:not(.ad-showing) video"
      );
      let t = video?.currentTime;
      if (Number.isFinite(t)) {
        for (let seg of this.#segments) {
          if (t >= seg.start && t < seg.end - 0.2) {
            try {
              video.currentTime = seg.end;
            } catch (e) {}
            break;
          }
        }
      }
    }
    if (
      Services.prefs.getBoolPref("skyfox.youtube.dislikes", true) &&
      this.#dislikes != null
    ) {
      this.#applyDislikes(doc);
    }
    this.#arm(win);
  }

  #killPlayerAd(doc) {
    for (let sel of SKIP_BUTTONS) {
      try {
        doc.querySelector(sel)?.click();
      } catch (e) {}
    }
    let player = doc.querySelector(
      ".html5-video-player.ad-showing, .html5-video-player.ad-interrupting"
    );
    if (!player) {
      return;
    }
    let main = player.querySelector("video.html5-main-video");
    for (let ad of player.querySelectorAll("video")) {
      if (ad == main || ad.classList.contains("html5-main-video")) {
        continue;
      }
      try {
        ad.muted = true;
        ad.volume = 0;
        if (ad.duration && Number.isFinite(ad.duration)) {
          ad.currentTime = Math.max(ad.duration - 0.1, ad.currentTime);
        } else if (Number.isFinite(ad.currentTime)) {
          ad.currentTime += 10;
        }
        ad.playbackRate = 16;
      } catch (e) {}
    }
    try {
      if (main && main.paused) {
        let play = main.play();
        if (play && play.catch) {
          play.catch(() => {});
        }
      }
    } catch (e) {}
  }

  #dismissIdle(doc) {
    let dialog = doc.querySelector("yt-confirm-dialog-renderer");
    if (!dialog) {
      return;
    }
    let text = (dialog.textContent || "").toLowerCase();
    if (!text.includes("continue watching") && !text.includes("video paused")) {
      return;
    }
    try {
      dialog.querySelector("#confirm-button button, #confirm-button")?.click();
    } catch (e) {}
  }

  #applyDislikes(doc) {
    let btn =
      doc.querySelector("dislike-button-view-model button") ||
      doc.querySelector(
        "#top-level-buttons-computed button[aria-label*='islike' i]"
      ) ||
      doc.querySelector("button[aria-label*='Dislike']");
    if (!btn) {
      return;
    }
    let label = formatCount(this.#dislikes);
    let text =
      btn.querySelector(".yt-spec-button-shape-next__button-text-content") ||
      btn.querySelector(".yt-core-attributed-string");
    if (text) {
      text.textContent = label;
      return;
    }
    let existing = btn.querySelector("#skyfox-dislike-count");
    if (existing) {
      existing.textContent = label;
      return;
    }
    let span = doc.createElement("span");
    span.id = "skyfox-dislike-count";
    span.textContent = label;
    span.style.marginInlineStart = "6px";
    btn.appendChild(span);
  }
}
