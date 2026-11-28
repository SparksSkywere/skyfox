/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

import { SettingGroupManager } from "chrome://browser/content/preferences/config/SettingGroupManager.mjs";

const VENDORS = [
  ["google", "Google ads and analytics"],
  ["microsoft", "Microsoft ads and telemetry"],
  ["apple", "Apple ads and metrics"],
  ["amazon", "Amazon ads"],
  ["meta", "Meta ads and pixels"],
  ["twitter", "X / Twitter ads"],
  ["twitch", "Twitch ads"],
  ["reddit", "Reddit ads"],
  ["networks", "Ad networks and trackers"],
];

const DEFAULT_VENDORS = VENDORS.map(v => v[0]).join(",");

SettingGroupManager.registerGroup("skyfoxAdvertisement", {
  items: [],
  hidden: true,
});

function vendorSet() {
  return new Set(
    Services.prefs
      .getStringPref("skyfox.block.vendors", DEFAULT_VENDORS)
      .split(",")
      .map(v => v.trim())
      .filter(Boolean)
  );
}

function writeVendors(set) {
  Services.prefs.setStringPref(
    "skyfox.block.vendors",
    VENDORS.map(v => v[0])
      .filter(id => set.has(id))
      .join(",")
  );
}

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

function titledBox(title) {
  let field = document.createElement("fieldset");
  field.style.cssText = "border:1px solid var(--border-color, #8883);padding:10px 12px;margin:0;";
  let legend = document.createElement("legend");
  legend.textContent = title;
  legend.style.fontWeight = "600";
  field.append(legend);
  return field;
}

function stack() {
  let root = document.createElement("div");
  root.style.cssText =
    "display:flex;flex-direction:column;gap:12px;max-width:42em;padding:8px 0 16px;";
  return root;
}

function applyEasyPrivacy(strict) {
  Services.prefs.setStringPref(
    "browser.contentblocking.category",
    strict ? "strict" : "standard"
  );
  Services.prefs.setBoolPref("privacy.trackingprotection.enabled", true);
  Services.prefs.setBoolPref(
    "privacy.trackingprotection.socialtracking.enabled",
    true
  );
  Services.prefs.setBoolPref("privacy.fingerprintingProtection", true);
  Services.prefs.setBoolPref("dom.security.https_only_mode", true);
  Services.prefs.setBoolPref("skyfox.privacy.heuristics", true);
  Services.prefs.setBoolPref("skyfox.privacy.widgets", true);
  Services.prefs.setBoolPref("skyfox.protect.dangerous", true);
  Services.prefs.setBoolPref("skyfox.block.enabled", true);
}

function privacyHost() {
  return (
    document.querySelector('setting-pane[data-category="panePrivacy"] section') ||
    document.querySelector('setting-pane[data-category="panePrivacy"]') ||
    document.getElementById("trackingGroup")
  );
}

function renderPrivacyAds() {
  let host = privacyHost();
  if (!host || document.getElementById("skyfox-ads")) {
    return;
  }

  let root = stack();
  root.id = "skyfox-ads";

  let heading = document.createElement("h2");
  heading.textContent = "SkyFox ads and extras";
  heading.style.cssText = "font-size:1.2em;margin:8px 0 0;";
  root.append(heading);

  let intro = document.createElement("p");
  intro.textContent =
    "Built into the browser. Tracking protection, HTTPS-Only, and fingerprinting stay in the sections above.";
  intro.style.margin = "0";
  root.append(intro);

  let easy = document.createElement("div");
  easy.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;";
  let standardBtn = document.createElement("button");
  standardBtn.type = "button";
  standardBtn.textContent = "Recommended privacy";
  standardBtn.addEventListener("click", () => applyEasyPrivacy(false));
  let strictBtn = document.createElement("button");
  strictBtn.type = "button";
  strictBtn.textContent = "Strict privacy";
  strictBtn.addEventListener("click", () => applyEasyPrivacy(true));
  easy.append(standardBtn, strictBtn);
  root.append(easy);

  let extras = titledBox("SkyFox extras");
  extras.append(
    checkbox("Block hidden cross-site trackers after they appear on several sites", "skyfox.privacy.heuristics"),
    checkbox("Replace social buttons with a click-to-load prompt", "skyfox.privacy.widgets"),
    checkbox("Warn on dangerous or deceptive sites", "skyfox.protect.dangerous")
  );
  root.append(extras);

  let ads = titledBox("Advertisements");
  ads.append(
    checkbox("Block advertisements", "skyfox.block.enabled"),
    checkbox("Standard ad-server list", "skyfox.block.standard"),
    checkbox("Block in-player video ads (YouTube and similar)", "skyfox.block.videoAds"),
    checkbox("Skip YouTube sponsor segments and cards", "skyfox.block.sponsors"),
    checkbox("Show YouTube dislike counts", "skyfox.youtube.dislikes"),
    checkbox("Allow search-engine AI overviews", "skyfox.block.searchAi", {
      invert: true,
    })
  );
  root.append(ads);

  let field = titledBox("Ad loaders");
  let selected = vendorSet();
  for (let [id, label] of VENDORS) {
    let row = document.createElement("label");
    row.style.display = "block";
    let box = document.createElement("input");
    box.type = "checkbox";
    box.checked = selected.has(id);
    box.addEventListener("change", () => {
      let next = vendorSet();
      if (box.checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      writeVendors(next);
    });
    row.append(box, " " + label);
    field.append(row);
  }
  root.append(field);

  let customLabel = document.createElement("label");
  customLabel.textContent = "Custom hosts, one per line";
  customLabel.style.display = "block";
  let custom = document.createElement("textarea");
  custom.rows = 6;
  custom.style.width = "100%";
  custom.value = Services.prefs.getStringPref("skyfox.block.custom", "");
  custom.addEventListener("change", () => {
    Services.prefs.setStringPref("skyfox.block.custom", custom.value);
  });
  root.append(customLabel, custom);

  if (host.id == "trackingGroup") {
    host.insertAdjacentElement("afterend", root);
    root.setAttribute("data-category", "panePrivacy");
  } else {
    host.prepend(root);
  }
}

function tryRender() {
  try {
    renderPrivacyAds();
  } catch (e) {}
}

Services.obs.addObserver(tryRender, "privacy-pane-loaded");
Services.obs.addObserver(tryRender, "advertisement-pane-loaded");
if (document.readyState == "loading") {
  document.addEventListener("DOMContentLoaded", tryRender);
} else {
  tryRender();
}
window.addEventListener("hashchange", tryRender);
