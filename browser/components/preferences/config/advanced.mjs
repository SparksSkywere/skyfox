/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

import { SettingGroupManager } from "chrome://browser/content/preferences/config/SettingGroupManager.mjs";

SettingGroupManager.registerGroup("skyfoxAdvanced", {
  items: [],
  hidden: true,
});

function checkbox(label, pref, { invert = false, onChange = null } = {}) {
  let row = document.createElement("label");
  row.style.display = "block";
  let box = document.createElement("input");
  box.type = "checkbox";
  let value = Services.prefs.getBoolPref(pref, !invert);
  box.checked = invert ? !value : value;
  box.addEventListener("change", () => {
    Services.prefs.setBoolPref(pref, invert ? !box.checked : box.checked);
    onChange?.(box.checked);
  });
  row.append(box, " " + label);
  return row;
}

function applyDarkMode(enabled) {
  Services.prefs.setBoolPref("skyfox.darkmode.force", enabled);
  Services.prefs.setIntPref(
    "layout.css.prefers-color-scheme.content-override",
    enabled ? 2 : 1
  );
  Services.prefs.setIntPref("browser.display.document_color_use", 0);
  Services.prefs.setIntPref("browser.theme.content-theme", enabled ? 2 : 1);
  Services.prefs.setIntPref("browser.theme.toolbar-theme", enabled ? 2 : 1);
  try {
    Services.prefs.clearUserPref("ui.systemUsesDarkTheme");
    Services.prefs.clearUserPref("browser.display.background_color");
    Services.prefs.clearUserPref("browser.display.foreground_color");
  } catch (e) {}
}

function section(id, title) {
  let root = document.createElement("div");
  root.id = id;
  root.style.cssText =
    "display:flex;flex-direction:column;gap:8px;max-width:42em;padding:8px 0 16px;";
  let heading = document.createElement("h2");
  heading.textContent = title;
  heading.style.cssText = "font-size:1.2em;margin:8px 0 0;";
  root.append(heading);
  return root;
}

function appendTo(selectors, node) {
  if (document.getElementById(node.id)) {
    return;
  }
  for (let sel of selectors) {
    let host = document.querySelector(sel);
    if (host) {
      host.append(node);
      return;
    }
  }
}

function renderTabs() {
  let root = section("skyfox-tabs", "SkyFox tabs");
  root.append(
    checkbox(
      "Close the window when the last tab is closed",
      "browser.tabs.closeWindowWithLastTab"
    ),
    checkbox(
      "Unload inactive tabs when memory is low",
      "browser.tabs.unloadOnLowMemory"
    )
  );
  appendTo(
    [
      'setting-pane[data-category="paneTabsBrowsing"] section',
      'setting-pane[data-category="paneTabsBrowsing"]',
      'setting-group[groupid="tabs"]',
    ],
    root
  );
}

function renderAppearance() {
  if (document.getElementById("skyfox-appearance-dark")) {
    return;
  }
  let host =
    document.getElementById("skyfox-themes") ||
    document.querySelector('setting-group[groupid="appearance"]') ||
    document.querySelector('setting-pane[data-category="paneAppearance"] section');
  if (!host) {
    return;
  }
  let row = checkbox(
    "Follow Windows dark mode (sites keep their own colors)",
    "skyfox.darkmode.force",
    { onChange: applyDarkMode }
  );
  row.id = "skyfox-appearance-dark";
  host.prepend(row);
}

function tryRender() {
  try {
    renderTabs();
    renderAppearance();
  } catch (e) {}
}

Services.obs.addObserver(tryRender, "advanced-pane-loaded");
Services.obs.addObserver(tryRender, "appearance-pane-loaded");
Services.obs.addObserver(tryRender, "main-pane-loaded");
if (document.readyState == "loading") {
  document.addEventListener("DOMContentLoaded", tryRender);
} else {
  tryRender();
}
window.addEventListener("hashchange", tryRender);
