/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

// SkyFox ad-blocking and privacy controls shown on the Privacy settings page.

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
  let box = document.createElement("moz-checkbox");
  box.label = label;
  let value = Services.prefs.getBoolPref(pref, !invert);
  box.checked = invert ? !value : value;
  box.addEventListener("change", () => {
    Services.prefs.setBoolPref(pref, invert ? !box.checked : box.checked);
    onChange?.(box.checked);
  });
  box.refresh = () => {
    let next = Services.prefs.getBoolPref(pref, !invert);
    box.checked = invert ? !next : next;
  };
  return box;
}

function titledBox(title) {
  let field = document.createElement("moz-fieldset");
  field.label = title;
  return field;
}

function stack() {
  let root = document.createElement("div");
  root.style.cssText =
    "display:flex;flex-direction:column;gap:var(--space-medium);";
  return root;
}

function button(label, onClick) {
  let el = document.createElement("moz-button");
  el.label = label;
  el.addEventListener("click", onClick);
  return el;
}

const ETP_PREF = "browser.contentblocking.category";

function applyEasyPrivacy(strict) {
  Services.prefs.setStringPref(ETP_PREF, strict ? "strict" : "standard");
  Services.prefs.setBoolPref("dom.security.https_only_mode", true);
  Services.prefs.setBoolPref("skyfox.privacy.heuristics", true);
  Services.prefs.setBoolPref("skyfox.privacy.widgets", true);
  Services.prefs.setBoolPref("skyfox.protect.dangerous", true);
  Services.prefs.setBoolPref("skyfox.block.enabled", true);
  for (let box of document.querySelectorAll("#skyfox-ads moz-checkbox")) {
    box.refresh?.();
  }
}

function privacyHost() {
  return document.querySelector(
    'setting-pane[data-category="panePrivacy"] setting-group[groupid="etpStatus"]'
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
  heading.style.cssText = "font-size:var(--font-size-xlarge);margin:0;";
  root.append(heading);

  let intro = document.createElement("p");
  intro.textContent =
    "Built into SkyFox. These work alongside the tracking protection settings above.";
  intro.style.margin = "0";
  root.append(intro);

  let easy = document.createElement("div");
  easy.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-small);";
  let strictBtn = button("Strict privacy", () => applyEasyPrivacy(true));
  let standardBtn = button("Standard privacy", () => applyEasyPrivacy(false));
  easy.append(strictBtn, standardBtn);
  root.append(easy);

  let extras = titledBox("SkyFox extras");
  extras.append(
    checkbox(
      "Withhold cookies from trackers seen on several sites",
      "skyfox.privacy.heuristics"
    ),
    checkbox(
      "Replace social buttons with a click-to-load prompt",
      "skyfox.privacy.widgets"
    ),
    checkbox(
      "Warn on dangerous or deceptive sites",
      "skyfox.protect.dangerous"
    ),
    checkbox(
      "Remember video volume on YouTube and X",
      "skyfox.media.rememberVolume"
    )
  );
  root.append(extras);

  let scripts = titledBox("JavaScript protection");
  let protect = checkbox(
    "Lock down compiled JavaScript code in websites",
    "javascript.options.content_process_write_protect_code"
  );
  protect.description =
    "Stops website code from being changed while it can run. Applies to newly opened sites.";
  let noJit = checkbox(
    "Maximum JavaScript protection",
    "javascript.options.other_processes_disable_jit"
  );
  noJit.description =
    "Turns off the JavaScript compiler and WebAssembly. Websites run several times slower. Applies to newly opened sites.";
  scripts.append(protect, noJit);
  root.append(scripts);

  let ads = titledBox("Advertisements");
  ads.append(
    checkbox("Block advertisements", "skyfox.block.enabled"),
    checkbox("Standard ad-server list", "skyfox.block.standard"),
    checkbox(
      "Block in-player video ads (YouTube and similar)",
      "skyfox.block.videoAds"
    ),
    checkbox(
      "Skip YouTube sponsor segments and cards",
      "skyfox.block.sponsors"
    ),
    checkbox(
      "Show YouTube dislike counts (sends the video ID to Return YouTube Dislike)",
      "skyfox.youtube.dislikes"
    ),
    checkbox("Allow search-engine AI overviews", "skyfox.block.searchAi", {
      invert: true,
    })
  );
  root.append(ads);

  let field = titledBox("Ad loaders");
  let selected = vendorSet();
  for (let [id, label] of VENDORS) {
    let box = document.createElement("moz-checkbox");
    box.label = label;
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
    field.append(box);
  }
  root.append(field);

  let custom = document.createElement("moz-textarea");
  custom.label = "Custom hosts, one per line";
  custom.rows = 6;
  custom.value = Services.prefs.getStringPref("skyfox.block.custom", "");
  custom.addEventListener("change", () => {
    Services.prefs.setStringPref("skyfox.block.custom", custom.value);
  });
  root.append(custom);

  let card = document.createElement("moz-card");
  card.setAttribute("role", "presentation");
  card.append(root);
  host.insertAdjacentElement("afterend", card);
}

document.addEventListener("paneshown", e => {
  if (e.detail?.category == "panePrivacy") {
    renderPrivacyAds();
  }
});
