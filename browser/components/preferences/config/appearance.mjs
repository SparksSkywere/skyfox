/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

import { Preferences } from "chrome://global/content/preferences/Preferences.mjs";
import { SettingGroupManager } from "chrome://browser/content/preferences/config/SettingGroupManager.mjs";

const { AppConstants } = ChromeUtils.importESModule(
  "resource://gre/modules/AppConstants.sys.mjs"
);

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
  ICON_CATALOG: "moz-src:///browser/components/shell/CustomIconManager.sys.mjs",
  resolvePreview:
    "moz-src:///browser/components/shell/CustomIconManager.sys.mjs",
});
ChromeUtils.defineLazyGetter(lazy, "WindowsUIUtils", () =>
  Cc["@mozilla.org/windows-ui-utils;1"].getService(Ci.nsIWindowsUIUtils)
);

const PREF_ICON_ID = "browser.shell.customIcon.id";
const PREF_UI_DENSITY = "browser.uidensity";

const FORCED_COLORS_QUERY = matchMedia("(forced-colors)");
// The readout thumbnail follows this (chrome) document's color scheme, so a
// theme-aware icon shows the variant matching the surface it's previewed on.
const COLOR_SCHEME_QUERY = matchMedia("(prefers-color-scheme: dark)");

// browser.uidensity mode values are defined by gUIDensity in browser.js;
// reference them through the chrome window so the two stay in sync.
function getUIDensity() {
  // @ts-ignore topChromeWindow global
  return window.browsingContext.topChromeWindow.gUIDensity;
}

const isWindows = AppConstants.platform == "win";
// The auto-touch-mode checkbox is offered on Linux (GTK) and on Windows devices
// that can enter tablet mode; macOS has no touch density. This asks about
// capability rather than using the inWin*TabletMode getters.
function isAutoTouchModeAvailable() {
  return (
    AppConstants.MOZ_WIDGET_GTK ||
    (isWindows && lazy.WindowsUIUtils.isTabletCapable)
  );
}

// The custom browser-icon picker is gated behind a feature pref, is
// Windows-only, and is not yet offered on MSIX builds.
function isBrowserIconAvailable() {
  return (
    isWindows &&
    Services.prefs.getBoolPref("browser.shell.customIcon.enabled", false) &&
    !Services.sysinfo.getProperty("hasWinPackageId")
  );
}

Preferences.addAll([
  { id: "layout.css.prefers-color-scheme.content-override", type: "int" },
  { id: PREF_UI_DENSITY, type: "int" },
  { id: "browser.touchmode.auto", type: "bool" },
]);

Preferences.addSetting({
  id: "web-appearance-override-warning",
  setup: emitChange => {
    FORCED_COLORS_QUERY.addEventListener("change", emitChange);
    return () => FORCED_COLORS_QUERY.removeEventListener("change", emitChange);
  },
  visible: () => {
    return FORCED_COLORS_QUERY.matches;
  },
});

Preferences.addSetting(
  /** @type {{ themeNames: string[] } & SettingConfig}} */ ({
    id: "web-appearance-chooser",
    themeNames: ["dark", "light", "auto"],
    pref: "layout.css.prefers-color-scheme.content-override",
    setup(emitChange) {
      Services.obs.addObserver(emitChange, "look-and-feel-changed");
      return () =>
        Services.obs.removeObserver(emitChange, "look-and-feel-changed");
    },
    get(val, _, setting) {
      return (
        this.themeNames[val] ||
        this.themeNames[/** @type {number} */ (setting.pref.defaultValue)]
      );
    },
    /** @param {string} val */
    set(val) {
      return this.themeNames.indexOf(val);
    },
    getControlConfig(config) {
      // Set the auto theme image to the light/dark that matches.
      let systemThemeIndex = Services.appinfo
        .contentThemeDerivedColorSchemeIsDark
        ? 2
        : 1;
      config.options[0].controlAttrs = {
        ...config.options[0].controlAttrs,
        imagesrc: config.options[systemThemeIndex].controlAttrs.imagesrc,
      };
      return config;
    },
  })
);

Preferences.addSetting({
  id: "web-appearance-manage-themes-link",
  onUserClick: e => {
    e.preventDefault();
    // @ts-ignore topChromeWindow global
    window.browsingContext.topChromeWindow.BrowserAddonUI.openAddonsMgr(
      "addons://list/theme"
    );
  },
});

Preferences.addSetting({
  id: "related-settings-accessibility-link",
  onUserClick: e => {
    e.preventDefault();
    window.gotoPref("paneAccessibility");
  },
});

Preferences.addSetting({
  id: "related-settings-home-link",
  onUserClick: e => {
    e.preventDefault();
    window.gotoPref("paneHome");
  },
});

Preferences.addSetting({
  id: "related-settings-tabs-browsing-link",
  onUserClick: e => {
    e.preventDefault();
    window.gotoPref("paneTabsBrowsing-layout");
  },
});

Preferences.addSetting({ id: "relatedSettingsBoxGroup" });

// Tracks the browser.uidensity pref so the uiDensity radio group and the
// auto-touch checkbox nested under its Standard option re-render when the
// density changes.
Preferences.addSetting({
  id: "uiDensityPref",
  pref: PREF_UI_DENSITY,
  setup: emitChange => {
    let observer = () => emitChange();
    Services.prefs.addObserver(PREF_UI_DENSITY, observer);
    return () => Services.prefs.removeObserver(PREF_UI_DENSITY, observer);
  },
});

// The "Use touch spacing" checkbox nested under the Standard option, controlling
// whether the browser automatically switches to the touch density in tablet
// mode. Only shown while the Standard option is selected, and only where touch
// density can be applied automatically (see isAutoTouchModeAvailable).
Preferences.addSetting({
  id: "uiDensityAutoTouchMode",
  pref: "browser.touchmode.auto",
  deps: ["uiDensity"],
  visible: ({ uiDensity }) =>
    isAutoTouchModeAvailable() && uiDensity.value === "standard",
});

Preferences.addSetting({
  id: "uiDensity",
  deps: ["uiDensityPref"],
  visible: () => Services.prefs.getBoolPref("browser.nova.enabled", false),
  // Map the browser.uidensity pref to one of the radio options. When the pref
  // has no user value, gUIDensity (see browser.js) chooses the density
  // automatically: small windows are auto-compacted based on
  // browser.compactmode.auto.threshold and tablet mode switches to touch. An
  // explicit user value pins the density to the matching option, so users who
  // opted into compact or touch before Nova keep that choice rather than
  // reverting to automatic.
  get(_, { uiDensityPref }) {
    if (!uiDensityPref.pref.hasUserValue) {
      return "auto";
    }
    let gUIDensity = getUIDensity();
    switch (uiDensityPref.value) {
      case gUIDensity.MODE_COMPACT:
        return "compact";
      case gUIDensity.MODE_TOUCH:
        return "touch";
      default:
        return "standard";
    }
  },
  set(val, { uiDensityPref }) {
    let { id } = uiDensityPref.pref;
    let gUIDensity = getUIDensity();
    switch (val) {
      case "auto":
        Services.prefs.clearUserPref(id);
        break;
      case "compact":
        Services.prefs.setIntPref(id, gUIDensity.MODE_COMPACT);
        break;
      case "touch":
        Services.prefs.setIntPref(id, gUIDensity.MODE_TOUCH);
        break;
      default:
        Services.prefs.setIntPref(id, gUIDensity.MODE_NORMAL);
        break;
    }
  },
});

Preferences.addSetting({
  id: "browser-icon-button",
  onUserClick: e => {
    e.preventDefault();
    window.gotoPref("browserIcon");
  },
});

Preferences.addSetting({
  id: "browser-icon-box-group",
  visible: () => isBrowserIconAvailable(),
});

// Non-interactive readout of the currently selected browser icon (label +
// thumbnail), shown above the "Change browser icon" button. Reads the active
// icon from the catalog so the strings/preview stay in one place; re-renders
// when the pref changes (including from the sub-pane picker).
Preferences.addSetting({
  id: "current-browser-icon",
  setup(emitChange) {
    let observer = () => emitChange();
    Services.prefs.addObserver(PREF_ICON_ID, observer);
    COLOR_SCHEME_QUERY.addEventListener("change", emitChange);
    return () => {
      Services.prefs.removeObserver(PREF_ICON_ID, observer);
      COLOR_SCHEME_QUERY.removeEventListener("change", emitChange);
    };
  },
  getControlConfig(config) {
    if (!isBrowserIconAvailable()) {
      return config;
    }
    let id = Services.prefs.getStringPref(PREF_ICON_ID, "");
    // An unset/unknown pref is the "default" (no-override) state, which is
    // itself a catalog entry, so the label/preview come from the catalog.
    let entry = lazy.ICON_CATALOG[id] || lazy.ICON_CATALOG.default;
    let scheme = COLOR_SCHEME_QUERY.matches ? "dark" : "light";
    return {
      ...config,
      l10nId: entry.l10nId,
      iconSrc: lazy.resolvePreview(entry, scheme),
    };
  },
});

SettingGroupManager.registerGroups({
  appearance: {
    l10nId: "appearance-group2",
    iconSrc: "chrome://global/skin/icons/defaultFavicon.svg",
    headingLevel: 2,
    items: [
      {
        id: "web-appearance-override-warning",
        l10nId: "preferences-web-appearance-override-warning3",
        control: "moz-message-bar",
        controlAttrs: {
          role: "status",
        },
      },
      {
        id: "web-appearance-chooser",
        control: "moz-visual-picker",
        options: [
          {
            value: "auto",
            l10nId: "preferences-web-appearance-choice-auto3",
            controlAttrs: {
              id: "preferences-web-appearance-choice-auto",
              class: "setting-chooser-item",
              imagesrc:
                "chrome://browser/content/preferences/web-appearance-light.svg",
            },
          },
          {
            value: "light",
            l10nId: "preferences-web-appearance-choice-light2",
            controlAttrs: {
              id: "preferences-web-appearance-choice-light",
              class: "setting-chooser-item",
              imagesrc:
                "chrome://browser/content/preferences/web-appearance-light.svg",
            },
          },
          {
            value: "dark",
            l10nId: "preferences-web-appearance-choice-dark2",
            controlAttrs: {
              id: "preferences-web-appearance-choice-dark",
              class: "setting-chooser-item",
              imagesrc:
                "chrome://browser/content/preferences/web-appearance-dark.svg",
            },
          },
        ],
      },
    ],
  },
  windowDensity: {
    l10nId: "appearance-window-density-group",
    iconSrc: "chrome://browser/skin/window.svg",
    headingLevel: 2,
    subcategory: "windowDensity",
    items: [
      {
        id: "uiDensity",
        control: "moz-radio-group",
        l10nId: "appearance-window-density-radio-group",
        options: [
          {
            value: "auto",
            // Touch spacing is only applied automatically (in tablet mode)
            // where auto-touch-mode is available, so reflect that in the
            // description.
            l10nId: isAutoTouchModeAvailable()
              ? "appearance-window-density-automatic"
              : "appearance-window-density-automatic-no-touch",
          },
          {
            value: "standard",
            l10nId: "appearance-window-density-standard",
            items: [
              {
                id: "uiDensityAutoTouchMode",
                control: "moz-checkbox",
                l10nId: "appearance-window-density-auto-touch-mode",
              },
            ],
          },
          {
            value: "compact",
            l10nId: "appearance-window-density-compact",
          },
          {
            value: "touch",
            l10nId: "appearance-window-density-touch",
          },
        ],
      },
    ],
  },
  browserTheme: {
    l10nId: "browser-theme-group",
    iconSrc: "chrome://browser/skin/customize.svg",
    headingLevel: 2,
    items: [
      {
        id: "web-appearance-manage-themes-link",
        l10nId: "browser-theme-manage-link",
        control: "moz-box-link",
        controlAttrs: {
          href: "about:addons",
        },
      },
    ],
  },
  browserIconEntry: {
    l10nId: "appearance-browser-icon-entry-group",
    iconSrc: "chrome://browser/skin/sidebar/firefox.svg",
    headingLevel: 2,
    controlAttrs: { badge: "new" },
    items: [
      {
        id: "browser-icon-box-group",
        control: "moz-box-group",
        items: [
          {
            id: "current-browser-icon",
            control: "moz-box-item",
            controlAttrs: { layout: "large-icon" },
          },
          {
            id: "browser-icon-button",
            l10nId: "appearance-browser-icon-button",
            control: "moz-box-button",
            loadPane: "browserIcon",
          },
        ],
      },
    ],
  },
  relatedSettings: {
    l10nId: "related-settings-group",
    headingLevel: 2,
    items: [
      {
        id: "relatedSettingsBoxGroup",
        control: "moz-box-group",
        items: [
          {
            id: "related-settings-accessibility-link",
            l10nId: "related-settings-accessibility-link",
            control: "moz-box-link",
            controlAttrs: {
              href: "about:preferences#accessibility",
            },
          },
          {
            id: "related-settings-home-link",
            l10nId: "related-settings-home-link",
            control: "moz-box-link",
            controlAttrs: {
              href: "about:preferences#home",
            },
          },
          {
            id: "related-settings-tabs-browsing-link",
            l10nId: "related-settings-tabs-browsing-link",
            control: "moz-box-link",
            controlAttrs: {
              href: "about:preferences#tabsBrowsing",
            },
          },
        ],
      },
    ],
  },
});

const NT_MODE_PREF = "skyfox.newtab.background.mode";
const NT_FILE_PREF = "skyfox.newtab.background.file";

function setNewTabMode(mode) {
  Services.prefs.setStringPref(NT_MODE_PREF, mode);
}

async function chooseNewTabImage() {
  let fp = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
  fp.init(
    window.browsingContext,
    "Choose a New Tab background",
    Ci.nsIFilePicker.modeOpen
  );
  fp.appendFilters(Ci.nsIFilePicker.filterImages);
  await new Promise(resolve => {
    fp.open(async result => {
      try {
        if (result != Ci.nsIFilePicker.returnOK || !fp.file) {
          resolve();
          return;
        }
        let src = fp.file.path;
        let ext = (src.split(".").pop() || "jpg").toLowerCase();
        if (!["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) {
          ext = "jpg";
        }
        let dest = PathUtils.join(
          PathUtils.profileDir,
          "skyfox-newtab-background." + ext
        );
        if (await IOUtils.exists(dest)) {
          await IOUtils.remove(dest);
        }
        await IOUtils.copy(src, dest);
        Services.prefs.setStringPref(NT_FILE_PREF, dest);
        setNewTabMode("custom");
      } catch (e) {}
      resolve();
    });
  });
}

async function renderSkyFoxThemes() {
  let host =
    document.querySelector('setting-group[groupid="appearance"]') ||
    document.querySelector('setting-group[groupid="browserTheme"]');
  if (!host || document.getElementById("skyfox-themes")) {
    return;
  }

  let root = document.createElement("div");
  root.id = "skyfox-themes";
  root.style.cssText =
    "display:flex;flex-direction:column;gap:12px;max-width:42em;padding:8px 0 20px;";

  let themeTitle = document.createElement("h2");
  themeTitle.textContent = "Themes";
  themeTitle.style.cssText = "font-size:1.2em;margin:8px 0 0;";
  root.append(themeTitle);

  let themeHelp = document.createElement("p");
  themeHelp.textContent =
    "Pick an installed theme here. New Tab can follow the theme image, use Sparks, or a picture you choose.";
  themeHelp.style.margin = "0";
  root.append(themeHelp);

  let themeList = document.createElement("div");
  themeList.id = "skyfox-theme-list";
  themeList.style.cssText = "display:flex;flex-direction:column;gap:6px;";
  root.append(themeList);

  async function refreshThemes() {
    themeList.replaceChildren();
    let themes = [];
    try {
      themes = await lazy.AddonManager.getAddonsByTypes(["theme"]);
    } catch {
      return;
    }
    for (let addon of themes) {
      if (addon.hidden) {
        continue;
      }
      let row = document.createElement("label");
      row.style.cssText = "display:flex;align-items:center;gap:8px;";
      let radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "skyfox-theme";
      radio.checked = addon.isActive;
      radio.addEventListener("change", () => {
        if (radio.checked) {
          addon.enable();
        }
      });
      let name = document.createElement("span");
      name.textContent = addon.name + (addon.isActive ? " (in use)" : "");
      row.append(radio, name);
      themeList.append(row);
    }
  }

  await refreshThemes();
  try {
    lazy.AddonManager.addAddonListener({
      onEnabled: refreshThemes,
      onDisabled: refreshThemes,
      onInstalled: refreshThemes,
      onUninstalled: refreshThemes,
    });
  } catch {}

  let ntTitle = document.createElement("h2");
  ntTitle.textContent = "New Tab background";
  ntTitle.style.cssText = "font-size:1.2em;margin:12px 0 0;";
  root.append(ntTitle);

  let ntHelp = document.createElement("p");
  ntHelp.textContent =
    "Applies to blank New Tabs. Turn off Firefox Home on the Home page if you want this wallpaper instead of the heavy homepage.";
  ntHelp.style.margin = "0";
  root.append(ntHelp);

  let mode = "none";
  try {
    mode = Services.prefs.getStringPref(NT_MODE_PREF, "none");
  } catch {}
  let filePref = "";
  try {
    filePref = Services.prefs.getStringPref(NT_FILE_PREF, "");
  } catch {}

  let fileLabel = document.createElement("div");
  fileLabel.style.cssText = "opacity:0.8;font-size:0.9em;";
  fileLabel.textContent = filePref
    ? "Using " + filePref.split(/[/\\]/).pop()
    : "No custom image selected.";

  let customRadio = null;
  function addMode(value, label, extra) {
    let row = document.createElement("label");
    row.style.cssText = "display:flex;align-items:center;gap:8px;";
    let radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "skyfox-nt-bg";
    radio.checked = mode == value;
    radio.addEventListener("change", async () => {
      if (!radio.checked) {
        return;
      }
      if (value == "custom") {
        if (!Services.prefs.getStringPref(NT_FILE_PREF, "")) {
          await chooseNewTabImage();
        }
        if (!Services.prefs.getStringPref(NT_FILE_PREF, "")) {
          radio.checked = false;
          return;
        }
      }
      setNewTabMode(value);
      mode = value;
    });
    if (value == "custom") {
      customRadio = radio;
    }
    row.append(radio, document.createTextNode(" " + label));
    if (extra) {
      row.append(extra);
    }
    root.append(row);
  }

  addMode("none", "None");
  addMode("builtin", "Sparks wallpaper");
  addMode("theme", "Match the current theme (header or New Tab color)");

  let chooseBtn = document.createElement("button");
  chooseBtn.type = "button";
  chooseBtn.textContent = "Choose image";
  chooseBtn.style.marginLeft = "8px";
  chooseBtn.addEventListener("click", async e => {
    e.preventDefault();
    await chooseNewTabImage();
    filePref = Services.prefs.getStringPref(NT_FILE_PREF, "");
    fileLabel.textContent = filePref
      ? "Using " + filePref.split(/[/\\]/).pop()
      : "No custom image selected.";
    if (customRadio) {
      customRadio.checked = true;
    }
  });
  addMode("custom", "Custom image", chooseBtn);
  root.append(fileLabel);

  host.insertAdjacentElement("afterend", root);
}

if (document.readyState == "loading") {
  document.addEventListener("DOMContentLoaded", () => renderSkyFoxThemes());
} else {
  renderSkyFoxThemes();
}
window.addEventListener("hashchange", () => renderSkyFoxThemes());
try {
  Services.obs.addObserver(renderSkyFoxThemes, "main-pane-loaded");
  Services.obs.addObserver(renderSkyFoxThemes, "appearance-pane-loaded");
} catch {}

