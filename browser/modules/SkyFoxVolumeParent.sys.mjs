/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const SITE = /^(youtube|x|[a-z0-9.-]+\.[a-z0-9.-]+)$/;

function readVolumes() {
  try {
    let data = JSON.parse(
      Services.prefs.getStringPref("skyfox.media.volumes", "{}")
    );
    return data && typeof data == "object" ? data : {};
  } catch (e) {
    return {};
  }
}

export class SkyFoxVolumeParent extends JSWindowActorParent {
  receiveMessage(msg) {
    if (msg.name != "volume" || this.browsingContext.usePrivateBrowsing) {
      return null;
    }
    let site = msg.data?.site;
    let percent = msg.data?.percent;
    if (
      typeof site != "string" ||
      !SITE.test(site) ||
      !Number.isInteger(percent) ||
      percent < 0 ||
      percent > 100
    ) {
      return null;
    }
    let volumes = readVolumes();
    volumes[site] = percent;
    let keys = Object.keys(volumes);
    if (keys.length > 200) {
      delete volumes[keys[0]];
    }
    Services.prefs.setStringPref(
      "skyfox.media.volumes",
      JSON.stringify(volumes)
    );
    if (site == "youtube" || site == "x") {
      Services.prefs.setIntPref("skyfox.media.volume." + site, percent);
    }
    return null;
  }
}
