/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Fetches YouTube sponsor segments and dislike counts for the content actor.

import { setTimeout, clearTimeout } from "resource://gre/modules/Timer.sys.mjs";

const SPONSOR_CATEGORIES = encodeURIComponent(
  JSON.stringify(["sponsor", "selfpromo", "interaction"])
);
const CACHE_LIMIT = 50;
const cache = new Map();

function cached(key, load) {
  let hit = cache.get(key);
  if (hit) {
    return hit;
  }
  hit = load().catch(() => {
    cache.delete(key);
    return null;
  });
  cache.set(key, hit);
  if (cache.size > CACHE_LIMIT) {
    cache.delete(cache.keys().next().value);
  }
  return hit;
}

async function getJSON(url) {
  let controller = new AbortController();
  let timer = setTimeout(() => controller.abort(), 10000);
  try {
    let res = await fetch(url, {
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal: controller.signal,
    });
    if (res.status == 404) {
      return null;
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function hashPrefix(id) {
  let digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(id)
  );
  return [...new Uint8Array(digest).slice(0, 2)]
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

async function loadSegments(id) {
  let data = await getJSON(
    `https://sponsor.ajay.app/api/skipSegments/${await hashPrefix(id)}` +
      `?categories=${SPONSOR_CATEGORIES}`
  );
  let entry = Array.isArray(data) ? data.find(e => e?.videoID == id) : null;
  let segments = Array.isArray(entry?.segments) ? entry.segments : [];
  return segments
    .filter(Boolean)
    .filter(item => !item.actionType || item.actionType == "skip")
    .map(item => ({
      start: Number(item.segment?.[0]),
      end: Number(item.segment?.[1]),
    }))
    .filter(seg => Number.isFinite(seg.start) && Number.isFinite(seg.end));
}

async function loadDislikes(id) {
  let data = await getJSON(
    `https://returnyoutubedislikeapi.com/votes?videoId=${id}`
  );
  let count = Number(data?.dislikes);
  return Number.isFinite(count) ? count : null;
}

function volumeSite(host) {
  if (/(^|\.)youtube\.com$/.test(host)) {
    return "youtube";
  }
  if (/^(www\.)?(x|twitter)\.com$/.test(host)) {
    return "x";
  }
  return "";
}

export class SkyFoxBlockParent extends JSWindowActorParent {
  receiveMessage(msg) {
    if (msg.name == "volume") {
      let site = volumeSite(this.manager.documentURI?.asciiHost || "");
      let percent = msg.data;
      if (
        site &&
        Number.isInteger(percent) &&
        percent >= 0 &&
        percent <= 100 &&
        this.browsingContext == this.browsingContext.top &&
        !this.browsingContext.usePrivateBrowsing &&
        Services.prefs.getBoolPref("skyfox.media.rememberVolume", true)
      ) {
        Services.prefs.setIntPref("skyfox.media.volume." + site, percent);
      }
      return null;
    }
    let id = msg.data;
    let uri = this.manager.documentURI;
    if (
      typeof id != "string" ||
      !/^[\w-]{11}$/.test(id) ||
      !Services.prefs.getBoolPref("skyfox.block.enabled", true) ||
      this.browsingContext.usePrivateBrowsing ||
      !/(^|\.)youtube\.com$/.test(uri?.asciiHost || "")
    ) {
      return null;
    }
    if (
      msg.name == "segments" &&
      Services.prefs.getBoolPref("skyfox.block.sponsors", true)
    ) {
      return cached("s" + id, () => loadSegments(id));
    }
    if (
      msg.name == "dislikes" &&
      Services.prefs.getBoolPref("skyfox.youtube.dislikes", true)
    ) {
      return cached("d" + id, () => loadDislikes(id));
    }
    return null;
  }
}
