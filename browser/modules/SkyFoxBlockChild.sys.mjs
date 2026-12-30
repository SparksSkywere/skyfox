/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Site-specific ad handling for YouTube, Twitch, Reddit and Facebook.

const SKIP_BUTTONS =
  ".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-ad-skip-button-container button, button[id^='skip-button']";

const HIDE_SELECTORS = [
  "ytd-ad-slot-renderer",
  "ytd-display-ad-renderer",
  "ytd-promoted-sparkles-web-renderer",
  "ytd-promoted-sparkles-text-search-renderer",
  "ytd-promoted-video-renderer",
  "ytd-compact-promoted-item-renderer",
  "ytd-in-feed-ad-layout-renderer",
  "ytd-brand-video-shelf-renderer",
  "ytd-player-legacy-desktop-watch-ads-renderer",
  "ytd-banner-promo-renderer",
  "ytd-statement-banner-renderer",
  "ytd-primetime-promo-renderer",
  "ytd-feed-nudge-renderer",
  "ytd-video-masthead-ad-v3-renderer",
  "ytd-search-pyv-renderer",
  "ytm-promoted-sparkles-web-renderer",
  "ytm-companion-ad-renderer",
  "ytd-enforcement-message-view-model",
  "#masthead-ad",
  "#player-ads",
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
  "ytd-engagement-panel-section-list-renderer[target-id='engagement-panel-ads']",
];

const SPONSOR_SELECTORS = [
  ".ytp-suggested-action",
  "ytd-merch-shelf-renderer",
  "#offer-module",
];

const TWITCH_SKIP =
  "button[data-a-target='player-overlay-skip-ad'], button[data-a-target='player-skip-ad-button'], [data-a-target='video-ad-countdown'] button";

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
};

// Runs with the page's own privileges. It is serialized into a sandbox, so
// it must stay self-contained.
function installVideoHook(win) {
  const PLAYER_KEYS = [
    "adPlacements",
    "playerAds",
    "adSlots",
    "adBreakHeartbeatParams",
  ];
  const AD_KEYS = [
    "adSlotRenderer",
    "adPlacementRenderer",
    "adSlotRendererPlaceholder",
    "promotedSparklesWebRenderer",
    "promotedSparklesTextSearchRenderer",
    "promotedVideoRenderer",
    "compactPromotedVideoRenderer",
    "compactPromotedItemRenderer",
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
    "adHoverTextButtonRenderer",
    "brandAdRenderer",
    "statementBannerRenderer",
    "adsEngagementPanelContentRenderer",
  ];
  const CONTAINERS = [
    "contents",
    "content",
    "items",
    "results",
    "continuationItems",
    "response",
    "playerResponse",
    "watchNextResponse",
    "onResponseReceivedActions",
    "onResponseReceivedEndpoints",
    "onResponseReceivedCommands",
    "twoColumnBrowseResultsRenderer",
    "twoColumnWatchNextResults",
    "twoColumnSearchResultsRenderer",
    "primaryContents",
    "secondaryContents",
    "secondaryResults",
    "richGridRenderer",
    "sectionListRenderer",
    "itemSectionRenderer",
    "shelfRenderer",
    "expandedShelfContentsRenderer",
    "horizontalListRenderer",
    "verticalListRenderer",
    "tabs",
    "tabRenderer",
    "richSectionRenderer",
    "appendContinuationItemsAction",
    "reloadContinuationItemsCommand",
    "engagementPanels",
  ];
  const pageJSON = win.JSON;
  const parse = pageJSON.parse;
  const stringify = pageJSON.stringify;
  const hasOwn = Object.prototype.hasOwnProperty;
  const NO_AD_PARAMS = ["eAFgAQ", "8AUB"];
  const sessions = new Map();
  const desktop = win.location.hostname == "www.youtube.com" && win.top === win;
  let defaultLevel = 0;
  let lastRequested = "";

  function isPremium() {
    const logo =
      win.ytInitialData?.topbar?.desktopTopbarRenderer?.logo?.topbarLogoRenderer
        ?.iconImage?.iconType ||
      win.document.getElementById("masthead")?.getAttribute("logo-type");
    return logo == "YOUTUBE_PREMIUM_LOGO";
  }

  function session(id) {
    let s = sessions.get(id);
    if (!s) {
      s = { level: defaultLevel, requests: 0, since: Date.now() };
      sessions.set(id, s);
      if (sessions.size > 30) {
        sessions.delete(sessions.keys().next().value);
      }
    }
    return s;
  }

  function rewriteRequest(body) {
    if (
      typeof body != "string" ||
      body[0] != "{" ||
      !body.includes('"contentPlaybackContext"')
    ) {
      return body;
    }
    try {
      const obj = parse.call(pageJSON, body);
      const client = obj?.context?.client;
      const req = obj?.playerRequest || obj;
      const ctx = req?.playbackContext?.contentPlaybackContext;
      if (
        client?.clientName != "WEB" ||
        !ctx ||
        !req.videoId ||
        /INLINE|PREVIEW|SHORTS|EMBED/i.test(client.clientScreen || "") ||
        /^(YAHI|oAEB|8AUB|eAFgAQ)/.test(req.params || "") ||
        (ctx.currentUrl || client.mainAppWebInfo?.graftUrl || "").includes(
          "/shorts/"
        ) ||
        isPremium()
      ) {
        return body;
      }
      const s = session(req.videoId);
      const now = Date.now();
      if (now - s.since > 5000) {
        s.requests = 0;
        s.since = now;
      }
      if (++s.requests > 8 && s.level < NO_AD_PARAMS.length) {
        s.level++;
        s.requests = 0;
      }
      if (s.level >= NO_AD_PARAMS.length) {
        return body;
      }
      req.params = NO_AD_PARAMS[s.level];
      s.applied = true;
      lastRequested = req.videoId;
      return stringify(obj);
    } catch (e) {
      return body;
    }
  }

  function reloadVideo(id, force) {
    const doc = win.document;
    if (doc.hidden) {
      doc.addEventListener("visibilitychange", () => reloadVideo(id, force), {
        once: true,
      });
      return;
    }
    const player = doc.getElementById("movie_player");
    const response = player?.getPlayerResponse?.();
    if (
      !player?.loadVideoById ||
      !(
        response?.videoDetails?.videoId == id ||
        (force &&
          !response?.videoDetails &&
          new win.URL(win.location.href).searchParams.get("v") == id)
      )
    ) {
      return false;
    }
    const video = player.querySelector("video");
    const failed = response?.playabilityStatus?.status != "OK";
    if (!force && !failed && video?.buffered.length) {
      return true;
    }
    const start =
      response?.playerConfig?.playbackStartConfig?.startSeconds ||
      parseInt(new win.URL(win.location.href).searchParams.get("t"), 10) ||
      Math.floor(video?.currentTime || 0);
    const volume = player.getVolume?.();
    player.loadVideoById(id, start);
    if (volume >= 0 && volume < 100) {
      later(0, () => {
        if (player.getVolume() != volume) {
          player.setVolume(volume);
        }
      });
    }
    return true;
  }

  const setTimer = win.setTimeout;
  function later(ms, fn) {
    setTimer.call(win, fn, ms);
  }

  function retryColdLoad(id, tries = 0) {
    if (tries > 40) {
      return;
    }
    later(100, () => {
      if (reloadVideo(id) === false) {
        retryColdLoad(id, tries + 1);
      }
    });
  }

  function fixResponse(obj) {
    const id =
      obj.videoDetails?.videoId ||
      (obj.playabilityStatus?.status != "OK" ? lastRequested : "");
    const s = desktop && id ? sessions.get(id) : null;
    if (!s?.applied) {
      return false;
    }
    const status = obj.playabilityStatus?.status;
    if (status && status != "OK") {
      s.level = NO_AD_PARAMS.length;
      s.applied = false;
      later(300, () => reloadVideo(id, true));
      return false;
    }
    if ((obj.adPlacements || obj.adSlots) && s.level < NO_AD_PARAMS.length) {
      s.level++;
      s.requests = 0;
      s.applied = false;
      defaultLevel = s.level;
      later(300, () => reloadVideo(id, true));
      return false;
    }
    const audio = obj.playerConfig?.audioConfig;
    if (audio?.muteOnStart) {
      delete audio.muteOnStart;
      return true;
    }
    return false;
  }

  function hasAdKey(obj) {
    for (const key of AD_KEYS) {
      if (hasOwn.call(obj, key)) {
        return true;
      }
    }
    return false;
  }

  function isAd(item) {
    if (!item || typeof item !== "object") {
      return false;
    }
    if (hasAdKey(item)) {
      return true;
    }
    const nested =
      item.richItemRenderer?.content || item.richSectionRenderer?.content;
    return !!nested && typeof nested === "object" && hasAdKey(nested);
  }

  function strip(obj, depth = 0) {
    if (!obj || typeof obj !== "object" || depth > 40) {
      return false;
    }
    let changed = false;
    if (Array.isArray(obj)) {
      for (let i = obj.length - 1; i >= 0; i--) {
        if (isAd(obj[i])) {
          obj.splice(i, 1);
          changed = true;
        } else if (strip(obj[i], depth + 1)) {
          changed = true;
        }
      }
      return changed;
    }
    if (obj.playabilityStatus || obj.streamingData || obj.videoDetails) {
      if (fixResponse(obj)) {
        changed = true;
      }
      for (const key of PLAYER_KEYS) {
        if (hasOwn.call(obj, key)) {
          delete obj[key];
          changed = true;
        }
      }
    } else if (Array.isArray(obj.adPlacements)) {
      delete obj.adPlacements;
      changed = true;
    }
    for (const key of CONTAINERS) {
      const child = hasOwn.call(obj, key) ? obj[key] : null;
      if (child && typeof child === "object" && strip(child, depth + 1)) {
        changed = true;
      }
    }
    return changed;
  }

  function safeStrip(obj) {
    try {
      return strip(obj);
    } catch (e) {
      return false;
    }
  }

  function trap(name) {
    let value = win[name];
    if (value) {
      safeStrip(value);
    }
    const existing = Object.getOwnPropertyDescriptor(win, name);
    if (existing && !existing.configurable) {
      return;
    }
    Object.defineProperty(win, name, {
      configurable: true,
      enumerable: true,
      get() {
        return value;
      },
      set(next) {
        if (desktop && name == "ytInitialPlayerResponse") {
          try {
            const id = next?.videoDetails?.videoId;
            if (id && (next.adPlacements || next.adSlots) && !isPremium()) {
              retryColdLoad(id);
            }
          } catch (e) {}
        }
        safeStrip(next);
        value = next;
      },
    });
  }

  trap("ytInitialPlayerResponse");
  trap("ytInitialData");

  const MARKER =
    /"(?:playabilityStatus|adPlacements|playerAds|adSlots|adBreakHeartbeatParams|adSlotRenderer|adPlacementRenderer|promoted|compactPromoted|inFeedAdLayoutRenderer|brandVideoShelfRenderer|primetimePromoRenderer|displayAdRenderer|videoMastheadAdRenderer|companionAdRenderer|instreamVideoAdRenderer|adBreakServiceRenderer|reelPlayerAdRenderer|playerLegacyDesktopWatchAdsRenderer|adHoverTextButtonRenderer|brandAdRenderer|statementBannerRenderer|adsEngagementPanelContentRenderer)/;
  const API = /\/youtubei\/v1\//;

  function cleanBody(body) {
    if (typeof body !== "string" || !MARKER.test(body)) {
      return body;
    }
    const prefix = body.startsWith(")]}'\n") ? ")]}'\n" : "";
    try {
      const obj = parse.call(pageJSON, body.slice(prefix.length));
      return safeStrip(obj) ? prefix + stringify(obj) : body;
    } catch (e) {
      return body;
    }
  }

  function replace(target, name, value) {
    const desc = Object.getOwnPropertyDescriptor(target, name);
    if (desc && (desc.writable || desc.configurable)) {
      Object.defineProperty(target, name, { ...desc, value });
    }
  }

  if (desktop && win.TextEncoder) {
    const encoder = win.TextEncoder.prototype;
    const encode = encoder.encode;
    replace(
      encoder,
      "encode",
      {
        encode(input) {
          return encode.call(this, rewriteRequest(input));
        },
      }.encode
    );
  }

  replace(
    pageJSON,
    "parse",
    {
      parse(text, reviver) {
        const obj = parse.call(pageJSON, text, reviver);
        if (
          typeof text === "string" &&
          text.length > 200 &&
          MARKER.test(text)
        ) {
          safeStrip(obj);
        }
        return obj;
      },
    }.parse
  );

  const responseProto = win.Response.prototype;
  const json = responseProto.json;
  replace(
    responseProto,
    "json",
    {
      json() {
        const promise = json.call(this);
        if (!API.test(this.url || "")) {
          return promise;
        }
        return promise.then(obj => {
          safeStrip(obj);
          return obj;
        });
      },
    }.json
  );

  const textOf = responseProto.text;
  replace(
    responseProto,
    "text",
    {
      text() {
        const promise = textOf.call(this);
        if (!API.test(this.url || "")) {
          return promise;
        }
        return promise.then(cleanBody);
      },
    }.text
  );
}

const HOOK_SOURCE = `(${installVideoHook})(__skyfoxWin);`;

const LISTEN = { capture: true, passive: true, mozSystemGroup: true };
const sheets = new Map();

function sheetService() {
  return Cc["@mozilla.org/content/style-sheet-service;1"].getService(
    Ci.nsIStyleSheetService
  );
}

function addSheet(win, key, selectors) {
  let sss = sheetService();
  let sheet = sheets.get(key);
  if (!sheet) {
    let css = selectors.join(",") + "{display:none !important;}";
    sheet = sss.preloadSheet(
      Services.io.newURI(
        "data:text/css;charset=utf-8," + encodeURIComponent(css)
      ),
      sss.USER_SHEET
    );
    sheets.set(key, sheet);
  }
  win.windowUtils.addSheet(sheet, win.windowUtils.USER_SHEET);
}

function pref(name) {
  return Services.prefs.getBoolPref(name, true);
}

function installHook(win) {
  let sandbox = Cu.Sandbox(win, {
    sandboxName: "SkyFox video hook",
    sandboxPrototype: win,
    sameZoneAs: win,
    wantXrays: false,
  });
  Cu.waiveXrays(sandbox).__skyfoxWin = win;
  Cu.evalInSandbox(HOOK_SOURCE, sandbox);
}

function videoIdFromWin(win) {
  try {
    let url = new URL(win.location.href);
    if (url.pathname != "/watch") {
      return "";
    }
    let id = url.searchParams.get("v") || "";
    return /^[\w-]{11}$/.test(id) ? id : "";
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
  let on = domain => host == domain || host.endsWith("." + domain);
  if (
    host == "youtu.be" ||
    on("youtube.com") ||
    on("youtube-nocookie.com") ||
    on("youtubekids.com")
  ) {
    return "youtube";
  }
  if (on("twitch.tv")) {
    return "twitch";
  }
  if (on("reddit.com")) {
    return "reddit";
  }
  if (on("facebook.com")) {
    return "facebook";
  }
  if (host == "x.com" || host == "twitter.com" || host == "www.twitter.com") {
    return "x";
  }
  return "";
}

const INPUT_EVENTS = [
  "pointerdown",
  "pointerup",
  "pointercancel",
  "click",
  "keydown",
  "input",
  "wheel",
];
const MEDIA_EVENTS = [
  "loadstart",
  "loadedmetadata",
  "canplay",
  "play",
  "playing",
];
const VOLUME_CONTROL =
  ".ytp-volume-area, .ytp-volume-panel, [aria-label*='olume' i], [data-testid*='olume' i], input[type='range'], [role='slider']";

function percentOf(value) {
  let n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n) : -1;
}

// Keeps the volume the user picked on YouTube and X. Sites that start a new
// video at full volume get that level back.
class VolumeKeeper {
  #actor;
  #win;
  #site;
  #percent = -1;
  #input = 0;
  #control = false;
  #held = false;
  #loads = new WeakMap();
  #saveTimer = 0;
  #pending = false;

  constructor(actor, win, site) {
    this.#actor = actor;
    this.#win = win;
    this.#site = site;
    this.#percent = this.#saved();
    if (this.#percent < 0) {
      this.#percent = this.#siteVolume();
      if (this.#percent >= 0 && this.#percent < 100) {
        this.#record(this.#percent);
      }
    } else {
      this.#writeSiteVolume(this.#percent);
    }
    for (let type of INPUT_EVENTS) {
      win.addEventListener(type, this, LISTEN);
    }
    for (let type of MEDIA_EVENTS) {
      win.addEventListener(type, this, LISTEN);
    }
    win.addEventListener("volumechange", this, LISTEN);
    win.addEventListener("pagehide", this, LISTEN);
  }

  destroy() {
    this.#flush();
  }

  #saved() {
    return percentOf(
      Services.prefs.getIntPref("skyfox.media.volume." + this.#site, -1)
    );
  }

  #siteVolume() {
    try {
      let store = this.#win.localStorage;
      if (this.#site == "youtube") {
        let entries = [
          store.getItem("yt-player-volume"),
          this.#win.sessionStorage.getItem("yt-player-volume"),
        ]
          .filter(Boolean)
          .map(raw => JSON.parse(raw))
          .sort((a, b) => (b.creation || 0) - (a.creation || 0));
        return entries.length
          ? percentOf(JSON.parse(entries[0].data).volume)
          : -1;
      }
      let raw = store.getItem("x-video:volume") ?? store.getItem("volume");
      return raw == null || raw == "" ? -1 : percentOf(Number(raw) * 100);
    } catch (e) {
      return -1;
    }
  }

  #writeSiteVolume(percent) {
    try {
      let store = this.#win.localStorage;
      if (this.#site == "youtube") {
        let now = Date.now();
        let muted = false;
        try {
          muted = !!JSON.parse(
            JSON.parse(store.getItem("yt-player-volume")).data
          ).muted;
        } catch (e) {}
        let data = JSON.stringify({ volume: percent, muted });
        store.setItem(
          "yt-player-volume",
          JSON.stringify({
            data,
            expiration: now + 30 * 864e5,
            creation: now,
          })
        );
        if (this.#win.sessionStorage.getItem("yt-player-volume")) {
          this.#win.sessionStorage.setItem(
            "yt-player-volume",
            JSON.stringify({ data, creation: now })
          );
        }
        return;
      }
      let value = String(percent / 100);
      store.setItem("volume", value);
      if (store.getItem("x-video:volume") != null) {
        store.setItem("x-video:volume", value);
      }
    } catch (e) {}
  }

  #player(video) {
    if (this.#site != "youtube") {
      return null;
    }
    let player = video.closest(".html5-video-player");
    let api = player?.wrappedJSObject;
    return typeof api?.setVolume == "function" &&
      typeof api.getVolume == "function"
      ? api
      : null;
  }

  #eligible(video) {
    if (video?.localName != "video") {
      return false;
    }
    if (this.#site == "youtube") {
      let player = video.closest(".html5-video-player");
      return (
        !!player &&
        !player.classList.contains("ad-showing") &&
        !video.closest("#inline-preview-player, .ytd-video-preview")
      );
    }
    return true;
  }

  #read(video) {
    try {
      let api = this.#player(video);
      return percentOf(api ? api.getVolume() : video.volume * 100);
    } catch (e) {
      return -1;
    }
  }

  #sync() {
    let saved = this.#saved();
    if (saved >= 0 && !this.#pending) {
      this.#percent = saved;
    }
  }

  #apply(video) {
    this.#sync();
    if (this.#percent < 0 || this.#percent >= 100) {
      return;
    }
    if (this.#read(video) < 100) {
      return;
    }
    try {
      let api = this.#player(video);
      if (api) {
        api.setVolume(this.#percent);
      } else {
        video.volume = this.#percent / 100;
      }
    } catch (e) {}
    if (this.#siteVolume() != this.#percent) {
      this.#writeSiteVolume(this.#percent);
    }
  }

  #record(percent) {
    this.#percent = percent;
    this.#pending = true;
    if (this.#saveTimer) {
      this.#win.clearTimeout(this.#saveTimer);
    }
    this.#saveTimer = this.#win.setTimeout(() => this.#flush(), 400);
  }

  #flush() {
    if (!this.#saveTimer) {
      return;
    }
    try {
      this.#win.clearTimeout(this.#saveTimer);
    } catch (e) {}
    this.#saveTimer = 0;
    this.#writeSiteVolume(this.#percent);
    try {
      this.#actor.sendAsyncMessage("volume", this.#percent);
    } catch (e) {}
    // Keep the local value until the parent has written the pref back.
    try {
      this.#win.setTimeout(() => {
        if (!this.#saveTimer) {
          this.#pending = false;
        }
      }, 1000);
    } catch (e) {
      this.#pending = false;
    }
  }

  #onInput(event, now) {
    if (!event.isTrusted) {
      return;
    }
    if (event.type == "pointercancel") {
      this.#held = false;
      return;
    }
    let target = event.composedTarget || event.target;
    let control =
      !!target?.closest?.(VOLUME_CONTROL) ||
      (event.type == "keydown" &&
        (event.key == "ArrowUp" || event.key == "ArrowDown") &&
        !!target?.closest?.(
          ".html5-video-player, [data-testid='videoPlayer'], [data-testid='videoComponent']"
        ));
    if (event.type == "pointerdown") {
      this.#held = true;
      this.#control = control;
    } else if (event.type == "pointerup") {
      this.#control = this.#control || control;
      this.#held = false;
    } else {
      this.#control = control || (this.#held && this.#control);
    }
    this.#input = now;
  }

  #byUser(video, state, percent, now) {
    let settled = now - state.at > 1000;
    if (video.isCloningElementVisually && settled) {
      return percent < 100 || Math.abs(percent - state.last) <= 10;
    }
    if (this.#input < state.at) {
      return false;
    }
    let recent = now - this.#input < (this.#held ? 10000 : 1500);
    if (!recent) {
      return false;
    }
    if (this.#control) {
      return true;
    }
    // A jump straight to full volume is how these sites reset a player.
    return settled && (percent < 100 || percent - state.last <= 10);
  }

  handleEvent(event) {
    let now = Date.now();
    if (event.type == "pagehide") {
      this.#flush();
      return;
    }
    if (INPUT_EVENTS.includes(event.type)) {
      this.#onInput(event, now);
      return;
    }
    let video = event.target;
    if (!this.#eligible(video)) {
      return;
    }
    let state = this.#loads.get(video);
    if (event.type == "loadstart") {
      state = { at: now, last: this.#read(video) };
      this.#loads.set(video, state);
    } else if (!state) {
      state = { at: 0, last: this.#percent };
      this.#loads.set(video, state);
    }
    if (event.type != "volumechange") {
      this.#apply(video);
      state.last = this.#read(video);
      return;
    }
    let percent = this.#read(video);
    if (percent < 0) {
      return;
    }
    this.#sync();
    if (percent != this.#percent && this.#byUser(video, state, percent, now)) {
      if (this.#held) {
        this.#control = true;
      }
      this.#record(percent);
    } else {
      this.#apply(video);
    }
    state.last = this.#read(video);
  }
}

export class SkyFoxBlockChild extends JSWindowActorChild {
  #kind = "";
  #videoId = "";
  #segments = [];
  #dislikes = null;
  #lastSlow = 0;
  #videoAds = false;
  #volume = null;

  handleEvent(event) {
    let win = this.contentWindow;
    if (!win) {
      return;
    }
    if (event.type == "DOMDocElementInserted") {
      if (event.target == this.document) {
        this.#keepVolume(win);
        if (pref("skyfox.block.enabled")) {
          this.#setup(win);
        }
      }
      return;
    }
    if (this.#kind == "youtube") {
      this.#onYoutube(win, event);
    } else if (this.#kind == "twitch" && event.type == "timeupdate") {
      if (this.#throttle()) {
        win.document?.querySelector(TWITCH_SKIP)?.click();
      }
    }
  }

  didDestroy() {
    this.#volume?.destroy();
    this.#volume = null;
    this.#segments = [];
    this.#dislikes = null;
    this.#videoId = "";
  }

  #keepVolume(win) {
    let site = siteKind(win);
    if (
      this.#volume ||
      (site != "youtube" && site != "x") ||
      this.browsingContext != this.browsingContext?.top ||
      this.browsingContext.usePrivateBrowsing ||
      !pref("skyfox.media.rememberVolume")
    ) {
      return;
    }
    if (
      site == "youtube" &&
      !/(^|\.)youtube\.com$/.test(win.location.hostname)
    ) {
      return;
    }
    try {
      this.#volume = new VolumeKeeper(this, win, site);
    } catch (e) {
      Cu.reportError(e);
    }
  }

  #throttle() {
    let now = Date.now();
    if (now - this.#lastSlow < 1000) {
      return false;
    }
    this.#lastSlow = now;
    return true;
  }

  #setup(win) {
    this.#kind = siteKind(win);
    if (!this.#kind || this.#kind == "x") {
      this.#kind = "";
      return;
    }
    this.#videoAds = pref("skyfox.block.videoAds");
    try {
      if (this.#kind != "youtube") {
        addSheet(win, this.#kind, SITE_HIDE[this.#kind]);
        if (this.#kind == "twitch" && this.#videoAds) {
          win.addEventListener("timeupdate", this, LISTEN);
        }
        return;
      }
      if (this.#videoAds) {
        addSheet(win, "youtube", HIDE_SELECTORS);
        installHook(win);
      }
      if (pref("skyfox.block.sponsors")) {
        addSheet(win, "sponsors", SPONSOR_SELECTORS);
      }
    } catch (e) {
      Cu.reportError(e);
    }
    if (this.#kind != "youtube") {
      return;
    }
    for (let type of [
      "timeupdate",
      "loadedmetadata",
      "play",
      "pause",
      "DOMContentLoaded",
    ]) {
      win.addEventListener(type, this, LISTEN);
    }
    win.addEventListener(
      "yt-navigate-finish",
      this,
      { capture: true, passive: true },
      true
    );
    this.#syncVideo(win);
  }

  #onYoutube(win, event) {
    let document = this.document;
    if (!document) {
      return;
    }
    if (
      event.type == "yt-navigate-finish" ||
      event.type == "DOMContentLoaded"
    ) {
      this.#syncVideo(win);
      return;
    }
    let video = event.target;
    if (video?.localName != "video") {
      return;
    }
    if (event.type == "loadedmetadata") {
      this.#syncVideo(win);
    }
    let player = video.closest(".html5-video-player");
    if (
      this.#videoAds &&
      player &&
      (player.classList.contains("ad-showing") ||
        player.classList.contains("ad-interrupting"))
    ) {
      player.querySelector(SKIP_BUTTONS)?.click();
      return;
    }
    if (event.type == "pause") {
      if (this.#videoAds) {
        win.setTimeout(() => this.#dismissIdle(), 500);
      }
      return;
    }
    if (this.#segments.length) {
      let t = video.currentTime;
      for (let seg of this.#segments) {
        if (!seg.skipped && t >= seg.start && t < seg.end - 0.25) {
          seg.skipped = true;
          video.currentTime = Number.isFinite(video.duration)
            ? Math.min(seg.end, video.duration)
            : seg.end;
          break;
        }
      }
    }
    if (this.#dislikes != null && this.#throttle()) {
      this.#applyDislikes(document);
    }
  }

  #syncVideo(win) {
    if (this.browsingContext != this.browsingContext?.top) {
      return;
    }
    let id = videoIdFromWin(win);
    if (id == this.#videoId) {
      return;
    }
    this.#videoId = id;
    this.#segments = [];
    this.#dislikes = null;
    if (!id) {
      return;
    }
    let jobs = [];
    if (pref("skyfox.block.sponsors")) {
      jobs.push(
        this.sendQuery("segments", id).then(segments => {
          if (this.#videoId == id && Array.isArray(segments)) {
            this.#segments = segments;
          }
        })
      );
    }
    if (pref("skyfox.youtube.dislikes")) {
      jobs.push(
        this.sendQuery("dislikes", id).then(count => {
          if (this.#videoId == id && Number.isFinite(count)) {
            this.#dislikes = count;
            this.#applyDislikes(this.document);
          }
        })
      );
    }
    for (let job of jobs) {
      job.catch(() => {});
    }
  }

  #dismissIdle() {
    let dialog = this.document?.querySelector("yt-confirm-dialog-renderer");
    if (!dialog || !dialog.getClientRects().length) {
      return;
    }
    let text = (dialog.textContent || "").toLowerCase();
    if (!text.includes("continue watching") && !text.includes("video paused")) {
      return;
    }
    dialog.querySelector("#confirm-button button, #confirm-button")?.click();
  }

  #applyDislikes(document) {
    if (!document) {
      return;
    }
    let btn =
      document.querySelector(
        "ytd-watch-metadata dislike-button-view-model button"
      ) ||
      document.querySelector(
        "#top-level-buttons-computed button[aria-label*='islike' i]"
      );
    if (!btn) {
      return;
    }
    let label = formatCount(this.#dislikes);
    let text =
      btn.querySelector(".skyfox-dislike-count") ||
      btn.querySelector(".yt-spec-button-shape-next__button-text-content") ||
      btn.querySelector(".ytSpecButtonShapeNextButtonTextContent");
    if (!text) {
      text = document.createElement("span");
      text.className = "skyfox-dislike-count";
      text.style.marginInlineStart = "6px";
      btn.appendChild(text);
    }
    if (text.textContent != label) {
      text.textContent = label;
    }
  }
}
