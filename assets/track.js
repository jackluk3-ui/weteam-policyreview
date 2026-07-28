/* ==========================================================================
   track.js — 客戶閱讀追蹤引擎
   雙模式：
     1) 示範模式（預設）：事件寫入 localStorage，同機儀表板可讀。
     2) 上雲模式：設定 window.TRACK_ENDPOINT = "/collect" 即改用 sendBeacon 送後端。
   量度：總停留時間（只計前景）、每分節停留、揭動深度、有冇到 CTA。
   針對微信 WebView：visibilitychange / pagehide / blur 皆會暫停並 flush。
   ========================================================================== */
(function () {
  "use strict";

  // ---------- 基本識別 ----------
  var meta = document.querySelector('meta[name="article-id"]');
  var ARTICLE_ID = meta ? meta.getAttribute("content") : "unknown";
  var params = new URLSearchParams(location.search);
  var CLIENT_TOKEN = params.get("c") || "anon";
  var ENDPOINT = window.TRACK_ENDPOINT || null;         // null = 示範模式
  var STORE_KEY = "weteam_events";                       // localStorage 匯總表
  var HEARTBEAT_MS = 15000;

  function uuid() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0, v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
  function nowMs() { return new Date().getTime(); }

  var SESSION_ID = uuid();
  var VISITOR_ID = localStorage.getItem("weteam_visitor") || uuid();
  localStorage.setItem("weteam_visitor", VISITOR_ID);

  var ENTERED_NAME = localStorage.getItem("weteam_name") || "";

  // ---------- 計時狀態 ----------
  var startedAt = nowMs();
  var totalDwellMs = 0;
  var lastResume = nowMs();
  var isVisible = (document.visibilityState !== "hidden");
  var maxScrollPct = 0;
  var reachedCta = false;

  var sectionEls = Array.prototype.slice.call(document.querySelectorAll("[data-section]"));
  var sectionMs = {};       // id -> 累積毫秒
  sectionEls.forEach(function (el) { sectionMs[el.getAttribute("data-section")] = 0; });
  var activeSection = null;  // 當前主要可見分節 id
  var activeSince = nowMs();
  var ratios = {};           // id -> 當前可見比例

  // ---------- 累加時間 ----------
  function accrue() {
    var t = nowMs();
    if (isVisible) {
      totalDwellMs += (t - lastResume);
      if (activeSection && sectionMs.hasOwnProperty(activeSection)) {
        sectionMs[activeSection] += (t - activeSince);
      }
    }
    lastResume = t;
    activeSince = t;
  }

  // 揀出可見比例最高嗰節做 active
  function recomputeActive() {
    accrue();
    var best = null, bestR = 0.05;   // 至少 5% 可見先當 active
    for (var id in ratios) {
      if (ratios[id] > bestR) { bestR = ratios[id]; best = id; }
    }
    activeSection = best;
  }

  // ---------- IntersectionObserver：分節可見度 ----------
  if ("IntersectionObserver" in window && sectionEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var id = e.target.getAttribute("data-section");
        ratios[id] = e.isIntersecting ? e.intersectionRatio : 0;
        if (id === "cta" && e.isIntersecting) reachedCta = true;
      });
      recomputeActive();
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    sectionEls.forEach(function (el) { io.observe(el); });
  }

  // ---------- 揭動深度 ----------
  var scrollTick = false;
  function onScroll() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(function () {
      var doc = document.documentElement;
      var scrolled = (window.scrollY || doc.scrollTop) + window.innerHeight;
      var full = Math.max(doc.scrollHeight, document.body.scrollHeight);
      var pct = Math.min(100, Math.round((scrolled / full) * 100));
      if (pct > maxScrollPct) maxScrollPct = pct;
      scrollTick = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  // ---------- 可見度變化（微信切對話等）----------
  function pause() { accrue(); isVisible = false; }
  function resume() { isVisible = true; lastResume = nowMs(); activeSince = nowMs(); }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") { pause(); flush("end"); }
    else { resume(); }
  });
  window.addEventListener("pagehide", function () { pause(); flush("end"); });
  window.addEventListener("blur", pause);
  window.addEventListener("focus", resume);

  // ---------- 組裝快照 ----------
  function snapshot(type) {
    accrue();
    var sections = [];
    for (var id in sectionMs) sections.push({ id: id, ms: Math.round(sectionMs[id]) });
    return {
      type: type,
      sessionId: SESSION_ID,
      visitorId: VISITOR_ID,
      clientToken: CLIENT_TOKEN,
      articleId: ARTICLE_ID,
      name: ENTERED_NAME,
      ts: nowMs(),
      startedAt: startedAt,
      totalDwellMs: Math.round(totalDwellMs),
      maxScrollPct: maxScrollPct,
      reachedCta: reachedCta,
      sections: sections,
      ua: navigator.userAgent
    };
  }

  // ---------- 送出：雙模式 ----------
  function flush(type) {
    var snap = snapshot(type);
    if (ENDPOINT) {
      // 上雲模式
      try {
        var blob = new Blob([JSON.stringify(snap)], { type: "application/json" });
        if (navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, blob);
        else fetch(ENDPOINT, { method: "POST", body: JSON.stringify(snap), keepalive: true, headers: { "Content-Type": "application/json" } });
      } catch (e) { /* 靜默 */ }
    } else {
      // 示範模式：localStorage upsert（以 sessionId 為主鍵，最新快照覆蓋）
      try {
        var all = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
        var i = -1;
        for (var k = 0; k < all.length; k++) { if (all[k].sessionId === SESSION_ID) { i = k; break; } }
        if (i >= 0) all[i] = snap; else all.push(snap);
        localStorage.setItem(STORE_KEY, JSON.stringify(all));
      } catch (e) { /* 靜默 */ }
    }
  }

  // ---------- 心跳 ----------
  setInterval(function () { if (isVisible) flush("heartbeat"); }, HEARTBEAT_MS);
  flush("start");

  // ---------- 可選：稱呼提示 ----------
  window.WeTeamAskName = function () {
    if (ENTERED_NAME) return;
    var box = document.getElementById("nameAsk");
    if (!box) return;
    box.classList.add("show");
    var btn = document.getElementById("nameOk");
    var inp = document.getElementById("nameInput");
    btn.addEventListener("click", function () {
      var v = (inp.value || "").trim();
      if (v) { ENTERED_NAME = v; localStorage.setItem("weteam_name", v); flush("heartbeat"); }
      box.classList.remove("show");
    });
  };
})();
