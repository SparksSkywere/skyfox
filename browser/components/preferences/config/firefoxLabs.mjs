/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

import { SettingGroupManager } from "chrome://browser/content/preferences/config/SettingGroupManager.mjs";

SettingGroupManager.registerGroup("firefoxLabsFeatures", {
  items: [],
  hidden: true,
});

let category = document.getElementById("category-experimental");
if (category) {
  category.hidden = true;
}
try {
  Services.prefs.setBoolPref("browser.preferences.experimental.hidden", true);
} catch (e) {}
