/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const WIDGET_HOSTS = [
  ["facebook.com", "Facebook"],
  ["facebook.net", "Facebook"],
  ["fbcdn.net", "Facebook"],
  ["twitter.com", "X"],
  ["x.com", "X"],
  ["twimg.com", "X"],
  ["linkedin.com", "LinkedIn"],
  ["licdn.com", "LinkedIn"],
  ["pinterest.com", "Pinterest"],
  ["pinimg.com", "Pinterest"],
  ["instagram.com", "Instagram"],
  ["reddit.com", "Reddit"],
  ["redditmedia.com", "Reddit"],
  ["tiktok.com", "TikTok"],
  ["addthis.com", "AddThis"],
  ["sharethis.com", "ShareThis"],
  ["addtoany.com", "AddToAny"],
];

const WIDGET_SELECTORS = [
  ".fb-like",
  ".fb-share-button",
  ".fb-comments",
  ".fb-page",
  ".twitter-share-button",
  ".twitter-follow-button",
  ".twitter-timeline",
  ".IN-widget",
  ".pin-it-button",
  ".addthis_inline_share_toolbox",
  ".sharethis-inline-share-buttons",
  "iframe[src*='facebook.com/plugins']",
  "iframe[src*='facebook.com/v']",
  "iframe[src*='platform.twitter.com']",
  "iframe[src*='platform.x.com']",
  "iframe[src*='syndication.twitter.com']",
  "iframe[src*='platform.linkedin.com']",
  "iframe[src*='assets.pinterest.com']",
  "iframe[src*='instagram.com/embed']",
  "iframe[src*='reddit.com/r/'][src*='embed']",
  "iframe[src*='tiktok.com/embed']",
];

function pageHost(win) {
  try {
    return win.location.hostname.toLowerCase().replace(/^www\./, "");
  } catch (e) {
    return "";
  }
}

function hostFamily(host) {
  host = (host || "").toLowerCase().replace(/^www\./, "");
  for (let [suffix] of WIDGET_HOSTS) {
    if (host == suffix || host.endsWith("." + suffix)) {
      return suffix;
    }
  }
  return "";
}

function familyFromClass(node) {
  let cls = "";
  try {
    cls = String(node.className || "").toLowerCase();
  } catch (e) {
    return "";
  }
  if (cls.includes("fb-") || cls.includes("facebook")) {
    return "facebook.com";
  }
  if (cls.includes("twitter")) {
    return "twitter.com";
  }
  if (cls.includes("in-widget") || cls.includes("linkedin")) {
    return "linkedin.com";
  }
  if (cls.includes("pin-") || cls.includes("pinterest")) {
    return "pinterest.com";
  }
  if (cls.includes("addthis")) {
    return "addthis.com";
  }
  if (cls.includes("sharethis")) {
    return "sharethis.com";
  }
  return "";
}

function labelForHost(host) {
  let family = hostFamily(host);
  for (let [suffix, label] of WIDGET_HOSTS) {
    if (suffix == family) {
      return label;
    }
  }
  return host;
}

export class SkyFoxPrivacyChild extends JSWindowActorChild {
  #allowed = new Set();

  handleEvent() {
    if (!Services.prefs.getBoolPref("skyfox.privacy.widgets", true)) {
      return;
    }
    let win = this.contentWindow;
    if (!win?.document?.documentElement) {
      return;
    }
    let first = pageHost(win);
    if (hostFamily(first)) {
      return;
    }
    this.#scrub(win.document, first);
  }

  #scrub(doc, first) {
    for (let sel of WIDGET_SELECTORS) {
      for (let node of doc.querySelectorAll(sel)) {
        this.#replace(doc, node, first);
      }
    }
    for (let frame of doc.querySelectorAll("iframe[src]")) {
      try {
        let host = new URL(frame.src, doc.documentURI).hostname;
        if (hostFamily(host) && hostFamily(host) != hostFamily(first)) {
          this.#replace(doc, frame, first);
        }
      } catch (e) {}
    }
  }

  #replace(doc, node, first) {
    if (!node || node.dataset?.skyfoxWidget == "1") {
      return;
    }
    let src = node.src || node.getAttribute("src") || "";
    let host = "";
    try {
      host = src ? new URL(src, doc.documentURI).hostname : "";
    } catch (e) {}
    let family = hostFamily(host) || familyFromClass(node) || "social";
    if (this.#allowed.has(family)) {
      return;
    }
    if (hostFamily(first) == family) {
      return;
    }
    let btn = doc.createElement("button");
    btn.dataset.skyfoxWidget = "1";
    btn.type = "button";
    btn.textContent = "Load " + labelForHost(host || family) + " content";
    btn.style.cssText =
      "display:inline-block;margin:4px 0;padding:6px 10px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;border-radius:4px;";
    btn.addEventListener("click", () => {
      this.#allowed.add(family);
      btn.replaceWith(node);
    });
    node.dataset.skyfoxWidget = "1";
    node.replaceWith(btn);
  }
}
