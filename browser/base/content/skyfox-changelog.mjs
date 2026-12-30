/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Renders the bundled changelog on about:changelog.

import { CHANGELOG_MD } from "chrome://browser/content/skyfox-changelog-data.mjs";

function esc(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function inline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(
      /\[([^\]]+)\]\((https?:\/\/[^)]+|about:[^)]+)\)/g,
      '<a href="$2">$1</a>'
    );
}

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function render(md) {
  let lines = md.replace(/\r\n/g, "\n").split("\n");
  let out = [];
  let inList = false;
  for (let raw of lines) {
    let line = raw;
    if (line.startsWith("- ")) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push("<li>" + inline(line.slice(2)) + "</li>");
      continue;
    }
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
    if (line.startsWith("# ")) {
      let title = line.slice(2);
      out.push("<h1>" + inline(title) + "</h1>");
    } else if (line.startsWith("## ")) {
      let title = line.slice(3);
      let id = slug(title);
      out.push('<h2 id="' + id + '">' + inline(title) + "</h2>");
    } else if (line.startsWith("### ")) {
      out.push("<h3>" + inline(line.slice(4)) + "</h3>");
    } else if (line.startsWith("#### ")) {
      out.push("<h4>" + inline(line.slice(5)) + "</h4>");
    } else if (line.startsWith("---")) {
      out.push("<hr/>");
    } else if (line.trim() == "") {
      out.push("");
    } else {
      out.push("<p>" + inline(line) + "</p>");
    }
  }
  if (inList) {
    out.push("</ul>");
  }
  return out.join("\n");
}

document.getElementById("content").innerHTML = render(CHANGELOG_MD);
