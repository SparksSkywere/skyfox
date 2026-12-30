/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Paints the New Tab wallpaper supplied by SkyFoxNewTabParent.

export class SkyFoxNewTabChild extends JSWindowActorChild {
  #url = "";

  handleEvent(event) {
    if (
      event.target != this.document ||
      Services.prefs.getBoolPref("browser.newtabpage.enabled", true)
    ) {
      return;
    }
    this.sendQuery("get").then(
      data => this.#apply(data),
      () => {}
    );
  }

  receiveMessage(msg) {
    if (msg.name == "set") {
      this.#apply(msg.data);
    }
  }

  didDestroy() {
    this.#release();
  }

  #release() {
    if (this.#url) {
      this.contentWindow?.URL.revokeObjectURL(this.#url);
      this.#url = "";
    }
  }

  #apply(data) {
    let root = this.document?.documentElement;
    if (!root || !data) {
      return;
    }
    this.#release();
    let style = root.style;
    style.backgroundColor = data.color || "";
    if (!data.image) {
      style.backgroundImage = "";
      return;
    }
    let win = this.contentWindow;
    let blob = new win.Blob([data.image], { type: data.image.type });
    this.#url = win.URL.createObjectURL(blob);
    style.backgroundImage = `url("${this.#url}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
    style.backgroundRepeat = "no-repeat";
    style.backgroundAttachment = "fixed";
  }
}
