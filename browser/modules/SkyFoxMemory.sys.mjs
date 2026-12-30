/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import {
  setInterval,
  clearInterval,
} from "resource://gre/modules/Timer.sys.mjs";
import { XPCOMUtils } from "resource://gre/modules/XPCOMUtils.sys.mjs";

const lazy = XPCOMUtils.declareLazy({
  BrowserWindowTracker: "resource:///modules/BrowserWindowTracker.sys.mjs",
  TabUnloader: "moz-src:///browser/components/tabbrowser/TabUnloader.sys.mjs",
});

const ENABLED_PREF = "skyfox.memory.unloadIdleTabs";
const MINUTES_PREF = "skyfox.memory.unloadIdleMinutes";
const BUDGET_PREF = "skyfox.memory.budgetMB";
const TRIM_PREF = "skyfox.memory.trimBackgroundTabs";
const CHECK_MS = 30000;
const TRIM_AFTER_MS = 60000;
const TRIM_EVERY_MS = 10 * 60000;
const RETRIM_AFTER_MS = 2 * 60000;
const RETRIM_GROWTH = 48 * 1024 * 1024;
const RELEASE_EVERY_MS = 2 * 60000;
const BUDGET_IDLE_MS = 10 * 60000;
const ACTOR = "SkyFoxMemory";

function keepLoaded(tab) {
  let browser = tab.linkedBrowser;
  if (
    tab.pinned ||
    tab.selected ||
    tab.soundPlaying ||
    tab.pictureinpicture ||
    tab.splitview ||
    tab.hasAttribute("busy") ||
    tab.hasAttribute("sharing") ||
    !browser?.isConnected ||
    !browser.isRemoteBrowser
  ) {
    return true;
  }
  let uri = browser.currentURI;
  return !uri || !(uri.schemeIs("http") || uri.schemeIs("https"));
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

function pidsOf(tab) {
  let pids = new Set();
  for (let global of processesOf(tab.linkedBrowser.browsingContext)) {
    pids.add(global.osPid);
  }
  return pids;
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

async function discard(info) {
  let { tab, gBrowser } = info;
  await gBrowser.prepareDiscardBrowser(tab);
  return !keepLoaded(tab) && gBrowser.discardBrowser(tab);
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
// skyfox.memory.unloadIdleMinutes, or sooner while the browser is over
// skyfox.memory.budgetMB.
export const SkyFoxMemory = {
  _timer: null,
  _running: false,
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
    let budget = Services.prefs.getIntPref(BUDGET_PREF, 0) * 1024 * 1024;
    let candidates = await lazy.TabUnloader.getSortedTabs(
      budget > 0 ? Math.min(idleMs, BUDGET_IDLE_MS) : idleMs
    );
    let now = Date.now();
    let unloaded = 0;
    let recent = [];
    for (let info of candidates) {
      if (!lazy.TabUnloader.isDiscardable(info)) {
        break;
      }
      if (keepLoaded(info.tab)) {
        continue;
      }
      if (now - info.tab.lastAccessed < idleMs) {
        recent.push(info);
      } else if (await discard(info)) {
        unloaded++;
      }
    }
    if (budget > 0 && recent.length) {
      let procs = await ChromeUtils.requestProcInfo();
      let total = procs.memory;
      let sizes = new Map();
      for (let child of procs.children) {
        total += child.memory;
        sizes.set(child.pid, child.memory);
      }
      recent.sort((a, b) => a.tab.lastAccessed - b.tab.lastAccessed);
      let eligible = new Set(recent.map(info => info.tab));
      let pinned = new Set();
      for (let tab of loadedTabs()) {
        if (!eligible.has(tab)) {
          for (let pid of pidsOf(tab)) {
            pinned.add(pid);
          }
        }
      }
      for (let info of recent) {
        if (total <= budget) {
          break;
        }
        let main =
          info.tab.linkedBrowser.browsingContext?.currentWindowGlobal?.osPid;
        if (!main || pinned.has(main) || keepLoaded(info.tab)) {
          continue;
        }
        let pids = pidsOf(info.tab);
        if (!(await discard(info))) {
          continue;
        }
        unloaded++;
        let live = new Set();
        for (let tab of loadedTabs()) {
          for (let pid of pidsOf(tab)) {
            live.add(pid);
          }
        }
        for (let pid of pids) {
          if (!live.has(pid)) {
            total -= sizes.get(pid) || 0;
          }
        }
      }
    }
    return unloaded;
  },
};
