/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { XPCOMUtils } from "resource://gre/modules/XPCOMUtils.sys.mjs";

const lazy = XPCOMUtils.declareLazy({
  BrowserWindowTracker: "resource:///modules/BrowserWindowTracker.sys.mjs",
  CustomizableUI:
    "moz-src:///browser/components/customizableui/CustomizableUI.sys.mjs",
});

const CLASSIC_PREF = "skyfox.ui.classic";
const APPLIED_PREF = "skyfox.ui.classicApplied";
const MENUBAR_MIGRATED_PREF = "skyfox.ui.menubarAutohideMigrated";
const SPRING = "customizableui-special-spring";

const CLASSIC_PREFS = [
  ["browser.tabs.inTitlebar", 0, 2],
  ["browser.uidensity", 1, 0],
  ["browser.toolbars.bookmarks.visibility", "always", "newtab"],
  ["sidebar.revamp", false, true],
  ["sidebar.animation.enabled", false, true],
];

function setPref(name, value) {
  switch (typeof value) {
    case "boolean":
      Services.prefs.setBoolPref(name, value);
      break;
    case "number":
      Services.prefs.setIntPref(name, value);
      break;
    default:
      Services.prefs.setStringPref(name, value);
  }
}

function pending() {
  let classic = Services.prefs.getBoolPref(CLASSIC_PREF, false);
  return classic != Services.prefs.getBoolPref(APPLIED_PREF, false);
}

// Applies the classic toolbar layout and mirrors status text into the
// classic status bar.
export const SkyFoxUI = {
  init() {
    ChromeUtils.registerWindowActor("SkyFoxNewTab", {
      parent: {
        esModuleURI: "resource:///modules/SkyFoxNewTabParent.sys.mjs",
      },
      child: {
        esModuleURI: "resource:///modules/SkyFoxNewTabChild.sys.mjs",
        events: {
          DOMDocElementInserted: { capture: true },
        },
      },
      matches: ["about:newtab"],
      includeChrome: true,
    });
    Services.prefs.addObserver(CLASSIC_PREF, this);
    if (pending()) {
      this._applyPrefs(Services.prefs.getBoolPref(CLASSIC_PREF, false));
    }
    this._migrateHome();
    this._applyProxy();
    for (let name of [
      "skyfox.proxy.enabled",
      "skyfox.proxy.type",
      "skyfox.proxy.host",
      "skyfox.proxy.port",
    ]) {
      Services.prefs.addObserver(name, this);
    }
  },

  _migrateHome() {
    if (Services.prefs.getBoolPref("skyfox.home.migrated", false)) {
      return;
    }
    Services.prefs.setBoolPref("skyfox.home.migrated", true);
    let page = Services.prefs.getIntPref("browser.startup.page", 1);
    let home = Services.prefs.getStringPref("browser.startup.homepage", "");
    if (page == 0 || home == "about:blank") {
      Services.prefs.setIntPref("browser.startup.page", 1);
      Services.prefs.setStringPref("browser.startup.homepage", "about:newtab");
    }
  },

  _applyProxy() {
    let enabled = Services.prefs.getBoolPref("skyfox.proxy.enabled", false);
    let host = Services.prefs.getStringPref("skyfox.proxy.host", "").trim();
    let port = Services.prefs.getIntPref("skyfox.proxy.port", 0);
    let type = Services.prefs.getStringPref("skyfox.proxy.type", "socks");
    if (!enabled || !host || port < 1 || port > 65535) {
      if (Services.prefs.getBoolPref("skyfox.proxy.applied", false)) {
        Services.prefs.setIntPref("network.proxy.type", 5);
        Services.prefs.setBoolPref("skyfox.proxy.applied", false);
      }
      return;
    }
    Services.prefs.setBoolPref("skyfox.proxy.applied", true);
    Services.prefs.setIntPref("network.proxy.type", 1);
    if (type == "http") {
      Services.prefs.setStringPref("network.proxy.http", host);
      Services.prefs.setIntPref("network.proxy.http_port", port);
      Services.prefs.setStringPref("network.proxy.ssl", host);
      Services.prefs.setIntPref("network.proxy.ssl_port", port);
      Services.prefs.setBoolPref("network.proxy.share_proxy_settings", true);
    } else {
      Services.prefs.setStringPref("network.proxy.socks", host);
      Services.prefs.setIntPref("network.proxy.socks_port", port);
      Services.prefs.setIntPref("network.proxy.socks_version", 5);
      Services.prefs.setBoolPref("network.proxy.socks_remote_dns", true);
    }
  },

  initWindow(win) {
    this._status(win);
    this._migrateMenubar(win);
    if (pending() && win.toolbar.visible) {
      this._apply(Services.prefs.getBoolPref(CLASSIC_PREF, false));
    }
  },

  observe(subject, topic, data) {
    if (data && data.startsWith("skyfox.proxy.")) {
      this._applyProxy();
      return;
    }
    let classic = Services.prefs.getBoolPref(CLASSIC_PREF, false);
    this._applyPrefs(classic);
    let win = lazy.BrowserWindowTracker.getTopWindow();
    if (win) {
      this._apply(classic);
    }
  },

  _applyPrefs(classic) {
    for (let [name, on, off] of CLASSIC_PREFS) {
      setPref(name, classic ? on : off);
    }
  },

  _apply(classic) {
    Services.prefs.setBoolPref(APPLIED_PREF, classic);
    try {
      if (classic) {
        this._classicNavbar();
      } else {
        this._modernNavbar();
      }
    } catch (e) {
      Cu.reportError(e);
    }
  },

  _status(win) {
    let doc = win.document;
    let bar = doc.getElementById("skyfox-statusbar");
    let panel = doc.getElementById("statuspanel");
    let label = doc.getElementById("statuspanel-label");
    if (!bar || !panel || !label) {
      return;
    }
    let observer = new win.MutationObserver(() => {
      let text = panel.hasAttribute("inactive")
        ? ""
        : label.getAttribute("value") || "";
      if (bar.textContent != text) {
        bar.textContent = text;
      }
    });
    observer.observe(panel, {
      attributes: true,
      attributeFilter: ["inactive"],
    });
    observer.observe(label, { attributes: true, attributeFilter: ["value"] });
    win.addEventListener("unload", () => observer.disconnect(), {
      once: true,
    });
  },

  // Earlier classic builds pinned the menubar open. Hide it once so Alt
  // reveals it again; a later choice by the user is kept.
  _migrateMenubar(win) {
    let menubar = win.document.getElementById("toolbar-menubar");
    if (
      !menubar ||
      !win.toolbar.visible ||
      Services.appinfo.nativeMenubar ||
      Services.prefs.getBoolPref(MENUBAR_MIGRATED_PREF, false)
    ) {
      return;
    }
    Services.prefs.setBoolPref(MENUBAR_MIGRATED_PREF, true);
    if (Services.prefs.getBoolPref(APPLIED_PREF, false)) {
      win.setToolbarVisibility(menubar, false, true, false);
    }
  },

  _classicNavbar() {
    let cui = lazy.CustomizableUI;
    let area = cui.AREA_NAVBAR;
    for (let id of cui.getWidgetIdsInArea(area)) {
      if (id.startsWith(SPRING) || id == "sidebar-button") {
        cui.removeWidgetFromArea(id);
      }
    }
    let ids = () => cui.getWidgetIdsInArea(area);
    if (!cui.getPlacementOfWidget("home-button")) {
      let anchor = ids().indexOf("stop-reload-button");
      if (anchor < 0) {
        anchor = ids().indexOf("forward-button");
      }
      cui.addWidgetToArea("home-button", area, anchor + 1);
    }
    if (!cui.getPlacementOfWidget("search-container")) {
      cui.addWidgetToArea(
        "search-container",
        area,
        ids().indexOf("urlbar-container") + 1
      );
    }
  },

  _modernNavbar() {
    let cui = lazy.CustomizableUI;
    let area = cui.AREA_NAVBAR;
    cui.removeWidgetFromArea("search-container");
    cui.removeWidgetFromArea("home-button");
    let ids = cui.getWidgetIdsInArea(area);
    if (!ids.some(id => id.startsWith(SPRING))) {
      let urlbar = ids.indexOf("urlbar-container");
      cui.addWidgetToArea("spring", area, urlbar + 1);
      cui.addWidgetToArea("spring", area, urlbar);
    }
  },
};
