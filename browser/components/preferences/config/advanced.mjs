/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

// SkyFox tab controls shown on the Tabs and browsing settings page.

import "chrome://global/content/elements/moz-input-number.mjs";
import "chrome://global/content/elements/moz-textarea.mjs";

const TIMEOUT_PREF = "skyfox.memory.unloadIdleTabs";
const MINUTES_PREF = "skyfox.memory.unloadIdleMinutes";
const EXCLUDE_PREF = "skyfox.memory.unloadExclude";
const MAX_MINUTES = 7 * 24 * 60;

function checkbox(label, pref) {
  let box = document.createElement("moz-checkbox");
  box.label = label;
  box.checked = Services.prefs.getBoolPref(pref, true);
  box.addEventListener("change", e => {
    if (e.target == box) {
      Services.prefs.setBoolPref(pref, box.checked);
    }
  });
  return box;
}

function card(content) {
  let el = document.createElement("moz-card");
  el.setAttribute("role", "presentation");
  el.append(content);
  return el;
}

function timeoutControls() {
  let field = document.createElement("moz-fieldset");
  field.id = "skyfox-tab-timeout";
  field.label = "Tab timeout";
  field.description =
    "Unloads background tabs you have not used for a while to free memory. They reload when you open them again.";

  let enabled = checkbox("Unload unused background tabs", TIMEOUT_PREF);
  enabled.description =
    "Pinned tabs and tabs that are playing sound, showing picture-in-picture or in a call stay loaded.";

  let minutes = document.createElement("moz-input-number");
  minutes.id = "skyfox-tab-timeout-minutes";
  minutes.slot = "nested";
  minutes.label = "Unload after (minutes)";
  let current = Services.prefs.getIntPref(MINUTES_PREF, 20);
  if (current <= 0) {
    current = 20;
    Services.prefs.setIntPref(MINUTES_PREF, current);
    Services.prefs.setBoolPref(TIMEOUT_PREF, false);
    enabled.checked = false;
  }
  minutes.value = String(current);
  minutes.addEventListener("input", () => {
    let value = Number(minutes.value);
    if (Number.isInteger(value) && value >= 1 && value <= MAX_MINUTES) {
      Services.prefs.setIntPref(MINUTES_PREF, value);
    }
  });
  minutes.addEventListener("change", () => {
    let value = Math.round(Number(minutes.value));
    if (!Number.isFinite(value) || value < 1) {
      value = Math.max(1, Services.prefs.getIntPref(MINUTES_PREF, 20));
    }
    value = Math.min(value, MAX_MINUTES);
    Services.prefs.setIntPref(MINUTES_PREF, value);
    minutes.value = String(value);
  });
  minutes.updateComplete.then(() => {
    let input = minutes.inputEl;
    if (input) {
      input.min = "1";
      input.max = String(MAX_MINUTES);
      input.step = "1";
    }
  });

  let exclude = document.createElement("moz-textarea");
  exclude.id = "skyfox-tab-timeout-exclude";
  exclude.slot = "nested";
  exclude.label = "Never unload these sites";
  exclude.description =
    "One site or URL per line. A site such as example.com also covers its subdomains.";
  exclude.placeholder = "example.com\nhttps://example.org/inbox";
  exclude.rows = 5;
  exclude.value = Services.prefs.getStringPref(EXCLUDE_PREF, "");
  let save = () => Services.prefs.setStringPref(EXCLUDE_PREF, exclude.value);
  exclude.addEventListener("input", save);
  exclude.addEventListener("change", save);

  enabled.append(minutes, exclude);
  field.append(enabled);
  return field;
}

function renderTabs() {
  let host = document.querySelector(
    'setting-pane[data-category="paneTabsBrowsing"] setting-group[groupid="tabs"]'
  );
  if (!host || document.getElementById("skyfox-tabs")) {
    return;
  }
  let root = document.createElement("moz-fieldset");
  root.id = "skyfox-tabs";
  root.label = "SkyFox tabs";
  root.append(
    checkbox(
      "Close the window when the last tab is closed",
      "browser.tabs.closeWindowWithLastTab"
    ),
    checkbox(
      "Unload inactive tabs when memory is low",
      "browser.tabs.unloadOnLowMemory"
    ),
    checkbox(
      "Free unused JavaScript and page memory from background tabs and closed pages",
      "skyfox.memory.trimBackgroundTabs"
    )
  );
  host.after(card(root), card(timeoutControls()));
}

document.addEventListener("paneshown", e => {
  if (e.detail?.category == "paneTabsBrowsing") {
    renderTabs();
  }
});
