/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

// SkyFox tab controls shown on the Tabs and browsing settings page.

function checkbox(label, pref) {
  let box = document.createElement("moz-checkbox");
  box.label = label;
  box.checked = Services.prefs.getBoolPref(pref, true);
  box.addEventListener("change", () => {
    Services.prefs.setBoolPref(pref, box.checked);
  });
  return box;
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
      `Unload background tabs left unused for ${Services.prefs.getIntPref("skyfox.memory.unloadIdleMinutes", 20)} minutes, or sooner when memory use is high`,
      "skyfox.memory.unloadIdleTabs"
    ),
    checkbox(
      "Free unused JavaScript and page memory from background tabs and closed pages",
      "skyfox.memory.trimBackgroundTabs"
    )
  );
  let card = document.createElement("moz-card");
  card.setAttribute("role", "presentation");
  card.append(root);
  host.insertAdjacentElement("afterend", card);
}

document.addEventListener("paneshown", e => {
  if (e.detail?.category == "paneTabsBrowsing") {
    renderTabs();
  }
});
