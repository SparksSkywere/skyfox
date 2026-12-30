/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import {
  setInterval,
  clearInterval,
  setTimeout,
  clearTimeout,
} from "resource://gre/modules/Timer.sys.mjs";
import { XPCOMUtils } from "resource://gre/modules/XPCOMUtils.sys.mjs";

const lazy = XPCOMUtils.declareLazy({
  BrowserWindowTracker: "resource:///modules/BrowserWindowTracker.sys.mjs",
  webrtcUI: "resource:///modules/webrtcUI.sys.mjs",
});

const ENABLED_PREF = "skyfox.memory.unloadIdleTabs";
const MINUTES_PREF = "skyfox.memory.unloadIdleMinutes";
const EXCLUDE_PREF = "skyfox.memory.unloadExclude";
const TRIM_PREF = "skyfox.memory.trimBackgroundTabs";
const FLUSH_TIMEOUT_MS = 5000;
const CHECK_MS = 30000;
const TRIM_AFTER_MS = 60000;
const TRIM_EVERY_MS = 10 * 60000;
const RETRIM_AFTER_MS = 2 * 60000;
const RETRIM_GROWTH = 48 * 1024 * 1024;
const RELEASE_EVERY_MS = 2 * 60000;
const ACTOR = "SkyFoxMemory";

function siteURL(browser) {
  let spec = browser.currentURI?.spec || "";
  if (spec.startsWith("about:reader?")) {
    spec = new URLSearchParams(spec.slice(spec.indexOf("?") + 1)).get("url");
  }
  let url = spec && URL.parse(spec);
  return url && (url.protocol == "http:" || url.protocol == "https:")
    ? url
    : null;
}

function hostOf(url) {
  return url.hostname.replace(/\.$/, "").replace(/^www\./, "");
}

function parseExclusions(text) {
  let rules = [];
  for (let entry of text.split(/\s+/)) {
    entry = entry.replace(/^(\w+:\/\/)?\*\./, "$1");
    if (!entry) {
      continue;
    }
    let url = URL.parse(
      /^[a-z][\w+.-]*:\/\//i.test(entry) ? entry : "https://" + entry
    );
    if (!url?.hostname) {
      continue;
    }
    rules.push({
      host: hostOf(url),
      path: url.pathname.replace(/\/+$/, ""),
      search: url.search,
    });
  }
  return rules;
}

function isExcluded(url, rules) {
  let host = hostOf(url);
  return rules.some(
    rule =>
      (host == rule.host || host.endsWith("." + rule.host)) &&
      (!rule.path ||
        url.pathname == rule.path ||
        url.pathname.startsWith(rule.path + "/")) &&
      (!rule.search || url.search == rule.search)
  );
}

function inUse(tab) {
  let browser = tab.linkedBrowser;
  return (
    tab.selected ||
    (tab.soundPlaying && !tab.muted) ||
    tab.pictureinpicture ||
    tab.hasAttribute("sharing") ||
    tab.hasAttribute("is-being-shared") ||
    !!tab.splitview?.tabs.some(other => other.selected) ||
    lazy.webrtcUI.browserHasStreams(browser)
  );
}

function keepLoaded(tab, rules) {
  let browser = tab.linkedBrowser;
  if (
    tab.pinned ||
    tab.closing ||
    tab.undiscardable ||
    !browser?.isConnected ||
    !browser.isRemoteBrowser ||
    inUse(tab)
  ) {
    return true;
  }
  let url = siteURL(browser);
  return !url || isExcluded(url, rules);
}

function* processesOf(bc) {
  if (!bc) {
    return;
  }
  if (bc.currentWindowGlobal) {
    yield bc.currentWindowGlobal;
  }
  for (let child of bc.children) {
    yield* processesOf(child);
  }
}

function* loadedTabs() {
  for (let win of lazy.BrowserWindowTracker.orderedWindows) {
    for (let tab of win.gBrowser.tabs) {
      let browser = tab.linkedBrowser;
      if (browser?.isConnected && browser.isRemoteBrowser) {
        yield tab;
      }
    }
  }
}

async function flush(gBrowser, tab) {
  let timer;
  try {
    await Promise.race([
      gBrowser.prepareDiscardBrowser(tab),
      new Promise(resolve => {
        timer = setTimeout(resolve, FLUSH_TIMEOUT_MS);
      }),
    ]);
  } catch (e) {
  } finally {
    clearTimeout(timer);
  }
}

function send(global, name) {
  try {
    global.getActor(ACTOR).sendAsyncMessage(name);
    return true;
  } catch (e) {
    return false;
  }
}

function isWeb(global) {
  let uri = global?.documentURI;
  return !!uri && (uri.schemeIs("http") || uri.schemeIs("https"));
}

// Releases memory left behind by closed pages, trims idle background tabs
// and discards tabs that have been idle longer than
// skyfox.memory.unloadIdleMinutes, except sites in skyfox.memory.unloadExclude.
export const SkyFoxMemory = {
  _timer: null,
  _running: false,
  _lastUsed: new WeakMap(),
  _trimmed: new Map(),
  _pages: new Map(),
  _released: new Map(),
  _pending: new Set(),

  init() {
    if (this._timer) {
      return;
    }
    try {
      ChromeUtils.registerWindowActor(ACTOR, {
        child: {
          esModuleURI: "resource:///modules/SkyFoxMemoryChild.sys.mjs",
        },
        allFrames: true,
        safeForUntrustedWebProcess: true,
        matches: ["http://*/*", "https://*/*"],
      });
    } catch (e) {
      Cu.reportError(e);
    }
    this._timer = setInterval(() => this.sweep(), CHECK_MS);
  },

  uninit() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
      try {
        ChromeUtils.unregisterWindowActor(ACTOR);
      } catch (e) {}
    }
    this._trimmed.clear();
    this._pages.clear();
    this._released.clear();
    this._pending.clear();
  },

  async trim() {
    let now = Date.now();
    let idle = new Map();
    let busy = new Set();
    let inUse = new Set();
    let pages = new Map();
    for (let tab of loadedTabs()) {
      let bc = tab.linkedBrowser.browsingContext;
      let using =
        tab.soundPlaying ||
        tab.pictureinpicture ||
        tab.hasAttribute("busy") ||
        tab.hasAttribute("sharing");
      let active =
        using || tab.selected || now - tab.lastAccessed < TRIM_AFTER_MS;
      let top = bc?.currentWindowGlobal;
      if (isWeb(top)) {
        let entry = pages.get(top.osPid);
        if (!entry) {
          entry = { global: top, ids: new Set() };
          pages.set(top.osPid, entry);
        }
        entry.ids.add(top.innerWindowId);
      }
      for (let global of processesOf(bc)) {
        let pid = global.osPid;
        if (using) {
          inUse.add(pid);
        }
        if (active) {
          busy.add(pid);
        } else if (!idle.has(pid) && isWeb(global)) {
          idle.set(pid, global);
        }
      }
    }
    for (let pid of busy) {
      idle.delete(pid);
    }
    for (let pid of this._trimmed.keys()) {
      if (!idle.has(pid)) {
        this._trimmed.delete(pid);
      }
    }
    for (let pid of this._released.keys()) {
      if (!pages.has(pid)) {
        this._released.delete(pid);
      }
    }

    let left = this._pending;
    for (let pid of left) {
      if (!pages.has(pid)) {
        left.delete(pid);
      }
    }
    for (let [pid, entry] of pages) {
      let before = this._pages.get(pid);
      if (before && [...before].some(id => !entry.ids.has(id))) {
        left.add(pid);
      }
    }
    this._pages = new Map([...pages].map(([pid, e]) => [pid, e.ids]));

    let sizes = new Map();
    if (this._trimmed.size) {
      let procs = await ChromeUtils.requestProcInfo();
      for (let child of procs.children) {
        sizes.set(child.pid, child.memory);
      }
    }

    let count = 0;
    for (let [pid, global] of idle) {
      let last = this._trimmed.get(pid);
      if (last) {
        let size = sizes.get(pid) || 0;
        last.memory = last.memory ? Math.min(last.memory, size) : size;
        let age = now - last.at;
        let grew =
          size - last.memory > Math.max(RETRIM_GROWTH, last.memory * 0.2);
        if (
          age < TRIM_EVERY_MS &&
          !(left.has(pid) || (grew && age >= RETRIM_AFTER_MS))
        ) {
          continue;
        }
      }
      if (!global.isClosed && send(global, "trim")) {
        this._trimmed.set(pid, { at: now, memory: 0 });
        left.delete(pid);
        count++;
      }
    }

    for (let pid of left) {
      if (
        idle.has(pid) ||
        inUse.has(pid) ||
        now - (this._released.get(pid) || 0) < RELEASE_EVERY_MS
      ) {
        continue;
      }
      let { global } = pages.get(pid);
      if (!global.isClosed && send(global, "release")) {
        this._released.set(pid, now);
        left.delete(pid);
        count++;
      }
    }
    return count;
  },

  async sweep() {
    if (this._running || !lazy.BrowserWindowTracker.windowCount) {
      return 0;
    }
    this._running = true;
    let unloaded = 0;
    try {
      if (Services.prefs.getBoolPref(ENABLED_PREF, false)) {
        unloaded = await this.unload();
      }
      if (Services.prefs.getBoolPref(TRIM_PREF, false)) {
        await this.trim();
      }
    } catch (e) {
      Cu.reportError(e);
    } finally {
      this._running = false;
    }
    return unloaded;
  },

  async unload() {
    let minutes = Services.prefs.getIntPref(MINUTES_PREF, 20);
    if (minutes <= 0) {
      return 0;
    }
    let idleMs = minutes * 60000;
    let rules = parseExclusions(Services.prefs.getStringPref(EXCLUDE_PREF, ""));
    let idle = tab =>
      Date.now() - Math.max(tab.lastAccessed, this._lastUsed.get(tab) || 0) >=
      idleMs;
    let unloaded = 0;
    for (let win of lazy.BrowserWindowTracker.orderedWindows) {
      let gBrowser = win.gBrowser;
      for (let tab of [...gBrowser.tabs]) {
        let browser = tab.linkedBrowser;
        if (!browser?.isConnected || !browser.isRemoteBrowser) {
          continue;
        }
        if (inUse(tab)) {
          this._lastUsed.set(tab, Date.now());
          continue;
        }
        if (!idle(tab) || keepLoaded(tab, rules)) {
          continue;
        }
        await flush(gBrowser, tab);
        if (
          win.closed ||
          !Services.prefs.getBoolPref(ENABLED_PREF, false) ||
          !idle(tab) ||
          keepLoaded(tab, rules)
        ) {
          continue;
        }
        try {
          // Sites with beforeunload handlers would otherwise never unload.
          if (
            gBrowser.discardBrowser(tab, {
              forceDiscard: true,
              renderDiscarded: false,
              skipOnClose: false,
            })
          ) {
            unloaded++;
          }
        } catch (e) {
          Cu.reportError(e);
        }
      }
    }
    return unloaded;
  },
};
