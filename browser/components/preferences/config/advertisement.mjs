/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

// SkyFox ad-blocking and privacy controls shown on the Privacy settings page.

const GROUPS = [
  {
    label: "Social media ads",
    vendors: [
      ["meta", "Meta, Facebook and Instagram"],
      ["twitter", "X / Twitter"],
      ["reddit", "Reddit"],
      ["tiktok", "TikTok"],
      ["linkedin", "LinkedIn"],
      ["pinterest", "Pinterest"],
      ["snapchat", "Snapchat"],
      ["twitch", "Twitch"],
    ],
  },
  {
    label: "Search, shopping and device ads",
    vendors: [
      ["google", "Google ads and analytics"],
      ["microsoft", "Microsoft ads and telemetry"],
      ["apple", "Apple ads and metrics"],
      ["amazon", "Amazon ads"],
    ],
  },
  {
    label: "Ad networks and trackers",
    vendors: [["networks", "Independent ad networks and trackers"]],
  },
];

const VENDORS = GROUPS.flatMap(group => group.vendors);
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
  Services.prefs.setBoolPref("skyfox.protect.pdf", true);
  Services.prefs.setBoolPref("skyfox.block.enabled", true);
  Services.prefs.setBoolPref("skyfox.block.searchAi", true);
  for (let box of document.querySelectorAll("#skyfox-ads moz-checkbox")) {
    box.refresh?.();
  }
}

function privacyHost() {
  return document.querySelector(
    'setting-pane[data-category="panePrivacy"] setting-group[groupid="etpStatus"]'
  );
}

function vendorBox(id, label, selected) {
  let box = document.createElement("moz-checkbox");
  box.label = label;
  box.dataset.vendor = id;
  box.checked = selected.has(id);
  box.addEventListener("change", () => {
    let next = vendorSet();
    if (box.checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    writeVendors(next);
    box
      .closest("moz-fieldset")
      ?.querySelector("moz-checkbox[data-group]")
      ?.refresh?.();
  });
  box.refresh = () => {
    box.checked = vendorSet().has(id);
  };
  return box;
}

function groupBox(group, selected) {
  let ids = group.vendors.map(v => v[0]);
  let masterLabel = "Block " + group.label.toLowerCase();
  if (group.vendors.length == 1) {
    return vendorBox(ids[0], masterLabel, selected);
  }

  let field = document.createElement("moz-fieldset");
  field.ariaLabel = group.label;
  let master = document.createElement("moz-checkbox");
  master.label = masterLabel;
  master.dataset.group = "1";
  master.checked = ids.every(id => selected.has(id));
  master.addEventListener("change", () => {
    let next = vendorSet();
    for (let id of ids) {
      if (master.checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
    }
    writeVendors(next);
    for (let box of field.querySelectorAll("moz-checkbox[data-vendor]")) {
      box.refresh?.();
    }
  });
  master.refresh = () => {
    let current = vendorSet();
    master.checked = ids.every(id => current.has(id));
  };
  field.append(master);
  for (let [id, label] of group.vendors) {
    let box = vendorBox(id, label, selected);
    box.slot = "nested";
    field.append(box);
  }
  return field;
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
    checkbox("Warn on dangerous or deceptive sites", "skyfox.protect.dangerous")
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

  let extraProtect = titledBox("Additional protection");
  let webrtc = checkbox("Disable WebRTC", "skyfox.protect.webrtc");
  webrtc.description =
    "Stops websites from opening real-time audio, video and data connections. Video calls in the browser will not work while this is on.";
  let battery = checkbox(
    "Hide battery status from websites",
    "skyfox.protect.battery"
  );
  battery.description =
    "Websites cannot read the battery level, which some pages use to recognise a device.";
  let gamepad = checkbox(
    "Block game controllers on websites",
    "skyfox.protect.gamepad"
  );
  gamepad.description =
    "Stops pages from seeing connected controllers. Browser games that need a controller will not see it.";
  let pdf = checkbox("Sandbox PDF files in the viewer", "skyfox.protect.pdf");
  pdf.description =
    "PDF files stay in SkyFox. Scripts, XFA forms, GPU drawing, file merging, adding files from disk, signature hardware and opening in another PDF app stay off.";
  extraProtect.append(webrtc, battery, gamepad, pdf);
  root.append(extraProtect);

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
    checkbox("Disable AI Overview", "skyfox.block.searchAi")
  );
  root.append(ads);

  let selected = vendorSet();
  for (let group of GROUPS) {
    root.append(groupBox(group, selected));
  }

  let custom = document.createElement("moz-textarea");
  custom.label = "Custom hosts, one per line";
  custom.rows = 6;
  custom.value = Services.prefs.getStringPref("skyfox.block.custom", "");
  custom.addEventListener("change", () => {
    Services.prefs.setStringPref("skyfox.block.custom", custom.value);
  });
  root.append(custom);

  let allow = document.createElement("moz-textarea");
  allow.label = "Show ads on these sites, one per line";
  allow.description =
    "Ads and promoted posts can load on these sites. Blocking stays on everywhere else. Dangerous sites stay blocked.";
  allow.rows = 4;
  allow.value = Services.prefs.getStringPref("skyfox.block.allowSites", "");
  allow.addEventListener("change", () => {
    Services.prefs.setStringPref("skyfox.block.allowSites", allow.value);
  });
  root.append(allow);

  let connection = titledBox("Private connection");
  let proxyOn = checkbox(
    "Connect through a proxy or VPN endpoint I host",
    "skyfox.proxy.enabled"
  );
  proxyOn.description =
    "Sends browsing through an address you enter. SkyFox does not provide the exit.";
  connection.append(proxyOn);

  let type = document.createElement("moz-radio-group");
  type.label = "Endpoint type";
  for (let [value, label] of [
    ["socks", "SOCKS5, including a local Tor proxy you run"],
    ["http", "HTTP proxy"],
  ]) {
    let radio = document.createElement("moz-radio");
    radio.value = value;
    radio.label = label;
    type.append(radio);
  }
  type.value = Services.prefs.getStringPref("skyfox.proxy.type", "socks");
  type.addEventListener("change", () => {
    Services.prefs.setStringPref("skyfox.proxy.type", type.value);
  });
  connection.append(type);

  let proxyHost = document.createElement("moz-input-text");
  proxyHost.label = "Host";
  proxyHost.value = Services.prefs.getStringPref("skyfox.proxy.host", "");
  proxyHost.addEventListener("change", () => {
    Services.prefs.setStringPref("skyfox.proxy.host", proxyHost.value.trim());
  });
  let port = document.createElement("moz-input-text");
  port.label = "Port";
  port.value = String(Services.prefs.getIntPref("skyfox.proxy.port", 0) || "");
  port.addEventListener("change", () => {
    let next = Number.parseInt(port.value, 10);
    Services.prefs.setIntPref(
      "skyfox.proxy.port",
      Number.isInteger(next) ? next : 0
    );
  });
  connection.append(proxyHost, port);
  root.append(connection);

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
