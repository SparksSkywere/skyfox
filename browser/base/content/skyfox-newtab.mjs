/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

const MODE_PREF = "skyfox.newtab.background.mode";
const FILE_PREF = "skyfox.newtab.background.file";
const BUILTIN = "chrome://browser/skin/skyfox-newtab-wallpaper.jpg";

function themeBackground() {
  try {
    const { LightweightThemeManager } = ChromeUtils.importESModule(
      "resource://gre/modules/LightweightThemeManager.sys.mjs"
    );
    let theme = LightweightThemeManager.themeData?.theme;
    if (!theme) {
      return { image: "", color: "" };
    }
    return {
      image: theme.headerImage || "",
      color: theme.ntp_background || theme.accentcolor || "",
    };
  } catch {
    return { image: "", color: "" };
  }
}

function fileToUrl(file) {
  if (!file || /["'()]/.test(file)) {
    return "";
  }
  if (/^(file|chrome|moz-extension):/i.test(file)) {
    return file;
  }
  if (/^(data|javascript|blob):/i.test(file)) {
    return "";
  }
  try {
    return PathUtils.toFileURI(file);
  } catch {
    return "";
  }
}

function apply() {
  let mode = "none";
  try {
    mode = Services.prefs.getStringPref(MODE_PREF, "none");
  } catch {}
  let image = "";
  let color = "";
  if (mode == "builtin") {
    image = BUILTIN;
  } else if (mode == "custom") {
    try {
      image = fileToUrl(Services.prefs.getStringPref(FILE_PREF, ""));
    } catch {}
  } else if (mode == "theme") {
    let theme = themeBackground();
    image = theme.image;
    color = theme.color;
  }

  let html = document.documentElement;
  html.style.margin = "0";
  html.style.minHeight = "100%";
  html.style.backgroundColor = color || "Canvas";
  html.style.backgroundImage = image
    ? `url("${image.replace(/\\/g, "/").replace(/["'\\]/g, "\\$&")}")`
    : "none";
  html.style.backgroundSize = "cover";
  html.style.backgroundPosition = "center";
  html.style.backgroundRepeat = "no-repeat";
  html.style.backgroundAttachment = "fixed";
  document.body.style.margin = "0";
  document.body.style.minHeight = "100vh";
}

apply();
try {
  Services.prefs.addObserver(MODE_PREF, apply);
  Services.prefs.addObserver(FILE_PREF, apply);
} catch {}
try {
  Services.obs.addObserver(apply, "lightweight-theme-styling-update");
} catch {}
