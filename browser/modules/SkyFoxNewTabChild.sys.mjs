/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Paints the New Tab wallpaper and pinned shortcuts supplied by SkyFoxNewTabParent.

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
    } else {
      let win = this.contentWindow;
      let blob = new win.Blob([data.image], { type: data.image.type });
      this.#url = win.URL.createObjectURL(blob);
      style.backgroundImage = `url("${this.#url}")`;
      style.backgroundSize = "cover";
      style.backgroundPosition = "center";
      style.backgroundRepeat = "no-repeat";
      style.backgroundAttachment = "fixed";
    }
    this.#shortcuts(data.shortcuts || []);
  }

  #shortcuts(list) {
    let doc = this.document;
    if (!doc?.body) {
      doc?.addEventListener(
        "DOMContentLoaded",
        () => this.#shortcuts(list),
        { once: true }
      );
      return;
    }
    let panel = doc.getElementById("skyfox-home");
    if (!panel) {
      panel = doc.createElement("div");
      panel.id = "skyfox-home";
      panel.style.cssText =
        "box-sizing:border-box;min-height:100vh;padding:48px 32px;display:flex;flex-direction:column;align-items:center;gap:20px;font:15px sans-serif;color:CanvasText;";
      doc.body.append(panel);
    }
    panel.replaceChildren();

    let grid = doc.createElement("div");
    grid.style.cssText =
      "display:flex;flex-wrap:wrap;justify-content:center;gap:12px;max-width:880px;";
    for (let item of list) {
      let tile = doc.createElement("div");
      tile.style.cssText =
        "display:flex;align-items:center;gap:6px;padding:10px 12px;border-radius:10px;background:color-mix(in srgb, Canvas 82%, transparent);box-shadow:0 1px 4px rgb(0 0 0 / 25%);";
      let link = doc.createElement("a");
      link.href = item.url;
      link.textContent = item.title;
      link.style.cssText =
        "color:inherit;text-decoration:none;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
      let remove = doc.createElement("button");
      remove.type = "button";
      remove.textContent = "×";
      remove.title = "Remove shortcut";
      remove.style.cssText =
        "border:0;background:transparent;color:inherit;cursor:pointer;font-size:16px;";
      remove.addEventListener("click", () => {
        this.sendQuery("remove", { url: item.url }).then(
          next => this.#shortcuts(next || []),
          () => {}
        );
      });
      tile.append(link, remove);
      grid.append(tile);
    }
    panel.append(grid);

    let form = doc.createElement("form");
    form.style.cssText =
      "display:flex;flex-wrap:wrap;justify-content:center;gap:8px;";
    let title = doc.createElement("input");
    title.placeholder = "Name";
    title.maxLength = 80;
    let url = doc.createElement("input");
    url.placeholder = "https://";
    url.maxLength = 2048;
    let add = doc.createElement("button");
    add.type = "submit";
    add.textContent = "Pin shortcut";
    for (let field of [title, url]) {
      field.style.cssText =
        "padding:8px 10px;border-radius:8px;border:1px solid color-mix(in srgb, CanvasText 30%, transparent);background:Canvas;color:CanvasText;";
    }
    add.style.cssText =
      "padding:8px 12px;border-radius:8px;border:0;cursor:pointer;";
    form.append(title, url, add);
    form.addEventListener("submit", event => {
      event.preventDefault();
      let value = url.value.trim();
      if (!/^https?:\/\//i.test(value)) {
        value = "https://" + value;
      }
      this.sendQuery("add", { title: title.value.trim(), url: value }).then(
        next => this.#shortcuts(next || []),
        () => {}
      );
    });
    panel.append(form);
  }
}
