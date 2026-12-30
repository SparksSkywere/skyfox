/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Hostname labels typical of fake update and tech-support scam sites.
const HINTS = [
  "adobe-flash",
  "browser-update",
  "flash-player",
  "flashplayer",
  "get-flash",
  "pc-repair",
  "security-alert",
  "system-alert",
  "tech-support",
  "techsupport",
  "update-browser",
  "update-flash",
  "virus-alert",
  "windows-defender-alert",
];

export function isDangerHost(host) {
  if (!host) {
    return false;
  }
  host = host.toLowerCase();
  let labels = host.split(".");
  return HINTS.some(hint =>
    labels.some(
      label =>
        label === hint ||
        label.startsWith(hint + "-") ||
        label.endsWith("-" + hint)
    )
  );
}
