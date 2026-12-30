/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Supplies the optional wallpaper for SkyFox's blank New Tab page.

import { XPCOMUtils } from "resource://gre/modules/XPCOMUtils.sys.mjs";

const lazy = XPCOMUtils.declareLazy({
  LightweightThemeManager:
    "resource://gre/modules/LightweightThemeManager.sys.mjs",
});

const MODE_PREF = "skyfox.newtab.background.mode";
const FILE_PREF = "skyfox.newtab.background.file";
const BUILTIN = "chrome://browser/skin/skyfox-newtab-wallpaper.jpg";
const MAX_BYTES = 32 * 1024 * 1024;

const actors = new Set();
let cached = null;

const observer = {
  observe() {
    cached = null;
    for (let actor of actors) {
      actor.update();
    }
  },
};

function customImageURL() {
  let file = Services.prefs.getStringPref(FILE_PREF, "");
  if (!file) {
    return "";
  }
  // Custom wallpapers are copies stored in the profile directory.
  let path = PathUtils.normalize(file);
  if (
    PathUtils.parent(path)?.toLowerCase() != PathUtils.profileDir.toLowerCase()
  ) {
    return "";
  }
  return PathUtils.toFileURI(path);
}

function cssColor(value) {
  return typeof value == "string" ? value : "";
}

async function loadBlob(url) {
  if (
    typeof url != "string" ||
    !/^(chrome|file|data|moz-extension|resource):/.test(url)
  ) {
    return null;
  }
  let response = await fetch(url);
  let blob = await response.blob();
  return blob.size && blob.size <= MAX_BYTES ? blob : null;
}

async function load() {
  let mode = Services.prefs.getStringPref(MODE_PREF, "none");
  let url = "";
  let color = "";
  try {
    if (mode == "builtin") {
      url = BUILTIN;
    } else if (mode == "custom") {
      url = customImageURL();
    } else if (mode == "theme") {
      let theme = lazy.LightweightThemeManager.themeData?.theme;
      url = theme?.headerImage || "";
      color = cssColor(theme?.ntp_background || theme?.accentcolor);
    }
    return { image: await loadBlob(url), color };
  } catch (e) {
    Cu.reportError(e);
    return { image: null, color };
  }
}

function background() {
  cached ??= load();
  return cached;
}

export class SkyFoxNewTabParent extends JSWindowActorParent {
  actorCreated() {
    if (!actors.size) {
      Services.prefs.addObserver(MODE_PREF, observer);
      Services.prefs.addObserver(FILE_PREF, observer);
      Services.obs.addObserver(observer, "lightweight-theme-styling-update");
      cached = null;
    }
    actors.add(this);
  }

  didDestroy() {
    actors.delete(this);
    if (!actors.size) {
      Services.prefs.removeObserver(MODE_PREF, observer);
      Services.prefs.removeObserver(FILE_PREF, observer);
      Services.obs.removeObserver(observer, "lightweight-theme-styling-update");
      cached = null;
    }
  }

  receiveMessage(msg) {
    if (msg.name == "get") {
      return background();
    }
    return null;
  }

  async update() {
    let data = await background();
    if (actors.has(this)) {
      this.sendAsyncMessage("set", data);
    }
  }
}
