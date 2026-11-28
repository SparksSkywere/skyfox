(function () {
  if (window.__sfVideoHook) {
    return;
  }
  window.__sfVideoHook = true;

  var TOP = [
    "adPlacements",
    "playerAds",
    "adSlots",
    "adBreakHeartbeatParams",
    "adParams",
  ];
  var NESTED = [
    "adSlotRenderer",
    "adPlacementRenderer",
    "promotedSparklesWebRenderer",
    "promotedSparklesTextSearchRenderer",
    "promotedVideoRenderer",
    "compactPromotedVideoRenderer",
    "inFeedAdLayoutRenderer",
    "brandVideoShelfRenderer",
    "primetimePromoRenderer",
    "displayAdRenderer",
    "videoMastheadAdRenderer",
    "companionAdRenderer",
    "instreamVideoAdRenderer",
    "adBreakServiceRenderer",
    "reelPlayerAdRenderer",
    "playerLegacyDesktopWatchAdsRenderer",
    "adHoverTextButtonRenderer",
    "brandAdRenderer",
    "statementBannerRenderer",
    "adsEngagementPanelContentRenderer",
  ];
  var API =
    /\/youtubei\/v1\/(player|get_watch|next|browse|search|reel|guide)/;
  var BLOCK =
    /\/pagead(?:\/|$)|\/ptracking|\/api\/stats\/ads|\/pcs\/activeview|\/pcs\/view|doubleclick\.net|googlesyndication\.com|googleadservices\.com|\/instream\/ad/;

  function isAdItem(item) {
    if (!item || typeof item !== "object") {
      return false;
    }
    var i;
    for (i = 0; i < NESTED.length; i++) {
      if (NESTED[i] in item) {
        return true;
      }
    }
    var nested =
      (item.richItemRenderer && item.richItemRenderer.content) ||
      (item.richSectionRenderer && item.richSectionRenderer.content);
    if (nested && typeof nested === "object") {
      for (i = 0; i < NESTED.length; i++) {
        if (NESTED[i] in nested) {
          return true;
        }
      }
    }
    return false;
  }

  function strip(obj) {
    if (!obj || typeof obj !== "object") {
      return obj;
    }
    var i;
    var key;
    if (Array.isArray(obj)) {
      for (i = obj.length - 1; i >= 0; i--) {
        if (isAdItem(obj[i])) {
          obj.splice(i, 1);
        } else {
          strip(obj[i]);
        }
      }
      return obj;
    }
    for (i = 0; i < TOP.length; i++) {
      key = TOP[i];
      if (key in obj) {
        delete obj[key];
      }
    }
    for (i = 0; i < NESTED.length; i++) {
      key = NESTED[i];
      if (key in obj) {
        delete obj[key];
      }
    }
    if (obj.playerConfig) {
      delete obj.playerConfig.adRequestConfig;
      delete obj.playerConfig.ads;
      delete obj.playerConfig.daiConfig;
    }
    if (obj.playerResponse) {
      strip(obj.playerResponse);
    }
    if (obj.watchNextResponse) {
      strip(obj.watchNextResponse);
    }
    if (obj.contents) {
      strip(obj.contents);
    }
    if (obj.onResponseReceivedActions) {
      strip(obj.onResponseReceivedActions);
    }
    if (obj.onResponseReceivedEndpoints) {
      strip(obj.onResponseReceivedEndpoints);
    }
    if (obj.frameworkUpdates) {
      strip(obj.frameworkUpdates);
    }
    return obj;
  }

  function unwrap(text) {
    if (typeof text !== "string") {
      return text;
    }
    return text.replace(/^\uFEFF/, "").replace(/^\)\]\}(')?\n?/, "");
  }

  function urlOf(input) {
    try {
      if (typeof input === "string") {
        return input;
      }
      if (input && input.url) {
        return String(input.url);
      }
    } catch (e) {}
    return "";
  }

  function trap(name) {
    var value = window[name];
    if (value) {
      strip(value);
    }
    try {
      Object.defineProperty(window, name, {
        configurable: true,
        enumerable: true,
        get: function () {
          return value;
        },
        set: function (next) {
          value = strip(next);
        },
      });
    } catch (e) {}
  }

  trap("ytInitialPlayerResponse");
  trap("ytInitialData");

  var parse = JSON.parse.bind(JSON);
  JSON.parse = function (text, reviver) {
    return strip(parse(unwrap(text), reviver));
  };

  var origFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = urlOf(input);
    if (BLOCK.test(url)) {
      return Promise.resolve(new Response("", { status: 204 }));
    }
    return origFetch.apply(this, arguments).then(function (res) {
      if (!API.test(url) && !/\/watch\?/.test(url)) {
        return res;
      }
      return res
        .clone()
        .text()
        .then(function (text) {
          try {
            var json = strip(parse(unwrap(text)));
            return new Response(JSON.stringify(json), {
              status: res.status,
              statusText: res.statusText,
              headers: res.headers,
            });
          } catch (err) {
            return res;
          }
        });
    });
  };

  var xhrOpen = XMLHttpRequest.prototype.open;
  var xhrSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__sfUrl = String(url || "");
    return xhrOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    if (BLOCK.test(this.__sfUrl || "")) {
      try {
        this.abort();
      } catch (e) {}
      return;
    }
    if (API.test(this.__sfUrl || "")) {
      this.addEventListener(
        "readystatechange",
        function () {
          if (this.readyState !== 4) {
            return;
          }
          try {
            var raw = unwrap(this.responseText);
            var json = strip(parse(raw));
            var clean = JSON.stringify(json);
            Object.defineProperty(this, "responseText", { value: clean });
            Object.defineProperty(this, "response", {
              value: this.responseType === "json" ? json : clean,
            });
          } catch (e) {}
        },
        { once: true }
      );
    }
    return xhrSend.apply(this, arguments);
  };

  if (navigator.sendBeacon) {
    var beacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url) {
      if (BLOCK.test(String(url || ""))) {
        return true;
      }
      return beacon.apply(this, arguments);
    };
  }

  function skipPlayer() {
    var player =
      document.getElementById("movie_player") ||
      document.querySelector(
        ".html5-video-player.ad-showing, .html5-video-player.ad-interrupting"
      );
    if (
      !player ||
      (!player.classList.contains("ad-showing") &&
        !player.classList.contains("ad-interrupting"))
    ) {
      return;
    }
    var buttons = player.querySelectorAll(
      ".ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button .ytp-ad-component--clickable, .ytp-ad-overlay-close-button"
    );
    var i;
    for (i = 0; i < buttons.length; i++) {
      try {
        buttons[i].click();
      } catch (e) {}
    }
    try {
      if (player.cancelPlayback) {
        player.cancelPlayback();
      }
    } catch (e) {}
    var videos = player.querySelectorAll("video");
    for (i = 0; i < videos.length; i++) {
      try {
        videos[i].muted = true;
        videos[i].volume = 0;
        if (videos[i].duration && isFinite(videos[i].duration)) {
          videos[i].currentTime = videos[i].duration;
        }
        videos[i].playbackRate = 16;
      } catch (e) {}
    }
  }

  function hideSponsored() {
    var nodes = document.querySelectorAll(
      "ytd-ad-slot-renderer, ytd-promoted-sparkles-web-renderer, ytd-promoted-video-renderer, ytd-in-feed-ad-layout-renderer, ytd-display-ad-renderer, ytd-compact-promoted-item-renderer, ytd-video-masthead-ad-v3-renderer, ytd-search-pyv-renderer, ytd-player-legacy-desktop-watch-ads-renderer, #masthead-ad, #player-ads"
    );
    var i;
    for (i = 0; i < nodes.length; i++) {
      nodes[i].style.setProperty("display", "none", "important");
    }
    var cards = document.querySelectorAll(
      "ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, yt-lockup-view-model"
    );
    for (i = 0; i < cards.length; i++) {
      var text = cards[i].textContent || "";
      if (
        /\bSponsored\b/i.test(text) ||
        cards[i].querySelector(
          ".ytwAdBadgeViewModelHost, .badge-style-type-ad, ytd-ad-slot-renderer"
        )
      ) {
        cards[i].style.setProperty("display", "none", "important");
      }
    }
  }

  function tick() {
    try {
      skipPlayer();
      hideSponsored();
      if (window.ytInitialPlayerResponse) {
        strip(window.ytInitialPlayerResponse);
      }
      if (window.ytInitialData) {
        strip(window.ytInitialData);
      }
    } catch (e) {}
    window.requestAnimationFrame(tick);
  }
  window.requestAnimationFrame(tick);
})();
