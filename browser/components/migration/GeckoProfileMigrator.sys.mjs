/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// SkyFox: import bookmarks, history, cookies, passwords and form history from another Gecko profile.

import { MigratorBase } from "moz-src:///browser/components/migration/MigratorBase.sys.mjs";
import { MigrationUtils } from "moz-src:///browser/components/migration/MigrationUtils.sys.mjs";
import { openProfileKeys } from "moz-src:///browser/components/migration/GeckoProfileCrypto.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  FormHistory: "resource://gre/modules/FormHistory.sys.mjs",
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

async function withCopy(profilePath, fileName, fn) {
  let source = PathUtils.join(profilePath, fileName);
  let copy = PathUtils.join(
    PathUtils.tempDir,
    "skyfox-import-" +
      Services.uuid.generateUUID().toString().slice(1, -1) +
      ".sqlite"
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
     WHERE p.url LIKE :prefix
     ORDER BY v.visit_date DESC
     LIMIT ${HISTORY_LIMIT}`,
    { prefix: "http%" }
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
    let bookmarks = await withCopy(profile.id, "places.sqlite", readBookmarks).catch(
      () => []
    );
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
    let history = await withCopy(profile.id, "places.sqlite", readHistory).catch(
      () => []
    );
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
    let cookies = await withCopy(profile.id, "cookies.sqlite", readCookies).catch(
      () => []
    );
    if (cookies.length) {
      resources.push({
        type: MigrationUtils.resourceTypes.COOKIES,
        available: cookies.length,
        migrate: callback => {
          let imported = 0;
          for (let cookie of cookies) {
            try {
              Services.cookies.add(
                cookie.host,
                cookie.path,
                cookie.name,
                cookie.value,
                cookie.secure,
                cookie.httpOnly,
                cookie.session,
                cookie.expiry,
                {},
                cookie.sameSite,
                cookie.schemeMap,
                cookie.partitioned
              );
              imported++;
            } catch (e) {
              console.error(e);
            }
          }
          callback(imported > 0);
        },
      });
    }
    let loginCount = await countLogins(profile.id);
    if (loginCount) {
      resources.push({
        type: MigrationUtils.resourceTypes.PASSWORDS,
        available: loginCount,
        migrate: async callback => {
          try {
            let logins = await readLogins(profile.id);
            if (!logins.length) {
              callback(false);
              return;
            }
            await MigrationUtils.insertLoginsWrapper(logins);
            callback(true);
          } catch (e) {
            console.error(e);
            callback(false);
          }
        },
      });
    }
    let forms = await withCopy(profile.id, "formhistory.sqlite", readForms).catch(
      () => []
    );
    if (forms.length) {
      resources.push({
        type: MigrationUtils.resourceTypes.FORMDATA,
        available: forms.length,
        migrate: async callback => {
          try {
            await lazy.FormHistory.update(forms);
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

function column(row, name, fallback) {
  try {
    let value = row.getResultByName(name);
    return value == null ? fallback : Number(value) || fallback;
  } catch (e) {
    return fallback;
  }
}

async function readCookies(conn) {
  let rows;
  try {
    rows = await conn.execute(
      `SELECT host, path, name, value, expiry, isSecure, isHttpOnly,
              sameSite, schemeMap, isPartitionedAttributeSet
       FROM moz_cookies`
    );
  } catch (e) {
    rows = await conn.execute(
      `SELECT host, path, name, value, expiry, isSecure, isHttpOnly
       FROM moz_cookies`
    );
  }
  let now = Date.now();
  let cookies = [];
  for (let row of rows) {
    let expiry = Number(row.getResultByName("expiry")) || 0;
    if (expiry && expiry < 100000000000) {
      expiry *= 1000;
    }
    if (expiry && expiry < now) {
      continue;
    }
    cookies.push({
      host: row.getResultByName("host"),
      path: row.getResultByName("path") || "/",
      name: row.getResultByName("name") || "",
      value: row.getResultByName("value") || "",
      secure: !!row.getResultByName("isSecure"),
      httpOnly: !!row.getResultByName("isHttpOnly"),
      session: !expiry,
      expiry: expiry || now + 86400000,
      sameSite: column(row, "sameSite", 0),
      schemeMap:
        column(row, "schemeMap", 0) ||
        Ci.nsICookie.SCHEME_HTTP | Ci.nsICookie.SCHEME_HTTPS,
      partitioned: !!column(row, "isPartitionedAttributeSet", 0),
    });
  }
  return cookies;
}

async function readForms(conn) {
  let rows = await conn.execute(
    `SELECT fieldname, value FROM moz_formhistory`
  );
  return rows
    .map(row => ({
      op: "add",
      fieldname: row.getResultByName("fieldname"),
      value: row.getResultByName("value"),
    }))
    .filter(item => item.fieldname && item.value);
}

async function rustLoginsActive(profilePath) {
  let prefs = PathUtils.join(profilePath, "prefs.js");
  if (!(await IOUtils.exists(prefs))) {
    return false;
  }
  let text = await IOUtils.readUTF8(prefs);
  return /^user_pref\("signon\.storage\.rust\.active",\s*true\)/m.test(text);
}

const RUST_LOGIN_COUNT = `
  SELECT COUNT(*) AS n FROM (
    SELECT guid FROM loginsL WHERE is_deleted = 0
    UNION
    SELECT guid FROM loginsM WHERE is_overridden = 0
  )`;

const RUST_LOGIN_ROWS = `
  SELECT origin, httpRealm, formActionOrigin, usernameField, passwordField,
         timeCreated, timeLastUsed, timePasswordChanged, timesUsed, secFields
  FROM loginsL WHERE is_deleted = 0
  UNION ALL
  SELECT origin, httpRealm, formActionOrigin, usernameField, passwordField,
         timeCreated, timeLastUsed, timePasswordChanged, timesUsed, secFields
  FROM loginsM WHERE is_overridden = 0`;

async function useRustLogins(profilePath) {
  if (!(await IOUtils.exists(PathUtils.join(profilePath, "logins.db")))) {
    return false;
  }
  if (await rustLoginsActive(profilePath)) {
    return true;
  }
  return !(await IOUtils.exists(PathUtils.join(profilePath, "logins.json")));
}

async function countLogins(profilePath) {
  if (await useRustLogins(profilePath)) {
    let rows = await withCopy(profilePath, "logins.db", conn =>
      conn.execute(RUST_LOGIN_COUNT).catch(() =>
        conn.execute(`SELECT COUNT(*) AS n FROM loginsL WHERE is_deleted = 0`)
      )
    ).catch(() => []);
    return rows[0]?.getResultByName("n") || 0;
  }
  let json = PathUtils.join(profilePath, "logins.json");
  if (!(await IOUtils.exists(json))) {
    return 0;
  }
  try {
    let data = JSON.parse(await IOUtils.readUTF8(json));
    return Array.isArray(data.logins) ? data.logins.length : 0;
  } catch (e) {
    return 0;
  }
}

async function readLogins(profilePath) {
  let keys = await openProfileKeys(profilePath);
  try {
    if (await useRustLogins(profilePath)) {
      return await readRustLogins(profilePath, keys);
    }
    return await readJsonLogins(profilePath, keys);
  } finally {
    await keys.close();
  }
}

async function readJsonLogins(profilePath, keys) {
  let data = JSON.parse(
    await IOUtils.readUTF8(PathUtils.join(profilePath, "logins.json"))
  );
  let logins = [];
  for (let entry of data.logins || []) {
    try {
      logins.push({
        origin: entry.hostname,
        formActionOrigin: entry.formSubmitURL ?? null,
        httpRealm: entry.httpRealm ?? null,
        username: keys.decryptSdr(entry.encryptedUsername),
        password: keys.decryptSdr(entry.encryptedPassword),
        usernameElement: entry.usernameField || "",
        passwordElement: entry.passwordField || "",
        timeCreated: entry.timeCreated,
        timeLastUsed: entry.timeLastUsed,
        timePasswordChanged: entry.timePasswordChanged,
        timesUsed: entry.timesUsed,
      });
    } catch (e) {
      console.error(e);
    }
  }
  return logins;
}

async function readRustLogins(profilePath, keys) {
  let rows = await withCopy(profilePath, "logins.db", conn =>
    conn
      .execute(RUST_LOGIN_ROWS)
      .catch(() =>
        conn.execute(
          `SELECT origin, httpRealm, formActionOrigin, usernameField, passwordField,
                  timeCreated, timeLastUsed, timePasswordChanged, timesUsed, secFields
           FROM loginsL WHERE is_deleted = 0`
        )
      )
  );
  let logins = [];
  for (let row of rows) {
    try {
      let secret = JSON.parse(
        await keys.decryptJwe(row.getResultByName("secFields"))
      );
      logins.push({
        origin: row.getResultByName("origin"),
        formActionOrigin: row.getResultByName("formActionOrigin"),
        httpRealm: row.getResultByName("httpRealm"),
        username: secret.u || secret.username || "",
        password: secret.p || secret.password || "",
        usernameElement: row.getResultByName("usernameField") || "",
        passwordElement: row.getResultByName("passwordField") || "",
        timeCreated: row.getResultByName("timeCreated"),
        timeLastUsed: row.getResultByName("timeLastUsed"),
        timePasswordChanged: row.getResultByName("timePasswordChanged"),
        timesUsed: row.getResultByName("timesUsed"),
      });
    } catch (e) {
      console.error(e);
    }
  }
  return logins;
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
