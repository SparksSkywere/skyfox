/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import {
  requestIdleCallback,
  setTimeout,
} from "resource://gre/modules/Timer.sys.mjs";

const RELEASE_DELAY_MS = 5000;
let releasing = false;

function playing(doc) {
  for (let media of doc.querySelectorAll("video, audio")) {
    if (!media.paused && !media.ended) {
      return true;
    }
  }
  return false;
}

function collect() {
  Cu.forceCC();
  Cu.forceGC();
  Cu.forceCC();
}

// Releases unused memory in a content process.
export class SkyFoxMemoryChild extends JSWindowActorChild {
  receiveMessage(msg) {
    let doc = this.document;
    if (!doc || playing(doc)) {
      return null;
    }
    if (msg.name == "trim" && doc.hidden) {
      Cc["@mozilla.org/memory-reporter-manager;1"]
        .getService(Ci.nsIMemoryReporterManager)
        .minimizeMemoryUsage(null);
    } else if (msg.name == "release" && !releasing) {
      releasing = true;
      setTimeout(() => {
        requestIdleCallback(
          () => {
            releasing = false;
            let current = null;
            try {
              current = this.document;
            } catch (e) {}
            if (!current || !playing(current)) {
              collect();
            }
          },
          { timeout: RELEASE_DELAY_MS }
        );
      }, RELEASE_DELAY_MS);
    }
    return null;
  }
}
