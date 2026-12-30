# Extract a local host list from bundled filter sources.
# Runtime never fetches these; this script is only for regenerating the module.

from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "scripts" / "adlists"
OUT = ROOT / "browser" / "modules" / "SkyFoxBlockHosts.sys.mjs"

ALLOW = {
    "google.com",
    "googleapis.com",
    "gstatic.com",
    "googletagmanager.com",
    "recaptcha.net",
    "googlevideo.com",
    "gvt1.com",
    "gvt2.com",
    "youtube.com",
    "ytimg.com",
    "youtu.be",
    "gmail.com",
    "googlemail.com",
    "android.com",
    "amazon.com",
    "amazon.co.uk",
    "ssl-images-amazon.com",
    "media-amazon.com",
    "images-amazon.com",
    "microsoft.com",
    "live.com",
    "office.com",
    "office.net",
    "microsoftonline.com",
    "apple.com",
    "icloud.com",
    "mzstatic.com",
    "wikipedia.org",
    "wikimedia.org",
    "github.com",
    "githubassets.com",
    "githubusercontent.com",
    "twitter.com",
    "x.com",
    "twimg.com",
    "t.co",
    "bit.ly",
    "tinyurl.com",
    "gravatar.com",
    "facebook.com",
    "fb.com",
    "fbcdn.net",
    "instagram.com",
    "cdninstagram.com",
    "reddit.com",
    "redditstatic.com",
    "redditmedia.com",
    "redd.it",
    "cloudflare.com",
    "cloudflare.net",
    "akamaihd.net",
    "akamaized.net",
    "akamai.net",
    "fastly.net",
    "cloudfront.net",
    "awswaf.com",
    "payments-amazon.com",
    "paypal.com",
    "paypalobjects.com",
}

# Apex names of shared hosting and CDNs. Blocking the apex cancels every
# site that stores scripts, images, or pages there. Specific subdomains can
# still be blocked.
SHARED_APEX = {
    "amazonaws.com",
    "jsdelivr.net",
    "azureedge.net",
    "azurewebsites.net",
}

HOST_RE = re.compile(
    r"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$"
)
EASY_RE = re.compile(r"^\|\|([a-z0-9.-]+)\^(?:\|)?(?:\$([a-z0-9~,.-]+))?$", re.I)
WHOLE_HOST_OPTIONS = {
    "third-party",
    "3p",
    "document",
    "popup",
    "~object",
    "~media",
    "~stylesheet",
    "~subdocument",
}


def allowed(host: str) -> bool:
    if host in ALLOW:
        return True
    for parent in ALLOW:
        if host.endswith("." + parent):
            # Keep well-known ad/tracker children of big sites.
            first = host.split(".")[0]
            if first in {
                "ads",
                "ad",
                "adservice",
                "pagead",
                "pagead2",
                "googleads",
                "ade",
                "adclick",
                "analytics",
                "pixel",
                "telemetry",
                "metrics",
                "smetrics",
                "securepubads",
            }:
                return False
            return True
    return False


def add_host(hosts: set[str], raw: str) -> None:
    host = raw.strip().lower().rstrip(".")
    if host.startswith("www."):
        host = host[4:]
    if not HOST_RE.match(host):
        return
    if re.match(r"^\d+(\.\d+)+\.?$", host):
        return
    if host in SHARED_APEX or allowed(host):
        return
    hosts.add(host)


def from_yoyo(path: Path, hosts: set[str]) -> None:
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        add_host(hosts, line)


def from_filter_file(path: Path, hosts: set[str]) -> None:
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if line.startswith("!") or "domain=" in line:
            continue
        m = EASY_RE.match(line.strip())
        if not m:
            continue
        options = set(m.group(2).lower().split(",")) if m.group(2) else set()
        if options <= WHOLE_HOST_OPTIONS:
            add_host(hosts, m.group(1))


def main() -> None:
    hosts: set[str] = set()
    extras = [
        "doubleclick.net",
        "googleadservices.com",
        "googlesyndication.com",
        "googletagservices.com",
        "google-analytics.com",
        "adservice.google.com",
        "ads.google.com",
        "pagead2.googlesyndication.com",
        "tpc.googlesyndication.com",
        "securepubads.g.doubleclick.net",
        "cm.g.doubleclick.net",
        "g.doubleclick.net",
        "static.doubleclick.net",
        "stats.g.doubleclick.net",
        "ad.doubleclick.net",
        "googleads.g.doubleclick.net",
        "adservice.google.co.uk",
        "ads.youtube.com",
        "s0.2mdn.net",
        "2mdn.net",
        "media.net",
        "amazon-adsystem.com",
        "advertising.amazon.com",
        "c.amazon-adsystem.com",
        "aax.amazon-adsystem.com",
        "connect.facebook.net",
        "facebook.net",
        "an.facebook.com",
        "pixel.facebook.com",
        "ads.facebook.com",
        "bat.bing.com",
        "ads.microsoft.com",
        "ads.yahoo.com",
        "ads.twitter.com",
        "static.ads-twitter.com",
        "analytics.twitter.com",
        "ads-api.twitter.com",
        "ads.linkedin.com",
        "px.ads.linkedin.com",
        "snap.licdn.com",
        "alb.reddit.com",
        "events.reddit.com",
        "pixel-config.reddit.com",
        "hotjar.com",
        "hotjar.io",
        "fullstory.com",
        "clarity.ms",
        "mouseflow.com",
        "luckyorange.com",
        "crazyegg.com",
        "inspectlet.com",
        "sessioncam.com",
        "mixpanel.com",
        "amplitude.com",
        "segment.com",
        "segment.io",
        "heap.io",
        "heapanalytics.com",
        "quantserve.com",
        "scorecardresearch.com",
        "imrworldwide.com",
        "chartbeat.com",
        "chartbeat.net",
        "taboola.com",
        "trc.taboola.com",
        "cdn.taboola.com",
        "outbrain.com",
        "widgets.outbrain.com",
        "mgid.com",
        "revcontent.com",
        "zergnet.com",
        "criteo.com",
        "criteo.net",
        "adnxs.com",
        "adsrvr.org",
        "rubiconproject.com",
        "openx.net",
        "pubmatic.com",
        "casalemedia.com",
        "indexww.com",
        "smartadserver.com",
        "lijit.com",
        "sovrn.com",
        "bidswitch.net",
        "rlcdn.com",
        "bluekai.com",
        "exelator.com",
        "krxd.net",
        "demdex.net",
        "omtrdc.net",
        "adobedtm.com",
        "2o7.net",
        "omtrdc.net",
        "everesttech.net",
        "mathtag.com",
        "moatads.com",
        "moatpixel.com",
        "doubleverify.com",
        "adsafeprotected.com",
        "iasds01.com",
        "adform.net",
        "adformdsp.net",
        "contextweb.com",
        "spotxchange.com",
        "spotx.tv",
        "teads.tv",
        "yieldmo.com",
        "sharethrough.com",
        "triplelift.com",
        "conversantmedia.com",
        "adsymptotic.com",
        "branch.io",
        "appsflyer.com",
        "adjust.com",
        "kochava.com",
        "singular.net",
        "ads-twitter.com",
    ]
    for h in extras:
        add_host(hosts, h)

    from_yoyo(SRC / "yoyo.txt", hosts)
    for name in (
        "easylist_adservers.txt",
        "easyprivacy_trackingservers.txt",
        "easyprivacy_thirdparty.txt",
    ):
        path = SRC / name
        if path.exists():
            from_filter_file(path, hosts)

    ordered = sorted(hosts)
    body = "\n".join(ordered)
    OUT.write_text(
        "/* This Source Code Form is subject to the terms of the Mozilla Public\n"
        " * License, v. 2.0. If a copy of the MPL was not distributed with this\n"
        " * file, You can obtain one at http://mozilla.org/MPL/2.0/. */\n\n"
        f"// {len(ordered)} hosts. Regenerated by scripts/Build-SkyFoxBlockHosts.py.\n"
        "// Loaded from disk only. The browser never fetches filter lists.\n"
        "// Sorted, one host per line, so it can be searched without a Set.\n"
        "export const SKYFOX_BLOCK_HOSTS = `"
        f"{body}\n"
        "`;\n",
        encoding="utf-8",
        newline="\n",
    )
    print(f"wrote {len(ordered)} hosts to {OUT}")


if __name__ == "__main__":
    main()
