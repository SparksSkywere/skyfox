/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Replaces third-party social widgets with a click-to-load button.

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

const WIDGET_CLASSES = [
  ["fb-like", "Facebook"],
  ["fb-share-button", "Facebook"],
  ["fb-comments", "Facebook"],
  ["fb-page", "Facebook"],
  ["twitter-share-button", "X"],
  ["twitter-follow-button", "X"],
  ["twitter-timeline", "X"],
  ["IN-widget", "LinkedIn"],
  ["pin-it-button", "Pinterest"],
  ["addthis_inline_share_toolbox", "AddThis"],
  ["sharethis-inline-share-buttons", "ShareThis"],
];

const WIDGET_SELECTOR = [
  ...WIDGET_CLASSES.map(([cls]) => "." + cls),
  "iframe[src*='facebook.com/plugins']",
  "iframe[src*='platform.twitter.com']",
  "iframe[src*='platform.x.com']",
  "iframe[src*='syndication.twitter.com']",
  "iframe[src*='platform.linkedin.com']",
  "iframe[src*='assets.pinterest.com']",
  "iframe[src*='instagram.com/embed']",
  "iframe[src*='reddit.com/r/'][src*='embed']",
  "iframe[src*='tiktok.com/embed']",
].join(",");

function labelForHost(host) {
  host = (host || "").toLowerCase();
  for (let [suffix, label] of WIDGET_HOSTS) {
    if (host == suffix || host.endsWith("." + suffix)) {
      return label;
    }
  }
  return "";
}

function labelForNode(doc, node) {
  if (node.localName == "iframe") {
    try {
      return labelForHost(new URL(node.src, doc.documentURI).hostname);
    } catch (e) {
      return "";
    }
  }
  for (let [cls, label] of WIDGET_CLASSES) {
    if (node.classList.contains(cls)) {
      return label;
    }
  }
  return "";
}

export class SkyFoxPrivacyChild extends JSWindowActorChild {
  handleEvent() {
    if (!Services.prefs.getBoolPref("skyfox.privacy.widgets", true)) {
      return;
    }
    let doc = this.document;
    if (!doc?.documentElement || labelForHost(doc.location.hostname)) {
      return;
    }
    for (let node of doc.querySelectorAll(WIDGET_SELECTOR)) {
      this.#replace(doc, node);
    }
  }

  #replace(doc, node) {
    let label = labelForNode(doc, node);
    if (!label || !node.parentNode) {
      return;
    }
    let btn = doc.createElement("button");
    btn.type = "button";
    btn.textContent = "Load " + label + " content";
    btn.style.cssText =
      "color:inherit;display:inline-block;margin:4px 0;padding:6px 10px;" +
      "font:inherit;cursor:pointer;border:1px solid currentColor;" +
      "background:transparent;border-radius:4px;";
    btn.addEventListener("click", event => {
      if (event.isTrusted) {
        btn.replaceWith(node);
      }
    });
    node.replaceWith(btn);
  }
}
