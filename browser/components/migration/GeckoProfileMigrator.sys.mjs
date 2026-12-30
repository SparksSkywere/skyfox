/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// SkyFox: import bookmarks and history from another Gecko browser profile.

import { MigratorBase } from "moz-src:///browser/components/migration/MigratorBase.sys.mjs";
import { MigrationUtils } from "moz-src:///browser/components/migration/MigrationUtils.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  Sqlite: "resource://gre/modules/Sqlite.sys.mjs",
});

const HISTORY_LIMIT = 2000;
const ROOTS = {
  toolbar_____: () => lazy.PlacesUtils.bookmarks.toolbarGuid,
  menu________: () => lazy.PlacesUtils.bookmarks.menuGuid,
  unfiled_____: () => lazy.PlacesUtils.bookmarks.unfiledGuid,
};

function profileRoots(kind) {
  let home = Services.dirsvc.get("Home", Ci.nsIFile).path;
  if (Services.appinfo.OS == "WINNT") {
    let appData = Services.dirsvc.get("AppData", Ci.nsIFile).path;
    if (kind == "firefox") {
      return [PathUtils.join(appData, "Mozilla", "Firefox")];
    }
    return [
      PathUtils.join(appData, "LibreWolf"),
      PathUtils.join(appData, "librewolf"),
    ];
  }
  if (Services.appinfo.OS == "Darwin") {
    let support = PathUtils.join(home, "Library", "Application Support");
    if (kind == "firefox") {
      return [PathUtils.join(support, "Firefox")];
    }
    return [PathUtils.join(support, "LibreWolf")];
  }
  if (kind == "firefox") {
    return [PathUtils.join(home, ".mozilla", "firefox")];
  }
  return [
    PathUtils.join(home, ".librewolf"),
    PathUtils.join(home, ".mozilla", "librewolf"),
  ];
}

function parseProfilesIni(text, root) {
  let profiles = [];
  let current = null;
  for (let raw of text.split(/\r?\n/)) {
    let line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith(";")) {
      continue;
    }
    if (line.startsWith("[") && line.endsWith("]")) {
      current = line.startsWith("[Profile") ? {} : null;
      if (current) {
        profiles.push(current);
      }
      continue;
    }
    if (!current) {
      continue;
    }
    let eq = line.indexOf("=");
    if (eq == -1) {
      continue;
    }
    current[line.slice(0, eq)] = line.slice(eq + 1);
  }
  return profiles
    .filter(profile => profile.Path)
    .map(profile => {
      let path = profile.IsRelative == "0"
        ? profile.Path
        : PathUtils.join(root, ...profile.Path.split(/[\\/]/));
      return {
        id: path,
        name: profile.Name || PathUtils.filename(path),
      };
    });
}

async function profilesFor(kind) {
  let found = [];
  let seen = new Set();
  for (let root of profileRoots(kind)) {
    let ini = PathUtils.join(root, "profiles.ini");
    if (!(await IOUtils.exists(ini))) {
      continue;
    }
    let text = await IOUtils.readUTF8(ini);
    for (let profile of parseProfilesIni(text, root)) {
      if (seen.has(profile.id) || !(await IOUtils.exists(profile.id))) {
        continue;
      }
      let places = PathUtils.join(profile.id, "places.sqlite");
      if (!(await IOUtils.exists(places))) {
        continue;
      }
      seen.add(profile.id);
      found.push(profile);
    }
  }
  return found;
}

async function withPlaces(profilePath, fn) {
  let source = PathUtils.join(profilePath, "places.sqlite");
  let copy = PathUtils.join(
    PathUtils.tempDir,
    "skyfox-import-" + Services.uuid.generateUUID().toString().slice(1, -1) + ".sqlite"
  );
  await IOUtils.copy(source, copy);
  for (let suffix of ["-wal", "-shm"]) {
    if (await IOUtils.exists(source + suffix)) {
      await IOUtils.copy(source + suffix, copy + suffix);
    }
  }
  let conn;
  try {
    conn = await lazy.Sqlite.openConnection({ path: copy, readOnly: true });
    return await fn(conn);
  } finally {
    if (conn) {
      await conn.close();
    }
    for (let suffix of ["", "-wal", "-shm"]) {
      await IOUtils.remove(copy + suffix, { ignoreAbsent: true });
    }
  }
}

async function readBookmarks(conn) {
  let rows = await conn.execute(
    `SELECT b.id, b.guid, b.type, b.parent, b.position, b.title, p.url
     FROM moz_bookmarks b
     LEFT JOIN moz_places p ON b.fk = p.id
     ORDER BY b.parent, b.position`
  );
  let byParent = new Map();
  let roots = new Map();
  for (let row of rows) {
    let parent = row.getResultByName("parent");
    if (!byParent.has(parent)) {
      byParent.set(parent, []);
    }
    byParent.get(parent).push(row);
    let guid = row.getResultByName("guid");
    if (ROOTS[guid]) {
      roots.set(guid, row.getResultByName("id"));
    }
  }
  let built = new Map();
  function build(id) {
    if (built.has(id)) {
      return built.get(id);
    }
    let nodes = [];
    for (let row of byParent.get(id) || []) {
      let type = row.getResultByName("type");
      if (type == lazy.PlacesUtils.bookmarks.TYPE_FOLDER) {
        nodes.push({
          type: lazy.PlacesUtils.bookmarks.TYPE_FOLDER,
          title: row.getResultByName("title") || "",
          children: build(row.getResultByName("id")),
        });
      } else if (type == lazy.PlacesUtils.bookmarks.TYPE_SEPARATOR) {
        nodes.push({ type: lazy.PlacesUtils.bookmarks.TYPE_SEPARATOR });
      } else {
        let url = row.getResultByName("url");
        if (url && /^https?:/i.test(url)) {
          nodes.push({
            title: row.getResultByName("title") || url,
            url,
          });
        }
      }
    }
    built.set(id, nodes);
    return nodes;
  }
  let result = [];
  for (let [guid, id] of roots) {
    result.push({ guid: ROOTS[guid](), children: build(id) });
  }
  return result;
}

async function readHistory(conn) {
  let rows = await conn.execute(
    `SELECT p.url, p.title, v.visit_date
     FROM moz_historyvisits v
     JOIN moz_places p ON p.id = v.place_id
     WHERE p.url LIKE 'http%'
     ORDER BY v.visit_date DESC
     LIMIT ${HISTORY_LIMIT}`
  );
  let pages = new Map();
  for (let row of rows) {
    let url = row.getResultByName("url");
    let page = pages.get(url);
    if (!page) {
      page = { url, title: row.getResultByName("title") || url, visits: [] };
      pages.set(url, page);
    }
    page.visits.push({
      transition: lazy.PlacesUtils.history.TRANSITIONS.LINK,
      date: new Date(row.getResultByName("visit_date") / 1000),
    });
  }
  return [...pages.values()];
}

class GeckoProfileMigrator extends MigratorBase {
  getSourceProfiles() {
    return profilesFor(this.constructor.profileKind);
  }

  async getResources(profile) {
    if (!profile?.id) {
      return [];
    }
    let resources = [];
    let bookmarks = await withPlaces(profile.id, readBookmarks).catch(() => []);
    let bookmarkCount = bookmarks.reduce(
      (sum, root) => sum + root.children.length,
      0
    );
    if (bookmarkCount) {
      resources.push({
        type: MigrationUtils.resourceTypes.BOOKMARKS,
        available: bookmarkCount,
        migrate: async callback => {
          try {
            for (let root of bookmarks) {
              if (root.children.length) {
                await MigrationUtils.insertManyBookmarksWrapper(
                  root.children,
                  root.guid
                );
              }
            }
            callback(true);
          } catch (e) {
            console.error(e);
            callback(false);
          }
        },
      });
    }
    let history = await withPlaces(profile.id, readHistory).catch(() => []);
    if (history.length) {
      resources.push({
        type: MigrationUtils.resourceTypes.HISTORY,
        available: history.length,
        migrate: async callback => {
          try {
            await MigrationUtils.insertVisitsWrapper(history);
            callback(true);
          } catch (e) {
            console.error(e);
            callback(false);
          }
        },
      });
    }
    return resources;
  }
}

export class FirefoxBrowserMigrator extends GeckoProfileMigrator {
  static get key() {
    return "firefox";
  }

  static get profileKind() {
    return "firefox";
  }

  static get displayNameL10nID() {
    return "migration-wizard-migrator-display-name-firefox";
  }

  static get brandImage() {
    return "chrome://branding/content/icon64.png";
  }
}

export class LibreWolfProfileMigrator extends GeckoProfileMigrator {
  static get key() {
    return "librewolf";
  }

  static get profileKind() {
    return "librewolf";
  }

  static get displayNameL10nID() {
    return "migration-wizard-migrator-display-name-librewolf";
  }

  static get brandImage() {
    return "chrome://branding/content/icon64.png";
  }
}
