/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// SkyFox: decrypt saved logins from another Gecko profile's key database.

import { ctypes } from "moz-src:///toolkit/components/ctypes/ctypes.sys.mjs";

const CKM_DES3_CBC = 0x00000133;
const CKM_AES_CBC = 0x00001082;
const DES3_OID = "2a864886f70d0307";
const AES256_OID = "60864801650304012a";
const CKM_AES_KEY_GEN = 0x00001080;
const CKM_AES_GCM = 0x00001087;
const CKM_AES_KEY_WRAP_KWP = 0x0000210b;
const CKA_ENCRYPT = 0x00000104;
const CKA_DECRYPT = 0x00000101;

const SECItem = new ctypes.StructType("SECItem", [
  { type: ctypes.int },
  { data: ctypes.unsigned_char.ptr },
  { len: ctypes.unsigned_int },
]);

function nssLib() {
  let name = {
    WINNT: "nss3.dll",
    Darwin: "libnss3.dylib",
  }[Services.appinfo.OS] || "libnss3.so";
  let path = PathUtils.join(
    Services.dirsvc.get("GreD", Ci.nsIFile).path,
    name
  );
  return ctypes.open(path);
}

function declare(lib) {
  return {
    open: lib.declare(
      "SECMOD_OpenUserDB",
      ctypes.default_abi,
      ctypes.voidptr_t,
      ctypes.char.ptr
    ),
    close: lib.declare(
      "SECMOD_CloseUserDB",
      ctypes.default_abi,
      ctypes.int,
      ctypes.voidptr_t
    ),
    needLogin: lib.declare(
      "PK11_NeedLogin",
      ctypes.default_abi,
      ctypes.int,
      ctypes.voidptr_t
    ),
    checkPassword: lib.declare(
      "PK11_CheckUserPassword",
      ctypes.default_abi,
      ctypes.int,
      ctypes.voidptr_t,
      ctypes.char.ptr
    ),
    findKey: lib.declare(
      "PK11_FindFixedKey",
      ctypes.default_abi,
      ctypes.voidptr_t,
      ctypes.voidptr_t,
      ctypes.unsigned_long,
      SECItem.ptr,
      ctypes.voidptr_t
    ),
    listKeys: lib.declare(
      "PK11_ListFixedKeysInSlot",
      ctypes.default_abi,
      ctypes.voidptr_t,
      ctypes.voidptr_t,
      ctypes.char.ptr,
      ctypes.voidptr_t
    ),
    extractKey: lib.declare(
      "PK11_ExtractKeyValue",
      ctypes.default_abi,
      ctypes.int,
      ctypes.voidptr_t
    ),
    keyData: lib.declare(
      "PK11_GetKeyData",
      ctypes.default_abi,
      SECItem.ptr,
      ctypes.voidptr_t
    ),
    freeKey: lib.declare(
      "PK11_FreeSymKey",
      ctypes.default_abi,
      ctypes.void_t,
      ctypes.voidptr_t
    ),
    createContext: lib.declare(
      "PK11_CreateContextBySymKey",
      ctypes.default_abi,
      ctypes.voidptr_t,
      ctypes.unsigned_long,
      ctypes.unsigned_long,
      ctypes.voidptr_t,
      SECItem.ptr
    ),
    cipherOp: lib.declare(
      "PK11_CipherOp",
      ctypes.default_abi,
      ctypes.int,
      ctypes.voidptr_t,
      ctypes.unsigned_char.ptr,
      ctypes.int.ptr,
      ctypes.int,
      ctypes.unsigned_char.ptr,
      ctypes.int
    ),
    finalize: lib.declare(
      "PK11_Finalize",
      ctypes.default_abi,
      ctypes.int,
      ctypes.voidptr_t
    ),
    destroyContext: lib.declare(
      "PK11_DestroyContext",
      ctypes.default_abi,
      ctypes.void_t,
      ctypes.voidptr_t,
      ctypes.bool
    ),
    keyGen: lib.declare(
      "PK11_KeyGen",
      ctypes.default_abi,
      ctypes.voidptr_t,
      ctypes.voidptr_t,
      ctypes.unsigned_long,
      SECItem.ptr,
      ctypes.int,
      ctypes.voidptr_t
    ),
    wrapKey: lib.declare(
      "PK11_WrapSymKey",
      ctypes.default_abi,
      ctypes.int,
      ctypes.unsigned_long,
      SECItem.ptr,
      ctypes.voidptr_t,
      ctypes.voidptr_t,
      SECItem.ptr
    ),
    unwrapKey: lib.declare(
      "PK11_UnwrapSymKey",
      ctypes.default_abi,
      ctypes.voidptr_t,
      ctypes.voidptr_t,
      ctypes.unsigned_long,
      SECItem.ptr,
      SECItem.ptr,
      ctypes.unsigned_long,
      ctypes.unsigned_long,
      ctypes.int
    ),
  };
}

function loginKeyBytes(api, slot, key) {
  // Token secret keys are sensitive, so wrap and unwrap before reading the bytes.
  let wrapping = api.keyGen(slot, CKM_AES_KEY_GEN, null, 16, null);
  if (wrapping.isNull()) {
    throw new Error("Login store key is unreadable");
  }
  let session = null;
  try {
    let wrappedBuf = ctypes.unsigned_char.array(40)();
    let wrapped = new SECItem();
    wrapped.type = 0;
    wrapped.data = wrappedBuf;
    wrapped.len = 40;
    if (api.wrapKey(CKM_AES_KEY_WRAP_KWP, null, wrapping, key, wrapped.address()) != 0) {
      throw new Error("Login store key is unreadable");
    }
    session = api.unwrapKey(
      wrapping,
      CKM_AES_KEY_WRAP_KWP,
      null,
      wrapped.address(),
      CKM_AES_GCM,
      CKA_ENCRYPT | CKA_DECRYPT,
      32
    );
    if (session.isNull() || api.extractKey(session) != 0) {
      throw new Error("Login store key is unreadable");
    }
    let data = api.keyData(session);
    if (data.isNull() || data.contents.len != 32 || data.contents.data.isNull()) {
      throw new Error("Login store key is unreadable");
    }
    let view = ctypes.cast(
      data.contents.data,
      ctypes.unsigned_char.array(32).ptr
    ).contents;
    let raw = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      raw[i] = view[i];
    }
    return raw;
  } finally {
    if (session && !session.isNull()) {
      api.freeKey(session);
    }
    api.freeKey(wrapping);
  }
}

function bytesFromBase64(text) {
  let bin = atob(text);
  let out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function bytesFromBase64Url(text) {
  let padded = text.replace(/-/g, "+").replace(/_/g, "/");
  while (padded.length % 4) {
    padded += "=";
  }
  return bytesFromBase64(padded);
}

function itemFromBytes(bytes) {
  let buf = ctypes.unsigned_char.array(bytes.length)(bytes);
  let item = new SECItem();
  item.type = 0;
  item.data = buf;
  item.len = bytes.length;
  item._buf = buf;
  return item;
}

function readLen(bytes, offset) {
  let first = bytes[offset++];
  if (first < 0x80) {
    return [first, offset];
  }
  let count = first & 0x7f;
  let len = 0;
  for (let i = 0; i < count; i++) {
    len = (len << 8) | bytes[offset++];
  }
  return [len, offset];
}

function readTLV(bytes, offset) {
  let tag = bytes[offset++];
  let [len, start] = readLen(bytes, offset);
  return { tag, start, end: start + len, next: start + len };
}

function hex(bytes) {
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}

function parseSdr(bytes) {
  let seq = readTLV(bytes, 0);
  let keyid = readTLV(bytes, seq.start);
  let alg = readTLV(bytes, keyid.next);
  let oid = readTLV(bytes, alg.start);
  let params = readTLV(bytes, oid.next);
  let data = readTLV(bytes, alg.next);
  let ivBox = params;
  if (bytes[params.start] == 0x04) {
    ivBox = readTLV(bytes, params.start);
  } else if (params.tag == 0x04) {
    ivBox = params;
  }
  return {
    keyid: bytes.slice(keyid.start, keyid.end),
    oid: hex(bytes.slice(oid.start, oid.end)),
    iv: bytes.slice(ivBox.start, ivBox.end),
    data: bytes.slice(data.start, data.end),
  };
}

function unpad(bytes) {
  if (!bytes.length) {
    return bytes;
  }
  let pad = bytes[bytes.length - 1];
  if (pad < 1 || pad > 16 || pad > bytes.length) {
    return bytes;
  }
  return bytes.slice(0, bytes.length - pad);
}

async function copyDb(profilePath, destDir) {
  for (let name of [
    "key4.db",
    "cert9.db",
    "key4.db-wal",
    "cert9.db-wal",
    "key4.db-shm",
    "cert9.db-shm",
  ]) {
    let source = PathUtils.join(profilePath, name);
    if (await IOUtils.exists(source)) {
      await IOUtils.copy(source, PathUtils.join(destDir, name));
    }
  }
}

export async function openProfileKeys(profilePath) {
  Cc["@mozilla.org/psm;1"].getService(Ci.nsISupports);
  let dir = PathUtils.join(
    PathUtils.tempDir,
    "skyfox-keys-" + Services.uuid.generateUUID().toString().slice(1, -1)
  );
  await IOUtils.makeDirectory(dir);
  await copyDb(profilePath, dir);
  let lib = nssLib();
  let api = declare(lib);
  let spec =
    "configDir='sql:" +
    dir.replace(/\\/g, "/") +
    "' certPrefix='' keyPrefix='' tokenDescription='SkyFoxImport' flags='readOnly'";
  let slot = api.open(spec);
  if (slot.isNull()) {
    lib.close();
    await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true });
    throw new Error("Could not open the source key database");
  }
  if (api.needLogin(slot) && api.checkPassword(slot, "") != 0) {
    api.close(slot);
    lib.close();
    await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true });
    throw new Error("The source profile uses a primary password");
  }
  return {
    decryptSdr(cipherText) {
      let parsed = parseSdr(bytesFromBase64(cipherText));
      let mechanism =
        parsed.oid == AES256_OID
          ? CKM_AES_CBC
          : parsed.oid == DES3_OID
            ? CKM_DES3_CBC
            : 0;
      if (!mechanism) {
        throw new Error("Unsupported login cipher");
      }
      let keyItem = itemFromBytes(parsed.keyid);
      let key = api.findKey(slot, mechanism, keyItem.address(), null);
      if (key.isNull()) {
        throw new Error("Login key missing");
      }
      let iv = itemFromBytes(parsed.iv);
      let ctx = api.createContext(mechanism, CKA_DECRYPT, key, iv.address());
      try {
        if (ctx.isNull()) {
          throw new Error("Could not start login decryption");
        }
        let input = parsed.data;
        let out = ctypes.unsigned_char.array(input.length)();
        let outLen = ctypes.int(0);
        let inBuf = ctypes.unsigned_char.array(input.length)(input);
        if (
          api.cipherOp(
            ctx,
            out,
            outLen.address(),
            input.length,
            inBuf,
            input.length
          ) != 0 ||
          api.finalize(ctx) != 0
        ) {
          throw new Error("Login decryption failed");
        }
        let plain = unpad(Uint8Array.from(out).slice(0, outLen.value));
        return new TextDecoder().decode(plain);
      } finally {
        if (!ctx.isNull()) {
          api.destroyContext(ctx, true);
        }
        api.freeKey(key);
      }
    },
    async decryptJwe(token) {
      let key = api.listKeys(slot, "as-logins-key", null);
      if (key.isNull()) {
        throw new Error("Login store key missing");
      }
      try {
        let raw = loginKeyBytes(api, slot, key);
        let parts = token.split(".");
        let header = parts[0];
        let iv = bytesFromBase64Url(parts[2]);
        let cipher = bytesFromBase64Url(parts[3]);
        let tag = bytesFromBase64Url(parts[4]);
        let packed = new Uint8Array(cipher.length + tag.length);
        packed.set(cipher);
        packed.set(tag, cipher.length);
        let cryptoKey = await crypto.subtle.importKey(
          "raw",
          raw,
          "AES-GCM",
          false,
          ["decrypt"]
        );
        let plain = await crypto.subtle.decrypt(
          {
            name: "AES-GCM",
            iv,
            additionalData: new TextEncoder().encode(header),
          },
          cryptoKey,
          packed
        );
        return new TextDecoder().decode(plain);
      } finally {
        api.freeKey(key);
      }
    },
    async close() {
      api.close(slot);
      lib.close();
      await IOUtils.remove(dir, { recursive: true, ignoreAbsent: true });
    },
  };
}
