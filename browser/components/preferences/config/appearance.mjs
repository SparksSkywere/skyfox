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

// SkyFox layout, theme and New Tab wallpaper controls.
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
        if (src.toLowerCase() != dest.toLowerCase()) {
          await IOUtils.copy(src, dest);
        }
        Services.prefs.setStringPref(NT_FILE_PREF, dest);
        setNewTabMode("custom");
      } catch (e) {
        Cu.reportError(e);
      }
      resolve();
    });
  });
}

let gRenderingSkyFoxThemes = false;

async function renderSkyFoxThemes() {
  let host = document.querySelector(
    'setting-pane[data-category="paneAppearance"] setting-group[groupid="browserTheme"]'
  );
  if (
    !host ||
    gRenderingSkyFoxThemes ||
    document.getElementById("skyfox-themes")
  ) {
    return;
  }
  gRenderingSkyFoxThemes = true;

  let root = document.createElement("div");
  root.id = "skyfox-themes";
  root.style.cssText =
    "display:flex;flex-direction:column;gap:var(--space-large);";

  let classic = document.createElement("moz-checkbox");
  classic.id = "skyfox-classic-ui";
  classic.label = "Classic layout";
  classic.description =
    "Title bar, a separate search box and tabs below the toolbars.";
  classic.checked = Services.prefs.getBoolPref("skyfox.ui.classic", false);
  classic.addEventListener("change", () => {
    Services.prefs.setBoolPref("skyfox.ui.classic", classic.checked);
  });
  root.append(classic);

  let themeGroup = document.createElement("moz-radio-group");
  themeGroup.id = "skyfox-theme-list";
  themeGroup.label = "Installed themes";
  themeGroup.description =
    "Pick an installed theme here. New Tab can follow the theme image, use Sparks, or a picture you choose.";
  root.append(themeGroup);

  let themes = [];
  async function refreshThemes() {
    try {
      themes = (await lazy.AddonManager.getAddonsByTypes(["theme"])).filter(
        addon => !addon.hidden
      );
    } catch {
      return;
    }
    themeGroup.replaceChildren(
      ...themes.map(addon => {
        let radio = document.createElement("moz-radio");
        radio.value = addon.id;
        radio.label = addon.name;
        return radio;
      })
    );
    themeGroup.value = themes.find(addon => addon.isActive)?.id ?? "";
  }
  themeGroup.addEventListener("change", () => {
    let addon = themes.find(t => t.id == themeGroup.value);
    if (addon && !addon.isActive) {
      addon.enable();
    }
  });

  await refreshThemes();
  let listener = {
    onEnabled: refreshThemes,
    onInstalled: refreshThemes,
    onUninstalled: refreshThemes,
  };
  try {
    lazy.AddonManager.addAddonListener(listener);
    window.addEventListener(
      "unload",
      () => lazy.AddonManager.removeAddonListener(listener),
      { once: true }
    );
  } catch {}

  let mode = Services.prefs.getStringPref(NT_MODE_PREF, "none");
  let ntGroup = document.createElement("moz-radio-group");
  ntGroup.label = "New Tab background";
  ntGroup.description =
    "Applies to blank New Tabs. Turn off Firefox Home on the Home page if you want this wallpaper instead of the heavy homepage.";
  let customRadio;
  for (let [value, label] of [
    ["none", "None"],
    ["builtin", "Sparks wallpaper"],
    ["theme", "Match the current theme (header or New Tab color)"],
    ["custom", "Custom image"],
  ]) {
    let radio = document.createElement("moz-radio");
    radio.value = value;
    radio.label = label;
    ntGroup.append(radio);
    if (value == "custom") {
      customRadio = radio;
    }
  }
  ntGroup.value = mode;
  root.append(ntGroup);

  let chooseBtn = document.createElement("moz-button");
  chooseBtn.label = "Choose image";

  function refreshFile() {
    let filePref = Services.prefs.getStringPref(NT_FILE_PREF, "");
    customRadio.description = filePref
      ? "Using " + filePref.split(/[/\\]/).pop()
      : "No custom image selected.";
    chooseBtn.hidden = ntGroup.value != "custom";
  }

  ntGroup.addEventListener("change", async () => {
    let next = ntGroup.value;
    if (next == "custom" && !Services.prefs.getStringPref(NT_FILE_PREF, "")) {
      await chooseNewTabImage();
      if (!Services.prefs.getStringPref(NT_FILE_PREF, "")) {
        ntGroup.value = mode;
        refreshFile();
        return;
      }
    }
    setNewTabMode(next);
    mode = next;
    refreshFile();
  });
  chooseBtn.addEventListener("click", async () => {
    await chooseNewTabImage();
    mode = Services.prefs.getStringPref(NT_MODE_PREF, "none");
    ntGroup.value = mode;
    refreshFile();
  });
  refreshFile();
  let buttons = document.createElement("div");
  buttons.append(chooseBtn);
  root.append(buttons);

  let card = document.createElement("moz-card");
  card.setAttribute("role", "presentation");
  card.append(root);
  host.insertAdjacentElement("afterend", card);
  gRenderingSkyFoxThemes = false;
}

document.addEventListener("paneshown", e => {
  if (e.detail?.category == "paneAppearance") {
    renderSkyFoxThemes();
  }
});
if (window.gLastCategory?.category == "paneAppearance") {
  renderSkyFoxThemes();
}
