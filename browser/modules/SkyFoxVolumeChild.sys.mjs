/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Remembers the volume chosen on each site and restores it when a player
// starts the next item at a different level.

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
  ".ytp-volume-area, .ytp-volume-panel, .ytp-volume-slider, [aria-label*='olume' i], [data-testid*='olume' i], input[type='range'], [role='slider']";
const PLAYER =
  "video, audio, .html5-video-player, [data-testid='videoPlayer'], [data-testid='videoComponent']";
const LISTEN = { capture: true, passive: true };

function percentOf(value) {
  let n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n) : -1;
}

function siteKey(win) {
  let host = "";
  try {
    host = win.location.hostname.toLowerCase().replace(/\.$/, "");
  } catch (e) {
    return "";
  }
  if (host.startsWith("www.")) {
    host = host.slice(4);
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
  if (on("x.com") || on("twitter.com")) {
    return "x";
  }
  return /^[a-z0-9.-]+\.[a-z0-9.-]+$/.test(host) ? host : "";
}

function readVolumes() {
  try {
    let data = JSON.parse(
      Services.prefs.getStringPref("skyfox.media.volumes", "{}")
    );
    return data && typeof data == "object" ? data : {};
  } catch (e) {
    return {};
  }
}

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
      if (this.#percent >= 0) {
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
    let stored = percentOf(readVolumes()[this.#site]);
    if (stored >= 0) {
      return stored;
    }
    if (this.#site == "youtube" || this.#site == "x") {
      return percentOf(
        Services.prefs.getIntPref("skyfox.media.volume." + this.#site, -1)
      );
    }
    return -1;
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
      if (this.#site == "x") {
        let raw = store.getItem("x-video:volume") ?? store.getItem("volume");
        return raw == null || raw == "" ? -1 : percentOf(Number(raw) * 100);
      }
    } catch (e) {}
    return -1;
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
      if (this.#site == "x") {
        let value = String(percent / 100);
        store.setItem("volume", value);
        if (store.getItem("x-video:volume") != null) {
          store.setItem("x-video:volume", value);
        }
      }
    } catch (e) {}
  }

  #player(media) {
    if (this.#site != "youtube" || media.localName != "video") {
      return null;
    }
    let player = media.closest(".html5-video-player");
    let api = player?.wrappedJSObject;
    return typeof api?.setVolume == "function" &&
      typeof api.getVolume == "function"
      ? api
      : null;
  }

  #eligible(media) {
    if (media?.localName != "video" && media?.localName != "audio") {
      return false;
    }
    if (this.#site == "youtube" && media.localName == "video") {
      let player = media.closest(".html5-video-player");
      return (
        !!player &&
        !player.classList.contains("ad-showing") &&
        !media.closest("#inline-preview-player, .ytd-video-preview")
      );
    }
    return true;
  }

  #read(media) {
    try {
      let api = this.#player(media);
      return percentOf(api ? api.getVolume() : media.volume * 100);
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

  #apply(media) {
    this.#sync();
    if (this.#percent < 0 || this.#held) {
      return;
    }
    if (this.#read(media) == this.#percent) {
      return;
    }
    try {
      let api = this.#player(media);
      if (api) {
        api.setVolume(this.#percent);
      } else {
        media.volume = this.#percent / 100;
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
    this.#saveTimer = this.#win.setTimeout(() => this.#flush(), 250);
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
      this.#actor.sendAsyncMessage("volume", {
        site: this.#site,
        percent: this.#percent,
      });
    } catch (e) {}
    try {
      this.#win.setTimeout(() => {
        if (!this.#saveTimer) {
          this.#pending = false;
        }
      }, 800);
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
      ((event.type == "keydown" || event.type == "wheel") &&
        !!target?.closest?.(PLAYER)) ||
      (event.type == "keydown" &&
        (event.key == "ArrowUp" ||
          event.key == "ArrowDown" ||
          event.key == "AudioVolumeUp" ||
          event.key == "AudioVolumeDown"));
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

  #byUser(media, state, percent, now) {
    if (this.#input > state.at || this.#held) {
      let recent = now - this.#input < (this.#held ? 10000 : 2000);
      if (recent && (this.#control || this.#held)) {
        return true;
      }
    }
    let settled = now - state.at > 1000;
    if (media.isCloningElementVisually && settled) {
      return percent < 100 || Math.abs(percent - state.last) <= 10;
    }
    if (this.#input < state.at) {
      return false;
    }
    let recent = now - this.#input < (this.#held ? 10000 : 2000);
    if (!recent) {
      return false;
    }
    if (this.#control) {
      return true;
    }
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
    let media = event.target;
    if (!this.#eligible(media)) {
      return;
    }
    let state = this.#loads.get(media);
    if (event.type == "loadstart") {
      state = { at: now, last: this.#read(media) };
      this.#loads.set(media, state);
    } else if (!state) {
      state = { at: 0, last: this.#percent };
      this.#loads.set(media, state);
    }
    if (event.type != "volumechange") {
      if (!this.#held) {
        this.#apply(media);
      }
      state.last = this.#read(media);
      return;
    }
    let percent = this.#read(media);
    if (percent < 0) {
      return;
    }
    this.#sync();
    if (percent != this.#percent && this.#byUser(media, state, percent, now)) {
      if (this.#held) {
        this.#control = true;
      }
      this.#record(percent);
    } else if (!this.#held) {
      this.#apply(media);
    }
    state.last = this.#read(media);
  }
}

export class SkyFoxVolumeChild extends JSWindowActorChild {
  #volume = null;

  handleEvent(event) {
    if (
      event.type != "DOMDocElementInserted" ||
      event.target != this.document
    ) {
      return;
    }
    let win = this.contentWindow;
    if (
      !win ||
      this.#volume ||
      this.browsingContext.usePrivateBrowsing ||
      (win != win.top && !siteKey(win))
    ) {
      return;
    }
    let site = siteKey(win);
    if (!site) {
      return;
    }
    try {
      this.#volume = new VolumeKeeper(this, win, site);
    } catch (e) {
      Cu.reportError(e);
    }
  }

  didDestroy() {
    this.#volume?.destroy();
    this.#volume = null;
  }
}
