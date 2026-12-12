(function () {
    "use strict";
    var $ = function (id) { return document.getElementById(id); };
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function esc(s) {
      return String(s == null ? "" : s)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    /* ---------- YouTube HD Thumbnail Fallback ---------- */
    document.querySelectorAll("img[data-vid]").forEach(function (img) {
      var vid = img.getAttribute("data-vid");
      var fallbacks = ["sddefault.jpg", "hqdefault.jpg"];
      var idx = 0;
      function next() { if (idx < fallbacks.length) img.src = "https://i.ytimg.com/vi/" + vid + "/" + fallbacks[idx++]; }
      img.addEventListener("error", next);
      img.addEventListener("load", function () { if (img.naturalWidth <= 120) next(); });
    });

    /* ---------- Splash + v2.9.4 Polite Approach B Sound Choice ---------- */
    (function () {
      var sp = $("splash");
      if (!sp) return;
      var bar = $("splash-bar");
      var gate = $("splash-sound-gate");
      var btnOn = $("splash-sound-on");
      var btnOff = $("splash-sound-off");
      var SOUND_KEY = "tsubame-sound-pref";
      var prevPref = null;
      try { prevPref = sessionStorage.getItem(SOUND_KEY); } catch (_) {}

      var isSubViewHash = window.location.hash.indexOf("#archive") === 0 ||
        window.location.hash.indexOf("#history") === 0 ||
        window.location.hash.indexOf("#about") === 0 ||
        window.location.hash.indexOf("#owner") === 0 ||
        window.location.pathname === "/works" ||
        window.location.pathname === "/history" ||
        window.location.pathname === "/about";
      var skipGate = reduced || isSubViewHash || prevPref === "on" || prevPref === "off" || !gate;

      if (skipGate) {
        if (reduced || isSubViewHash) {
          sp.classList.add("done");
        } else {
          setTimeout(function () { sp.classList.add("done"); }, 680);
        }
        return;
      }

      // First visit this session: finish progress bar, then politely present Sound ON / OFF
      sp.setAttribute("aria-hidden", "false");
      setTimeout(function () {
        if (bar) bar.classList.add("is-faded");
        setTimeout(function () {
          if (bar) bar.style.display = "none";
          gate.hidden = false;
        }, 260);
      }, 680);

      function enterSite(withSound) {
        try { sessionStorage.setItem(SOUND_KEY, withSound ? "on" : "off"); } catch (_) {}
        if (withSound) {
          if (typeof window.playTsubameSe === "function") window.playTsubameSe("pop");
          var fab = $("bgm-fab-btn");
          if (fab && fab.getAttribute("aria-pressed") !== "true") {
            fab.click();
          }
        }
        sp.setAttribute("aria-hidden", "true");
        sp.classList.add("done");
      }

      if (btnOn) btnOn.addEventListener("click", function () { enterSite(true); });
      if (btnOff) btnOff.addEventListener("click", function () { enterSite(false); });
    })();

    /* ---------- Compact Globe Language Popover ---------- */
    var langBtn = $("lang-btn"), langMenu = $("lang-menu");
    var I18N_UI = {
      ja: { qPlaceholder: "タイトル・サークル・RJ番号・タグ…", allYears: "すべての年", allCircles: "すべてのサークル", backTop: "ページ上部へ戻る", sorts: { new: "新しい順", old: "古い順", rate: "評価が高い順", sales: "販売数が多い順", cheap: "価格が安い順", exp: "価格が高い順" } },
      cn: { qPlaceholder: "搜索作品名、社团、RJ号、标签…", allYears: "全部年份", allCircles: "全部社团", backTop: "返回页首", sorts: { new: "最新发售优先", old: "最早发售优先", rate: "评分最高优先", sales: "销量最高优先", cheap: "价格最低优先", exp: "价格最高优先" } },
      en: { qPlaceholder: "Search title, circle, RJ code, tag…", allYears: "All Years", allCircles: "All Circles", backTop: "Back to top", sorts: { new: "Newest First", old: "Oldest First", rate: "Highest Rated", sales: "Most Sold", cheap: "Lowest Price", exp: "Highest Price" } }
    };
    var currentLang = "ja";
    /* Language switching re-renders ONLY the active view's dynamic components;
       other views are marked pending and refreshed when entered (showView
       flushes). Rebuilding every view at once (archive + chronicle + annex + news) froze the switch, especially on phones. */
    var langPending = {};
    function runLangGroup(view) {
      if (view === "home") {
        if (typeof window.refreshNewsFlow === "function") window.refreshNewsFlow();
      } else if (view === "archive") {
        if (WORKS) buildFilterOptions();
        if (typeof window.syncArchiveSelects === "function") window.syncArchiveSelects();
        if (WORKS && typeof render === "function") render();
        if (typeof window.refreshAnnex === "function") window.refreshAnnex();
        if (typeof window.refreshArcDayLang === "function") window.refreshArcDayLang();
      } else if (view === "history") {
        /* The era showcase and the on-this-day card live on the History view,
           not Home — grouping them under "home" left them stale when the
           language was switched while standing on History. */
        if (typeof window.refreshEraShowcase === "function") window.refreshEraShowcase();
        if (typeof window.refreshOtdLang === "function") window.refreshOtdLang();
        if (typeof window.refreshChronicleLang === "function") window.refreshChronicleLang();
      }
    }
    function langRefresh(view) {
      var cur = (typeof curView === "string" && curView) ? curView : "home";
      if (view === cur) runLangGroup(view);
      else langPending[view] = true;
    }
    function flushLangPending(view) {
      if (langPending[view]) { langPending[view] = false; runLangGroup(view); }
    }
    function applyLangUI(lang, animate) {
      currentLang = lang;
      var shell = document.querySelector(".page-shell");
      if (animate && shell && !reduced) {
        shell.classList.add("lang-switching");
        setTimeout(function () { shell.classList.remove("lang-switching"); }, 140);
      }
      document.body.setAttribute("data-lang", lang);
      try { localStorage.setItem("fansite-lang", lang); } catch (e) {}
      var pack = I18N_UI[lang] || I18N_UI.ja;
      if ($("f-q")) $("f-q").placeholder = pack.qPlaceholder;
      var backTopBtn = $("back-top-btn");
      if (backTopBtn && pack.backTop) { backTopBtn.setAttribute("aria-label", pack.backTop); backTopBtn.title = pack.backTop; }
      if ($("f-sort")) {
        Array.prototype.forEach.call($("f-sort").options, function (opt) {
          if (pack.sorts[opt.value]) opt.textContent = pack.sorts[opt.value];
        });
      }
      langRefresh("home");
      langRefresh("archive");
      langRefresh("history");
    }
    langBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !langMenu.hidden;
      langMenu.hidden = open;
      langBtn.setAttribute("aria-expanded", open ? "false" : "true");
    });
    document.querySelectorAll("[data-lang-opt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var lang = btn.getAttribute("data-lang-opt");
        document.querySelectorAll("[data-lang-opt]").forEach(function (b) { b.setAttribute("aria-checked", b === btn ? "true" : "false"); });
        langMenu.hidden = true;
        langBtn.setAttribute("aria-expanded", "false");
        applyLangUI(lang, true);
      });
    });
    (function restoreLang() {
      var saved = null;
      try { saved = localStorage.getItem("fansite-lang"); } catch (e) {}
      if (saved && saved !== "ja" && I18N_UI[saved]) {
        document.querySelectorAll("[data-lang-opt]").forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-lang-opt") === saved ? "true" : "false"); });
        applyLangUI(saved);
      }
    })();
    document.addEventListener("click", function (e) {
      if (!langMenu.hidden && !langMenu.contains(e.target) && e.target !== langBtn) {
        langMenu.hidden = true;
        langBtn.setAttribute("aria-expanded", "false");
      }
    });

    /* ---------- Theme Controller (Yuzu / Coral + winter-only Silver, synced via bird click + localStorage) ---------- */
    var THEME_KEY = "site_theme";
    var IN_WINTER = (function () {
      try {
        var parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric" }).formatToParts(new Date());
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].type === "month") { var mo = parseInt(parts[i].value, 10); return mo === 12 || mo === 1 || mo === 2; }
        }
      } catch (_) {}
      var mo2 = new Date().getMonth() + 1;
      return mo2 === 12 || mo2 === 1 || mo2 === 2;
    })();
    var THEMES = IN_WINTER ? ["yuzu", "coral", "silver"] : ["yuzu", "coral"];
    var THEME_META = { yuzu: "#E08D03", coral: "#E8536B", silver: "#EFF6FB" };
    var THEME_BIRDS = {
      yuzu: "/assets/brand/noto-bird-theme-yuzu.webp",
      coral: "/assets/brand/noto-bird-theme-coral.webp",
      silver: "/assets/brand/noto-bird-theme-silver.webp"
    };
    var isThemeTransitioning = false;
    var lastThemeSwitchAt = 0;
    var pendingSiteTheme = null;
    function nextThemeOf(t) {
      var idx = THEMES.indexOf(t);
      return THEMES[((idx >= 0 ? idx : 0) + 1) % THEMES.length];
    }
    function getSiteTheme() {
      var t = document.documentElement.dataset.theme;
      return THEMES.indexOf(t) >= 0 ? t : "yuzu";
    }
    function applySiteTheme(th, persist) {
      pendingSiteTheme = null;
      var next = THEMES.indexOf(th) >= 0 ? th : "yuzu";
      document.documentElement.dataset.theme = next;
      if (persist) {
        try {
          localStorage.setItem(THEME_KEY, next);
          localStorage.setItem("site_theme_v1", "1");
        } catch (_) {}
      }
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", THEME_META[next]);
      var btnBird = $("swallow-btn-bird");
      if (btnBird) btnBird.setAttribute("src", THEME_BIRDS[nextThemeOf(next)]);
    }
    function toggleSiteThemeWithRipple(ev, el) {
      var now = Date.now();
      if (isThemeTransitioning || now - lastThemeSwitchAt < 720) return false;
      lastThemeSwitchAt = now;
      var next = nextThemeOf(getSiteTheme());
      pendingSiteTheme = next;
      if (reduced || typeof document.startViewTransition !== "function") {
        applySiteTheme(next, true);
        return true;
      }
      var rect = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      var cx = (ev && typeof ev.clientX === "number" && ev.clientX > 0) ? ev.clientX : (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
      var cy = (ev && typeof ev.clientY === "number" && ev.clientY > 0) ? ev.clientY : (rect ? rect.top + rect.height / 2 : 90);
      var endR = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
      isThemeTransitioning = true;
      var safetyTimer = setTimeout(function () { isThemeTransitioning = false; pendingSiteTheme = null; }, 900);
      var vt = document.startViewTransition(function () { applySiteTheme(next, true); });
      vt.ready.then(function () {
        document.documentElement.animate(
          { clipPath: ["circle(0px at " + cx + "px " + cy + "px)", "circle(" + endR + "px at " + cx + "px " + cy + "px)"] },
          { duration: 640, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(function () {});
      vt.finished.finally(function () { clearTimeout(safetyTimer); isThemeTransitioning = false; pendingSiteTheme = null; });
      return true;
    }
    applySiteTheme(getSiteTheme(), false);
    window.addEventListener("storage", function (ev) {
      if (ev.key === THEME_KEY) {
        applySiteTheme(ev.newValue, false);
      }
    });

    /* ---------- Faithful Fluent-3D 🐦💨 Theme-Matched Songbird Flight (Right -> Left) ---------- */
    function launchSwallow(ev) {
      if (reduced) return;
      if (document.querySelectorAll(".flying-swallow").length >= 6) return;
      var startY = ev && ev.clientY ? Math.max(84, Math.min(window.innerHeight - 120, ev.clientY)) : window.innerHeight * 0.30;
      var bird = document.createElement("div");
      bird.className = "flying-swallow";
      bird.style.left = (window.innerWidth + 20) + "px";
      bird.style.top = startY + "px";
      var activeTheme = pendingSiteTheme || getSiteTheme();
      var NOTO_PUFF = "/assets/brand/noto-puff-fb0b3b19.webp";
      var birdSrc = THEME_BIRDS[activeTheme] || THEME_BIRDS.yuzu;
      bird.innerHTML = '<img src="' + birdSrc + '" alt="" width="64" height="64" style="display:block;width:64px;height:64px;object-fit:contain;filter:drop-shadow(0 6px 12px rgba(56,34,40,0.16));">';
      document.body.appendChild(bird);

      var wing = bird.querySelector("#fb-wing-el");
      var beak = bird.querySelector("#fb-beak-el");
      var vw = window.innerWidth;
      var startX = vw + 20;
      var hoverX = vw <= 560
        ? Math.max(190, vw * 0.72)
        : Math.max(240, Math.min(vw * 0.64, vw - 140)) + Math.round((Math.random() - 0.5) * 44);
      var hoverYOffset = Math.max(88 - startY, Math.min(180 - startY, (Math.random() - 0.5) * 32));
      var endX = -110;
      var t0 = null, lastPuff = 0;
      var T_IN = 560, T_HOLD = 1480, T_OUT = 680;
      var T_TOTAL = T_IN + T_HOLD + T_OUT;
      var speechText = (typeof ev === "object" && ev && ev._cheerText) ? ev._cheerText : null;
      var bubbleEl = null, bubbleShown = false, bubbleHidden = false;

      function spawnPuff(px, py) {
        var pf = document.createElement("span");
        pf.className = "puff-cloud-rtl";
        pf.style.left = px + "px";
        pf.style.top = py + "px";
        pf.style.setProperty("--py", Math.round((Math.random() - 0.5) * 14) + "px");
        pf.innerHTML = '<img src="' + NOTO_PUFF + '" alt="" width="40" height="40" style="display:block;width:40px;height:40px;object-fit:contain;">';
        document.body.appendChild(pf);
        setTimeout(function () { pf.remove(); }, 950);
      }

      function step(ts) {
        if (!t0) t0 = ts;
        var el = ts - t0;
        var curX = startX, dy = 0, tilt = 0, flapFreq = 16;

        if (el < T_IN) {
          // Beat 1: Fly in from right and brake smoothly into hover spot
          var p1 = el / T_IN;
          var easeOut = 1 - Math.pow(1 - p1, 3);
          curX = startX + (hoverX - startX) * easeOut;
          dy = hoverYOffset * easeOut + Math.sin(p1 * Math.PI) * -14;
          tilt = -8 * (1 - p1);
          if (ts - lastPuff > 130 && p1 < 0.85) {
            lastPuff = ts;
            spawnPuff(curX + 54, startY + dy + 18);
          }
        } else if (el < T_IN + T_HOLD) {
          // Beat 2: Gentle mid-air hover while speaking (speech bubble stays 100% still!)
          var p2 = (el - T_IN) / T_HOLD;
          curX = hoverX;
          dy = hoverYOffset + Math.sin(p2 * Math.PI * 5) * 4.5;
          tilt = Math.sin(p2 * Math.PI * 2.5) * 3.5;
          flapFreq = 22;

          if (!bubbleShown && speechText) {
            bubbleShown = true;
            bubbleEl = document.createElement("div");
            bubbleEl.className = "bird-speech-bubble";
            bubbleEl.textContent = speechText;
            var bx = Math.max(150, Math.min(vw - 16, hoverX + 4));
            var by = Math.max(58, startY + hoverYOffset + 12);
            bubbleEl.style.left = bx + "px";
            bubbleEl.style.top = by + "px";
            document.body.appendChild(bubbleEl);
            requestAnimationFrame(function () {
              if (bubbleEl) bubbleEl.classList.add("show");
            });
          }
          if (beak) {
            var chirping = (p2 < 0.16) || (p2 > 0.24 && p2 < 0.36);
            beak.setAttribute("transform", chirping ? "translate(14,28.8) scale(1.18,1.35) translate(-14,-28.8)" : "");
          }
          if (!bubbleHidden && p2 > 0.86 && bubbleEl) {
            bubbleHidden = true;
            bubbleEl.classList.remove("show");
            bubbleEl.classList.add("hide");
          }
        } else {
          // Beat 3: Puff clouds and zoom away to the left
          var p3 = Math.min((el - T_IN - T_HOLD) / T_OUT, 1);
          var easeIn = p3 * p3 * (2.2 - 1.2 * p3);
          curX = hoverX + (endX - hoverX) * easeIn;
          dy = hoverYOffset - p3 * 22 + Math.sin(p3 * Math.PI * 2) * 10;
          tilt = -10 * p3;
          if (beak) beak.setAttribute("transform", "");
          if (ts - lastPuff > 95 && p3 < 0.88) {
            lastPuff = ts;
            spawnPuff(curX + 54, startY + dy + 18);
          }
        }

        var dx = curX - startX;
        var flap = Math.sin((el / 1000) * Math.PI * (flapFreq * 0.65));
        if (wing) {
          wing.setAttribute("transform", "translate(32,34) rotate(" + (flap * 24).toFixed(1) + ") translate(-32,-34)");
        }
        bird.style.transform = "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0) rotate(" + tilt.toFixed(1) + "deg)";

        if (el < T_TOTAL) requestAnimationFrame(step);
        else {
          bird.remove();
          if (bubbleEl) bubbleEl.remove();
        }
      }
      requestAnimationFrame(step);
    }
    var SWALLOW_CHIRPS = [
      "ちゅんぴー ♪",
      "ちゅんちゅん",
      "ちゅんぴっ",
      "ぴゅーん",
      "ちゅんちゅんぴっ"
    ];
    var SWALLOW_RARE_LINES = [
      "素敵な声をありがとう ♪",
      "いつもありがとう ♪",
      "今日もお疲れさま ♪",
      "今日もいい日になりますように"
    ];
    var swallowClickCount = 0;
    var lastChirpIdx = -1;
    var swallowRareIdx = 0;
    var clicksSinceRare = 0;
    function pickSwallowBubbleText() {
      swallowClickCount++;
      if (swallowClickCount === 1) {
        lastChirpIdx = 0;
        clicksSinceRare = 1;
        return SWALLOW_CHIRPS[0];
      }
      // Low-frequency sincere line (~15% after 3+ chirps and >=4-click cooldown)
      if (swallowClickCount >= 4 && clicksSinceRare >= 4 && Math.random() < 0.15) {
        clicksSinceRare = 0;
        return SWALLOW_RARE_LINES[swallowRareIdx++ % SWALLOW_RARE_LINES.length];
      }
      clicksSinceRare++;
      var idx = Math.floor(Math.random() * (SWALLOW_CHIRPS.length - 1));
      if (idx >= lastChirpIdx) idx++;
      lastChirpIdx = idx;
      return SWALLOW_CHIRPS[idx];
    }
    var swallowLaunches = [];
    var lastSwallowLaunchAt = 0;
    function launchSwallowWithBubble(ev) {
      var now = performance.now();
      if (now - lastSwallowLaunchAt < 450) return;
      swallowLaunches = swallowLaunches.filter(function (t) { return now - t < 2720; });
      if (swallowLaunches.length >= 3) return;
      swallowLaunches.push(now);
      lastSwallowLaunchAt = now;
      var didSwitch = toggleSiteThemeWithRipple(ev, $("swallow-btn"));
      var msg = pickSwallowBubbleText();
      launchSwallow({ _cheerText: msg, _themeSwitch: didSwitch, clientX: ev && ev.clientX, clientY: ev && ev.clientY });
    }
    $("swallow-btn").addEventListener("click", launchSwallowWithBubble);
    // Hero #swallow-btn launches theme-matched swallows & toggles site palette (Apricot <-> Coral)


    /* ---------- CENTERPIECE #1 (v1.2.1 Direction B): Centered Fan-Note Pill + Corner Floating Mini Yuzu Disc ---------- */
    (function () {

      var wrap = $("nav-bgm-wrap"), fabBtn = $("bgm-fab-btn"), fabLab = $("bgm-fab-label");

      var REAL_BGM = [
        { src: "./audio/bgm-2.mp3?v=v1.25.1", title: "Frostline", composer: "Suno AI" },
        { src: "./audio/bgm-3.mp3?v=v1.25.5", title: "Analog Snowfall", composer: "Suno AI" }
      ];
      var trackIdx = 0;
      var playing = false, playCount = 0;
      var realAudio = null;
      var fadeRaf = null;

      // Cross-page BGM handoff (front <-> admin): the player state is kept in
      // sessionStorage so navigating to /admin (or back) resumes the same
      // track at the saved position instead of dropping the music.
      var BGM_STATE_KEY = "tsubame_bgm_state";
      var resumeAt = 0;
      var resumePending = false;

      function saveBgmState() {
        try {
          sessionStorage.setItem(BGM_STATE_KEY, JSON.stringify({
            trackIdx: trackIdx,
            currentTime: realAudio ? realAudio.currentTime : resumeAt,
            playing: playing,
            savedAt: Date.now()
          }));
        } catch (_) {}
      }
      function loadBgmState() {
        try {
          var raw = sessionStorage.getItem(BGM_STATE_KEY);
          if (!raw) return null;
          var st = JSON.parse(raw);
          if (!st || st.playing !== true || typeof st.savedAt !== "number") return null;
          if (Date.now() - st.savedAt > 30 * 60 * 1000) return null;
          return st;
        } catch (_) { return null; }
      }

      function cancelFade() {
        if (fadeRaf) { cancelAnimationFrame(fadeRaf); fadeRaf = null; }
      }
      function fadeHtmlAudio(el, targetVol, ms, onDone) {
        cancelFade();
        if (document.hidden) {
          el.volume = targetVol;
          if (onDone) onDone();
          return;
        }
        var startVol = el.volume;
        var t0 = performance.now();
        function step(now) {
          var p = Math.min(1, (now - t0) / ms);
          el.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * p));
          if (p < 1) fadeRaf = requestAnimationFrame(step);
          else { fadeRaf = null; if (onDone) onDone(); }
        }
        fadeRaf = requestAnimationFrame(step);
      }

      function syncUI() {
        var rt = REAL_BGM[trackIdx % REAL_BGM.length];
        if (fabLab) fabLab.textContent = playing ? rt.title : "BGM";
        if (fabBtn) {
          fabBtn.setAttribute("aria-pressed", playing ? "true" : "false");
          if (playing) fabBtn.title = "♪ " + rt.title + " — " + rt.composer;
        }
        if (wrap) wrap.classList.toggle("playing", playing);
        saveBgmState();
      }

      function onBgmEnded() {
        if (!playing) return;
        trackIdx = (trackIdx + 1) % REAL_BGM.length;
        var nt = REAL_BGM[trackIdx];
        try {
          realAudio.src = nt.src;
          realAudio.volume = 0;
          syncUI();
          var pr = realAudio.play();
          if (pr && typeof pr.then === "function") {
            pr.then(function () {
              if (playing) fadeHtmlAudio(realAudio, 0.24, 1200);
            }).catch(function () {
              playing = false;
              syncUI();
            });
          } else {
            fadeHtmlAudio(realAudio, 0.24, 1200);
          }
        } catch (_) {
          playing = false;
          syncUI();
        }
      }
      function ensureAudio() {
        if (realAudio) return;
        realAudio = new Audio();
        realAudio.loop = false;
        realAudio.preload = "none";
        realAudio.addEventListener("ended", onBgmEnded);
      }

      function startPlay() {
        if (playCount > 0) {
          trackIdx = (trackIdx + 1) % REAL_BGM.length;
        }
        playCount++;
        playing = true;
        var rt = REAL_BGM[trackIdx % REAL_BGM.length];
        try {
          ensureAudio();
          realAudio.src = rt.src;
          realAudio.volume = 0;
          syncUI();
          var playPromise = realAudio.play();
          if (playPromise && typeof playPromise.then === "function") {
            playPromise.then(function () {
              if (playing) fadeHtmlAudio(realAudio, 0.24, 1200);
            }).catch(function () {
              playing = false;
              syncUI();
            });
          } else {
            fadeHtmlAudio(realAudio, 0.24, 1200);
          }
        } catch (_) {
          playing = false;
          syncUI();
        }
      }

      function stopPlay() {
        playing = false;
        syncUI();
        if (realAudio) {
          fadeHtmlAudio(realAudio, 0, 420, function () {
            try { realAudio.pause(); } catch (_) {}
          });
        }
      }

      function syncResumeUI() {
        var rt = REAL_BGM[trackIdx % REAL_BGM.length];
        if (fabLab) fabLab.textContent = rt.title;
        if (fabBtn) fabBtn.title = "\u266a " + rt.title + " \u2014 " + rt.composer;
        if (wrap) wrap.classList.add("playing");
      }
      function resumePlay() {
        var target = resumeAt;
        resumePending = false;
        playing = true;
        playCount++;
        var rt = REAL_BGM[trackIdx % REAL_BGM.length];
        try {
          ensureAudio();
          realAudio.src = rt.src;
          realAudio.volume = 0;
          syncUI();
          var seeked = false;
          var doSeek = function () {
            if (seeked || target <= 0) { seeked = true; return; }
            seeked = true;
            try {
              var d = realAudio.duration;
              realAudio.currentTime = (isFinite(d) && target >= d) ? Math.max(0, d - 0.3) : target;
            } catch (_) {}
          };
          if (realAudio.readyState >= 1) doSeek();
          else realAudio.addEventListener("loadedmetadata", doSeek);
          var rp = realAudio.play();
          if (rp && typeof rp.then === "function") {
            rp.then(function () {
              doSeek();
              if (playing) { fadeHtmlAudio(realAudio, 0.24, 1200); saveBgmState(); }
            }).catch(function () {
              // Autoplay policy blocked the handoff resume: keep the saved
              // position and let one click on the fab pick it up.
              playing = false;
              resumeAt = target;
              resumePending = true;
              syncUI();
              syncResumeUI();
            });
          } else {
            fadeHtmlAudio(realAudio, 0.24, 1200);
          }
        } catch (_) {
          playing = false;
          resumeAt = target;
          resumePending = true;
          syncUI();
          syncResumeUI();
        }
      }

      if (fabBtn) fabBtn.addEventListener("click", function () {
        if (playing) stopPlay(); else if (resumePending) resumePlay(); else startPlay();
      });

      // rAF is suspended in hidden tabs, so a fade started (or in flight) while
      // the tab is in the background would stall and leave the track silent.
      document.addEventListener("visibilitychange", function () {
        if (!realAudio) return;
        if (document.hidden) {
          if (playing) {
            if (!realAudio.paused && realAudio.volume < 0.24) {
              cancelFade();
              realAudio.volume = 0.24;
            }
          } else if (!realAudio.paused) {
            cancelFade();
            realAudio.volume = 0;
            try { realAudio.pause(); } catch (_) {}
          }
        } else if (playing && !realAudio.paused && realAudio.volume < 0.24) {
          fadeHtmlAudio(realAudio, 0.24, 600);
        }
      });

      window.addEventListener("pagehide", saveBgmState);
      setInterval(function () { if (playing) saveBgmState(); }, 2000);

      // Handoff pickup: BGM was playing on the other page (front or admin)
      // when this page loaded -- resume the same track at the saved
      // position. If the browser blocks the automatic play(), the fab shows
      // the track title and one click resumes at the saved position.
      var handoff = loadBgmState();
      if (handoff) {
        trackIdx = ((handoff.trackIdx % REAL_BGM.length) + REAL_BGM.length) % REAL_BGM.length;
        resumeAt = Math.max(0, handoff.currentTime || 0);
        resumePending = true;
        syncResumeUI();
        resumePlay();
      }
    })();

    /* ---------- CENTERPIECE #2: 4-Chapter Creative Arc Showcase (Zero Slider, Live Runtime Data) ---------- */
    var ERA_CHAPTERS = [
      {
        id: 0,
        years: [2017, 2026],
        kicker: { ja: "CHAPTER · SAMPLE", cn: "章节 · 示例", en: "CHAPTER · SAMPLE" },
        headline: {
          ja: "サンプルチャプター（差し替え用）",
          cn: "示例章节（请替换）",
          en: "Sample Chapter (replace with your own)"
        },
        summary: {
          ja: "これはテンプレートのサンプルです。対象アーティストの活動時期ごとに、章の区切り・見出し・要約を書き換えてください。",
          cn: "这是模板示例。请按目标艺人的活动时期，改写每个章节的年份、标题与摘要。",
          en: "This is a template sample. Rewrite each chapter's years, headline, and summary for the periods of the artist you are archiving."
        }
      }
    ];

    var curEraIdx = 0;
    var ERA_WORKS_CACHE = null;

    function eraGateOk() {
      if (window.__ownerHideR18) return false;
      try { return window.localStorage.getItem("site-archive-18") === "1"; } catch (e) { return false; }
    }

    function computeEraData(years) {
      var yearSet = {};
      years.forEach(function (y) { yearSet[String(y)] = true; });
      var totalAll = 0;
      var eraTotal = 0;
      if (typeof YEARS !== "undefined" && YEARS.length) {
        YEARS.forEach(function (p) {
          totalAll += p[1];
          if (yearSet[String(p[0])]) eraTotal += p[1];
        });
      }
      var list = ERA_WORKS_CACHE || (typeof WORKS !== "undefined" && WORKS ? WORKS : null);
      if (!list) return { eraTotal: eraTotal, totalAll: totalAll, circles: [], works: [] };

      var circleCounts = {};
      var eraWorks = [];
      list.forEach(function (r) {
        var yr = r[2] ? r[2].slice(0, 4) : "";
        if (!yearSet[yr]) return;
        eraWorks.push(r);
        if (r[3]) circleCounts[r[3]] = (circleCounts[r[3]] || 0) + 1;
      });
      if (!eraTotal) {
        eraTotal = eraWorks.length;
        totalAll = list.length;
      }
      var topCircles = Object.keys(circleCounts).map(function (c) {
        return { name: c, count: circleCounts[c] };
      }).sort(function (a, b) { return b.count - a.count; }).slice(0, 4);

      var openR18 = eraGateOk();
      var candidates = eraWorks.filter(function (r) { return openR18 || r[11] !== 2; });
      if (!candidates.length) candidates = eraWorks;
      candidates.sort(function (a, b) {
        var sa = (a[7] || 0) * 10 + (a[5] || 0) * 100;
        var sb = (b[7] || 0) * 10 + (b[5] || 0) * 100;
        return sb - sa;
      });
      return {
        eraTotal: eraTotal,
        totalAll: totalAll,
        circles: topCircles,
        works: candidates.slice(0, 3)
      };
    }

    function renderEraShowcase(idx, animate) {
      curEraIdx = Math.max(0, Math.min(ERA_CHAPTERS.length - 1, idx));
      var ch = ERA_CHAPTERS[curEraIdx];
      var lang = currentLang || "ja";
      var stage = $("era-stage");
      if (!stage) return;

      if (animate && !reduced) {
        stage.classList.remove("era-fade-in");
        void stage.offsetWidth;
        stage.classList.add("era-fade-in");
      }

      if ($("era-kicker")) $("era-kicker").textContent = ch.kicker[lang] || ch.kicker.ja;
      if ($("era-headline")) $("era-headline").textContent = ch.headline[lang] || ch.headline.ja;
      if ($("era-summary")) $("era-summary").textContent = ch.summary[lang] || ch.summary.ja;

      var data = computeEraData(ch.years);
      var statEl = $("era-stat-pill");
      if (statEl) {
        if (data.eraTotal > 0 && data.totalAll > 0) {
          var pct = Math.round((data.eraTotal / data.totalAll) * 100);
          statEl.textContent = lang === "cn"
            ? (data.eraTotal + " 部 · 占十年 " + pct + "%")
            : (lang === "en" ? (data.eraTotal + " works · " + pct + "% of decade") : (data.eraTotal + "作 · 10年間の" + pct + "%"));
          statEl.hidden = false;
        } else {
          statEl.hidden = true;
        }
      }

      var cEl = $("era-circles");
      if (cEl) {
        if (data.circles.length) {
          cEl.innerHTML = data.circles.map(function (c) {
            return '<button type="button" class="era-circle-chip" data-era-circle="' + esc(c.name) + '">'
              + '<span class="ec-name">' + esc(c.name) + '</span>'
              + '<span class="ec-cnt">' + c.count + '</span>'
              + '</button>';
          }).join("");
          cEl.querySelectorAll("[data-era-circle]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var cname = btn.getAttribute("data-era-circle");
              if (cname && typeof openArchiveWithCircle === "function") openArchiveWithCircle(cname);
              else if (typeof showView === "function") showView("archive");
            });
          });
        } else {
          cEl.innerHTML = '<span class="era-loading">' + (lang === "cn" ? "读取社团数据中…" : (lang === "en" ? "Loading circles…" : "サークル集計を読み込み中…")) + '</span>';
        }
      }

      var wEl = $("era-works");
      if (wEl) {
        if (data.works.length) {
          var openR18 = eraGateOk();
          wEl.innerHTML = data.works.map(function (r) {
            var isR18 = r[11] === 2;
            var yr = r[2] ? r[2].slice(0, 4) : String(ch.years[ch.years.length - 1]);
            var label = (openR18 || !isR18)
              ? r[1]
              : (lang === "cn" ? (r[3] + " 合作代表作（" + yr + "）") : (lang === "en" ? ("Notable release with " + r[3] + " (" + yr + ")") : (r[3] + " の注目作（" + yr + "）")));
            return '<button type="button" class="era-work-item" data-era-yr="' + esc(yr) + '">'
              + '<span class="ew-yr">' + esc(yr) + '</span>'
              + '<span class="ew-title">' + esc(label) + '</span>'
              + '<span class="ew-arr" aria-hidden="true">→</span>'
              + '</button>';
          }).join("");
          wEl.querySelectorAll("[data-era-yr]").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var y = btn.getAttribute("data-era-yr");
              if (y && typeof openArchiveWithYear === "function") openArchiveWithYear(y);
            });
          });
        } else {
          wEl.innerHTML = '<span class="era-loading">' + (lang === "cn" ? "读取代表作中…" : (lang === "en" ? "Loading works…" : "代表作を読み込み中…")) + '</span>';
        }
      }

      var jEl = $("era-year-jumps");
      if (jEl) {
        jEl.innerHTML = ch.years.map(function (y) {
          var lbl = lang === "cn" ? ("查看 " + y + " 年 →") : (lang === "en" ? ("Browse " + y + " →") : (y + "年の作品 →"));
          return '<button type="button" class="era-jump-btn" data-jump-yr="' + y + '">' + esc(lbl) + '</button>';
        }).join("");
        jEl.querySelectorAll("[data-jump-yr]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            openArchiveWithYear(btn.getAttribute("data-jump-yr"));
          });
        });
      }

      if ($("mem-prev")) $("mem-prev").disabled = curEraIdx <= 0;
      if ($("mem-next")) $("mem-next").disabled = curEraIdx >= ERA_CHAPTERS.length - 1;
      document.querySelectorAll("#year-dial .era-tab").forEach(function (btn) {
        var active = parseInt(btn.getAttribute("data-era"), 10) === curEraIdx;
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    var dial = $("year-dial");
    if (dial) {
      dial.addEventListener("click", function (e) {
        var btn = e.target.closest(".era-tab");
        if (btn) renderEraShowcase(parseInt(btn.getAttribute("data-era"), 10) || 0, true);
      });
    }
    if ($("mem-prev")) $("mem-prev").addEventListener("click", function () { renderEraShowcase(curEraIdx - 1, true); });
    if ($("mem-next")) $("mem-next").addEventListener("click", function () { renderEraShowcase(curEraIdx + 1, true); });
    window.refreshEraShowcase = function () { renderEraShowcase(curEraIdx, false); };
    renderEraShowcase(curEraIdx, false);

    /* The era showcase lives on the History view; the full catalogue is
       only fetched when that view is first entered (showView hook below),
       not at boot. The embedded era data renders the showcase meanwhile. */
    var eraWorksStarted = false;
    window.ensureEraWorks = function () {
      if (eraWorksStarted) return;
      eraWorksStarted = true;
      fetch("./data/works.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (Array.isArray(d) && d.length) {
          ERA_WORKS_CACHE = d;
          renderEraShowcase(curEraIdx, false);
        }
      }).catch(function () {});
    };

    /* ---------- Chronicle （編年）: filter / search / work deep link ---------- */
    function openArchiveWithQuery(q) {
      showView("archive");
      var trySetQ = function () {
        if (WORKS) {
          if ($("f-year")) $("f-year").value = "";
          if ($("f-circle")) $("f-circle").value = "";
          if ($("f-q")) $("f-q").value = q;
          applyFilters(true);
        } else {
          setTimeout(trySetQ, 100);
        }
      };
      trySetQ();
    }

    (function () {
      var tl = $("chr-tl");
      if (!tl) return;
      var CHR_I18N = {
        ja: { ph: "記録を検索（作品名・キーワード・RJ番号）", cnt: function (n, t) { return n + " 件を表示（全 " + t + " 件中）"; } },
        cn: { ph: "搜索记录（作品名、关键词、RJ号）", cnt: function (n, t) { return "显示 " + n + " 条（共 " + t + " 条）"; } },
        en: { ph: "Search records (titles, keywords, RJ codes)", cnt: function (n, t) { return "Showing " + n + " of " + t + " records"; } }
      };
      var CHR_CATS = {
        work: { ja: "作品", cn: "作品", en: "Works", tone: "gold" },
        event: { ja: "催事", cn: "活动", en: "Events", tone: "rose" },
        stream: { ja: "配信", cn: "直播", en: "Streams", tone: "plum" },
        milestone: { ja: "節目", cn: "里程碑", en: "Milestones", tone: "amber" },
        daily: { ja: "日常", cn: "日常", en: "Daily", tone: "muted" },
        media: { ja: "媒体", cn: "媒体", en: "Media", tone: "mint" }
      };
      var CHR_MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      var CHR_MONTH_EN_S = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      var CHR_TXT = {
        ja: { prec: "月次", monthRec: "月次記録", unit: "件", workCard: "作品カード", rowClose: "閉じる", sameEv: "同じ出来事の記録", gap: function (y) { return y + "年 — 記録なし（一手資料なし）"; } },
        cn: { prec: "月次", monthRec: "月次记录", unit: "条", workCard: "作品卡", rowClose: "收起", sameEv: "同一事件的记录", gap: function (y) { return y + "年 — 无记录（无一手资料）"; } },
        en: { prec: "month", monthRec: "Monthly records", unit: "records", workCard: "Work card", rowClose: "Close", sameEv: "Records of the same event", gap: function (y) { return y + " — No records (no primary sources)"; } }
      };
      var CHR_DATA = null, CHR_STATS = null, chrRendered = false, chrLoading = false;
      var CHR_IDX = {};
      var chrCat = "all", chrQ = "";
      function chrLang() { return document.body.getAttribute("data-lang") || "ja"; }
      function chrL(obj) { if (!obj) return ""; var L = chrLang(); return obj[L] || obj.ja || ""; }
      function chrQOf(e) { return ((e.title.ja || "") + " " + (e.title.cn || "") + " " + (e.title.en || "") + " " + (e.work_ref || "")).toLowerCase().replace(/"/g, "'"); }
      function chrSrcHTML(e) {
        var ref = e.source_ref ? chrL(e.source_ref) : (e.source || "");
        return e.source_url ? '<a href="' + esc(e.source_url) + '" target="_blank" rel="noopener noreferrer">' + esc(ref) + "</a>" : esc(ref);
      }
      function chrMetaHTML(e) {
        var c = CHR_CATS[e.category] || CHR_CATS.daily;
        var h = '<span class="chr-chip chr-tone-' + c.tone + (e.unverified ? " chr-chip-unv" : "") + '">' + esc(chrL(c)) + "</span>";
        if (e.work_ref) h += '<button type="button" class="chr-ref" data-ref="' + esc(e.work_ref) + '">' + esc(CHR_TXT[chrLang()].workCard) + " " + esc(e.work_ref) + " →</button>";
        h += '<span class="chr-src">' + chrSrcHTML(e) + "</span>";
        return h;
      }
      var ALMANAC_DATA = null, ALMA_MAP = {};
      function chrNorm(t) { return String(t || "").replace(/[\s、。,.「」『』！!？?・…—ー~〜]/g, ""); }
      function chrSim(a, b) {
        if (!a || !b) return 0;
        if (a.indexOf(b) !== -1 || b.indexOf(a) !== -1) return 1;
        var prev = [], cur = [], i, j;
        for (i = 0; i <= a.length; i++) prev[i] = 0;
        for (j = 1; j <= b.length; j++) {
          cur[0] = 0;
          for (i = 1; i <= a.length; i++) cur[i] = a.charAt(i - 1) === b.charAt(j - 1) ? prev[i - 1] + 1 : Math.max(prev[i], cur[i - 1]);
          var tmp = prev; prev = cur; cur = tmp;
        }
        return 2 * prev[a.length] / (a.length + b.length);
      }
      function chrCont(a, b) {
        if (!a || !b) return 0;
        if (b.indexOf(a) !== -1) return 1;
        var prev = [], cur = [], i, j;
        for (i = 0; i <= a.length; i++) prev[i] = 0;
        for (j = 1; j <= b.length; j++) {
          cur[0] = 0;
          for (i = 1; i <= a.length; i++) cur[i] = a.charAt(i - 1) === b.charAt(j - 1) ? prev[i - 1] + 1 : Math.max(prev[i], cur[i - 1]);
          var tmp = prev; prev = cur; cur = tmp;
        }
        return prev[a.length] / a.length;
      }
      function buildAlmaMap() {
        ALMA_MAP = {};
        if (!ALMANAC_DATA || !CHR_DATA) return;
        var claimed = {};
        CHR_DATA.forEach(function (e) {
          if (!e.date || e.date.length < 10 || claimed[e.date]) return;
          var rows = (ALMANAC_DATA[e.date.slice(5)] || []).filter(function (r) { return r.y === Number(e.date.slice(0, 4)); });
          if (!rows.length) return;
          claimed[e.date] = 1;
          var titleJa = chrNorm((e.title || {}).ja);
          var info = { emoji: "", stories: [] };
          rows.forEach(function (r) {
            /* the operator's ruling (2026-11-30, final): no Almanac echo rows under
               Chronicle entries at all — the Almanac speaks in its own
               section; under a record it only ever restated the day. The
               map now borrows the day's emoji for the title and nothing else.
               Verified-only (operator, 2026-11-30, emoji audit): a story's emoji
               is borrowed only when it is attested in her own posts of that
               day (story flag "v"); unverified story icons stay inside the
               Almanac section and titles fall back to the category glyph. */
            if (!info.emoji && r.emoji && r.v) info.emoji = r.emoji;
          });
          ALMA_MAP[e.id] = info;
        });
      }
      var EMOJI_CFG = null;
      /* Her core emoji set (frequency-counted over her own posts, 2026-11-30):
         an almanac echo emoji survives only when it is one of hers; every
         other echo normalizes to the category default. the operator's anti-fatigue
         rule: 335 echoes / 155 distinct emoji collapse to 66 kept + 6
         category glyphs. Owner overrides (admin) still win over both. */
      var CHR_CORE_EMOJI = ["🐦", "✨", "🥇", "😭", "🎂", "🎁", "🎉", "😈", "🎶", "📸", "💨", "😋", "🎤", "😳", "☺", "🙏", "🥳", "👍", "😇", "💕", "🥹", "♡", "💦", "📢", "♪", "🙇", "❤", "🫶", "🥰", "🎀", "😊", "🥚", "💗", "🎊", "💍", "😤", "🙌", "⛄", "🎧", "🫡", "🎍", "💪", "👏", "🌸", "🙄", "😌", "🤔", "♥", "❣", "✌", "🕶", "🎄", "🦵", "💜", "🐰", "🌻", "🔥", "😍", "🍫", "💙", "🐬", "💛", "🍁", "👀", "❄", "🐶", "😘", "🐟", "🤗", "📣", "🎙", "💥", "📺", "☺️", "✳️", "👌", "✍️", "🙇‍♀️", "1️⃣", "㊗️", "2️⃣", "👐", "⌨️", "▶️", "⬆", "⚠️", "3️⃣", "🌅", "0️⃣", "🏠", "👇🏻", "🦍", "5️⃣", "⭕", "🍮", "🥲", "🥢", "💤", "🫵", "🤝", "🙃", "🐙", "4️⃣", "🐾", "🍣", "🐱", "✌️", "❌", "👈", "🦁", "🫂", "🎅", "☝️", "👉", "📱", "🗿", "😴", "📦", "🤏", "🦊", "🖐", "🤌", "🫰", "✋", "🐴", "🍑", "🌞", "🎋", "👂", "🔁", "🍊", "🍄", "🌱", "🐣", "🌈", "🐉", "🅿️", "7️⃣", "✉️", "🌍", "🐍", "📖", "🐦‍🔥", "1⃣", "6️⃣", "🥺", "⚡", "🍼", "🔪", "🍜", "👋", "🎅🏻", "✝️", "㊗", "🎮", "🪽", "⤴", "🎈", "👇", "🔔", "🍐", "⬇", "💌", "🥥", "🍟", "🖱", "🐤", "🐷", "📷", "🟠", "⬆️", "🌺", "🛍", "🐑", "🍔", "😁", "‼️", "💿", "💚", "♨️", "🍰", "⌨", "🆕", "🍎", "👑", "☁", "💴", "✅", "🤎", "⬇️", "🧊", "🌹", "🍬", "🌳", "🐯", "☔", "💰", "🌃", "9️⃣", "🉐", "👊", "💐", "🥴", "🍭", "🔞", "5⃣", "🏭", "🍙", "🔟", "⤴️", "☕", "🩸", "🫣", "😉", "❤️", "🎒", "🏆", "🀄", "🧹", "🏴‍☠️", "🍉", "🐧", "🎯", "🆙", "📝", "🐘", "🖤", "🌙", "🌟", "☀️", "🧝‍♀️", "🔸", "🤛", "🔄", "🎫", "🩷", "🏀", "🦑", "❤️‍🔥", "🍏", "🌼", "🚗", "🏢", "🍋", "♂", "💣", "0⃣", "⛓️", "🌊", "🍌", "🎨", "♨", "🎃", "💻", "🧦", "🍀", "🥕", "🪦", "♀", "🥤", "8️⃣", "3⃣", "🩵", "🍦", "🎐", "🤜", "🌷", "👿", "🫠", "⚓", "🧡", "🍛", "🍻", "🔎", "🐺", "🫸", "🛐", "🎷", "🏮", "🦖", "🤤", "*️⃣", "🦄", "🟡", "❄️", "💫", "👯‍♀️", "🆖", "👧", "👓", "🌕", "🎭", "🍩", "🍨", "🍿", "🌌", "🐈", "☄️", "🧪", "🐎", "🚃", "🫴", "🍒", "🍓", "👋🏻", "🤍", "🕊", "🦌", "🥞", "🐼", "👶", "‼", "🌎", "💡", "👼🏻", "🏃", "🕳", "⛩️", "💒", "🤙", "🧠", "🥔", "🫷", "🥓", "😡", "✊", "⁉️", "✡️", "⚠", "🍅", "🐢", "❔", "⏺", "💟", "🏖", "💎", "⚫", "🤭", "㊙️", "🍘", "👺", "♠️", "🦒", "🐔", "2⃣", "🏅", "😷", "💭", "⏰", "🍃", "🍵", "💋", "🆗", "🎞️", "💬", "🪄", "🐹", "✖", "✈️", "🎹", "🍕", "🍺", "🤚", "😕", "⭐", "🙂‍↕️", "🍡", "👆", "🚬", "🥷", "🈶", "🖨", "🚩", "🏐", "🛌", "🦋", "🐮", "😮", "😶", "🪬", "🙂‍↔️", "🔆", "🤟", "😂", "🟦", "👁", "💸", "🐿", "🐝", "❣️", "🍸", "⛓", "🐸", "🟢", "🌴", "🎥", "🐕", "🍈", "🇺🇸", "🫧", "🫱", "💮", "🗯", "📍", "🗓", "💅🏻", "♣️", "♥️", "🍪", "⬅", "🦀", "🍧", "➕", "🦡", "🐚", "⚒", "🍥", "💘", "☃️", "♌", "🎩", "🍞", "🎇", "🎆", "🥝", "🌿", "⏬", "👦", "🌐", "🥾", "👩‍⚕️", "💯", "🤪", "☂️", "🍠", "⚖", "😃", "😅", "🍳", "⚽", "⚔️", "🥁", "🍇", "🍗", "🏪", "👵", "➡", "🌠", "🏥", "👮", "🧸", "🍂", "🤞", "📚", "💢", "🧙‍♀️", "📹", "🍴", "⚾", "🏝", "🐇", "☠️", "🪿", "🙅🏻‍♀️", "🐈‍⬛", "🗝", "🍚", "🐒", "🥈", "👩", "🎖", "🤧", "🥭", "🍽", "👦🏻", "🌲", "❕", "▪️", "🔹", "🐥", "🗽", "7⃣", "👧🏻", "🌀", "🦎", "🥖", "🔴", "➖", "👸", "🐐", "🇨🇳", "〰", "⛪", "🔍", "🍯", "😚", "🧍‍♂️", "♦️", "🐵", "🦛", "🥨", "🧁", "🌏", "🔗", "😢", "🐕‍🦺", "🏸", "📓", "🏇", "🏄", "💃", "🙌🏻", "🇯🇲", "🔮", "🍍", "🔓", "6⃣", "⚒️", "🌽", "👾", "🧆", "🎰", "🎠", "🌰", "❤️‍🩹", "🖇️", "☪️", "⚗️", "🍽️", "🗝️", "🎅🏼", "🈷️", "🧶", "🪡", "👛", "🙏🏻", "🔫", "😄", "🍹", "💧", "❓", "😜", "🩶", "🐳", "😞", "😆", "🤐", "😑", "🤫", "🥸", "➗", "✖️", "🗻", "🚽", "👏🏻", "🧝‍♂️", "🌔", "🤓", "🥂", "😪", "😐", "🪼", "🧟‍♀️", "🧴", "🧼", "🤖", "🅰️", "🧢", "🪱", "🛠", "🐏", "🫲", "⚜️", "🦵🏿", "👈🏻", "🎵", "🛍️", "👄", "✍🏻", "👴🏻", "⚰️", "🈹", "🧀", "🍄‍🟫", "🦈", "🍾", "🔃", "🖥", "🏬", "🐜", "🚄", "🛺", "🛸", "🦪", "🙁", "🫶🏻", "🦐", "🎱", "💝", "↔️", "🍱", "😎", "🪓", "🪞", "🐨", "🎪", "👻", "🏊", "🩹", "🥦", "📞", "🧙", "❗", "🕺", "🏩", "🪶", "🦴", "⚖️", "🤒", "🐀", "😵", "🎣", "♠", "🧵", "⚔", "❇️", "😀", "📨", "🖊", "👴", "🫳", "🥜", "🧓", "🪣", "✒️", "🖋", "🎾", "🏓", "🤲", "🥉", "🧙‍♂️", "🚺", "😙", "🟩", "🔰", "🙅", "🧣", "⛸️", "👩‍❤️‍👩", "🩱", "👼", "🏡", "🛒", "🌛", "☂", "🌑", "🔱", "🧧", "🎲", "🎬", "🐻‍❄️", "🐠", "🛀", "💖", "🚑", "👯", "🏫", "🍲", "🐽", "🦇", "🕸", "🌋", "💉", "💓", "🤢"];
      function chrEmojiOf(e) {
        if (EMOJI_CFG && Object.prototype.hasOwnProperty.call(EMOJI_CFG.overrides, e.id)) return EMOJI_CFG.overrides[e.id];
        var info = ALMA_MAP[e.id];
        if (info && info.emoji && CHR_CORE_EMOJI.indexOf(info.emoji) !== -1) return info.emoji;
        return e.fe || (EMOJI_CFG ? (EMOJI_CFG.cats[e.category] || "") : "");
      }
      /* Month folding (the operator's ruling, 2026-11-30, final form): in the
         expanded Chronicle EVERY record folds into its month's digest
         card except the 16 highlights, which stay full cards (they are
         also the collapsed view's face). Weight no longer decides
         folding; it only ranks which record a digest previews. Owner
         overrides (/admin, /api/weight) can still pin a record to a
         full card ("full") or force it back into the digest ("fold"). */
      var WEIGHT_CFG = null;
      var CHR_W_BASE = { milestone: 50, work: 40, event: 30, media: 20, stream: 20, daily: 10 };
      function chrWeightOf(e) {
        var s = CHR_W_BASE[e.category] || 10;
        if (e.source_url) s += 10;
        if (e.unverified) s -= 5;
        return s;
      }
      function chrFolded(e) {
        if (e.hl) return false;
        if (WEIGHT_CFG && WEIGHT_CFG.overrides[e.id]) return WEIGHT_CFG.overrides[e.id] === "fold";
        return true;
      }
      function chrTitleHTML(e) {
        var em = chrEmojiOf(e);
        var t = esc(chrL(e.title));
        return em ? esc(em) + " " + t : t;
      }
      function chrAlmaHTML(e) {
        var info = ALMA_MAP[e.id];
        if (!info || !info.stories.length) return "";
        var L = chrLang();
        return '<div class="chr-alma">' + info.stories.map(function (r) {
          return '<div class="chr-alma-row">' + (r.emoji ? esc(r.emoji) + " " : "") + esc(r.text[L] || r.text.ja || "") + "</div>";
        }).join("") + "</div>";
      }
      function chrDateHTML(e) {
        var L = chrLang(), m = Number(e.date.slice(5, 7));
        if (e.precision === "month") {
          var dom = L === "en" ? CHR_MONTH_EN_S[m - 1] : (m + "月");
          return '<span class="chr-dom">' + dom + '</span><br /><span class="chr-prec">' + CHR_TXT[L].prec + "</span>";
        }
        return '<span class="chr-dom">' + m + "/" + Number(e.date.slice(8, 10)) + "</span>";
      }
      function chrSubHTML(e) {
        return '<div class="chr-sub" data-id="' + esc(e.id) + '"><div class="chr-sub-top"><span class="chr-prec">' + CHR_TXT[chrLang()].prec + '</span></div>'
          + '<div class="chr-ttl chr-sub-ttl">' + chrTitleHTML(e) + "</div>"
          + '<div class="chr-meta">' + chrMetaHTML(e) + "</div>" + chrAlmaHTML(e) + "</div>";
      }
      function chrEntryHTML(e, byId) {
        var subs = (e.cluster || []).map(function (id) { return byId[id]; }).filter(Boolean);
        var q = chrQOf(e);
        var hl = e.hl ? ' data-hl="1"' : "";
        var dateH = '<div class="chr-date">' + chrDateHTML(e) + '</div><span class="chr-dot"></span>';
        if (subs.length) {
          return '<div class="chr-entry chr-cluster"' + hl + ' data-id="' + esc(e.id) + '">'
            + dateH
            + '<div class="chr-card"><span class="chr-more" aria-hidden="true">＋' + subs.length + "</span>"
            + '<div class="chr-ttl">' + chrTitleHTML(e) + "</div>"
            + '<div class="chr-meta">' + chrMetaHTML(e) + "</div>" + chrAlmaHTML(e)
            + '<div class="chr-drawer"><div class="chr-drawer-in"><div class="chr-drawer-head">' + CHR_TXT[chrLang()].sameEv + "</div>"
            + subs.map(chrSubHTML).join("") + "</div></div></div></div>";
        }
        var inner = '<div class="chr-ttl">' + chrTitleHTML(e) + '</div><div class="chr-meta">' + chrMetaHTML(e) + "</div>" + chrAlmaHTML(e);
        if (e.hl) inner = '<div class="chr-card">' + inner + "</div>";
        return '<div class="chr-entry' + (e.precision === "month" ? " monthly" : "") + '"' + hl + ' data-id="' + esc(e.id) + '">'
          + dateH + inner + "</div>";
      }
      function chrDigestRowHTML(e) {
        var dl = e.precision === "month" ? CHR_TXT[chrLang()].prec : Number(e.date.slice(5, 7)) + "/" + Number(e.date.slice(8, 10));
        return '<div class="chr-sub chr-drow" data-id="' + esc(e.id) + '"><span class="chr-drow-d">' + dl + '</span><span class="chr-drow-t">' + chrTitleHTML(e) + "</span></div>";
      }
      function chrRowDetailHTML(e, byId) {
        var subs = (e.cluster || []).map(function (id) { return byId[id]; }).filter(Boolean);
        var h = '<div class="chr-rowfull"><div class="chr-ttl">' + chrTitleHTML(e) + '</div>'
          + '<div class="chr-meta">' + chrMetaHTML(e) + "</div>" + chrAlmaHTML(e);
        if (subs.length) h += '<div class="chr-drawer-head">' + CHR_TXT[chrLang()].sameEv + "</div>" + subs.map(chrSubHTML).join("");
        return h + '<button type="button" class="chr-rowfold">' + CHR_TXT[chrLang()].rowClose + "</button></div>";
      }
      function chrToggleRow(row) {
        var next = row.nextElementSibling;
        if (next && next.classList.contains("chr-rowfull")) { next.remove(); row.hidden = false; return; }
        var id = row.getAttribute("data-id"), e = null, byId = {};
        (CHR_DATA || []).forEach(function (x) { byId[x.id] = x; if (x.id === id) e = x; });
        if (!e) return;
        var tmp = document.createElement("div");
        tmp.innerHTML = chrRowDetailHTML(e, byId);
        row.hidden = true;
        row.parentNode.insertBefore(tmp.firstChild, row.nextSibling);
      }
      function chrDigestHTML(list, m) {
        var L = chrLang(), T = CHR_TXT[L];
        var dom = L === "en" ? CHR_MONTH_EN_S[m - 1] : (m + "月");
        var top = list[0];
        list.forEach(function (e) { if (chrWeightOf(e) > chrWeightOf(top)) top = e; });
        var ttl = L === "en" ? (CHR_MONTH_EN[m - 1] + " records") : (m + (L === "cn" ? "月记录" : "月の記録"));
        return '<div class="chr-entry chr-monthcard chr-digest monthly">'
          + '<div class="chr-date"><span class="chr-dom">' + dom + '</span><br /><span class="chr-prec">' + T.prec + '</span></div><span class="chr-dot"></span>'
          + '<div class="chr-card"><span class="chr-more" aria-hidden="true">＋' + list.length + "</span>"
          + '<div class="chr-ttl">' + ttl + ' <span class="chr-mc-n">' + list.length + " " + T.unit + "</span></div>"
          + '<div class="chr-digest-prev">' + chrTitleHTML(top) + "</div>"
          + '<div class="chr-drawer"><div class="chr-drawer-in">' + list.map(chrDigestRowHTML).join("") + "</div></div></div></div>";
      }
      function renderChronicle() {
        var host = $("chr-blocks");
        if (!host || !CHR_DATA) return;
        var L = chrLang(), T = CHR_TXT[L];
        var byId = {};
        CHR_DATA.forEach(function (e) { byId[e.id] = e; });
        CHR_IDX = {};
        CHR_DATA.forEach(function (e) { CHR_IDX[e.id] = [e.category, chrQOf(e)]; });
        var years = {}, yNums = [];
        CHR_DATA.forEach(function (e) {
          var y = e.date.slice(0, 4);
          if (!years[y]) { years[y] = []; yNums.push(Number(y)); }
          years[y].push(e);
        });
        var html = "";
        var yMaxRec = Math.max.apply(null, yNums);
        for (var y = Math.min.apply(null, yNums); y <= Math.max.apply(null, yNums); y++) {
          var list = years[String(y)] || [];
          if (!list.length) {
            var gw = CHR_STATS && CHR_STATS.yearly_counts ? CHR_STATS.yearly_counts[String(y)] : null;
            html += '<div class="chr-year-block chr-gap-block" data-year="' + y + '"><div class="chr-gap"><span class="chr-g-dot"></span><span class="chr-g-txt">' + esc(T.gap(y)) + "</span>"
              + (gw ? '<span class="yc yc-works">' + (L === "en" ? (gw + " works") : ("作品 " + gw)) + "</span>" : "") + "</div></div>";
            continue;
          }
          var hlUnits = 0, fullN = 0;
          list.forEach(function (e) { if (!e.sub_of) { fullN += 1 + ((e.cluster || []).length); if (e.hl) hlUnits++; } });
          var yw = CHR_STATS && CHR_STATS.yearly_counts ? CHR_STATS.yearly_counts[String(y)] : null;
          html += '<div class="chr-year-block" data-year="' + y + '">';
          html += '<div class="chr-year-head"><span class="y">' + y + '</span><span class="yc">' + fullN + " " + T.unit + "</span>"
            + (yw ? '<span class="yc yc-works">' + (L === "en" ? (yw + " works") : ("作品 " + yw)) + "</span>" : "")
            + '<span class="chr-ychev" aria-hidden="true">▾</span></div>';
          html += '<div class="chr-year-body">';
          var lastMonth = "", monthNum = 0, digestSubs = [];
          var flushDigest = function () {
            if (digestSubs.length) { html += chrDigestHTML(digestSubs, monthNum); digestSubs = []; }
          };
          list.forEach(function (e) {
            var m = e.date.slice(5, 7);
            if (m !== lastMonth) {
              flushDigest();
              lastMonth = m; monthNum = Number(m);
              html += '<div class="chr-month-head">' + (L === "en" ? CHR_MONTH_EN[Number(m) - 1] : (Number(m) + "月")) + "</div>";
            }
            if (e.sub_of) {
              var host = byId[e.sub_of];
              if (host && host.hl) return;
            }
            if (chrFolded(e)) { digestSubs.push(e); return; }
            html += chrEntryHTML(e, byId);
          });
          flushDigest();
          html += "</div></div>";
        }
        host.innerHTML = html;
        chrRendered = true;
        applyChr();
      }
      function applyChr() {
        if (!CHR_DATA) return;
        var q = chrQ.toLowerCase(), vis = 0;
        var blocksHost = $("chr-blocks");
        if (blocksHost) blocksHost.classList.toggle("chr-filtering", !!(q || chrCat !== "all"));
        tl.querySelectorAll("#chr-blocks .chr-entry").forEach(function (en) {
          var n = 0;
          if (!en.classList.contains("chr-monthcard")) {
            var ix = CHR_IDX[en.getAttribute("data-id")];
            if (ix && (chrCat === "all" || ix[0] === chrCat) && (!q || ix[1].indexOf(q) !== -1)) n += 1;
          }
          en.querySelectorAll(".chr-sub").forEach(function (sub) {
            var sx = CHR_IDX[sub.getAttribute("data-id")];
            var hit = !!(sx && (chrCat === "all" || sx[0] === chrCat) && (!q || sx[1].indexOf(q) !== -1));
            if (hit) n += 1;
            var flt = !!(q || chrCat !== "all");
            sub.hidden = flt && !hit;
            if (sub.classList.contains("chr-drow")) { var nx = sub.nextElementSibling; if (nx && nx.classList.contains("chr-rowfull")) nx.hidden = flt && !hit; }
          });
          if (en.classList.contains("chr-digest")) {
            var filterActive = !!(q || chrCat !== "all");
            if (filterActive && n > 0) { en.classList.add("chr-open"); en.setAttribute("data-auto-open", "1"); }
            else if (!filterActive && en.getAttribute("data-auto-open")) { en.classList.remove("chr-open"); en.removeAttribute("data-auto-open"); }
          }
          en.hidden = n === 0;
          vis += n;
        });
        tl.querySelectorAll(".chr-year-block").forEach(function (b) {
          if (b.classList.contains("chr-gap-block")) { b.hidden = !(chrCat === "all" && !q); return; }
          var any = false;
          b.querySelectorAll(".chr-entry").forEach(function (en) { if (!en.hidden) any = true; });
          b.hidden = !any;
          var filtering = !!(q || chrCat !== "all");
          if (filtering && any) { if (!b.classList.contains("chr-yopen")) { b.classList.add("chr-yopen"); b.setAttribute("data-yauto", "1"); } }
          else if (!filtering && b.getAttribute("data-yauto")) { b.classList.remove("chr-yopen"); b.removeAttribute("data-yauto"); }
          b.querySelectorAll(".chr-month-head").forEach(function (mh) {
            var n = mh.nextElementSibling, v = false;
            while (n && !n.classList.contains("chr-month-head")) {
              if (n.classList.contains("chr-entry") && !n.hidden) { v = true; break; }
              n = n.nextElementSibling;
            }
            mh.hidden = !v;
          });
        });
        var empty = $("chr-empty");
        if (empty) empty.hidden = vis !== 0;
        var cnt = $("chr-cnt");
        if (cnt) cnt.textContent = (CHR_I18N[chrLang()] || CHR_I18N.ja).cnt(vis, CHR_DATA.length);
      }
      var chrReadyP = null;
      function ensureChronicle() {
        if (chrRendered) return Promise.resolve();
        if (chrReadyP) return chrReadyP;
        if (CHR_DATA) { renderChronicle(); return Promise.resolve(); }
        chrLoading = true;
        var pA = window.__almanacP || (window.__almanacP = fetch("/data/almanac.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }));
        var pS = fetch("/data/stats.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
        chrReadyP = Promise.all([
          fetch("/data/chronicle.json").then(function (r) { return r.json(); }),
          pA, pS
        ]).then(function (res) {
          CHR_DATA = res[0]; ALMANAC_DATA = res[1]; CHR_STATS = res[2]; chrLoading = false;
          buildAlmaMap();
          renderChronicle();
          if (!window.__emojiCfgP) {
            window.__emojiCfgP = fetch("/api/emoji").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
            window.__emojiCfgP.then(function (j) {
              if (j && j.ok) { EMOJI_CFG = { cats: j.cats || {}, overrides: j.overrides || {} }; if (chrRendered) renderChronicle(); }
            });
          }
          if (!window.__weightCfgP) {
            window.__weightCfgP = fetch("/api/weight").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
            window.__weightCfgP.then(function (j) {
              if (j && j.ok) { WEIGHT_CFG = { overrides: j.overrides || {} }; if (chrRendered) renderChronicle(); }
            });
          }
          if (typeof window.__otdChrReady === "function") window.__otdChrReady();
        }).catch(function () { chrLoading = false; chrReadyP = null; });
        return chrReadyP;
      }
      window.ensureChronicle = ensureChronicle;
      window.__chrResetFilters = function () {
        chrCat = "all"; chrQ = "";
        var qi = $("chr-q"); if (qi) qi.value = "";
        var pr = $("chr-pills");
        if (pr) pr.querySelectorAll(".chr-fpill").forEach(function (x, i) { x.setAttribute("aria-pressed", i === 0 ? "true" : "false"); });
        applyChr();
      };
      window.__chrData = function () { return CHR_DATA; };
      window.goToChrRecord = function (id) {
        if (!id) return;
        ensureChronicle().then(function () {
          window.__chrResetFilters();
          var sub = tl.querySelector('.chr-sub[data-id="' + id + '"]');
          var el = sub || tl.querySelector('.chr-entry[data-id="' + id + '"]');
          if (!el) return;
          if (sub) {
            var unit = sub.closest(".chr-entry");
            if (unit) { unit.classList.add("chr-open"); unit.hidden = false; }
          }
          var yb = el.closest ? el.closest(".chr-year-block") : null;
          if (yb) yb.classList.add("chr-yopen");
          setTimeout(function () {
            el.scrollIntoView({ block: "center", behavior: "smooth" });
            el.classList.add("chr-flash");
            setTimeout(function () { el.classList.remove("chr-flash"); }, 2100);
          }, 80);
        });
      };
      var pills = $("chr-pills");
      if (pills) {
        pills.querySelectorAll(".chr-fpill").forEach(function (p) {
          p.addEventListener("click", function () {
            chrCat = p.getAttribute("data-cat") || "all";
            pills.querySelectorAll(".chr-fpill").forEach(function (x) { x.setAttribute("aria-pressed", x === p ? "true" : "false"); });
            applyChr();
          });
        });
      }
      var qInput = $("chr-q");
      if (qInput) {
        var qTimer = 0;
        qInput.addEventListener("input", function () {
          var v = qInput.value.trim();
          if (qTimer) clearTimeout(qTimer);
          qTimer = setTimeout(function () { chrQ = v; applyChr(); }, 100);
        });
      }
      tl.addEventListener("click", function (ev) {
        var t = ev.target;
        var fold = t.closest ? t.closest(".chr-rowfold") : null;
        if (fold) {
          var w = fold.closest(".chr-rowfull");
          if (w) { var sib = w.previousElementSibling; if (sib && sib.classList.contains("chr-drow")) sib.hidden = false; w.remove(); }
          return;
        }
        var drow = t.closest ? t.closest(".chr-drow") : null;
        if (drow) { chrToggleRow(drow); return; }
        var ref = t.closest ? t.closest(".chr-ref") : null;
        if (ref) { var rj = ref.getAttribute("data-ref"); if (rj) openArchiveWithQuery(rj); return; }
        if (t.closest && t.closest("a")) return;
        if (t.closest && t.closest(".chr-rowfull")) return;
        var yh = t.closest ? t.closest(".chr-year-head") : null;
        if (yh) { var blk = yh.closest(".chr-year-block"); if (blk) blk.classList.toggle("chr-yopen"); return; }
        var card = t.closest ? t.closest(".chr-card") : null;
        if (card && card.parentElement) card.parentElement.classList.toggle("chr-open");
      });
      window.refreshChronicleLang = function () {
        var pack = CHR_I18N[chrLang()] || CHR_I18N.ja;
        if (qInput) qInput.placeholder = pack.ph;
        if (CHR_DATA) renderChronicle();
      };
      if ((window.location.hash || "").indexOf("history") !== -1 || window.location.pathname === "/history") ensureChronicle();
    })();

    /* ---------- Chronicle red-bird progress marker (v1.12.0): rides the straight axis while the full record is open ---------- */

    /* ---------- View Switching + Mobile Tab Sync (4 Views: home, history, archive, about) ---------- */
    var VIEWS = ["home", "history", "archive", "about"];
    var curView = "home";
    try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
    function updateHash(name, year, mode) {
      try {
        var url = name === "archive"
          ? ("/works" + (year ? "?year=" + encodeURIComponent(year) : ""))
          : (name === "history" ? "/history" : (name === "about" ? "/about" : "/"));
        if (mode === "push") history.pushState(null, "", url);
        else history.replaceState(null, "", url);
      } catch (e) {}
    }
    function routeFromLocation() {
      var p = window.location.pathname || "/";
      if (p.length > 1 && p.charAt(p.length - 1) === "/") p = p.slice(0, -1);
      var q = window.location.search || "";
      var h = window.location.hash || "";
      if (p === "/works" || h.indexOf("#archive") === 0) {
        var ym = (q + "&" + h).match(/year=(\d{4})/);
        return { view: "archive", year: ym ? ym[1] : null };
      }
      if (p === "/history" || h.indexOf("#history") === 0) return { view: "history", year: null };
      if (p === "/about" || h.indexOf("#about") === 0) return { view: "about", year: null };
      return { view: "home", year: null };
    }
    function syncActiveTabs(viewName, anchor) {
      document.querySelectorAll("nav .navlink[data-view], .mobile-tabbar .m-tab").forEach(function (b) {
        var bv = b.getAttribute("data-view"), bg = b.getAttribute("data-goto");
        var isCur = (anchor && bg === anchor) || (!anchor && bv === viewName);
        if (isCur) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
    }
    function showView(name, anchor, yearParam, histMode) {
      if (VIEWS.indexOf(name) === -1) name = "home";
      var preScrollY = window.scrollY || 0;
      var targetEl = $("view-" + name);
      var wasHidden = targetEl && targetEl.hidden;
      VIEWS.forEach(function (v) {
        var el = $("view-" + v);
        if (el) el.hidden = v !== name;
      });
      if (targetEl && name !== "home") {
        targetEl.querySelectorAll(".folder-sec.reveal-ready").forEach(function (sec) {
          sec.classList.add("is-revealed");
          sec.querySelectorAll(".reveal-item").forEach(function (it) { it.classList.add("is-hover-ready"); });
        });
      }
      if (wasHidden && targetEl && !reduced) {
        targetEl.classList.remove("view-entering");
        void targetEl.offsetWidth;
        targetEl.classList.add("view-entering");
      }
      syncActiveTabs(name, anchor);
      if (!histMode) histMode = name !== curView ? "push" : "replace";
      curView = name;
      if (name === "archive") {
        ensureArchive();
        if (histMode !== "none") {
          if (histMode === "push") { try { history.replaceState({ hs: preScrollY }, ""); } catch (e) {} }
          updateHash("archive", yearParam || ($("f-year") ? $("f-year").value : ""), histMode);
        }
      } else if (histMode !== "none") {
        if (histMode === "push") { try { history.replaceState({ hs: preScrollY }, ""); } catch (e) {} }
        updateHash(name, null, histMode);
      }
      if (histMode === "none") {
        // Arrived via browser Back/Forward: the URL is already correct and
        // the browser restores the saved scroll position — do not fight it.
      } else if (anchor) {
        var t = document.getElementById(anchor);
        if (t) setTimeout(function () { t.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }); }, 30);
      } else {
        window.scrollTo(0, 0);
      }
      flushLangPending(name);
      if (name === "history" && typeof window.ensureChronicle === "function") window.ensureChronicle();
      if (name === "history" && typeof window.__otdEnsure === "function") window.__otdEnsure();
      if (name === "history" && typeof window.ensureEraWorks === "function") window.ensureEraWorks();
    }
    document.querySelectorAll("[data-view]").forEach(function (b) { b.addEventListener("click", function () { showView(b.getAttribute("data-view")); }); });
    document.querySelectorAll("[data-goto]").forEach(function (b) { b.addEventListener("click", function () { showView("home", b.getAttribute("data-goto")); }); });
    $("brand-home").addEventListener("click", function (e) { e.preventDefault(); showView("home"); });
    if ($("starter-allages-btn")) $("starter-allages-btn").addEventListener("click", function () { setScope(false); showView("archive"); });
    window.addEventListener("popstate", function () {
      var r = routeFromLocation();
      var h = window.location.hash || "";
      if (r.view === "archive") {
        if (r.year) openArchiveWithYear(r.year, "none");
        else showView("archive", null, null, "none");
        window.scrollTo(0, 0);
      } else if (r.view === "history") {
        showView("history", null, null, "none");
        window.scrollTo(0, 0);
      } else if (r.view === "about") {
        showView("about", null, null, "none");
        window.scrollTo(0, 0);
      } else if (h.indexOf("#owner") === 0) {
        // The owner flow manages its own hash handling; leave the view as-is.
      } else {
        showView("home", null, null, "none");
        var st = null;
        try { st = history.state; } catch (e) {}
        if (st && typeof st.hs === "number") {
          var y = st.hs;
          setTimeout(function () { window.scrollTo(0, y); }, 60);
        } else {
          window.scrollTo(0, 0);
        }
      }
    });

    /* ---------- Hero Subtle Ambient Background Canvas ---------- */
    (function () {
      var cv = $("hero-canvas"), ctx = cv.getContext("2d");
      var W = 0, H = 0, dpr = 1, t = 0, dots = [];
      /* Snow belongs to the silver (ice) theme only: other themes keep the ambient dots in every season. */
      var snowMode = false;
      var homeParent = cv.parentElement, homeNext = cv.nextSibling;
      var flakes = [];
      function syncSnowMode() {
        var want = document.documentElement.dataset.theme === "silver";
        if (want === snowMode) return;
        snowMode = want;
        if (snowMode) {
          /* Snow covers the whole viewport, not just the hero: lift the canvas out of the hero box. */
          document.body.appendChild(cv);
          cv.classList.add("snow-fixed");
        } else {
          cv.classList.remove("snow-fixed");
          if (homeParent) homeParent.insertBefore(cv, (homeNext && homeNext.parentElement === homeParent) ? homeNext : null);
        }
        resize();
      }
      function resize() {
        var r = snowMode ? { width: window.innerWidth, height: window.innerHeight } : cv.parentElement.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = r.width; H = r.height;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!dots.length) {
          for (var i = 0; i < 28; i++) dots.push({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 4, s: 0.14 + Math.random() * 0.45, p: Math.random() * 6.28, yuzu: i % 3 === 0 });
        }
        if (snowMode && !flakes.length) {
          var flakeCount = Math.min(110, Math.max(40, Math.round((W * H) / 14000)));
          for (var j = 0; j < flakeCount; j++) flakes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 1.6, v: 0.045 + Math.random() * 0.065, a: 0.35 + Math.random() * 0.45, p: Math.random() * 6.28, amp: 6 + Math.random() * 12, sw: 0.5 + Math.random() * 0.7 });
        }
      }
      function draw(ts) {
        syncSnowMode();
        t = ts * 0.001;
        ctx.clearRect(0, 0, W, H);
        if (snowMode) {
          flakes.forEach(function (f) {
            var fx = f.x * W + Math.sin(t * f.sw + f.p) * f.amp;
            var fy = ((f.y + t * f.v) % 1) * H;
            ctx.font = (f.r * 8).toFixed(1) + "px serif";
            ctx.fillStyle = "rgba(150,195,235," + f.a.toFixed(2) + ")";
            ctx.fillText("❄", fx, fy);
          });
          if (!reduced) requestAnimationFrame(draw);
          return;
        }
        dots.forEach(function (d) {
          var bx = ((d.x + t * 0.006 * d.s) % 1) * W;
          var by = d.y * H + Math.sin(t * 0.7 + d.p) * 10;
          var alpha = 0.25 + 0.3 * Math.abs(Math.sin(t + d.p));
          ctx.beginPath(); ctx.arc(bx, by, d.r, 0, Math.PI * 2);
          ctx.fillStyle = d.yuzu ? "rgba(255,212,71," + alpha.toFixed(2) + ")" : "rgba(255,255,255," + alpha.toFixed(2) + ")";
          ctx.fill();
        });
        if (!reduced) requestAnimationFrame(draw);
      }
      syncSnowMode();
      resize(); window.addEventListener("resize", resize);
      requestAnimationFrame(draw);
    })();

    /* ---------- Official Links (12 Cards) ---------- */
    /* subject:channels:start — generated from subject.config.json (channels); do not hand-edit */
    var LINKS = [
      {
        "plat": "公式サイト",
        "icon": "site",
        "name": "柚木つばめ オフィシャルサイト",
        "ja": "yuzuki-tsubame.com — 依頼窓口・お知らせ",
        "cn": "yuzuki-tsubame.com — 委托窗口与公告",
        "en": "yuzuki-tsubame.com — Inquiries & announcements",
        "tag": {
          "ja": "公式",
          "cn": "官网",
          "en": "Official",
          "tone": "rose"
        },
        "url": "https://yuzuki-tsubame.com/"
      },
      {
        "plat": "X · メイン",
        "icon": "x",
        "name": "柚木つばめ",
        "ja": "@re_re_tsubame — 作品紹介・収録報告・日常ポスト",
        "cn": "@re_re_tsubame — 作品介绍、收录动态与日常动态",
        "en": "@re_re_tsubame — Releases, recording reports & daily posts",
        "tag": {
          "ja": "主アカウント",
          "cn": "主账号",
          "en": "Main",
          "tone": "rose"
        },
        "url": "https://x.com/re_re_tsubame"
      },
      {
        "plat": "YouTube",
        "icon": "youtube",
        "name": "柚木つばめ 公式チャンネル",
        "ja": "ライブ配信・オリジナルMV・開封動画・サンプル",
        "cn": "官方直播、原创 MV、开箱与试听样本",
        "en": "Streams, original MVs, unboxings & samples",
        "url": "https://www.youtube.com/@re_re_tsubame"
      },
      {
        "plat": "DLsite 出演一覧",
        "icon": "dlsite-mic",
        "name": "柚木つばめ 出演作品",
        "ja": "DLsite 公式声優検索ページ（DLsite掲載分）",
        "cn": "DLsite 官方声优搜索页（DLsite 收录部分）",
        "en": "Official DLsite voice-actor search page (DLsite listings)",
        "url": "https://www.dlsite.com/"
      }
    ];
    /* subject:channels:end */

    // v2.3.2 Tsubame Portal HD Squircle Icon Pack (full-bleed 48x48 geometricPrecision artboards + bespoke Official Site & Tsubamate Circle crests)
    var LINK_ICONS = {
      site: {
        bg: "linear-gradient(145deg, #f6476d 0%, #bf163c 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<circle cx="33.2" cy="14.8" r="3.6" fill="#FFD84D"/>'
           + '<path d="M35.5 21.0 C32.8 18.9 29.6 18.7 27.1 20.2 C23.6 15.2 18.5 12.0 12.1 11.8 C14.3 16.6 17.4 20.6 20.8 23.4 C16.6 26.7 12.6 29.5 9.0 33.0 C12.8 31.6 16.0 30.5 18.5 29.2 C16.4 32.2 14.1 35.1 12.0 37.6 C17.1 35.7 21.7 32.8 25.2 29.4 C27.7 32.0 30.7 34.0 34.4 34.9 C32.5 31.1 30.9 27.9 30.0 24.8 C32.4 23.8 34.4 22.5 35.5 21.0 Z" fill="#FFFFFF"/>'
           + '</svg>'
      },
      x: {
        bg: "linear-gradient(145deg, #27272c 0%, #09090b 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<path d="M26.8 21.7L37.6 9.2h-2.6l-9.4 10.9-7.5-10.9H9.5l11.3 16.4L9.5 38.8h2.6l9.9-11.5 7.9 11.5h8.6L26.8 21.7zm-3.5 4.1l-1.2-1.6-9.2-13.1h3.9l7.4 10.6 1.2 1.6 9.6 13.7h-3.9l-7.8-11.2z" fill="#FFFFFF"/>'
           + '</svg>'
      },
      "x-notice": {
        bg: "linear-gradient(145deg, #27272c 0%, #09090b 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<path d="M25.6 22.8L35.4 11.4h-2.4l-8.5 9.9-6.8-9.9H9.8l10.3 14.9L9.8 38.2h2.4l9-10.4 7.2 10.4h7.8L25.6 22.8zm-3.2 3.7l-1.1-1.5-8.3-11.9h3.5l6.7 9.6 1.1 1.5 8.7 12.4h-3.5l-7.1-10.1z" fill="#FFFFFF"/>'
           + '<circle cx="37.2" cy="10.8" r="5.6" fill="#FFD447" stroke="#18181b" stroke-width="2"/>'
           + '</svg>'
      },
      "x-runa": {
        bg: "linear-gradient(145deg, #4f3580 0%, #20123b 100%)", fg: "#f3e8ff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<path d="M26.4 22.2L36.8 10.2h-2.5l-9 10.5-7.2-10.5H9.8l10.9 15.8L9.8 38.6h2.5l9.5-11 7.6 11h8.3L26.4 22.2zm-3.4 3.9l-1.1-1.6-8.8-12.6h3.8l7.1 10.2 1.1 1.6 9.2 13.2h-3.8l-7.5-10.8z" fill="#F5EEFF"/>'
           + '<path d="M38 11.5l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2z" fill="#D8B4FE"/>'
           + '</svg>'
      },
      cien: {
        bg: "linear-gradient(145deg, #332224 0%, #1d1213 100%)", fg: "#fff3e6",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<path d="M31.2 13.0 C33.6 10.6 36.2 10.8 36.6 12.6 C37.0 14.2 35.0 16.0 33.0 16.8 C32.0 15.5 31.5 14.2 31.2 13.0 Z" fill="#B05274"/>'
           + '<path d="M17.2 17.5 C11.6 22.8 10.6 29.8 11.2 35.8 C17.2 36.4 24.4 35.4 29.8 30.0 C25.6 25.8 21.4 21.6 17.2 17.5 Z" fill="#AE6C73"/>'
           + '<path d="M16.2 17.2 C20.6 11.2 29.4 11.4 34.4 16.4 C39.4 21.4 38.8 28.6 31.2 31.4 C27.0 27.6 20.4 21.2 16.2 17.2 Z" fill="#F3BC98"/>'
           + '<circle cx="17.5" cy="26.8" r="3.3" fill="#FFFFFF"/>'
           + '</svg>'
      },
      tsubamate: {
        bg: "linear-gradient(145deg, #ffc645 0%, #f26852 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<circle cx="23.5" cy="23.5" r="17.5" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.6"/>'
           + '<path d="M11 26.5c0-6.8 5.4-12 12.2-12 4.6 0 8.5 2.4 10.2 6l3.6 1.5-3.1 2.2c-0.7 5.8-5.5 10.3-11.5 10.3-3.2 0-6.2-1.2-8.4-3.3l-4.2 1.8 1.9-4.1c-0.5-0.8-0.7-1.6-0.7-2.4z" fill="#FFFFFF"/>'
           + '<circle cx="28.6" cy="21.4" r="1.8" fill="#3B2329"/>'
           + '<path d="M21.2 25.5c0-1.5 1.9-2.2 2.9-1 1-1.2 2.9-0.5 2.9 1 0 1.8-2.9 3.6-2.9 3.6s-2.9-1.8-2.9-3.6z" fill="#F24C6B"/>'
           + '<rect x="29.5" y="31.5" width="14.5" height="11" rx="4" fill="#0B46C8" stroke="#FFFFFF" stroke-width="1.4"/>'
           + '<text x="36.8" y="39.5" text-anchor="middle" fill="#FFFFFF" font-family="Fredoka,sans-serif" font-weight="700" font-size="7.6">DL</text>'
           + '</svg>'
      },
      "dlsite-mic": {
        bg: "linear-gradient(145deg, #1f64e6 0%, #072c8a 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<text x="21.5" y="31.5" text-anchor="middle" fill="#FFFFFF" font-family="Fredoka,sans-serif" font-weight="700" font-size="22" letter-spacing="-0.8">DL</text>'
           + '<rect x="35.5" y="10.5" width="4.4" height="8.5" rx="2.2" fill="#7DD3FC"/>'
           + '<path d="M33.2 16.8a4.5 4.5 0 0 0 9 0M37.7 21.3v2.8" stroke="#7DD3FC" stroke-width="2" stroke-linecap="round"/>'
           + '</svg>'
      },
      youtube: {
        bg: "linear-gradient(145deg, #ff2442 0%, #cc0022 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<rect x="7" y="12" width="34" height="24" rx="7.2" fill="#FFFFFF"/>'
           + '<path d="M20.5 18.2l11 5.8-11 5.8V18.2z" fill="#E00628"/>'
           + '</svg>'
      },
      booth: {
        bg: "linear-gradient(145deg, #ff6368 0%, #e63238 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<path d="M16.2 10.5l3.6 8.2h6.8l4.1-6.8c1-1.5 3.3-0.7 3.1 1.1l-1 8.8c3.2 1.3 5.2 4.2 5.2 8.2v6.5h-5.6v-5.2c0-1.8-1.3-3-3.2-3h-7.4c-1.9 0-3.2 1.2-3.2 3v5.2H13v-10c0-4 1.5-7.2 3.9-9.1l-3.6-5.3c-0.7-1.6 1.5-3 2.9-1.6z" fill="#FFFFFF"/>'
           + '</svg>'
      },
      skeb: {
        bg: "linear-gradient(145deg, #32ab9f 0%, #166b64 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<circle cx="24" cy="24" r="15.2" stroke="#FFFFFF" stroke-width="3.4"/>'
           + '<path d="M16.8 28.4c3.4-8.4 10.2-13.2 17.4-12.1-3.4 5.9-7.1 11.6-13.8 16.5-1.9 1.3-4.5-1.9-3.6-4.4z" fill="#FFFFFF"/>'
           + '</svg>'
      },
      tiktok: {
        bg: "linear-gradient(145deg, #212126 0%, #08080a 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<g transform="translate(8,7) scale(1.38)">'
           + '<path d="M18.6 6.7a4.8 4.8 0 0 1-3.7-4.2h-2.9v13.2a2.9 2.9 0 1 1-2.1-2.8V9.9a6 6 0 1 0 5.2 5.9V8.8a8 8 0 0 0 4.5 1.4V7.3c-0.3 0-0.7-0.2-1-0.6z" fill="#25F4EE" transform="translate(-0.85,-0.65)"/>'
           + '<path d="M18.6 6.7a4.8 4.8 0 0 1-3.7-4.2h-2.9v13.2a2.9 2.9 0 1 1-2.1-2.8V9.9a6 6 0 1 0 5.2 5.9V8.8a8 8 0 0 0 4.5 1.4V7.3c-0.3 0-0.7-0.2-1-0.6z" fill="#FE2C55" transform="translate(0.85,0.65)"/>'
           + '<path d="M18.6 6.7a4.8 4.8 0 0 1-3.7-4.2h-2.9v13.2a2.9 2.9 0 1 1-2.1-2.8V9.9a6 6 0 1 0 5.2 5.9V8.8a8 8 0 0 0 4.5 1.4V7.3c-0.3 0-0.7-0.2-1-0.6z" fill="#FFFFFF"/>'
           + '</g></svg>'
      },
      line: {
        bg: "linear-gradient(145deg, #10d660 0%, #04ab48 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<path d="M24 9c-9.1 0-16.5 5.9-16.5 13.2 0 6.5 5.8 12 13.7 13.1 0.5 0.1 1.2 0.3 1.4 0.8 0.2 0.5 0.1 1.1 0 1.6l-0.5 2.4c-0.1 0.6 0.5 0.9 1.1 0.6 3.9-2.2 10.5-6.2 14.1-10.3 2.1-2.2 3.2-5 3.2-8.2C40.5 14.9 33.1 9 24 9z" fill="#FFFFFF"/>'
           + '<text x="24" y="26.2" text-anchor="middle" fill="#05B34C" font-family="Fredoka,sans-serif" font-weight="700" font-size="10.6" letter-spacing="0.2">LINE</text>'
           + '</svg>'
      },
      amazon: {
        bg: "linear-gradient(145deg, #ffab26 0%, #e67e00 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<text x="24" y="28.2" text-anchor="middle" fill="#FFFFFF" font-family="Fredoka,sans-serif" font-weight="700" font-size="25">a</text>'
           + '<path d="M11.5 33.2c7.2 4.6 17.8 4.6 25 0" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>'
           + '<path d="M32.5 31.8l4.4 0.9-1.2 4.2" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'
           + '</svg>'
      },
      pommu: {
        bg: "linear-gradient(145deg, #47b5ff 0%, #167ad8 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<path d="M10.5 22.5C10.5 15.5 16.5 9.8 24 9.8s13.5 5.7 13.5 12.7-6 12.7-13.5 12.7c-2 0-4-0.5-5.8-1.4L11.5 37l1.9-5.6c-1.8-2.4-2.9-5.5-2.9-8.9z" fill="#FFFFFF"/>'
           + '<text x="24" y="28.5" text-anchor="middle" fill="#167AD8" font-family="Fredoka,sans-serif" font-weight="700" font-size="19.5">p</text>'
           + '</svg>'
      },
      litlink: {
        bg: "linear-gradient(145deg, #32dba9 0%, #3478f6 100%)", fg: "#ffffff",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" shape-rendering="geometricPrecision">'
           + '<path d="M20.5 26.5a7.5 7.5 0 0 0 11.3 0.8l3.8-3.8a7.5 7.5 0 0 0-10.6-10.6l-2.3 2.3"/>'
           + '<path d="M27.5 21.5a7.5 7.5 0 0 0-11.3-0.8l-3.8 3.8a7.5 7.5 0 0 0 10.6 10.6l2.3-2.3"/>'
           + '</svg>'
      },
      fantia: {
        bg: "linear-gradient(145deg, #ffffff 0%, #f5eef1 100%)", fg: "#382228",
        svg: '<svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" shape-rendering="geometricPrecision">'
           + '<text x="24" y="21.5" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="15.5"><tspan fill="#F05A7E">f</tspan><tspan fill="#38BDF8">a</tspan><tspan fill="#F5B82E">n</tspan></text>'
           + '<text x="24" y="36.5" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="15.5"><tspan fill="#2EC994">t</tspan><tspan fill="#9B7DF7">i</tspan><tspan fill="#FB7185">a</tspan></text>'
           + '</svg>'
      }
    };

        var MATRIX_AVATARS = {"official": "/assets/avatars/official-44e5104e.jpg", "x_main": "/assets/avatars/x_main-c330b699.jpg", "x_kokuchi": "/assets/avatars/x_kokuchi-894578a3.jpg", "x_runa": "/assets/avatars/x_runa-5e163347.jpg", "cien": "/assets/avatars/cien-435406d4.jpg", "youtube": "/assets/avatars/youtube-4872dbc8.jpg", "booth": "/assets/avatars/booth-329b1a67.jpg", "litlink": "/assets/avatars/litlink-ce6bc3de.jpg", "x_legacy2": "/assets/avatars/x_legacy2-2acb0083.jpg", "x_legacy1": "/assets/avatars/x_legacy1-cfdd4f30.jpg", "fantia": "/assets/avatars/fantia-8201429e.jpg"};
    var ICON_AVATAR_KEY = {"site": "official", "x": "x_main", "x-notice": "x_kokuchi", "x-runa": "x_runa", "cien": "cien", "tsubamate": "cien", "youtube": "youtube", "booth": "booth", "skeb": "x_main", "tiktok": "youtube", "fantia": "fantia", "x-legacy1": "x_legacy1", "x-legacy2": "x_legacy2", "litlink": "litlink"};

        var OFFICIAL_ICONS = {"site": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAdVBMVEXRIDz////++/vRIj7WOlPSKEPWOFH65+rUMkzSJkH55Of78PL99vf219z10df9+frroKzZSF/jeYrcVWrXQFjhcILwuMH33ODga33xvsbcWW7usLr77e/okZ/lgZHjeovzx87tqbTaTmTpmKXeY3fni5rso6/QgM49AAABZklEQVQ4jcVS2ZKDIBBEBERRInhfaDTm/z9xuTSmyn3c2nmwaqY7Pd1MAPi3islaFGXou7CsZinCE8WrqhuWpk3h8baBQRBNxLWk6ljganKTPrId5L0WQSqDHg4erVs3HINxEh5mvNFfTi2hTA5CACMDw2brK62aVnaj4sFXPbhC2OAwx4Yg8uxxxRtFAcmNy5r6DFSxE2Z5qVNaUxx9HkWlHs/aWPfULk32DwNvbksnXC+tbZjN9GDQ2gwGcr7sbtPCxSoCv3U4+TZcYz1J1760iYVccLHX7nWeTqDTpyguOPVvA7mbrjrnFl4IyP18kV511suK49KChiBU9n7Pw1V+3iWc2MiHbZ6fJjh8+xBvrYadwPJ1l4bcKFxwtsWnB3da40HmHU908Xrq8ZE6Mv+4vkRlURUxiClCiOBLrHAyltIoidJgfIGbwnl6Lt7vCABXy2jPwxZxS9AU0Uop25X+gv9h/QDhLxOKAVTi1QAAAABJRU5ErkJggg==", "x": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAAAY1BMVEUAAAD///+bm5uRkZH6+vr09PSfn5/s7Ozj4+NgYGDNzc2wsLB5eXnY2Nh8fHzb29tISEgoKCgjIyNNTU1xcXFbW1umpqY0NDTFxcW/v79ra2sUFBQ9PT2IiIhTU1NmZmYcHBxImQpCAAADWElEQVR4nO2a3WKyMAyGi/gzNkXnZP5tbvd/ld+nbWISW0DacrI8Z52FBJu+fck0RlEURVEURVEURVFCzCd+yj4XV/er5z8DE/guAnx3X7sh0xcD4xtzDGXw1XXllkyeDY5vzCKQQOc9Z2Tye0QC20ACxWv7dS9k6kdEfGNOoQxaC/GVTNxFxTfmLZTBpt81vXZMK/ht1ssrOxhPg1eUJP5bdHxj4F5rOzzDeBWYT1eto1T60Yin+YHxxDudCsBLivj/BRHud7JjXOKLZ3IqAWCs4I5bO24rg1QCwJm6O4KmhssgnQAwcF2PdoxlMRcTUwoAA3dWbcefMG7YtLQCwMBH29vxGsbeNIs0AsCA4oLKhkDr+5TkAsDYi1tfYPwJMzIIAKMWi4vqUNlxFgFgoDtxxxCqw/k2zCMADHAnoD+gDrfvO5MAMPBLdvrzQSo+mwAwsMyd/kxg3GQUAAbGcfpDn5t8HRnBlXbj6UP89ALAgThuo29k/BwCwJDupOTx8wgAQ7oTXgaZBIAh3QkVoFwCwBHu5OseP58AMKQ7wVfYvBuQIN3JYcwKuCHdCZTB8NfwZxHuBL3CcawEpDtBr1CPlYF0J+gV9mNlIN0JeIURpNDwiM6d4KIcxkpAupMljHs0sNKAu9+5E1yUzgZWGvBQQncybhnUBcHaYlyU3J7kSkPjgwvZib2ZkX3BcccQWsaWBlYaHqygO4i7G1hp8PRP7UH4O04ZrEhgcRDim0POMqAd7Br9kDsIsQzyuTMiANdXc+lOspcBFYCb7qM7sQrY2ceMhAqAa44Id1LBx/4+ZiRUABbyb670sYHl62PGQgXgDH+U7iRjGVABIIce7gtX+mKN0kEFoPIl5p452MeMhAoAtx3SneBWbTy3GYwQAIbsnXj7mJE8CABD9k5YAysJHgFgYO/Ebo7HPmYkPgHgwKfumbGBVXlnP41XABiyd7Jqn/4kAQFg4DPveM4pyiAoAP5Z1p1gHyG+bxAWAI7onWDn4hQZv00AGPjMi/WVe//qNyp+uwAwQj84iOpcdAkA4xDIIKIMugWAMQtkMLyB1i0AwXwZQxtYfQSAsQwkMLAM6P9Bempq6HcngzoXl0mJ9P4pTulnvh2SgaIoiqIoiqIoivI3+AdwJhvQeZpDGgAAAABJRU5ErkJggg==", "cien": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACYAAAAmCAYAAACoPemuAAABzklEQVR42u2Yy07CQBSGf7RcysVKbCRIQgILEzc+hMadIfEpWLqSBQ/gQlcufQoSErc+AWBiXGnEQEJRAilFhHKtK4iAFKadaVj0X7XTnuTrOf/MmalD0zQNG6gtbKhsMBuMtTgzwZXs/dJnkUTSFJjDyHKhB0QLkGNdkslHRBJJPF7dTcdPbi/pZowkW3/V72r4yPVmxvTgLDO/i3dACG2z8VgmlYY/4IY/4IYY8sHrcxED1t4HkKURvVJmUumFsR3Bg0hUQEDwEAOumhRrgf0HNQ8YO9yD281Rg9syCwUALUXFy1MVcqNDzZO6GVsHaiEL0V1EooLprFGflZVyE8W3BrteaSRbE9W/2igXZWt6pXAQxtHZKZw8j1Iuj3KuoPv+p9SC1++EuO9nC3acOIcYjwEAxHgMilSFIlV1Y0pFGV6fy9B6t7bHhHB45t7J8ytjRsMxiq8Nuh6bVzmfn14PuioUSVorrvPTR73WZlfK5+wDmlIVvmAQpVwBg65KMFMVYq8RLdWrDL9MPXWIeq1NBGfZ7kJudOm2JFr6VlSiJs5ZBTYcjom22paBXdxcb97xjRTKEjAjUMzBjEIx85gZIFMHXvunig1mgzHUL09brEDiEX1uAAAAAElFTkSuQmCC", "dlsite": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJgAAACYCAMAAAAvHNATAAAAGXRFWHRTb2Z0d2FyZQBBZG9iZSBJbWFnZVJlYWR5ccllPAAAAwBQTFRFjsTkk8fl2uz2dJHKu4Koc4/IjsTjx+LyuoKo//Hbstft1ur22Ov2xeDxj8XlqNLrZV+Fv93vnczn/9uNr9bsuNruj8fnMzEy2+z31On1pdDqvdzvq9Tsz+b0tdntkcbl//vwyePymsvo5oqBoc7pMi0rvoSrw5Kzl8nmaGCGkMjpy+Tzn83oODpPzeXz0ej0rdTr//Pdzuv6jcHgwY6xxZW2//bg/vDa0ev5/diM2pvCks3vvoqukcvramOM/u3WdZTOWlNw/urS//rkk9Dzg7DJ/eXNx5m4//7pwYaud5fTdJSoZ2GJ/+OSy424mGyEirvYx4qzY1t/Xll6fKS8/eDI///1///uxIixh7/hfo2aeZ60/t3BhrbS///9PTk9bYygQz9Fo2yIq3WYz5O7sXyfTk1S+9S6kWR8Wk5ogKrDOC8tcnR5uH+mbmiUX2+ZeYSLe57Wmtr8+9i/nbC7il10UUpiornGY19fYnqIuOD3o3SPXGeJcXyDf1lqTEVLPDQ0lNX4i5edjp+q0J7BzsKxa4Ky7uDKqJ6VKhULvuf7aoWVcIzE6NjBN0JWaHik+dG21qTHvqqcg7Tbkqm20+77UDw9rtrym6Wqc5izMjFEYWpw/+6Zgn2LcoGLXVlZYEo9VF1lerDWb4m8U42Ss3KRUTwuU1VasKijnYd8i3xz+fHmyJG1hW6A1LCWqcHPvrSnGwcBcmtqgJ6yw4Cm68SpjI2N5rmeuXifb05cYEhRNyMXy6aJWm56/vfuhGlScKXGz3dttMrXgcLoVpibcVhHtJJf/9W3oY6N9u/c6d/X2fH9lcvpmHidcF9eS2Nx3sy14nx0jnNiwaFmrIij0Mi+88203NXIHh4y8+rU0rFtt6CK64V+3qyU4cB3PFNi7s6DsY950LynooJem9Ly7YuDutPifmyRrMze+tWBdmB3+cip3MXQP254uLu4656U3KbLwdjl8st4//LVR3+G7KrVRy4hybGW3I6i8o6Gyot88+LruXFnjm2Vwq63oV9W612/ggAAIABJREFUeNqcld1PGmsexx962IFoGZRYEYoSCCIFIwYwMQpmm0CM1fDi8YKXGMS4xHLQ4xpcXnoqRb2iTTbNyoHGKGkT4w3GRE1jN+lN92YTX/bGP8GcY87FSXvRy5Ps88yLPDOCevqdyTDz/N4+/J5nngGiNlw9Hbia7+M2xQPc9uAugeZ4KZ/P7JU24/H1yz8T2NYGvpVLcafA3+Pv9/KWfOYSspUu/0RgG7iHie+F2/hc9+4S2Nb2pRTfTGTy8EhuxtfvHHjvHqjr9fBbufDAtrb7l6X4+4Z8B0Rbj69e3jXwHrh/JVMDrof3cSk6cFuHmWO8LTD5Pr6Xb2jI5C8343t3DQT1vBq/let6YMvl6n4SkjVkMiv7iTsGgtpeDzhe5m/logM1JsnqfiLT0tBQzCT2S3eryIJpWnDxvBpwW0M7h+v2QCqgtJ/MwNuW/B5LdksgaKQk4nnh4nNxjJobAtvZQJGisbG031uEt6oMJKsRqOBXpMFEvbi4Xu0tuK2Fy3XHwBaJovH98yK6ZchuDQQKKFGvClOHAld7C25r6eEY7x7YodhLrWSo28x6KnF7IAKTSKFUzMnz6umVqlSUBV17uVxf9pLJZGJ9fT2R3LuU8gNhBBWGBAMbE6m9IkqiKq6m1qVMTXStFYjAKK4rNZh5XJh6Tezwp2RpZSGFqZxKLayU9r6Ybwhc2WdIMgvPb60IbuQyqZhhJZWQSm/+lFiAHGf7u57/ntttXX3Dw8NdtvNzz+5+qlxOvU/8ggdKq4GKL6lVqVJJnfDulopAosTV0m7GZJLiNqnGbO7ZWymXy/ue8761158/f379+vUaEvxFT8O2892zcjm+krzkB1JaSRXpEdVqWXZLRXADl4bP9QlSnUEoimf4uhDhWt/5Luzc1oGMx6UwKz6Vk3RKXTEVvKUi0GHq5XopcZtSk9zZOfPYUW0E0TdcR8jB/uwsurO1LqMDqykXNop0tmJix3pzRdBdVW9POyaREjN1K5PPo2fnaxCqj69h7gN8hHBr9t1yNLrl6laK2ITmdnMy6mXyXZSDN1fEwFRcLx3OtR7PQqwaVJS6rg9BtuHz36LRaEmDJdVEt5iEumDUcGNFIGMl5XldGWTd3q3s2d/W1vq66qimoQKXnP3XnSyG1iOd2ulmclqj3voVZTId0Gq1MnRKTbiXpFtLCZq0hqls9tkNWF1dtjqjlZm+c4iWLdFJTVKZK+uVyajEsugqv6KMqQk9uiWAftAqTT2YWC7kNprNzlbWumw3qKuvMlNVBfOtzHRBtMhGAiY1SeGfjB4wqXUbz+tUhOqW9EAwgwFyaTheNLsBHpPpyPLM188zdZkgku/waHsayoMu08+2D30YXlfFdjoUjcQTGiXK+TZ+AbNCXQSj3IoGuiDikUl6eoABSakxYZLIDKxGI1n7168DA69n7DY7OpHQnQ1eYT/ch9sez+7mZnD04OAgdBAKHRwEg5u7Hs/09qF7pkJ7Vc5/bYpGnrtQwnT0gs6sdUWwiloDJpkEDlFgOi5X1etleHkAYQ0MDFTsPNncviPP7GYwFJu0DuYWq3K2TsZCo8FNCDfipv5LRXw6Px4JvxSgf8pkP/FGmmtzaalxIBAIdCIMSyMxCFilX3i+fh6gVbGP4FgV99H0Unw01rq4eHFxcsIEUKGGk4uLxcUc4Qot7E4f+dA/stlO5+efhjdCAlfYSuc3TIa/sFzVishA8wLEpTHRBzqbca5nXwdYVfR2u545/O7D6dndYMyxeEEjkdaAlSACBF7g5GLROTkK+3boRiGnQ/OPIuG0NRxjzJNhOGMajQavWOXSAHW3SIOp2aBmxOUaGNGz8ruPZne3JlohFe1JBEhdw0OJpGgAao4EzkVHLLgJ2+Yf8Z+Owaa9+BjZElC2k4kwvyKSoZkBAd2S2lzqtNyDcVWEer3YDi929/ZsfGoyl3OwjlagEhWOkSwCNV+tzlwgtOnZ9vv8p4+G5sfDL9K0YXBj5yYuDZCIMDULSFZp+WwVa8AtFor1YrFQ796GKwssDqrVjB8R0IqOj/spHWesJE+EWu3IOSaCCO206dH8fDZNUAZjeJVXEUrQfIUCuFyAVbpzye2noWYQl1gohFi2Q4hlzBkBICgveLXq+o/7LbT6LVZmFPuBanU6XcHZIzckG5pPU0NkSP4LtyKU4KGoJhjm9VK+DGFmEBQk882Jxahlvunll/9BWFWRgv4ChYQOiyWAmRh2grp15iZ2p32n44+a0iQadEblaK4M9bhwMJyr84MbzZwbbuE+vx5xicV+2K7YIgcLVswULBa2Y4UHAaxPrAcD6AyMerZPmx5PkYjT1ZlANdX1uDAwTr8++ODUiefEer1wbm5OiGYStmtq0HmtbIGZRHQpkIFAgCEh8Lmkbh05V3D6j39MwI7BFbZBFSXrcUlADa4pOdUvMUKjmyUW6/2z8Xc58qqa0UgvJ8ExM4mwXwVlQKDTWnk9I64QicHBg9OsFXVvo3OV7ks9Lhm4xkW8kf/bp0dUQgoOHWL94dJLpl2oDuHwxmgAdYGZx8KxRRfQwZuilV5X10UAMud9C7M4Q9GIHJE9rM8FrvXL+/Znn556Cykyul+Hy6Fca3WCBl2hSZJeQMUCFNzD+ouCgIAi1AYCVnZC+SLfhIxg0JttGorI4SJT1ucCfC7y4w9zI2KmVxSbUKg//PAmh+0DDlfIaiToaSKLeYsln1EZAgGgslhMFosKSIvS2lyE+iNhdLp2xofGxsIbSYmgPhfgcYGPnc/8NBcLJxQfLo86mdceaTA2YWylHwhgDagF8KOEFj0owoaZCtpiPp8vkte3M7ihhUaN3ol/Pv5+qGls6IV8nazPBXhc6U6PT8jMIcvmWx5dJKv5ja4JI4ntBlYIRb+IWkvBUsgI8plMJq/lrX86NERMhN68+m78KSQbC78N1ecCfK4lN0sFD7TdC0eWRnPVJUM6YjEHCWqvbl0mXwQGBJaR8ZrFvJeklxx8991ff3o6RvXMVZcLcLhC8iU3u+ARFeIbmZ3KYSDGmMuB7Zv4HQBw4w9YSWYqa+60ZCtJnnj/8uTHp49gz36QE/W4AOdr9b9O6oWsTqRYPLK9lbv6MALC6Io5+F9DApszK6qvKqpIAv8wYbstmtaTf736+4+PYc/GOz/W4wKcr2jkZzcLJWTeyqPfWslqdeOky8jrUo0ZDRABKweML8G7V09+gmRDjzuDdbi4/hsv/CwWA6afDTiwt8rragX8ijVKEzdxA5IEJ0/+z5jZxzSR5nF8LqVTasKE25wzf+zl5JIruU6OZJtJ2j8m0xc7JYUhWGgBoS2MogKFjbypIQoCBoHwIgFDLGYJFkWU6MER7J34Qqx76P6xGhO9NaQxt5tsLks0uWi85P6655m3zrT1dp9AGZr2mU9/r9/nV33HGX9+vv0YcfEXcH3ebWosEWurVMRKDq8zSp0AQkqTj/J9yE/QZV6KtY/CEAzR653+SkB26Mqjn+cyGC7PluTIZFCA/fUrlb0QlvdluT8exrLBQH+j6c+IvSWMI/iM3jnuqoQJ0P4LuAynQP+Wol5w5IlalShkokEm4y6gDXg+5VIqe8dEomBT3KkvPQ8TwGW6+PNcBsOg6XC54smca+t0SlAhvrFUPVP8i1EcjqgUrcpeDKXWY6l3YmGOASYbB0UDkh26koVrT0YX7TWdqJCyMvfgLdW+CM5lcSRC8hSmqgqqPzSGqz+CKs5ouBOp0+lK/SAB8mFmpnMZtFw/XuwlTK3N5SJY4bUomUozlOZxZeuUacIBJu0p6RqLHQtj2XIBxl4ACKaYXud0toD4P0k8yuAyqLjyui8TrbN/O93Yd6BCFDs/Dah8RHOeLNWciaa6O8nQNM1IeUsm2kep7DkBfgOArhaYzHncD5zZT2RwGVJcg4Rptvlo+ZHyipK+5goYY4cj6mJK9bCZIQ4jTOnQPk8kEAn7SJZlSTxRt73EZlQP2bJBeFEKyVz5+WV+gk/nMshcp9pMdxvLj1QUQrl6sK8ZFNqcW6LmkoI86MMyM4/mKFnfUAGe5zmeHxvjuUB4YH2j+C6bVjpShEFgzH0dEGzxJCxmx9K5DBJXHTF7uhz2SbFSHDzRfDAnh1NpHQSDpkHTwhyhOFqpDWGKpFkgHzyBIMdfeTEVmqfTXJhS/x4QftiMXqfTl4IGAHpmII3LIHK1m/oqygtlAQbJmg+UN2uSkOKy9ZygL5VyJIwucMSm2YEB/r//fPGDh/lUO0DDsLVhAEyn18Ge2UCgWi6D6EfiQHmJIneEYlFx4kQbq9wUBRIvSxlFsSiOZhZXkuZv76+Kf31Zk76aFwpgZIdeiH8QZi4ioOUyIL8FD+2zRxSpI18ULoRxdTCN0SiSfh/MF8ms+CiZqLsdamoKTff4MCRLgVHABF/qdB0wyhruC89/lqc58D4ijqbkdI54Yis8QKs+IwbkdFp2QVoezXQUPXMnXtXUNDU1wmJaz6te7BFKXK0A5rzgyrf7iYiGSwTLI+6WqFU+fDhah0mfFO6HcySa6RKKpzXmgH/Y2FcbIcg1dQ7TqgrRyOI/AaHEUTpxufLN9v77Gi5pRHCKOFyhBL6oqRsDGlNwZKaQxoMUllZBSTZ6ZzcEsLqaXp3LpoAo0XhiwFJOEex4pbnsJBFWc8mzi/b+nMJctaLOPR1W11FfBEvngiohPe3YBLczFQJYxY6mV8Es6YiFRaeKCS+UWLhO2s2VRCQv21Cld7akUDqDiArxljr0gYRC0Az5AEI/VTYZlmbZrTsg7AGWzeoITccykxGjwmLIidBoh8gFVIa5rKFNM6qTwH7/Z+JuuSQPRSU2z6g3DIczlT4mCzFByngi4S1uZzckYFlsjlAbk2ZjspMhPZLuEad3lASmLwVgLkI7qpOufscRfRXKICU351oQV9VqLOxDtRIZFUIsZQ6Gil558ffdriqHBWDZbI5dnpFUiWxVH++jKCH4B55dEVu/BCZEmb31nGYkJl7tgWfd5go5wnKAdFXnFB7OIsVooBBx+auHRGDw3vZuMhl3uK02CLaj2kDcxTfW00PBEoLPfNuGql2p0y+67HZpZCaPBmQuBJsH4lWuZYV9tHrTfTC904s4GejsHMDCkUCU48ZAcLkdRndxPLlhAWTG4jt0hqTsDHJcgCFRsm57WQsGFKO5rIXIU4+eZC4E+WOv6XSFlJaFP9EqEKz2PJpRvnGPJ3j/WP/mqLCWHr7Ymaipr/YOJ5PFVotxYh1LVyJMwNdJBaM+NvCfkAhGKWC6xRbQyU+pR08KF4L8gZAEf27ul+B0pAKbiWZOK/DrDWtra6Ojm5ubHz9ujoLrza+fTFTXuDeSVUbLkCdjbBGJ0HAGFY092W6aprQW03W0mM397erRU4oLQb7oNQmFNif3aB0pdGOwQNnAO6LaKi6stoc/LBENYBGtra0foeXWRpduWGq8r+Ih92B6EaM9Qdg8ULr2ejwEweAoXq5jQGNc8JvPQl8qIwsVF4Lt7YU2AyWjcR3w0LEtsBIsi5VG8YyDUO3q+43+SXEVFR0aubmwuTa6ubYwYXFXdTl4Ri2/AI+HEzQ3SY/Fb7+SLaaAgfD3m2GQpUYpezSlKW++tRF68xqcLUcuLU8vjwxyW4kOAMaSqFqKobHvQwtF8pok/rHyzerNhbXN0QWLzWodmdGGGOvhwZkJRenE2L2ujQ0JTG5JcI37yyqJf2u/kEgt0K16TQcAWSNoQdTye6/X6y5+vjx/fJxBo7W45hjmmRgyKWBFcyMrKwUFr298XFoCSemoYzWZQgeEQx45sNWeDHUVT8lgghNhUoIDk99ubu3e+0kuqGabywtPAzDfS5j3RqvXOzFyhqRGgFJWW8Hz9OF330EvAirwc7NgZWXFWzO0sADe9TKsSRM2yJMMaPAx/ka8uNjiaJLARNkDcxL49Ljf3t+b92kuUWcLFnsHSzhYRrf3+zHk3fMorrQoCPZ69eXgBwj2BjzM/aX6wYMHFkv18xdWm/VSbapRoCTJcQwQ3LHonXshG2gM+yUwSSgCN7rGhU5+9ljWOYGiOuqIu18CMHT9qdEmoXmf86veQXnWSoFt8e7h+vr6HmiwN1chWH1BQQEwlvu10ejgMVSZqbA+Ptg5kNjintzbtlqtYEsJDMU6JLALlX6nvrTFDtrlF/+Hy2A4R8zC4I8texWymtUho1KboKLGuo0333W/hY588/gNcGW1CGZ029yrM0rZwwdi/FYiFjg3Eg+9F7BABEoW21cqgR03t5zXOc9U+gnD3ox5okaldZt4sDUdHHLb5OV22Gx1kmCNjIHD10X32ckPVyfn5oo+XH1WNPdEAgPLWkcr1SvBz5/61/LOvfj2fneNW/ycCpickZXmfFeH7oKrkjDkyaOBrFyGH4kxWLhobsIrgxktNveIFDeR+6B9X7IsTz5+fPXZsw/goYgYAlwFQlAaX4alWsGwW3U7r7Z3wYon4/GNYbdbDUZJBlt0me0t552LrnxC+j4OHN2ycn3+GdEDz2VoghtO2cxmGeYFgY0FrpMAzDbc8PYxXFcfTxY1fAPBRIt0i2c6ho1xIxuh7e2Qtbq+vtpatZFMdgF0IwAboVKxX+qvNJvtLue4ywzA/iQdwbNx/fpXKHFZGNiBk9iwVbIY+PW2C3mJBWYZAGa0Pm97+wGSPZsr+rag4EHBA/gi49OIgEXHok+S211dVbbqp0PTO9NDE27vRlKy2AjcRu6ULrPZXOZfHPdDsN/8j3KzjWkyy+J4N22BZxJZJp3h+bAfRpe0iWT58ISkDTHQNyRtnYoW+yJWGHQrIGIhVUZCFQJpC5FaIoSsiFoGrVBiB2cEVkCUmYhCsoqwAqLLm2FddNHoTIbgMOve+7y2tIBzoDRAQ38599xzzj33DzlKCcnFYl29ShTx2NrOn4S0y4TttfiRqW4kHnpMrMBsBYuLi9MNcQ3tMMT6CL/eAbnhx2923Pfd06bIMKG81YOX+B53u04oxsFqIBhZwiVmF/DYVo2LAPuUHImF5mI9zCIHIonfdIpoMmQc35fRdb2HIyNbxDKZTC6ba72ETkygGXSICV//uPfOuYoW3z2ZGAH7EFvqqeLz+T2wxt9+oifA/hZGFCQum8slwaxgD8DumhzVheaKLM6jDkDJd+5j1GoOOvbDghld8ap4W2SLLEWr1aYI5bLhs62PYXolXobZbh2pbAe5AaRSBKZAb1YcLBAN/J7roMTDgmUZqwA5bi9RkOzNONjWIokGBn/4n6ihSggucDDjx5M7KyyxuVNIlgCR40IYiL3YcuORWACm1RotgE0s1+v1YhCEYvJVHRahQo5TwbhsbyDrfEPl3evXPSBp42DksIetsrIJsFx7lMbvPBKai7Wdv58ayEXXmivlePQjIssBOF5PLL/nuxP9WqY1Zo91WIwgkMRikd/m1csx+hvFMErXedu49/p1L1hMy9j3VHqV2F0SAiwKT7AM2KbQwgt0Hy0XKFSZyUSLOU1XQKMWW37PsiMSgGnHarrGsrWQTORviF+GqZqgwEpt40PfVVU5MZGlYx85hGKzrSrSY0nSKP8T3FqCkKxb1GEiDFS0NAz6ABF2lAhSoyNjy2vElcBjKVoL8JklGIwxoe3IGQqsaRxYfZUXERl9d8BKVuNlEtQiMw4G0IjB+rqCEFZTaSLZgAIwSbUXugwTd5VE/P1CcmzFK6Ft+2txSorWqIVc64BlZLymwLxtQ0ND3h73E5G2dS9o1/GTrpXLlVijSLCy8o0EISzW6TJq5Byv4qpcx22gMRAZZw9GKA8cTqx4hQjTK0ViWQphTIwhgVyIrXz8AtkYxbX0tQ0+qXT/4hBpv9tGdK8ql4vNlZBcWzW4qmY9QQgshyjVSoRJJK4Dvz34SSa2GG8K4K1EYl2HTDh+FmwvmMqAUVxIkMO804sTsMw/jIubGNrc19bW7vY4RTXF21i1cCHtVhXwmCbpKLQk+mC5liAEVqv/oMXkwSheUn2KoynyWWqyfcfh4OXK99t9WoSsx7itsY6gBTrx8+XF6enFy6A9ysrYDHKdzeN2IL7D0bAXA4sIE6xKKs2VpqVpNFkMWChBCFndz2dRE0VV7o3fopK6jTXGEQM+BD21d8mIibAQHlptikM/X8btYdzEY7xoVdbbRMgs2PFgTxaa7YALdIhpeSioDSj6dl1BCFndy/nUBNWcakgCm7k3uytHiY8Prpxrt2CiDbnAr7HKMwTYmbhLOrzMzzn1iLgzMRpkVwm+kGAppUezmr4GtmldQQh1UfIDn8hkYbEvlf+A4fkgZcREzLQN11qyEWa5FHo9OExhSCg0eeU06D8uTwOHbcarqVyPiBzlX3whYUuqrRLIxWXnJpVmbSwIoS+80NPbCJVFqvIFBJM+f0ld5Jd0Wqi4wnRPxm3DTscTuV6BN86I3wesAu1Xz0yfaZjohFW+D8N/+HgPq5YrkVib2ThYtTTpUOaGghDmgvB8Jl7Hk0/c4ECupKJSAzXYzvdaZCSYvvX2ykp///v3vXPOQb0CozYnQiIieod3YmLiBOQiO2tdZ20kcJjVTjiMa09LKkI3EoQwXFu+5sfjM53jO6HDkqQ3DQJqFMpJNaaQJ4Gnnv7l5fn5Z88eATqfU6FACCbyEy61fth74lfdZrL5QOTOpuRarsrsUhFcbLMGJIoNBCH+spG3KLwGjD4tMOFc3RwBMZ+FcKnZWnLbAa4YwubnAVuvE544AtFECoWoD0PIrCIc9JyL5Ra6zKS/uGzrVj+wNQQh/rKRTWhTMkgYJwUvtiZFFd3MNzA3J5yDvSSY3L0Sw9j8s/5+n0MvpBYTf8AkLKarllA4giYXqlxW0l9QTPAlA7aWICRANnKMvyeZtetCxAuNNDfHoKQH7WBjKnOM1FJ+mI9ZhbY0qKBjDOeCDSXZG4E++6E9lm02S9gUGNcPbIMLe/JFm4rzYqP3l3AOvrxm2ikgFVvEnY4ytUZGLJP8w7OYmEC0ldlxPZN9QUHVGo1GgkyIzZqba5tBfDFc1Rp6KT+KC7xq19Wr27YfiBAIdis59NUEfm/CMc2B3C/XgQz2+MNyIFnM8qOVOR21K3GwsTHLGCQTYa1mtrTZbKfXEVgzACPSxcdysVg7+DviUzkcgZ8qkPBZRH5rNoY45uZsQxntK6t8Bpz2oVVPVQYCbKwLNrpIq1nVbAUdmB8X1w7ASkt/FxeLVZwXduEGh7nJpBWC+fVjcv3S5Ojo6JKj/f1qspj5X9qFVOyLQYhZLB0WAOa4BNrpQr/wItIY6BAPgbf8HVysXbeyduXcEHACyPAoOz6yJJpVq9ULk6NLT98sr0Jb7n8gp9IF7NoAGowxpyuQCc8WLgCW2RQgPQ0pCAmMwj3ow/05N5T+60g8dpbc9Hh4CQk8tfrd5NP3b549CtiaszZMxJDJyG7S6eIGg1k1Xx7NS18FtloQEpxNdvC/2n/NsNPvMofEMyiPe2YSoKnVM5Oz/3rziLb+970OhV+CxVMZ4MJs5mAwlfToUSneuq4pCAkt47rI32evL/mr0n858dXk7EydTCCMp556OifreENY17BDQZRFOpmJ8LSvuG0NBpPkarL4JwNVxIGCkLXkZQVo5hH+qd1KIlMQmkoC0TSQQJl6YbRlc4ZODk4GsAvCMLK9oCsmTPoyfjAY257Hb6ojmumQgpA1uT4JP5b+toDfbVJymItpQpVkes6jyXjq53fvOxQ6XVvb4GBbW1ufQsQUTOJZ4UXNIcDQY9QNZShByDpc1MD4YIT/fT78arqtTmCs8XlVVX1rb0eXr7e3d8nnxPzqJWxm9Y4yNDj4VUWHwgPBAgQhG3GBtrGkxMTowkmw7gU/sAT1zIB7YHIB2Dtgkxk6vUIO11YolMv1Or3zLorag2MMpc6Sn4cQhGzMFV6WY8jn0NeZhIzLlDvg57KZ0cZGsEPhsgJTD/iGnSmgaCvgJYbY6XvuQevQ5iAuO/ot+Q5/DCEIYeyTtQbZpTeVjESQ0BlEmNIe8Pw8NsrjjU7RMTeaV+apd7vv4ub2lKHp/04vqw4Cs9KH3D+EEIRszBXeVG+IWG0HpWlTDBevsVE9yXw3in57rCK94OLJkycvFqTX/QD+1vms4MRfRJ4lP/8zK4QgZGOu8CNlygBBMYyxEmnUAA9fOrW6sXFhdGCmkQEbgXV5yxaiTSeeMtMkQVksE7+j/OwvQe/I+jiu8II8QaC7wME3Jy0qd0bdyFt4NzU5cNvd3dMzRccczx2gViCEOvZgjxH/0xLiHVkfx/XpV3n5gRp/TsTu7qiotJGZyanep2db/tnyv1//e+3uAkU2k1e3GqwgszDIYS70UzpT/L+V8wlpI4vj+JSMTbagHSvLg9qDW/qGBrrQpctCL8GwF8cmThO7UWQb24wjCUNSZU3KEo1hxVLQvcgiLBXZInRrC9uypyoYoVCJgUJpKYsepFZYQXKpe5SWfX/mz0uMdpJ2VMhB8j68+b3fv/n+5kR95SmbQ7mOXIGKmcDqQhvpa5/g69zZye/lwvjK5cLFzV1K5l8GjWVcX42ByfZyL0Y7YscrrMjZ4+KuArlkXsPlkjJeQXgfj3enC+GuLlQ2hkK5XHFz3Y9zjotwzLnvGgGTZUY2R8W5ZyutaI+LuwySjLyMgI16BEGVRD4+/5A003OYbW/+1e5Mk/8Z9ednT587efwUedXGqeMn/wXX20uszNFJziT+/v0r2uPiLoAFxsCwACLt9QkCLebyiCxHehMtodyHrZXdV71wwFmWYiFPPgRSJWbm6CVgXzZUWtEeFwJbtEYjiIoRmX5wm6SQkpJfC5NeDiYLF+eXFz0xOFJvxWVT0gqH29kATpUW5yuuaI+LOwqm42aeiKfiMmjDgs+pDxGV9D/hEN2yXOjhXvGDOxGDYOS3C+WZ+wBkKiQjgJ+ruKI9Lq5hQovTbJ9sWCCaSqB0ejsQAAAEkElEQVQd02MTLz6RH4dC1M5aWgp7xR1fIhbrheDnq+VS7qwJ5qiDNIBXXtEeF8r+oWKVSx2RlMctCD6zncHz8m3zCOwVikoK91WDKQ0sXbrAZjCPgOn+W4dp86m58oo2uZCRZQJGLOpQYoIbgW1b2SwvRfKFML2ZuULx24Ug4vYk3Cm0bRNsBjMAcCRvJaZPRwwOWNEmF8ctad26eLcvCr0JDPbcaBvw5AikX4fIGWgpFFUURxGZG+1bcJSm9MZ3Ai+6mbfm6lpvwKf7XN0hgpAD/+sKkPGdk/riC3AEdiITExRmUggV7HH5/io5A3tFNR5DzkRA+4q2rRPeHbAGQyagw9E6POkYzM5+Fq4jzXemA2KgT0xqoKcRwE6P4FH1isngEyN5smktr1Vxxye4BcqWGF2eNhJVlIn23x2c66xrHwZPPw+XcwhmOtSFLBhAqd27ERj0bIuMdJb8otN5v4A2DYHJMRQY3ATO5/3ph5c078IZ8jUwnL1RN1lygz+FCzuhabRbNON8ekfzvRdLNL3kg6TI4y3hD6pLTHk9Ar18wvyPv5Jsg2buE/0Q+TCrq/+pXFj0P4T+6WbP7GzP2BDIxvX5UEY+ji0tcr+Qj7tENRYzyR789xd28kZF0Z8avLUvypetWA2XMe2SvXcvq0Hw5yKjaGf046Ki4IJKEmMpnw7296Y2a3FdBnMOMHI4V3PVXI/gBsqkL75Z3/oDRlkwaxhAJCpkXnL1BymZ7/ooM0hz9FrvIPPY6IAVq+VyvgPLM34/TvJnXmV4xvh5RqpNfyR1NEHBsJLUqgyvZb1m0XbgitVyOZ1jcAvXHE2oLNrk+ZJmI8+4DwwYiF7HkUvwZBFY83nzay/d/b3xI1zOKrnqT9Y7e6BRc6yIrtIzafxJ3d0BCZH1TXtJZMqSyqTRkoae/uiKVXKd4M4eO7Gk0cZY04pY1mqkUVN6Eommk1F8ZRZjsVTKq6cRZ6qw6Gq5iIIPPGsywHi+9ADwkipH5dvjy7KioiseV5W0nJwm3rT+dBUWXQMX17CUpWDrEdFlRSRSOT2R01Mv1kJTkQB9pYgkdQc6OgIy7HE2nqnmpNXAhRKNe7qRZSSm/4kyWSmSHl/ramt7mzFmuulBEPsy4M7SlWpOGlcDFzehGdWjVNI14JNTa13fffHN6oLEVlQ4HshQg5Co+I/ZW5GrgQtlsxvkXvpXFPZQSsm3bfgRfteDtGgVLtSlKKhEGIWX2M6Ws5Y3hBzeaGzofUa37I3MWH4gOkXFli+SARczCUy2DIF5Eho4apfrQEHI4Q29WUgdxsV5tiX7sot2z+fFEpdLPqFkHE/F3rTLdaAg5PBGYyPQ+8IrFoC4oKsGV2Ur4zD73BhMCGo9ti2Hq4XLWQ90H7sRlfS+p0t90KZLpmRz/N1qJyu4BhB6++1bTi1cWI+6PEPPpfmgSXlMVWPf51XDgzCvWyBgvn5g33Jq4nKigLlO+sAbSWPQKj2uP/TNSOYDV15VWTDBaxVGH12xNi6UL2qksenfou/0cYnyC13Im5Ss4kmJ6AGUggnwF7tc/wNCoNOC+aK6IAAAAABJRU5ErkJggg==", "youtube": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAAAMFBMVEVHcEz/ADP/ADP/ADP/ADP/ADP/ADP/ADP/ADP/////hpT/2uH/Smj/s8D/JEv/b4eB3bNwAAAACHRSTlMAQB+z1GXri3bBstgAAAKRSURBVHic7ZrpduMwCIUrGW1xMn3/t602J25s59RARGeG+zd1+Y4QaLsfHyqVSqVSqVSqv0C2yCxyxh0r/9pVP7L4kKaGCSFMVTBBke+KO/Jx+bX+af6kKP+HUMnMD2mscSVmC7YXB6UKVXCceYlhQonLFnYXBSCYo/DTW0OvNO0h2GHhK8ImE/a9I7+RfxoEMzj+M4GB0fFjhBXB2PwvWs2DIBE/xiCZgKJ7EoQGIEbXZ4DQAOQhaLPASMWP0chmoOdApgabghWdAn0SWLn4MVrZOdhmoZMEcLJF0LqxYBHkBSkDCBZBLoMMMHwrspbPAJLxY0S1geuVD8Bi2sBlvv2RBUgpfTIBGEwfKgBp5smDQwOkdONAcJhG2AHSfKEjBApAQaADIDrxA4Ceh4kKkIglSQcg5mHCrEVPAKSSBBaAPBWweeACSOmCQwDMarwLkOZPDILnA8h5QCwQHrMdOALIJXl+NrICYEqSGeB8SbIDnC3JNwCcGwR+gJOLAzvA2UL4t6pgRvRj1k6IWBQZW/HtilsLuFZD5EGBazlGb4qAYUtG2pmy7AkpxzSGXTFyK8QFQD8XkE5GmD3Qd5GOZrhd4DMA/nRMS34X/nh+Y4heAXA3JKTSW8vg7ojIp/K7rPwtmfg9ofxNqfhdsfhtufh7gfiLifibkeSrmf8d74bSL6fib8fyr+dyOVhcJNIOCjkPyd1GI9QMlwH4BT4ikWYE3/xso71sWzfbcDfd1lk5tBjDJnydioNGwe86KitCmADeSuEBpkNPaWMwzcsLnPbWbqotDt/XrtoHRjUyd2dx9xYDPKzFR3EWU3HzFN9Nxa4ZnX8UeheneavX9upXst1VXT5Dx1SpVCqVSqX6j/QFgvdUtSxW0v0AAAAASUVORK5CYII=", "booth": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAAAaVBMVEX8TVD////8S078PUH+2Nj8SEv8W138Q0b/8fL9rq/+zs78UlX/9fX9foH8XV/8Rkn/+vr+oKL9c3X/5eb+v8D9bG/9l5f9kJL+0tP8Vln9hoj+yMn9i4z/3t79pqf8ZGb+trf8Ky/8MzcY2UfXAAADXElEQVR4nO2aaRdjMBRAeURsFXtpq8z8/x85qD1BK5Zz5uR+TMO7snpRSRIIBAKBQCAQCAQ7AjXXxUdahXWZAfL1EjtEZxiwGpuEcoV7JyfEl6KScWNDHtQCcubs2QQEN5DhXXH9sMmosclbbijwjvHjwqgp7lIfDbBdBbJvqK8JJGgFXB8xbrUNRW3vag4anNw/ZeFgGCBf7kh2mAmg1PxJGAKQZs2jRv2jYrMXkN/c4xBSM1MrbIYAebhNYai0ZeUcHAjY3MsRaLY8phcA9KR7mxSj2k9eA9D0eQGnlytIWz8Y1XZfnJ2wJICNvlRvmqAdlh2ZxtcECwJgDR/W+Mx5JZlUb384QIDc3UGxi6tiFLmT6rIdcXXCvACk6qj8jaud4SlTqFydMC8wXHAqghQkiAKZJubphPlpqISTH95IIh4jvmzzNAGkCXshAmfa21kKmNUA5TLF9WagORXWdC/A9MO+FJ8qq+FbDD6vHNPNCJyMihMgkyprfuFcDCR6NxzPweZBjemA7TCU1Qi/CQy2gaHBXHzZvfFui1OBfDYWmyTl7ISJADUHV+FaDCgByGd7ew6XcxyOBdgLzjIhXxOMBECj5+AqKt9EGAmQx+/xdxVQWHPwRAHGpn+uAC6WAh0vIOXsPW+FDHPNw4EAxFviy24h8RgMBTY1QElocaSKvcBzZtP/giTfbjAQ2DIHGzJp86bYC+hb5mB38Y1sHAiKun73b7BfG3thLwFZ3/hisJ/Axm1ZCAgBIaDMZV1nCVBnP2cLAN7wIrynQJmLhD8nI7sKlGl6dKv4OSnbS6A0QCWKsR7kIIEPmFOA68BoTkBPjEfkOHl088JseqjVEsReRcybp9MCduhjTBBUXUQUFL3Za5b6l9TwHtZQAmYEw0MwQDj1Wa+NnInJnIDtYeoMDpDCUDhI4MU+AkSWNx0Lhwi48Vy+BcQJThBYOgIljnm4wPKiglLzaAFv+dgHWeqxAnq0kmSMvqAdIPBczbeJf6jAF1+D8PNAgW8+z6NIP05g9Ml6vfpFAsi3rxWQujPFqwTI62IByN2LBazsYgEIrxXo/tNynYB3tUAsBITAvgLkbesfgu8E0L2ubZs7CYCltfx2AW9O2N+w48cLdoovEAgEAoFAIBD8v/wDtGExkbuHKLoAAAAASUVORK5CYII=", "skeb": "data:image/png;base64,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", "tiktok": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAADgElEQVRYhe2Xa2hbZRjHfznn5NI2bdOmWTK0mc28xLR1dENQmeAFtlnbKbjCivOCYkUcflAEFcQvQxEG9oOCePngZYKMCY4qbo6t2K0Kc5oNS/0w6SrtXNKmjdMsl3N5/NBY283EpKnWD3vgwHnPed7n+Z33Pe/zf18bYAE2VsiUlUp8GeB/A6BV0lmtrcXX+wA1Xi82EZKfDzBzKopVZhwLkKVc6iq/3H7wiHyVSsvJnC5Dr78ntzoby4pR8RQ4RWh3ObjBrrGxaxNdkY6y+i/LP2BJ/mZNgG0vPE2bN/DfAiy00H2d7H77TdZ2rAe7vaQ+Ff0DWw4cloRhysUWnZiUnR99LOHue8WBrVic5QOw0lkRy5qHMETkpw8+lUfcwYIxSl6GNqcLe3Mzmj+AZLOkoycQkUU+5rEoZ0d+xNt7NzU+LyoQclQR1KoKxv1nAEXBfctGfD3bCa/fQMdqP6vPxTm14zH2pGKLXX/9nU927ebbD99h55Z7iLS2Uh09XVTqigLYNI3G+x/k+r4nePiaEF2eOvx2DTQnw/VB9l2YYuEY2BSFjGmy5/gQXxwfpt3lIeRwM5o7vzSAus2dtD75FC9du5Y76t1/vTDNS4Z/HiL/tQlMBjMJBjOJYikKA2hNTQR2PERfS3AuuWlhDn2HfuBrkuMTxGdnsJZhF1EQwNW+jnVtrXR66gAwPhti8vnXeGP8JAcz00yLTqrJU/FOpiCAsyXEjY0NNGgqZHWy+w7RPx6lPzU+76Py99NQjhWshIrdzhVOx1zDMJhJJjmUmb7ISQVlQQjDoFymggB6PI5lmnON6irUtquxrMVC62wJUeP1ouWzWucSZAx9eQBSIz8wFsuvcxv4+3rYvLUbXC6wO3CGI/gefZybVvmoVVXI6WS/H+WMfqEsAChUilVV7nz5VZlZUFrjs7Py4v4Bue3d92XTkWOy6+ezMpXTRUTEPBqV05GtErG7yy3phbXA1RyUtw4PLhIZS0SmTEtiuiFG/pk5EZN0z7PyiicsSnHhKV+MrrwuLAP7B0R0Qy4xyxLzxKiktz8ne30bJKA6yxY0GyUcTAL1DTzTvY3eu7oJtKxBVRTkl2myw1EmvzzK3jMj9P82RszMljf5+cQlnYwUIOKo4+Z6P1fZq5Gszlj6PN/kkowaKawl1oSSAf4tW/FzwWWAP8WoclVZov0BohAe2JhCX+YAAAAASUVORK5CYII=", "line": "data:image/png;base64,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", "amazon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAACWUlEQVRoge2aP24aQRSHvzeKpXTcwCnXckNukLV7Q0UVu4E7uHEkoHAK3wEnUoQbKkhqTG4Qp0ChC0fYjirjYnay62XBsPwZVtqvGfE0Gn6/9+bNIHaFBeg6ZYQamnPgFCgtmrsjAmCMMETTk3ue0iZJMqAbvENzC3zctcI16TLjRh6YxoMvDOgGF2i+sf9sr0qA5lK+8MMG/hsIxQ/c6FoTzYU1IQD6imOO+M3hZj5JwIyyPDBVABzxmfyIByjxllsA0XXKwC/HgrLyXiHUXKvIjFBT4TmfTzTnCnNJ5ZVTRb6aN0lJuVawKYUB1xQGXFMYcE3uDbxxLWAhng8nPngfYPLTxPqtuWnzBqrhpD8jmIx2I24Z1RZUmi9jnm/GFE2i6+i5RTphaNBOdb1T4gmEqAqen6onvQfuzsxYacL1Y7ToPui3IpGT0asJTK8AGMfXj9HnQTv6gl3i+VBtmvHuzJiwO6Ix9yfKkiaejMwC1oTdl5WmMbPNHok3rN3vg7ZZ31bfJjDB4grESWssy2QUnRLLTFlhEIlNxu16/Xa0Tkcv7cXVDECUiUVGtkFSqN1OtidTWN1AnGUVWRdbwYy9lc2AxVYlvndXwYreQh9tZiANa+TEj2L2TIetX47bN7Bncv9jrjDgmsKAawoDrlGYp4F5JVDA2LWKDRgrhKFrFZkRhgpNz7WOzGh6KnwC3nWtJQNduefJnELCDflq5oB/fILwGJUOU4Qrt5rWQHMpX/kLsXtAOnxHqHDYlQjiT+khcZGFJsocZk90mVGOi4eUt1UseXnd5hk+j8s+j9cPIQAAAABJRU5ErkJggg==", "fantia": "data:image/png;base64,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"};
    var ICON_PNG_MAP = {"site": {"png": "site", "bg": "#c81d45", "pad": 0}, "x": {"png": "x", "bg": "#000000", "pad": 0}, "x-notice": {"png": "x", "bg": "#000000", "pad": 0}, "x-runa": {"png": "x", "bg": "#000000", "pad": 0}, "cien": {"png": "cien", "bg": "#ffffff", "pad": 0}, "tsubamate": {"png": "dlsite", "bg": "#ffffff", "pad": 0}, "dlsite-mic": {"png": "dlsite", "bg": "#ffffff", "pad": 0}, "youtube": {"png": "youtube", "bg": "#ffffff", "pad": 2}, "booth": {"png": "booth", "bg": "#fc4d50", "pad": 0}, "skeb": {"png": "skeb", "bg": "#ffffff", "pad": 0}, "tiktok": {"png": "tiktok", "bg": "#000000", "pad": 0}, "line": {"png": "line", "bg": "#06c755", "pad": 0}, "amazon": {"png": "amazon", "bg": "#ff9900", "pad": 0}, "pommu": {"png": "dlsite", "bg": "#ffffff", "pad": 0}, "fantia": {"png": "fantia", "bg": "#ffffff", "pad": 0}, "x-archive": {"png": "x", "bg": "#5c5358", "pad": 0}, "x-legacy1": {"png": "x", "bg": "#5c5358", "pad": 0}, "x-legacy2": {"png": "x", "bg": "#5c5358", "pad": 0}};

        var PLAT_I18N = {
      "公式サイト": { ja: "公式サイト", cn: "官方网站", en: "Official Site" },
      "X · メイン": { ja: "X · メイン", cn: "X · 主账号", en: "X · Main" },
      "X · 告知": { ja: "X · 告知", cn: "X · 告知号", en: "X · Notices" },
      "X · 交流": { ja: "X · 交流", cn: "X · 交流号", en: "X · Social" },
      "X · 椎名るな": { ja: "X · 椎名るな", cn: "X · 椎名るな", en: "X · Runa Shiina" },
      "つばめいと · DLsite": { ja: "つばめいと · DLsite", cn: "つばめいと · DLsite", en: "Tsubameito · DLsite" },
      "DLsite 出演一覧": { ja: "DLsite 出演一覧", cn: "DLsite 出演一览", en: "DLsite Credits" },
      "LINE スタンプ": { ja: "LINE スタンプ", cn: "LINE 表情贴纸", en: "LINE Stickers" },
      "Amazon": { ja: "Amazon", cn: "Amazon 愿望单", en: "Amazon Wishlist" },
      "X · 初代（旧）": { ja: "X · 初代（旧）", cn: "X · 初代（旧）", en: "X · 1st Gen (Legacy)" },
      "X · 第二代（旧）": { ja: "X · 第二代（旧）", cn: "X · 第二代（旧）", en: "X · 2nd Gen (Legacy)" }
    };
    function platLabelHtml(p) {
      var m = PLAT_I18N[p];
      if (!m) return esc(p);
      return '<span class="t-ja">' + esc(m.ja) + '</span><span class="t-cn">' + esc(m.cn) + '</span><span class="t-en">' + esc(m.en) + '</span>';
    }
    $("links-grid").innerHTML = LINKS.map(function (l) {
      var vis = LINK_ICONS[l.icon] || LINK_ICONS.site;
      var avKey = ICON_AVATAR_KEY[l.icon];
      var avSrc = l.veil ? "" : (avKey ? MATRIX_AVATARS[avKey] : "");
      var pm = ICON_PNG_MAP[l.icon];
      var pipInner = pm
        ? '<img class="link-icon-img" src="' + OFFICIAL_ICONS[pm.png] + '" alt="" style="' + (pm.pad ? 'padding:' + pm.pad + 'px;object-fit:contain;' : 'object-fit:cover;') + '">'
        : vis.svg;
      var pipBg = pm ? pm.bg : vis.bg;
      var mediaHtml = avSrc
        ? '<span class="link-avatar-wrap" aria-hidden="true">'
          + '<img class="link-avatar-img" src="' + avSrc + '" alt="" loading="lazy" decoding="async">'
          + '<span class="link-plat-pip" style="background:' + pipBg + ';color:' + vis.fg + ';">' + pipInner + '</span>'
          + '</span>'
        : '<span class="link-icon-badge" style="background:' + pipBg + ';color:' + vis.fg + ';" aria-hidden="true">' + pipInner + '</span>';
      var tagHtml = l.tag
        ? '<span class="link-status-pill is-' + l.tag.tone + '"><span class="t-ja">' + esc(l.tag.ja) + '</span><span class="t-cn">' + esc(l.tag.cn) + '</span><span class="t-en">' + esc(l.tag.en) + '</span></span>'
        : '';
      var openTag = l.veil
        ? '<div class="link-card is-hcard is-veiled">'
        : l.archived
        ? '<div class="link-card is-hcard is-archived">'
        : '<a class="link-card is-hcard" href="' + l.url + '" target="_blank" rel="noopener">';
      var closeTag = (l.veil || l.archived) ? '</div>' : '</a>';
      var rightMark = l.veil
        ? '<span class="link-harr is-arc" aria-hidden="true">···</span>'
        : l.archived
        ? '<span class="link-harr is-arc"><span class="t-ja">記録</span><span class="t-cn">记录</span><span class="t-en">Record</span></span>'
        : '<span class="link-harr" aria-hidden="true">↗</span>';
      return openTag
        + mediaHtml
        + '<div class="link-hbody">'
        +   '<div class="link-htop">'
        +     '<span class="link-plat">' + platLabelHtml(l.plat) + '</span>'
        +     tagHtml
        +     rightMark
        +   '</div>'
        +   '<div class="link-name' + (l.veil ? ' veil-blur' : '') + '">' + esc(l.name) + '</div>'
        +   '<div class="link-note' + (l.veil ? ' veil-blur' : '') + '"><span class="t-ja">' + esc(l.ja) + '</span><span class="t-cn">' + esc(l.cn) + '</span><span class="t-en">' + esc(l.en) + '</span></div>'
        + '</div>'
        + closeTag;
    }).join("");

    /* ---------- Countdown & Counters ---------- */
    var target = new Date("2026-12-10T20:00:00+09:00").getTime();
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    var countdownTimer = null;
    var flagshipOpen = false;
    var flagshipOrig = null;
    function setFlagshipOpen(open) {
      var card = $("flagship-countdown");
      if (!card || flagshipOpen === open) return;
      var badge = $("cd-flagship-badge"), title = $("cd-flagship-title"), desc = $("cd-flagship-desc");
      var caps = card.querySelector(".cd-capsules");
      if (!flagshipOrig && badge && title && desc) {
        flagshipOrig = { badge: badge.innerHTML, title: title.innerHTML, desc: desc.innerHTML, label: card.getAttribute("aria-label") };
      }
      flagshipOpen = open;
      if (open) {
        if (badge) badge.innerHTML = '<span class="t-ja">◆ 受付中 · COMMISSIONS</span><span class="t-cn">◆ 受理中 · COMMISSIONS</span><span class="t-en">◆ COMMISSIONS OPEN</span>';
        if (title) title.innerHTML = '<span class="t-ja">コミッション受付中</span><span class="t-cn">个人委托受理中</span><span class="t-en">Commissions Now Open</span>';
        if (desc) desc.innerHTML = '<span class="t-ja">ご依頼・Skeb等の受付を再開しました（収録時期：2027年4月〜7月予定）。</span><span class="t-cn">个人语音委托与 Skeb 已重启受理（录音期：2027 年 4–7 月）。</span><span class="t-en">Voice commissions &amp; Skeb have reopened (recording window: Apr–Jul 2027).</span>';
        if (caps) caps.hidden = true;
        card.setAttribute("aria-label", "コミッション受付中");
      } else if (flagshipOrig) {
        if (badge) badge.innerHTML = flagshipOrig.badge;
        if (title) title.innerHTML = flagshipOrig.title;
        if (desc) desc.innerHTML = flagshipOrig.desc;
        if (caps) caps.hidden = false;
        if (flagshipOrig.label) card.setAttribute("aria-label", flagshipOrig.label);
      }
    }
    function tick() {
      if (countdownTimer) { clearTimeout(countdownTimer); countdownTimer = null; }
      var card = $("flagship-countdown");
      var diff = target - Date.now();
      if (diff <= 0) {
        if (card) card.hidden = false;
        setFlagshipOpen(true);
        return;
      }
      setFlagshipOpen(false);
      if (card) card.hidden = false;
      $("cd-d").textContent = Math.floor(diff / 86400000);
      $("cd-h").textContent = pad(Math.floor(diff % 86400000 / 3600000));
      $("cd-m").textContent = pad(Math.floor(diff % 3600000 / 60000));
      $("cd-s").textContent = pad(Math.floor(diff % 60000 / 1000));
      countdownTimer = setTimeout(tick, 1000);
    }
    tick();
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var end = parseInt(el.getAttribute("data-count"), 10);
      if (reduced) { el.textContent = end.toLocaleString("ja-JP"); return; }
      var t0 = null;
      function step(ts) {
        if (!t0) t0 = ts;
        var p = Math.min((ts - t0) / 1000, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString("ja-JP");
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });

    /* ---------- Unified Release Constellation & Top 10 Circles (runtime from /data/stats.json) ---------- */
    var STATS_DATA = null;
    var YEARS = [];
    var YEAR_MAP = {};
    var MONTHLY = {};
    var TOP_CIRCLES = [];

    function syncDynamicWorkCounts(stats) {
      if (!stats || typeof stats !== "object") return;
      var total = Number(stats.works_total);
      if (total > 0) {
        var totalStr = total.toLocaleString("en-US");
        var hc = $("hero-works-count");
        if (hc && Number(hc.getAttribute("data-count")) !== total) {
          hc.setAttribute("data-count", String(total));
          hc.textContent = total.toLocaleString("ja-JP");
        }
        var segAllCnt = document.querySelector("#seg-all .cnt");
        if (segAllCnt) segAllCnt.textContent = totalStr;
        document.querySelectorAll("[data-works-total-text], .works-total-cnt").forEach(function (el) {
          el.textContent = totalStr;
        });
      }
      var age = stats.age_breakdown && typeof stats.age_breakdown === "object" ? stats.age_breakdown : null;
      if (age) {
        var nonR18 = Number(age["\u5168\u5e74\u9f62"] || 0) + Number(age["R-15"] || 0);
        if (nonR18 > 0) {
          var nonStr = nonR18.toLocaleString("en-US");
          var segGenCnt = document.querySelector("#seg-gen .cnt");
          if (segGenCnt) segGenCnt.textContent = nonStr;
          document.querySelectorAll(".non-r18-cnt").forEach(function (el) {
            el.textContent = nonStr;
          });
        }
      }
    }

    function renderStatsKpis() {
      var el = $("stats-kpi-strip");
      if (!el) return;
      if (!YEARS.length) { el.innerHTML = ""; return; }
      var total = (STATS_DATA && STATS_DATA.works_total) || YEARS.reduce(function (acc, p) { return acc + p[1]; }, 0);
      var peak = YEARS[0];
      YEARS.forEach(function (p) { if (p[1] > peak[1]) peak = p; });
      var span = YEARS[0][0] + "–" + YEARS[YEARS.length - 1][0];
      el.innerHTML =
        '<div class="skpi"><span class="skpi-val">' + Number(total).toLocaleString("en-US") + '</span><span class="skpi-lab"><span class="t-ja">収録作品</span><span class="t-cn">收录作品</span><span class="t-en">Works</span></span></div>'
        + '<div class="skpi skpi-peak"><span class="skpi-val">🏅 ' + peak[0] + '</span><span class="skpi-lab"><span class="t-ja">最多 ' + peak[1] + '作</span><span class="t-cn">最多 ' + peak[1] + ' 部</span><span class="t-en">Most ' + peak[1] + '</span></span></div>'
        + '<div class="skpi"><span class="skpi-val">' + span + '</span><span class="skpi-lab"><span class="t-ja">記録期間</span><span class="t-cn">记录跨度</span><span class="t-en">Span</span></span></div>';
    }

    var MONTHS_EN_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    function formatHeatTip(yr, monthNum, count) {
      if (currentLang === "cn") return yr + " 年 " + monthNum + " 月：" + count + " 部";
      if (currentLang === "en") return (MONTHS_EN_SHORT[monthNum - 1] || ("M" + monthNum)) + " " + yr + ": " + count + (count === 1 ? " work" : " works");
      return yr + "年" + monthNum + "月：" + count + "作";
    }

    function renderHeatmap() {
      var hmEl = $("heatmap");
      var mBox = $("heatmap-mobile");
      if (!YEARS.length) {
        if (hmEl) hmEl.innerHTML = "";
        if (mBox) mBox.innerHTML = "";
        return;
      }
      var maxYr = 1;
      var peakYr = YEARS[0][0];
      YEARS.forEach(function (p) { if (p[1] > maxYr) { maxYr = p[1]; peakYr = p[0]; } });

      if (hmEl) {
        var html = '<div class="hcol-lab"></div>';
        for (var m = 1; m <= 12; m++) html += '<div class="hcol-lab">' + m + '</div>';
        html += '<div class="hcol-lab hcol-tot"><span class="t-ja">年計</span><span class="t-cn">年计</span><span class="t-en">Year</span></div>';
        YEARS.forEach(function (pair) {
          var yr = pair[0], tot = pair[1];
          var isPeak = yr === peakYr;
          var pct = Math.max(8, Math.round((tot / maxYr) * 100));
          var row = MONTHLY[String(yr)] || [0,0,0,0,0,0,0,0,0,0,0,0];
          html += '<button type="button" class="hrow-lab' + (isPeak ? ' is-peak' : '') + '" data-year="' + yr + '">' + (isPeak ? '<span class="hpeak-dot" aria-hidden="true">🏅</span>' : '') + yr + '</button>';
          row.forEach(function (n, i) {
            var lv = n === 0 ? 0 : n <= 6 ? 1 : n <= 14 ? 2 : n <= 21 ? 3 : 4;
            html += '<div class="hcell" data-l="' + lv + '" data-year="' + yr + '" data-month="' + (i + 1) + '" data-cnt="' + n + '"></div>';
          });
          html += '<button type="button" class="hyear-tally' + (isPeak ? ' is-peak' : '') + '" data-year="' + yr + '" title="' + yr + ': ' + tot + '">'
            + '<span class="hyear-bar"><i style="width:' + pct + '%"></i></span>'
            + '<span class="hyear-num">' + tot + '</span>'
            + '</button>';
        });
        hmEl.innerHTML = html;
        var tip = $("heat-tip");
        hmEl.querySelectorAll(".hcell").forEach(function (cell) {
          cell.addEventListener("mouseenter", function (e) {
            var yr = cell.getAttribute("data-year");
            var mo = Number(cell.getAttribute("data-month"));
            var cnt = Number(cell.getAttribute("data-cnt"));
            tip.textContent = formatHeatTip(yr, mo, cnt);
            tip.classList.add("show");
            tip.style.left = (e.clientX + 12) + "px";
            tip.style.top = (e.clientY - 34) + "px";
          });
          cell.addEventListener("mousemove", function (e) { tip.style.left = (e.clientX + 12) + "px"; tip.style.top = (e.clientY - 34) + "px"; });
          cell.addEventListener("mouseleave", function () { tip.classList.remove("show"); });
          cell.addEventListener("click", function () { openArchiveWithYear(cell.getAttribute("data-year")); });
        });
        hmEl.querySelectorAll(".hrow-lab, .hyear-tally").forEach(function (el) {
          el.addEventListener("click", function () { openArchiveWithYear(el.getAttribute("data-year")); });
        });
      }

      if (mBox) {
        var mHtml = YEARS.slice().reverse().map(function (pair, idx) {
          var yr = pair[0], tot = pair[1];
          var isPeak = yr === peakYr;
          var pct = Math.max(6, Math.round((tot / maxYr) * 100));
          var row = MONTHLY[String(yr)] || [0,0,0,0,0,0,0,0,0,0,0,0];
          var cells = row.map(function (n, i) {
            var lv = n === 0 ? 0 : n <= 6 ? 1 : n <= 14 ? 2 : n <= 21 ? 3 : 4;
            return '<div class="hm-mcell" data-l="' + lv + '"><span class="mm"><span class="t-ja">' + (i + 1) + '月</span><span class="t-cn">' + (i + 1) + '月</span><span class="t-en">' + (MONTHS_EN_SHORT[i] || (i + 1)) + '</span></span><span class="mn">' + n + '</span></div>';
          }).join("");
          return '<div class="hm-year-item' + (idx === 0 ? ' open' : '') + (isPeak ? ' is-peak' : '') + '">'
            + '<button type="button" class="hm-year-btn" aria-expanded="' + (idx === 0 ? 'true' : 'false') + '">'
            + '<span class="hm-yr">' + yr + (isPeak ? ' <i class="hpeak-dot">🏅</i>' : '') + '</span>'
            + '<span class="hm-bar"><i style="width:' + pct + '%"></i></span>'
            + '<span class="hm-cnt">' + tot + '<span class="t-ja">作</span><span class="t-cn">部</span><span class="t-en"></span></span>'
            + '<span class="hm-chev">▾</span>'
            + '</button>'
            + '<div class="hm-months-panel">'
            + '<div class="hm-months-grid">' + cells + '</div>'
            + '<button type="button" class="hm-arch-go" data-open-year="' + yr + '"><span class="t-ja">' + yr + '年の作品一覧を見る →</span><span class="t-cn">查看 ' + yr + ' 年作品档案 →</span><span class="t-en">View ' + yr + ' works →</span></button>'
            + '</div></div>';
        }).join("");
        mBox.innerHTML = mHtml;
      }
    }

    (function () {
      var mBox = $("heatmap-mobile");
      if (mBox) {
        mBox.addEventListener("click", function (e) {
          var go = e.target.closest("[data-open-year]");
          if (go) { openArchiveWithYear(go.getAttribute("data-open-year")); return; }
          var btn = e.target.closest(".hm-year-btn");
          if (btn) {
            var item = btn.parentElement;
            var isOpen = item.classList.toggle("open");
            btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
          }
        });
      }
    })();

    function renderTopCircles() {
      var cEl = $("circles-list");
      if (!cEl) return;
      if (!TOP_CIRCLES.length) { cEl.innerHTML = ""; return; }
      var max = TOP_CIRCLES[0][1] || 1;
      cEl.innerHTML = TOP_CIRCLES.map(function (pair, idx) {
        var rank = idx + 1;
        var rankStr = (rank < 10 ? "0" : "") + rank;
        var tier = rank <= 3 ? " rank-top" : "";
        return '<button type="button" class="circle-row-btn' + tier + '" data-circle="' + esc(pair[0]) + '">'
          + '<div class="circle-row">'
          + '<span class="crank' + tier + '">' + rankStr + '</span>'
          + '<div class="cinfo">'
          + '<div class="cinfo-top"><span class="cname">' + esc(pair[0]) + '</span><span class="cnum">' + pair[1] + '<span class="t-ja">作</span><span class="t-cn"> 部</span><span class="t-en"> works</span></span></div>'
          + '<span class="bar"><i style="width:' + Math.max(4, Math.round(pair[1] / max * 100)) + '%"></i></span>'
          + '</div>'
          + '</div>'
          + '</button>';
      }).join("");
    }
    (function () {
      var cEl = $("circles-list");
      if (cEl) {
        cEl.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-circle]");
          if (btn) openArchiveWithCircle(btn.getAttribute("data-circle"));
        });
      }
    })();

    (function () {
      if (!window.fetch || window.location.protocol.indexOf("http") !== 0) return;
      fetch("./data/stats.json", { cache: "default" })
        .then(function (r) { if (!r.ok) throw new Error("stats fetch"); return r.json(); })
        .then(function (stats) {
          if (!stats || typeof stats !== "object") return;
          STATS_DATA = stats;
          var yc = stats.yearly_counts || {};
          YEARS = Object.keys(yc).sort().map(function (yr) { return [Number(yr), Number(yc[yr]) || 0]; });
          YEAR_MAP = {};
          YEARS.forEach(function (p) { YEAR_MAP[String(p[0])] = p[1]; });
          MONTHLY = stats.monthly_matrix && typeof stats.monthly_matrix === "object" ? stats.monthly_matrix : {};
          var tc = Array.isArray(stats.top_circles) ? stats.top_circles.slice(0, 10) : [];
          TOP_CIRCLES = tc.map(function (item) { return [item.circle, Number(item.count) || 0]; });
          syncDynamicWorkCounts(stats);
          renderStatsKpis();
      if (typeof window.refreshEraShowcase === "function") window.refreshEraShowcase();
          renderHeatmap();
          renderTopCircles();
          if (window.refreshOtd) window.refreshOtd();
          if (typeof WORKS !== "undefined" && WORKS && typeof buildFilterOptions === "function") buildFilterOptions();
        })
        .catch(function () {
          /* Graceful degradation: leave stats widgets empty without crashing */
        });
    })();

    /* ---------- Commemorative Days & Today's Record ---------- */
    (function () {
      var bodyEl = $("otd-body"), badgesEl = $("otd-badges");
      if (!bodyEl || !badgesEl) return;
      var pillsEl = document.querySelector(".otd-pills");

      var nowJst = new Date(Date.now() + 9 * 3600000);
      var yNow = nowJst.getUTCFullYear(), mNow = nowJst.getUTCMonth() + 1, dNow = nowJst.getUTCDate();
      var EN_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
      var mEn = EN_MONTHS[mNow - 1] || ("Month " + mNow);
      function pad(n) { return (n < 10 ? "0" : "") + n; }
      var mdNow = pad(mNow) + "-" + pad(dNow);
      var dateNow = yNow + "-" + mdNow;
      var tmrD = new Date(Date.UTC(yNow, mNow - 1, dNow) + 86400000);
      var dateTmr = tmrD.getUTCFullYear() + "-" + pad(tmrD.getUTCMonth() + 1) + "-" + pad(tmrD.getUTCDate());
      function getMonthTotal() {
        var mt = 0;
        Object.keys(MONTHLY).forEach(function (yr) { mt += (MONTHLY[yr][mNow - 1] || 0); });
        return mt;
      }

      var MILES = null;   // /api/milestones (owner-managed commemorations)
      var ALMANAC = null; // ./data/almanac.json (curated on-this-day stories, optional)
      var RDAYS = null;   // ./data/release-days.json (slim release counts + dated upcoming, Archive strip)
      var curOtdKey = "today";

      function L(obj) { if (!obj) return ""; return obj[currentLang] || obj.ja || ""; }
      function LA(obj) { if (!obj) return []; return obj[currentLang] || obj.ja || []; }
      function chipHtml(c) { if (!/\p{Extended_Pictographic}/u.test(c)) c = "🔖 " + c; return '<span class="otd-chip">' + esc(c) + '</span>'; }
      function gateOk() {
        if (window.__ownerHideR18) return false;
        try { return window.localStorage.getItem("site-archive-18") === "1"; } catch (e) { return false; }
      }
      function workName(w) {
        if (gateOk() || !w.r18) return esc(w.t);
        if (currentLang === "cn") return esc(w.c) + " 的作品";
        if (currentLang === "en") return "a release from " + esc(w.c);
        return esc(w.c) + " の作品";
      }
      function monthSentence() {
        if (currentLang === "cn") return "今天是 <b>" + mNow + " 月 " + dNow + " 日</b>。过去 10 年里，仅 <b>" + mNow + " 月</b> 累计就有 <b>" + getMonthTotal() + " 部</b>作品发售。";
        if (currentLang === "en") return "Today is <b>" + mEn + " " + dNow + "</b>. Across the past decade, <b>" + getMonthTotal() + " works</b> were released in <b>" + mEn + "</b> alone.";
        return "今日は<b>" + mNow + "月" + dNow + "日</b>。これまでの10年間で、<b>" + mNow + "月</b>には合計<b>" + getMonthTotal() + "作</b>の作品が世に送り出されています。";
      }
      function monthChip() {
        if (!YEARS.length) return "";
        var span = YEARS[0][0] + "–" + YEARS[YEARS.length - 1][0];
        if (currentLang === "cn") return "🗓️ " + span + " 年 " + mNow + " 月累计：" + getMonthTotal() + " 部";
        if (currentLang === "en") return "🗓️ " + span + " " + mEn + " Total: " + getMonthTotal() + " works";
        return "🗓️ " + span + "年" + mNow + "月累計：" + getMonthTotal() + "作";
      }
      function totalsChip() {
        var w = (RDAYS && RDAYS.totals && RDAYS.totals.works) || (STATS_DATA && STATS_DATA.works_total);
        var c = RDAYS && RDAYS.totals ? RDAYS.totals.circles : null;
        if (!w) return "";
        var ws = Number(w).toLocaleString("en-US");
        if (c) {
          if (currentLang === "cn") return "🎧 DLsite 收录 " + ws + " 部 · " + c + " 个合作社团";
          if (currentLang === "en") return "🎧 " + ws + " DLsite-listed Works · " + c + " Circles";
          return "🎧 DLsite収録" + ws + "作 · " + c + "サークル";
        }
        if (currentLang === "cn") return "🎧 DLsite 收录 " + ws + " 部";
        if (currentLang === "en") return "🎧 " + ws + " DLsite-listed Works";
        return "🎧 DLsite収録" + ws + "作";
      }
      function storyRow(whenText, whatHtml, chrId) {
        if (chrId) return '<button type="button" class="otd-story" data-chr-go="' + chrId + '"><span class="otd-story-when">' + esc(whenText) + '</span><span class="otd-story-what">' + whatHtml + '</span></button>';
        return '<div class="otd-story"><span class="otd-story-when">' + esc(whenText) + '</span><span class="otd-story-what">' + whatHtml + '</span></div>';
      }
      function chrTargetFor(y, md) {
        var d = window.__chrData ? window.__chrData() : null;
        if (!d) return null;
        var full = y + "-" + md;
        for (var i = 0; i < d.length; i++) { if (d[i].date === full) return d[i].id; }
        return null;
      }
      function chrRowsForMd(md) {
        var d = window.__chrData ? window.__chrData() : null;
        if (!d) return "";
        var rows = "", n = 0;
        for (var i = 0; i < d.length && n < 6; i++) {
          var e = d[i];
          if (e.date && e.date.length >= 10 && e.date.slice(5) === md && !e.sub_of) {
            rows += storyRow(e.date.slice(0, 4), esc(L(e.title)), e.id);
            n++;
          }
        }
        return rows;
      }
      function almanacRows(md) {
        var rows = (ALMANAC && ALMANAC[md]) || [];
        return rows.map(function (e) {
          var n = yNow - e.y;
          var when = (md === mdNow && n > 0)
            ? L({ ja: n + "年前の今日", cn: n + " 年前的今天", en: n === 1 ? "1 year ago today" : n + " years ago today" })
            : String(e.y);
          return storyRow(when, esc((e.emoji ? e.emoji + " " : "") + L(e.text)), chrTargetFor(e.y, md));
        }).join("");
      }
      function storiesBlock(md) {
        var rows = almanacRows(md) + chrRowsForMd(md);
        if (!rows) return "";
        return '<div class="otd-stories">' + rows + '</div>';
      }
      function nextMilestone() {
        var best = null;
        var todayUtc = Date.UTC(yNow, mNow - 1, dNow);
        (MILES || []).forEach(function (m) {
          var target = null;
          if (m.md) {
            target = Date.UTC(yNow, Number(m.md.slice(0, 2)) - 1, Number(m.md.slice(3, 5)));
            if (target <= todayUtc) target = Date.UTC(yNow + 1, Number(m.md.slice(0, 2)) - 1, Number(m.md.slice(3, 5)));
          } else if (m.date) {
            var p = m.date.split("-");
            target = Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
            if (target <= todayUtc) return;
          } else return;
          var days = Math.round((target - todayUtc) / 86400000);
          if (!best || days < best.days) best = { m: m, days: days };
        });
        return best;
      }
      function renderToday() {
        var parts = [];
        var matched = (MILES || []).filter(function (m) { return m.md === mdNow || m.date === dateNow; });
        matched.forEach(function (m) { parts.push(L(m.body)); });
        var block = storiesBlock(mdNow);
        if (block) parts.push(block);
        if (!matched.length && !block) {
          var nx = nextMilestone();
          if (nx) {
            parts.push('<div class="otd-stories">' + storyRow(
              L({ ja: "次の記念日", cn: "下一个纪念日", en: "Next milestone" }),
              esc(L(nx.m.label)) + L({ ja: "（あと" + nx.days + "日）", cn: "（还有 " + nx.days + " 天）", en: " (in " + nx.days + " days)" })) + '</div>');
          }
        }
        bodyEl.innerHTML = parts.join("");
        var chips = [];
        matched.forEach(function (m) { LA(m.chips).forEach(function (c) { chips.push(c); }); });
        badgesEl.innerHTML = chips.map(chipHtml).join("");
      }
      function renderMilestone(m) {
        var parts = [L(m.body)];
        var md = m.md || (m.date ? m.date.slice(5) : null);
        if (md) {
          var block = storiesBlock(md);
          if (block) parts.push(block);
        }
        bodyEl.innerHTML = parts.join("");
        badgesEl.innerHTML = LA(m.chips).map(chipHtml).join("");
      }
      function renderPills() {
        if (!pillsEl) return;
        var html = '<button type="button" class="otd-pill" data-otd="today" aria-pressed="' + (curOtdKey === "today" ? "true" : "false") + '">' + L({ ja: "✨ 今日", cn: "✨ 今天", en: "✨ Today" }) + '</button>';
        (MILES || []).forEach(function (m) {
          var lbl = L(m.label);
          if (!/\p{Extended_Pictographic}/u.test(lbl)) lbl = "🗓 " + lbl;
          html += '<button type="button" class="otd-pill" data-otd="' + esc(m.id) + '" aria-pressed="' + (curOtdKey === m.id ? "true" : "false") + '">' + esc(lbl) + '</button>';
        });
        pillsEl.innerHTML = html;
      }
      function showOtd(key) {
        curOtdKey = key || curOtdKey || "today";
        renderPills();
        if (curOtdKey !== "today" && MILES) {
          for (var i = 0; i < MILES.length; i++) {
            if (MILES[i].id === curOtdKey) { renderMilestone(MILES[i]); return; }
          }
          curOtdKey = "today";
          renderPills();
        }
        renderToday();
      }
      function milestoneTarget(key) {
        var MAP = { bday: "e083", circle: "e068", live: "e458", account: "e089", "flu-2026": "e471" };
        if (MAP[key]) return MAP[key];
        var m = null;
        (MILES || []).forEach(function (x) { if (x.id === key) m = x; });
        var d = window.__chrData ? window.__chrData() : null;
        if (!m || !d) return null;
        var i, e;
        if (m.md) {
          for (i = 0; i < d.length; i++) { e = d[i]; if (e.date && e.date.length >= 10 && e.date.slice(5) === m.md) return e.id; }
          return null;
        }
        if (m.date) {
          var best = null;
          for (i = 0; i < d.length; i++) { e = d[i]; if (e.date === m.date) return e.id; if (e.date && e.date < m.date) best = e; }
          return best ? best.id : null;
        }
        return null;
      }
      var otdStarted = false;
      function ensureOtd() {
        if (otdStarted) return;
        otdStarted = true;
        var pA = window.__almanacP || (window.__almanacP = fetch("./data/almanac.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }));
        Promise.all([
          fetch("/api/milestones").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
          pA
        ]).then(function (res) {
          if (res[0] && Array.isArray(res[0].milestones)) MILES = res[0].milestones;
          ALMANAC = res[1];
          showOtd(curOtdKey);
        });
      }
      window.__otdEnsure = ensureOtd;
      window.__otdChrReady = function () { showOtd(curOtdKey); };
      window.refreshOtdLang = function () { ensureOtd(); showOtd(curOtdKey); };
      window.refreshOtd = function () { if (otdStarted) showOtd(curOtdKey); };
      if (pillsEl) {
        pillsEl.addEventListener("click", function (e) {
          var b = e.target.closest("[data-otd]");
          if (!b) return;
          var key = b.getAttribute("data-otd");
          ensureOtd();
          showOtd(key);
          if (key !== "today") {
            var tid = milestoneTarget(key);
            if (tid && typeof window.goToChrRecord === "function") window.goToChrRecord(tid);
          }
        });
      }
      bodyEl.addEventListener("click", function (e) {
        var b = e.target.closest("[data-chr-go]");
        if (b && typeof window.goToChrRecord === "function") window.goToChrRecord(b.getAttribute("data-chr-go"));
      });
      renderPills();
      if ((window.location.hash || "").indexOf("history") !== -1 || window.location.pathname === "/history") ensureOtd();

      /* ---------- Archive day strip: the release rows that used to live on the History card ---------- */
      var arcWrap = $("arc-day"), arcBody = $("arc-day-body"), arcBadges = $("arc-day-badges");
      var ARC_WORKS = null, rdaysLoading = false;
      function arcReleaseSummary() {
        var c = RDAYS && RDAYS.counts ? RDAYS.counts[mdNow] : null;
        if (!c) return "";
        var range = c[1] === c[2] ? String(c[1]) : c[1] + "–" + c[2];
        return L({
          ja: "これまで" + mNow + "月" + dNow + "日には" + c[0] + "作が発売されています（" + range + "年）",
          cn: "过去的 " + mNow + " 月 " + dNow + " 日共有 " + c[0] + " 部作品发售（" + range + " 年）",
          en: c[0] === 1
            ? "1 work was released on " + mEn + " " + dNow + " (" + range + ")"
            : c[0] + " works were released on " + mEn + " " + dNow + " in past years (" + range + ")"
        });
      }
      function stripWorkName(w) {
        if (w.r18 && window.__arcScopeNoR18) {
          if (currentLang === "cn") return esc(w.c) + " 的作品";
          if (currentLang === "en") return "a release from " + esc(w.c);
          return esc(w.c) + " の作品";
        }
        return workName(w);
      }
      function renderArcDay() {
        if (!arcWrap || !ARC_WORKS || !RDAYS) return;
        var rows = "";
        ARC_WORKS.forEach(function (r) {
          if (r[2] === dateNow) rows += storyRow(L({ ja: "今日発売", cn: "今日发售", en: "Out today" }), stripWorkName({ t: r[1], c: r[3], r18: r[11] === 2 }));
        });
        (RDAYS.upcoming || []).forEach(function (u) {
          if (u.date === dateTmr) rows += storyRow(L({ ja: "明日発売", cn: "明日发售", en: "Out tomorrow" }), stripWorkName(u));
        });
        var summary = arcReleaseSummary();
        var parts = [monthSentence()];
        if (rows || summary) parts.push('<div class="otd-stories">' + rows + (summary ? '<div class="otd-more">' + esc(summary) + "</div>" : "") + "</div>");
        arcBody.innerHTML = parts.join("");
        var chips = [];
        var mc = monthChip(); if (mc) chips.push(mc);
        var tc = totalsChip(); if (tc) chips.push(tc);
        arcBadges.innerHTML = chips.map(chipHtml).join("");
        arcWrap.hidden = false;
      }
      window.refreshArcDay = function (works) {
        if (works) ARC_WORKS = works;
        if (!RDAYS && !rdaysLoading) {
          rdaysLoading = true;
          fetch("./data/release-days.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) { RDAYS = d; rdaysLoading = false; renderArcDay(); });
        }
        renderArcDay();
      };
      window.refreshArcDayLang = function () { renderArcDay(); };
    })();

    /* ---------- Archive Data Loader (Decoupled ./data/works.json + Embedded Fallback) ---------- */
    var PAGE = 40, page = 1, filtered = [], WORKS = null, archiveReady = false;
    var includeR18 = false;
    try { includeR18 = window.localStorage.getItem("site-archive-18") === "1"; } catch (e) { includeR18 = false; }
    if (window.__ownerHideR18) includeR18 = false;
    window.__arcScopeNoR18 = !includeR18;

    function syncScopeUI() {
      $("seg-gen").setAttribute("aria-pressed", includeR18 ? "false" : "true");
      $("seg-all").setAttribute("aria-pressed", includeR18 ? "true" : "false");
    }
    function onWorksLoaded(list) {
      WORKS = list || [];
      buildFilterOptions();
      $("works-loading").hidden = true;
      applyFilters(true);
      if (typeof window.refreshNewsFlow === "function") window.refreshNewsFlow();
      if (typeof window.refreshAnnex === "function") window.refreshAnnex();
      if (typeof window.refreshArcDay === "function") window.refreshArcDay(WORKS);
    }
    function loadEmbeddedArchive() {
      /* v3.0.0: removed 654KB legacy base64 fallback; Archive fetches live /data/works.json.
         No embedded data remains, so a fetch failure must surface instead of
         leaving the loading indicator up forever. */
      if (!window.ARCHIVE) window.ARCHIVE = [];
      var loading = $("works-loading");
      if (loading) loading.textContent = "データの読み込みに失敗しました。";
    }
    function ensureArchive() {
      syncScopeUI();
      if (archiveReady) return;
      archiveReady = true;
      if (window.fetch && window.location.protocol.indexOf("http") === 0) {
        fetch("./data/works.json", { cache: "default" })
          .then(function (r) { if (!r.ok) throw new Error("fallback"); return r.json(); })
          .then(function (data) { if (Array.isArray(data) && data.length > 0) onWorksLoaded(data); else loadEmbeddedArchive(); })
          .catch(loadEmbeddedArchive);
      } else {
        loadEmbeddedArchive();
      }
    }

    function buildFilterOptions() {
      if (!WORKS) return;
      var pack = I18N_UI[currentLang] || I18N_UI.ja;
      var curY = $("f-year").value, curC = $("f-circle").value;
      var yCounts = {}, cCounts = {};
      WORKS.forEach(function (r) {
        if (!includeR18 && r[11] === 2) return;
        var yr = String(r[2] || "").slice(0, 4);
        if (yr) yCounts[yr] = (yCounts[yr] || 0) + 1;
        if (r[3]) cCounts[r[3]] = (cCounts[r[3]] || 0) + 1;
      });
      var ysel = $("f-year");
      ysel.innerHTML = '<option value="">' + esc(pack.allYears) + '</option>';
      var yearList = YEARS.length ? YEARS : Object.keys(yCounts).sort().map(function (yr) { return [yr]; });
      yearList.forEach(function (pair) {
        var yr = String(pair[0]), n = yCounts[yr] || 0;
        if (!includeR18 && n === 0) return;
        var o = document.createElement("option"); o.value = yr; o.textContent = yr + "年（" + n + "）"; ysel.appendChild(o);
      });
      if (curY && yCounts[curY]) ysel.value = curY;

      var csel = $("f-circle");
      csel.innerHTML = '<option value="">' + esc(pack.allCircles) + '</option>';
      Object.keys(cCounts).map(function (k) { return [k, cCounts[k]]; })
        .sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); })
        .forEach(function (pair) {
          var o = document.createElement("option"); o.value = pair[0]; o.textContent = pair[0] + "（" + pair[1] + "）"; csel.appendChild(o);
        });
      if (curC && cCounts[curC]) csel.value = curC;
      if (typeof window.syncArchiveSelects === "function") window.syncArchiveSelects();
    }

    function openArchiveWithCircle(circle) {
      showView("archive");
      var trySetC = function () {
        if (WORKS) {
          var optExists = Array.prototype.some.call($("f-circle").options, function (o) { return o.value === circle; });
          if (optExists) { $("f-circle").value = circle; $("f-q").value = ""; }
          else { $("f-q").value = circle; }
          applyFilters(true);
        } else {
          setTimeout(trySetC, 100);
        }
      };
      trySetC();
    }

    function openArchiveWithYear(year, histMode) {
      showView("archive", null, year, histMode);
      var trySet = function () {
        if (WORKS) {
          var optExists = Array.prototype.some.call($("f-year").options, function (o) { return o.value === String(year); });
          if (optExists) $("f-year").value = String(year);
          else $("f-year").setAttribute("data-pending-year", String(year));
          applyFilters(true);
        } else {
          setTimeout(trySet, 100);
        }
      };
      trySet();
    }

    function cleanTags(raw) {
      if (!raw) return [];
      return String(raw).split("/").map(function (t) {
        t = t.trim();
        var m = t.match(/[（(]([^）)]+)[）)]/);
        return m ? m[1].trim() : t;
      }).filter(Boolean).slice(0, 6);
    }

    var AGE_LABEL = ["全年齢", "R-15", "R18"], AGE_CLS = ["gen", "r15", "r18"];
    function rowHTML(r) {
      var ageIdx = r[11] === 2 ? 2 : (r[11] === 1 ? 1 : 0);
      var tagArr = cleanTags(r[8]);
      var tagsHtml = tagArr.length ? '<div class="w-tags">' + tagArr.map(function (t) { return '<span class="w-tag">#' + esc(t) + '</span>'; }).join("") + '</div>' : '';
      var rate = r[5] ? '<div class="w-rate">★ ' + Number(r[5]).toFixed(2) + ' (' + Number(r[6] || 0).toLocaleString("ja-JP") + ') · ' + Number(r[7] || 0).toLocaleString("ja-JP") + ' DL</div>' : (r[7] ? '<div class="w-rate">' + Number(r[7]).toLocaleString("ja-JP") + ' DL</div>' : '');
      var price = r[4] != null ? '<div class="w-price">¥' + Number(r[4]).toLocaleString("ja-JP") + '</div>' : '';
      return '<article class="work-card"><img class="w-cover" src="/assets/covers/' + esc(r[0]) + '.svg" alt="" loading="lazy" onerror="this.style.display=\'none\'">'
        + '<div><div class="w-rj">' + esc(r[0]) + '</div><div class="w-date">' + esc(r[2]) + '</div><span class="age-pill ' + AGE_CLS[ageIdx] + '">' + AGE_LABEL[ageIdx] + '</span></div>'
        + '<div><h3>' + esc(r[1]) + '</h3><div class="w-meta"><span class="circ">' + esc(r[3]) + '</span><span>' + esc(r[9]) + '</span></div>' + tagsHtml + '</div>'
        + '<div class="w-right"><div>' + price + rate + '</div><a class="dl-pill" href="' + esc(r[10]) + '" target="_blank" rel="noopener">DLsite ↗</a></div>'
        + '</article>';
    }

    function render() {
      var total = filtered.length, pages = Math.max(1, Math.ceil(total / PAGE));
      if (page > pages) page = pages;
      $("works-list").innerHTML = filtered.slice((page - 1) * PAGE, page * PAGE).map(rowHTML).join("");
      $("res-count").textContent = total.toLocaleString("ja-JP");
      $("works-empty").hidden = total !== 0;

      var selY = $("f-year").value || $("f-year").getAttribute("data-pending-year") || "";
      var banner = $("year-unlock-banner");
      var lang = currentLang || "ja";
      if (!includeR18 && selY && YEAR_MAP[selY]) {
        $("year-unlock-text").textContent = lang === "cn"
          ? selY + " 年当前显示全年龄・R-15 作品 " + total + " 部（全年共 " + YEAR_MAP[selY] + " 部）。"
          : (lang === "en"
            ? "Showing " + total + " all-ages/R-15 works from " + selY + " (out of " + YEAR_MAP[selY] + " total)."
            : selY + "年は全年齢・R-15の " + total + " 作を表示中（全 " + YEAR_MAP[selY] + " 作中）。");
        banner.hidden = false;
      } else {
        banner.hidden = true;
      }
      var parts = [];
      if (!includeR18) parts.push(lang === "cn" ? "仅全年龄・R-15" : (lang === "en" ? "All-Ages & R-15 only" : "全年齢・R-15のみ"));
      if ($("f-year").value) parts.push(lang === "en" ? $("f-year").value : $("f-year").value + "年");
      if ($("f-circle").value) parts.push($("f-circle").value);
      if ($("f-q").value.trim()) parts.push("「" + $("f-q").value.trim() + "」");
      var pgLabel = lang === "cn" ? ("第 " + page + " / " + pages + " 页") : (lang === "en" ? ("Page " + page + " / " + pages) : ("ページ " + page + " / " + pages));
      $("res-hint").textContent = (parts.length ? parts.join(" · ") + " · " : "") + pgLabel;
      renderPager(pages);
    }

    function renderPager(pages) {
      var p = $("pager");
      if (pages <= 1) { p.innerHTML = ""; return; }
      var nums = [];
      function add(n) { if (nums.indexOf(n) === -1) nums.push(n); }
      add(1); add(pages);
      for (var i = page - 2; i <= page + 2; i++) if (i >= 1 && i <= pages) add(i);
      nums.sort(function (a, b) { return a - b; });
      var html = '<button type="button" id="pg-prev" ' + (page <= 1 ? "disabled" : "") + '>←</button>';
      var last = 0;
      nums.forEach(function (n) {
        if (last && n - last > 1) html += '<span style="color:var(--muted);padding:0 4px;">…</span>';
        html += '<button type="button" data-page="' + n + '" ' + (n === page ? 'aria-current="page"' : "") + '>' + n + '</button>';
        last = n;
      });
      html += '<button type="button" id="pg-next" ' + (page >= pages ? "disabled" : "") + '>→</button>';
      p.innerHTML = html;
      p.querySelectorAll("[data-page]").forEach(function (b) { b.addEventListener("click", function () { page = parseInt(b.getAttribute("data-page"), 10); render(); scrollToList(); }); });
      var prev = $("pg-prev"), next = $("pg-next");
      if (prev) prev.addEventListener("click", function () { page--; render(); scrollToList(); });
      if (next) next.addEventListener("click", function () { page++; render(); scrollToList(); });
    }
    function scrollToList() {
      var y = $("works-list").getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: Math.max(0, y), behavior: reduced ? "auto" : "smooth" });
    }
    function applyFilters(reset) {
      if (!WORKS) return;
      var q = $("f-q").value.trim().toLowerCase(), y = $("f-year").value, c = $("f-circle").value, s = $("f-sort").value;
      if (!$("view-archive").hidden) updateHash("archive", y);
      filtered = WORKS.filter(function (r) {
        if (!includeR18 && r[11] === 2) return false;
        if (y && r[2].indexOf(y) !== 0) return false;
        if (c && r[3] !== c) return false;
        if (q && (r[1] + " " + r[3] + " " + r[0] + " " + r[8]).toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
      filtered.sort(function (a, b) {
        if (s === "new") return a[2] < b[2] ? 1 : -1;
        if (s === "old") return a[2] > b[2] ? 1 : -1;
        if (s === "rate") return (b[5] || 0) - (a[5] || 0) || (b[6] || 0) - (a[6] || 0);
        if (s === "sales") return (b[7] || 0) - (a[7] || 0);
        if (s === "cheap") return (a[4] == null ? 1e9 : a[4]) - (b[4] == null ? 1e9 : b[4]);
        if (s === "exp") return (b[4] || 0) - (a[4] || 0);
        return 0;
      });
      if (reset) page = 1;
      if (typeof window.syncArchiveSelects === "function") window.syncArchiveSelects();
      render();
    }

    /* ---------- Archive Editorial Custom Dropdowns (aligned with /admin .p-select) ---------- */
    (function () {
      var controlsBar = document.querySelector(".arch-controls");
      var SELECT_IDS = ["f-year", "f-circle", "f-sort"];
      var instances = [];

      function getFieldTitle(sel) {
        var lbl = document.querySelector('label[for="' + sel.id + '"]');
        if (!lbl) return "";
        var lang = document.body.getAttribute("data-lang") || "ja";
        var span = lbl.querySelector(".t-" + lang);
        return (span ? span.textContent : lbl.textContent).trim();
      }

      function closeAllArchiveMenus() {
        instances.forEach(function (inst) {
          inst.wrap.classList.remove("is-open");
          inst.trigger.setAttribute("aria-expanded", "false");
          inst.menu.hidden = true;
        });
        if (controlsBar) controlsBar.classList.remove("has-open-menu");
      }

      function syncInstance(inst) {
        var sel = inst.sel;
        var opts = Array.prototype.slice.call(sel.options || []);
        var activeOpt = opts[sel.selectedIndex] || opts[0];
        inst.valEl.textContent = activeOpt ? activeOpt.textContent : "";
        inst.headTitleEl.textContent = getFieldTitle(sel);
        inst.countEl.textContent = String(opts.length);
        inst.listEl.innerHTML = opts.map(function (o, idx) {
          var isSel = o.value === sel.value;
          return '<button type="button" class="w-opt' + (isSel ? " is-selected" : "") + '" role="option" aria-selected="' + (isSel ? "true" : "false") + '" data-opt-idx="' + idx + '">' +
            '<span class="w-opt-text">' + esc(o.textContent) + '</span>' +
            '<span class="w-opt-check" aria-hidden="true">✓</span></button>';
        }).join("");
        inst.listEl.querySelectorAll(".w-opt").forEach(function (btn) {
          btn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            var idx = parseInt(btn.getAttribute("data-opt-idx"), 10);
            var targetOpt = sel.options[idx];
            if (!targetOpt) return;
            sel.value = targetOpt.value;
            closeAllArchiveMenus();
            syncInstance(inst);
            sel.dispatchEvent(new Event("change", { bubbles: true }));
          });
        });
      }

      SELECT_IDS.forEach(function (id) {
        var sel = $(id);
        if (!sel || sel.dataset.enhanced === "1") return;
        sel.dataset.enhanced = "1";
        var wrap = document.createElement("div");
        wrap.className = "w-select";
        sel.parentNode.insertBefore(wrap, sel);
        sel.classList.add("w-native-select");
        sel.setAttribute("tabindex", "-1");
        sel.setAttribute("aria-hidden", "true");
        wrap.appendChild(sel);

        var trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "w-trigger";
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");
        trigger.innerHTML = '<span class="w-trig-val"></span><span class="w-chev" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>';

        var menu = document.createElement("div");
        menu.className = "w-menu";
        menu.hidden = true;
        menu.innerHTML = '<div class="w-menu-head"><span class="w-menu-title"></span><span class="w-menu-count">0</span></div><div class="w-menu-list" role="listbox"></div>';

        wrap.appendChild(trigger);
        wrap.appendChild(menu);

        var inst = {
          sel: sel,
          wrap: wrap,
          trigger: trigger,
          menu: menu,
          valEl: trigger.querySelector(".w-trig-val"),
          headTitleEl: menu.querySelector(".w-menu-title"),
          countEl: menu.querySelector(".w-menu-count"),
          listEl: menu.querySelector(".w-menu-list")
        };
        instances.push(inst);

        trigger.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var willOpen = menu.hidden;
          closeAllArchiveMenus();
          if (willOpen) {
            syncInstance(inst);
            wrap.classList.add("is-open");
            trigger.setAttribute("aria-expanded", "true");
            menu.hidden = false;
            if (controlsBar) controlsBar.classList.add("has-open-menu");
            var selItem = inst.listEl.querySelector(".w-opt.is-selected");
            if (selItem && typeof selItem.scrollIntoView === "function") {
              selItem.scrollIntoView({ block: "nearest" });
            }
          }
        });

        var lbl = document.querySelector('label[for="' + id + '"]');
        if (lbl) {
          lbl.addEventListener("click", function (ev) {
            ev.preventDefault();
            trigger.focus();
            trigger.click();
          });
        }

        syncInstance(inst);
      });

      document.addEventListener("click", function (ev) {
        if (!ev.target.closest || !ev.target.closest(".w-select")) closeAllArchiveMenus();
      });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeAllArchiveMenus();
      });

      window.syncArchiveSelects = function () {
        instances.forEach(syncInstance);
      };
    })();

    var debounce;
    $("f-q").addEventListener("input", function () { clearTimeout(debounce); debounce = setTimeout(function () { applyFilters(true); }, 200); });
    $("f-year").addEventListener("change", function () { $("f-year").removeAttribute("data-pending-year"); applyFilters(true); });
    $("f-circle").addEventListener("change", function () { applyFilters(true); });
    $("f-sort").addEventListener("change", function () { applyFilters(true); });

    function setScope(all) {
      includeR18 = all;
      window.__arcScopeNoR18 = !all;
      if (typeof window.refreshArcDayLang === "function") window.refreshArcDayLang();
      var pendingY = $("f-year").getAttribute("data-pending-year");
      syncScopeUI();
      buildFilterOptions();
      if (all && pendingY) { $("f-year").value = pendingY; $("f-year").removeAttribute("data-pending-year"); }
      applyFilters(true);
      if (typeof window.refreshAnnex === "function") window.refreshAnnex();
    }
    window.__forceScopeNoR18 = function () {
      try { window.localStorage.removeItem("site-archive-18"); } catch (e) {}
      if (includeR18) setScope(false);
      var g = $("gate"); if (g) g.hidden = true;
    };
    function requestR18() {
      if (includeR18 || window.__ownerHideR18) return;
      var remembered = false;
      try { remembered = window.localStorage.getItem("site-archive-18") === "1"; } catch (e) {}
      if (remembered) { setScope(true); return; }
      $("gate").hidden = false; $("gate-yes").focus();
    }
    $("seg-gen").addEventListener("click", function () { setScope(false); });
    $("seg-all").addEventListener("click", requestR18);
    $("year-unlock-btn").addEventListener("click", requestR18);
    $("gate-yes").addEventListener("click", function () { try { window.localStorage.setItem("site-archive-18", "1"); } catch (e) {} $("gate").hidden = true; setScope(true); });
    $("gate-no").addEventListener("click", function () { $("gate").hidden = true; });
    $("gate").addEventListener("click", function (e) { if (e.target === $("gate")) $("gate").hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") $("gate").hidden = true; });


    /* ---------- v3.0.4.1 Split-Track Carousel (Uniform 2x2 Main Track + Dedicated 4-Col Shorts Shelf) ---------- */
    (function initNewsFlowModule() {
      var trackEl = $("flow-track");
      var viewportEl = $("flow-viewport");
      var pillsEl = $("flow-pills");
      var dotsEl = $("flow-dots");
      var stageEl = $("news-flow-stage");

      var shortsStage = $("shorts-shelf-stage");
      var shortsViewport = $("shorts-viewport");
      var shortsTrack = $("shorts-track");
      var shortsDots = $("shorts-dots");
      if (!trackEl || !stageEl) return;

      // Evergreen curated official 16:9 videos used to supplement /data/videos.json so standard pages never run short
      var CURATED_VIDEOS = [
        {
          id: "SAMPLE_VIDEO_ID",
          title: "【サンプル】Sample Video Title",
          url: "https://www.youtube.com/watch?v=SAMPLE_VIDEO_ID",
          published_at: "2026-01-01",
          thumbnail: "https://i.ytimg.com/vi/SAMPLE_VIDEO_ID/maxresdefault.jpg",
          tag_ja: "公式オリジナル MV", tag_cn: "官方原创 MV", tag_en: "Official Music Video"
        }
      ];

      var FALLBACK_MILESTONES = [
        { id: "account-anniv", mmdd: "01-30", since: 2017, ja: "アカウント記念日（1月30日）", cn: "账号周年纪念日（1月30日）", en: "Account Anniversary (Jan 30)" },
        { id: "circle-anniv", mmdd: "04-01", since: 2021, ja: "自社サークル「つばめいと」記念日（4月1日）", cn: "自社团「つばめいと」纪念日（4月1日）", en: "Circle “Tsubameito” Anniversary (Apr 1)" },
        { id: "birthday", mmdd: "10-21", since: null, ja: "お誕生日（10月21日）", cn: "生日纪念（10月21日）", en: "Birthday (Oct 21)" },
        { id: "first-flight", mmdd: "10-24", since: 2026, ja: "初ソロイベント「FIRST FLIGHT」記念日（10月24日）", cn: "首次个人活动「FIRST FLIGHT」纪念日（10月24日）", en: "Solo Event “FIRST FLIGHT” Anniversary (Oct 24)" }
      ];

      var flowRaw = { videos: CURATED_VIDEOS.slice(), upcoming: [], releases: [], milestones: FALLBACK_MILESTONES };
      var flowFilter = "videos";
      var flowPage = 0;
      var shortsPage = 0;
      var autoTimer = null;
      var shortsTimer = null;
      var hovered = false;
      var shortsHovered = false;
      var touchStartX = null;
      var shortsTouchX = null;

      function isR18Open() {
        if (window.__ownerHideR18) return false;
        try { return window.localStorage.getItem("site-archive-18") === "1"; } catch (e) { return false; }
      }
      function safeWorkTitle(title, circle, isR18) {
        if (isR18Open() || !isR18) return title;
        if (currentLang === "cn") return circle + " 合作新作";
        if (currentLang === "en") return "Release with " + circle;
        return circle + " の作品";
      }
      function jstTodayParts() {
        var jst = new Date(Date.now() + 9 * 3600000);
        return { y: jst.getUTCFullYear(), m: jst.getUTCMonth() + 1, d: jst.getUTCDate() };
      }
      function daysUntilDateStr(isoDate) {
        if (!isoDate || isoDate.length < 10) return null;
        var p = isoDate.split("-");
        var t = jstTodayParts();
        var todayUtc = Date.UTC(t.y, t.m - 1, t.d);
        var tgtUtc = Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
        return Math.round((tgtUtc - todayUtc) / 86400000);
      }
      function daysUntilMmdd(mmdd) {
        var t = jstTodayParts();
        var todayUtc = Date.UTC(t.y, t.m - 1, t.d);
        var mm = Number(mmdd.slice(0, 2)), dd = Number(mmdd.slice(3, 5));
        var tgt = Date.UTC(t.y, mm - 1, dd);
        if (tgt < todayUtc) tgt = Date.UTC(t.y + 1, mm - 1, dd);
        return Math.round((tgt - todayUtc) / 86400000);
      }
      function extractYtId(v) {
        if (v.id) return String(v.id);
        var m = String(v.url || "").match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/);
        return m ? m[1] : "";
      }
      function isShortVideo(v) {
        if (v.is_short === true || String(v.type || "").toLowerCase() === "short" || String(v.tag || "").toLowerCase() === "shorts") return true;
        if (v.is_short === false) return false;
        if (/\/shorts\//i.test(String(v.url || ""))) return true;
        if (/#shorts\b/i.test(String(v.title || ""))) return true;
        return false;
      }

      function applyFlagshipOverride(cfg) {
        if (!cfg || !cfg.flagship) return;
        var f = cfg.flagship;
        var card = $("flagship-countdown");
        if (!card) return;
        if (f.active_until) {
          var remain = daysUntilDateStr(f.active_until);
          if (remain !== null && remain < 0) { card.hidden = true; return; }
        }
        if (f.target_date) {
          var ts = new Date(f.target_date.indexOf("T") > 0 ? f.target_date : (f.target_date + "T20:00:00+09:00")).getTime();
          if (!isNaN(ts)) {
            target = ts;
            tick();
          }
        }
      }

      function chunkPages(items, pp) {
        if (!items.length) return [];
        var out = [];
        for (var i = 0; i < items.length; i += pp) {
          var slice = items.slice(i, i + pp);
          if (items.length > pp && slice.length < pp) {
            var need = pp - slice.length;
            for (var k = 0; k < need; k++) slice.push(items[k % items.length]);
          }
          out.push(slice);
        }
        return out;
      }

      function splitVideos() {
        var stdVids = [];
        var shortVids = [];
        var seenStd = {};

        function toItem(v, shortFlag) {
          var ytId = extractYtId(v);
          var thumb = shortFlag
            ? (v.hd_thumbnail || (ytId ? ("https://i.ytimg.com/vi/" + ytId + "/oar2.jpg") : (v.thumbnail || "")))
            : (v.hd_thumbnail || (ytId ? ("https://i.ytimg.com/vi/" + ytId + "/maxresdefault.jpg") : (v.thumbnail || "")));
          return {
            kind: shortFlag ? "short" : "video",
            ytId: ytId,
            url: v.url || (ytId ? (shortFlag ? ("https://www.youtube.com/shorts/" + ytId) : ("https://www.youtube.com/watch?v=" + ytId)) : "#"),
            thumb: thumb,
            fallbackThumb: v.thumbnail || (ytId ? ("https://i.ytimg.com/vi/" + ytId + "/hqdefault.jpg") : ""),
            duration: v.duration || "",
            date: v.published_at || "",
            title: v.title || "",
            sub: currentLang === "cn" ? (v.tag_cn || "官方 YouTube 视频") : (currentLang === "en" ? (v.tag_en || "Official YouTube Video") : (v.tag_ja || "公式 YouTube 動画")),
            badge: { ja: "公式動画", cn: "官方视频", en: "OFFICIAL VIDEO" }
          };
        }

        (flowRaw.videos || []).forEach(function (v) {
          var sf = isShortVideo(v);
          var item = toItem(v, sf);
          if (sf) {
            shortVids.push(item);
          } else {
            if (item.ytId) seenStd[item.ytId] = true;
            stdVids.push(item);
          }
        });

        // Supplement standard 16:9 videos from evergreen curated pool so Page 1 is always full 4/4 (and never repeats prematurely)
        if (stdVids.length < 8) {
          CURATED_VIDEOS.forEach(function (cv) {
            if (stdVids.length >= 8) return;
            var id = extractYtId(cv);
            if (id && seenStd[id]) return;
            if (id) seenStd[id] = true;
            stdVids.push(toItem(cv, false));
          });
        }

        return { stdVids: stdVids, shortVids: shortVids };
      }

      function buildMainPages(targetFilter) {
        var split = splitVideos();
        var stdVids = split.stdVids;

        var upc = (flowRaw.upcoming || []).slice().sort(function (a, b) {
          var da = a[2] || "9999-99-99", db = b[2] || "9999-99-99";
          return da < db ? -1 : (da > db ? 1 : 0);
        }).slice(0, 6).map(function (u) {
          var dLeft = daysUntilDateStr(u[2]);
          var dTag = "";
          if (dLeft !== null && dLeft >= 0 && dLeft <= 45) {
            dTag = dLeft === 0
              ? (currentLang === "cn" ? "今日发售" : (currentLang === "en" ? "OUT TODAY" : "本日発売"))
              : ("D-" + dLeft);
          }
          var isR18 = u[11] === 2;
          return {
            kind: "upcoming",
            url: u[10] || "#",
            date: u[2] || (currentLang === "cn" ? "发售日待定" : (currentLang === "en" ? "Date TBA" : "発売日未定")),
            pill: dTag,
            title: safeWorkTitle(u[1], u[3], isR18),
            sub: (u[3] || "") + (u[0] ? (" · " + u[0]) : ""),
            badge: { ja: "発売予定", cn: "即将发售", en: "UPCOMING" }
          };
        });

        var rels = (flowRaw.releases || []).slice(0, 6).map(function (r) {
          var isR18 = r[11] === 2;
          var yr = r[2] ? r[2].slice(0, 4) : "";
          return {
            kind: "release",
            year: yr,
            date: r[2] || "",
            title: safeWorkTitle(r[1], r[3], isR18),
            sub: (r[3] || "") + (r[0] ? (" · " + r[0]) : ""),
            badge: { ja: "最新収録", cn: "最新收录", en: "NEW RELEASE" }
          };
        });

        var mergedRel = [];
        var maxR = Math.max(upc.length, rels.length);
        for (var rIdx = 0; rIdx < maxR; rIdx++) {
          if (upc[rIdx]) mergedRel.push(upc[rIdx]);
          if (rels[rIdx]) mergedRel.push(rels[rIdx]);
        }

        var miles = (flowRaw.milestones || []).map(function (m) {
          var dLeft = m.mmdd ? daysUntilMmdd(m.mmdd) : daysUntilDateStr(m.date);
          var label = m[currentLang] || m.ja || m.cn || m.en || "";
          var dTxt = dLeft === 0
            ? (currentLang === "cn" ? "就是今天" : (currentLang === "en" ? "TODAY" : "本日"))
            : (currentLang === "cn" ? ("还有 " + dLeft + " 天") : (currentLang === "en" ? ("In " + dLeft + " days") : ("あと " + dLeft + " 日")));
          return {
            kind: "milestone",
            days: dLeft === null ? 999 : dLeft,
            date: m.mmdd || m.date || "",
            pill: dLeft === 0 ? "TODAY" : ("D-" + dLeft),
            title: label,
            sub: dTxt,
            badge: { ja: "記念日", cn: "纪念日", en: "MILESTONE" }
          };
        }).sort(function (a, b) { return a.days - b.days; });

        var isMobile = (window.innerWidth || 1200) <= 680;
        var stdPP = isMobile ? 2 : 4;

        var stdPages = chunkPages(stdVids, stdPP);
        var relPages = chunkPages(mergedRel, stdPP);
        var milePages = chunkPages(miles, stdPP);

        var f = targetFilter || flowFilter;
        if (f === "releases") return relPages;
        if (f === "milestones") return milePages;
        return stdPages;
      }

      function cardHTML(item) {
        if (item.kind === "short") {
          return '<a class="short-yt-card" data-yt-play="1" data-yt-id="' + esc(item.ytId) + '" data-yt-short="1" data-yt-title="' + esc(item.title) + '" href="' + esc(item.url) + '" target="_blank" rel="noopener">'
            + '<div class="short-yt-poster">'
            + (item.thumb ? '<img src="' + esc(item.thumb) + '" data-yt-id="' + esc(item.ytId) + '" data-yt-short="1" data-yt-fb="' + esc(item.fallbackThumb) + '" alt="' + esc(item.title) + '" loading="lazy" />' : '')
            + '<span class="short-yt-badge" aria-hidden="true">Shorts</span>'
            + '<span class="play-bubble play-bubble-sm" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg></span>'
            + '</div>'
            + '<div class="short-yt-cap">'
            +   '<div class="short-yt-title">' + esc(item.title) + '</div>'
            +   '<div class="short-yt-meta"><span>' + esc(item.date) + '</span><span>Shorts ↗</span></div>'
            + '</div></a>';
        }

        var badgeTxt = item.badge[currentLang] || item.badge.ja;
        var kindCls = "flow-card flow-kind-" + item.kind;
        var headMeta = '<div class="flow-card-top">'
          + '<span class="flow-badge flow-badge-' + item.kind + '">' + esc(badgeTxt) + '</span>'
          + (item.pill ? '<span class="flow-dtag">' + esc(item.pill) + '</span>' : (item.date ? '<span class="flow-date">' + esc(item.date) + '</span>' : ''))
          + '</div>';

        if (item.kind === "video") {
          return '<a class="' + kindCls + '" data-yt-play="1" data-yt-id="' + esc(item.ytId) + '" data-yt-short="0" data-yt-title="' + esc(item.title) + '" href="' + esc(item.url) + '" target="_blank" rel="noopener">'
            + '<div class="flow-thumb">'
            + (item.thumb ? '<img src="' + esc(item.thumb) + '" data-yt-id="' + esc(item.ytId) + '" data-yt-short="0" data-yt-fb="' + esc(item.fallbackThumb) + '" alt="' + esc(item.title) + '" loading="lazy" />' : '')
            + '<span class="play-bubble" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z"/></svg></span>'
            + (item.duration ? '<span class="flow-dur">' + esc(item.duration) + '</span>' : '')
            + '</div>'
            + '<div class="flow-body">' + headMeta
            + '<div class="flow-title">' + esc(item.title) + '</div>'
            + '<div class="flow-foot"><span>' + esc(item.sub) + '</span><span>YouTube ↗</span></div>'
            + '</div></a>';
        }
        if (item.kind === "upcoming") {
          return '<a class="' + kindCls + '" href="' + esc(item.url) + '" target="_blank" rel="noopener">'
            + '<div class="flow-body flow-body-editorial">' + headMeta
            + '<div class="flow-title">' + esc(item.title) + '</div>'
            + '<div class="flow-sub">' + esc(item.sub) + '</div>'
            + '<div class="flow-foot"><span>' + esc(item.date) + '</span><span>DLsite ↗</span></div>'
            + '</div></a>';
        }
        if (item.kind === "release") {
          return '<button type="button" class="' + kindCls + '" data-flow-year="' + esc(item.year) + '">'
            + '<div class="flow-body flow-body-editorial">' + headMeta
            + '<div class="flow-title">' + esc(item.title) + '</div>'
            + '<div class="flow-sub">' + esc(item.sub) + '</div>'
            + '<div class="flow-foot"><span>' + esc(item.date) + '</span><span>'
            + (currentLang === "cn" ? "档案中查看 →" : (currentLang === "en" ? "View in Archive →" : "アーカイブで見る →"))
            + '</span></div>'
            + '</div></button>';
        }
        return '<a class="' + kindCls + '" href="#history">'
          + '<div class="flow-body flow-body-editorial">' + headMeta
          + '<div class="flow-title">' + esc(item.title) + '</div>'
          + '<div class="flow-sub">' + esc(item.sub) + '</div>'
          + '<div class="flow-foot"><span>' + esc(item.date) + '</span><span>'
          + (currentLang === "cn" ? "十年轨迹 ↓" : (currentLang === "en" ? "10-Year History ↓" : "10年の軌跡 ↓"))
          + '</span></div>'
          + '</div></a>';
      }

      // Upgraded HD thumbnail fallback chain: maxresdefault (1280x720) -> sddefault (640x480) -> hqdefault (480x360)
      function attachThumbFallbacks(container) {
        container.querySelectorAll("img[data-yt-id]").forEach(function (img) {
          var ytId = img.getAttribute("data-yt-id");
          var isShort = img.getAttribute("data-yt-short") === "1";
          var fb = img.getAttribute("data-yt-fb") || (ytId ? ("https://i.ytimg.com/vi/" + ytId + "/hqdefault.jpg") : "");
          var step = 0;

          function tryNext() {
            step++;
            if (isShort) {
              if (step === 1 && ytId) {
                img.src = "https://i.ytimg.com/vi/" + ytId + "/maxresdefault.jpg";
              } else if (step === 2 && ytId) {
                img.src = "https://i.ytimg.com/vi/" + ytId + "/sddefault.jpg";
                img.classList.add("short-crop-43");
              } else if (step === 3 && fb) {
                img.src = fb;
                img.classList.add("short-crop-43");
              }
            } else {
              if (step === 1 && ytId) {
                img.src = "https://i.ytimg.com/vi/" + ytId + "/sddefault.jpg";
                img.classList.add("vid-crop-43");
              } else if (step === 2 && fb && img.src !== fb) {
                img.src = fb;
                img.classList.add("vid-crop-43");
              }
            }
          }

          img.addEventListener("error", tryNext);
          img.addEventListener("load", function () {
            if (img.naturalWidth && img.naturalWidth <= 120 && step < 3) {
              tryNext();
            } else if (!isShort && img.naturalWidth && img.naturalHeight && (img.naturalWidth / img.naturalHeight) < 1.5) {
              img.classList.add("vid-crop-43");
            }
          });
        });
      }

      function renderMainFlow(dir) {
        var pages = buildMainPages();
        if (!pages.length) { trackEl.innerHTML = ""; if (dotsEl) dotsEl.innerHTML = ""; return; }
        if (flowPage >= pages.length) flowPage = 0;
        var items = pages[flowPage];

        trackEl.classList.remove("flow-anim-next", "flow-anim-prev");
        trackEl.innerHTML = items.map(cardHTML).join("");
        attachThumbFallbacks(trackEl);

        if (!reduced && (dir === "next" || dir === "prev")) {
          void trackEl.offsetWidth;
          trackEl.classList.add(dir === "next" ? "flow-anim-next" : "flow-anim-prev");
        }

        trackEl.querySelectorAll("[data-flow-year]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var y = btn.getAttribute("data-flow-year");
            if (y && typeof openArchiveWithYear === "function") openArchiveWithYear(y);
            else if (typeof showView === "function") showView("archive");
          });
        });

        if (dotsEl) {
          if (pages.length <= 1) {
            dotsEl.innerHTML = "";
          } else {
            var dotsHtml = "";
            for (var d = 0; d < pages.length; d++) {
              dotsHtml += '<button type="button" class="flow-dot' + (d === flowPage ? " is-active" : "") + '" data-flow-dot="' + d + '" aria-label="Page ' + (d + 1) + ' / ' + pages.length + '"></button>';
            }
            dotsEl.innerHTML = dotsHtml;
            dotsEl.querySelectorAll("[data-flow-dot]").forEach(function (dot) {
              dot.addEventListener("click", function () {
                var nextIdx = parseInt(dot.getAttribute("data-flow-dot"), 10) || 0;
                if (nextIdx === flowPage) return;
                var dDir = nextIdx > flowPage ? "next" : "prev";
                flowPage = nextIdx;
                renderMainFlow(dDir);
                resetMainAuto();
              });
            });
          }
        }
      }

      function renderShortsShelf(dir) {
        if (!shortsStage || !shortsTrack) return;
        var shortVids = splitVideos().shortVids;
        if (!shortVids.length) {
          shortsStage.hidden = true;
          return;
        }
        shortsStage.hidden = false;
        var pages = chunkPages(shortVids, 4);
        if (shortsPage >= pages.length) shortsPage = 0;

        shortsTrack.classList.remove("flow-anim-next", "flow-anim-prev");
        shortsTrack.innerHTML = pages[shortsPage].map(cardHTML).join("");
        attachThumbFallbacks(shortsTrack);

        if (!reduced && (dir === "next" || dir === "prev")) {
          void shortsTrack.offsetWidth;
          shortsTrack.classList.add(dir === "next" ? "flow-anim-next" : "flow-anim-prev");
        }

        if (shortsDots) {
          if (pages.length <= 1) {
            shortsDots.innerHTML = "";
          } else {
            var html = "";
            for (var d = 0; d < pages.length; d++) {
              html += '<button type="button" class="flow-dot' + (d === shortsPage ? " is-active" : "") + '" data-short-dot="' + d + '" aria-label="Shorts Page ' + (d + 1) + ' / ' + pages.length + '"></button>';
            }
            shortsDots.innerHTML = html;
            shortsDots.querySelectorAll("[data-short-dot]").forEach(function (dot) {
              dot.addEventListener("click", function () {
                var nextIdx = parseInt(dot.getAttribute("data-short-dot"), 10) || 0;
                if (nextIdx === shortsPage) return;
                var dDir = nextIdx > shortsPage ? "next" : "prev";
                shortsPage = nextIdx;
                renderShortsShelf(dDir);
                resetShortsAuto();
              });
            });
          }
        }
      }

      function syncFlowPills() {
        if (!pillsEl) return;
        pillsEl.querySelectorAll("[data-flow-filter]").forEach(function (b) {
          b.setAttribute("aria-selected", b.getAttribute("data-flow-filter") === flowFilter ? "true" : "false");
        });
      }

      function stepMain(delta) {
        flowFilter = "videos";
        var pages = buildMainPages("videos");
        if (pages.length <= 1) return;
        flowPage = (flowPage + delta + pages.length) % pages.length;
        renderMainFlow(delta >= 0 ? "next" : "prev");
      }

      function stepShorts(delta) {
        var shortVids = splitVideos().shortVids;
        var pages = chunkPages(shortVids, 4);
        if (pages.length <= 1) return;
        shortsPage = (shortsPage + delta + pages.length) % pages.length;
        renderShortsShelf(delta >= 0 ? "next" : "prev");
      }

      function resetMainAuto() {
        if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
        if (!reduced) {
          autoTimer = setInterval(function () {
            if (!hovered && !document.hidden) stepMain(1);
          }, 7000);
        }
      }

      function resetShortsAuto() {
        if (shortsTimer) { clearInterval(shortsTimer); shortsTimer = null; }
        if (!reduced) {
          shortsTimer = setInterval(function () {
            if (!shortsHovered && !document.hidden) stepShorts(1);
          }, 8500);
        }
      }

      if (pillsEl) {
        pillsEl.querySelectorAll("[data-flow-filter]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            flowFilter = btn.getAttribute("data-flow-filter") || "videos";
            flowPage = 0;
            syncFlowPills();
            renderMainFlow("next");
            resetMainAuto();
          });
        });
      }

      stageEl.addEventListener("mouseenter", function () { hovered = true; });
      stageEl.addEventListener("mouseleave", function () { hovered = false; });
      stageEl.addEventListener("focusin", function () { hovered = true; });
      stageEl.addEventListener("focusout", function () { hovered = false; });

      if (shortsStage) {
        shortsStage.addEventListener("mouseenter", function () { shortsHovered = true; });
        shortsStage.addEventListener("mouseleave", function () { shortsHovered = false; });
        shortsStage.addEventListener("focusin", function () { shortsHovered = true; });
        shortsStage.addEventListener("focusout", function () { shortsHovered = false; });
      }

      if (viewportEl) {
        viewportEl.addEventListener("touchstart", function (e) {
          if (e.touches && e.touches.length === 1) touchStartX = e.touches[0].clientX;
        }, { passive: true });
        viewportEl.addEventListener("touchend", function (e) {
          if (touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
          var dx = e.changedTouches[0].clientX - touchStartX;
          touchStartX = null;
          if (Math.abs(dx) > 42) { stepMain(dx < 0 ? 1 : -1); resetMainAuto(); }
        }, { passive: true });
      }

      if (shortsViewport) {
        shortsViewport.addEventListener("touchstart", function (e) {
          if (e.touches && e.touches.length === 1) shortsTouchX = e.touches[0].clientX;
        }, { passive: true });
        shortsViewport.addEventListener("touchend", function (e) {
          if (shortsTouchX === null || !e.changedTouches || !e.changedTouches.length) return;
          var dx = e.changedTouches[0].clientX - shortsTouchX;
          shortsTouchX = null;
          if (Math.abs(dx) > 42) { stepShorts(dx < 0 ? 1 : -1); resetShortsAuto(); }
        }, { passive: true });
      }

      var lastMob = (window.innerWidth || 1200) <= 680;
      window.addEventListener("resize", function () {
        var curMob = (window.innerWidth || 1200) <= 680;
        if (curMob !== lastMob) { lastMob = curMob; flowPage = 0; renderMainFlow(); }
      });
      window.refreshNewsFlow = function () { renderMainFlow(); renderShortsShelf(); };


      /* v1.10.0 YouTube player — native YouTube controls (no custom chrome). The IFrame API is used only for playlist auto-advance + the ident slate between videos. Honors /admin flag external_youtube_only */
      var ytLb = $("yt-lightbox");
      if (ytLb && ytLb.parentElement !== document.body) document.body.appendChild(ytLb); /* v1.10.4: escape transformed ancestors so position:fixed centers on the viewport */
      /* v1.12.0 Scheme A (2026-11-27 geometry audit): anchor the lightbox to the
         visualViewport — the visible-area center is the only center the web can
         define without guessing browser chrome. CSS inset:0 stays as fallback. */
      function ytSyncToViewport() {
        var vv = window.visualViewport;
        if (!vv || !ytLb) return;
        ytLb.style.top = vv.offsetTop + "px";
        ytLb.style.left = vv.offsetLeft + "px";
        ytLb.style.width = vv.width + "px";
        ytLb.style.height = vv.height + "px";
        ytLb.style.right = "auto";
        ytLb.style.bottom = "auto";
      }
      function ytVvOn() {
        var vv = window.visualViewport;
        if (!vv) return;
        ytSyncToViewport();
        vv.addEventListener("resize", ytSyncToViewport);
        vv.addEventListener("scroll", ytSyncToViewport);
      }
      function ytVvOff() {
        var vv = window.visualViewport;
        if (vv) {
          vv.removeEventListener("resize", ytSyncToViewport);
          vv.removeEventListener("scroll", ytSyncToViewport);
        }
        if (ytLb) {
          ytLb.style.top = ""; ytLb.style.left = "";
          ytLb.style.width = ""; ytLb.style.height = "";
          ytLb.style.right = ""; ytLb.style.bottom = "";
        }
      }
      document.addEventListener("fullscreenchange", function () {
        try {
          var el = ytIframeEl();
          if (document.fullscreenElement && el && document.fullscreenElement === el) {
            if (screen.orientation && screen.orientation.lock) {
              var cur = ytList[ytIdx];
              var lp = screen.orientation.lock(cur && cur.short ? "portrait" : "landscape");
              if (lp && lp.catch) lp.catch(function () {});
            }
          } else if (!document.fullscreenElement && screen.orientation && screen.orientation.unlock) {
            try { screen.orientation.unlock(); } catch (e) {}
          }
        } catch (e) {}
      });
      var ytCard = $("yt-lb-card");
      var ytClose = $("yt-lb-close");
      var ytGlow = $("yt-lb-glow");
      var ytIdent = $("yt-lb-ident");
      var ytIdentTitle = $("yt-lb-ident-title");
      var ytCap = $("yt-lb-cap");
      var ytCapTimer = null;
      var ytCapShown = false;
      var ytList = [];
      var ytIdx = -1;
      var ytPlayer = null;
      var ytApiLoading = false;
      var ytIdentTimers = [];
      var ytIdentActive = false;
      var ytColorCache = {};

      function ytIframeEl() { return document.getElementById("yt-lb-iframe"); }

      function ytEmbedSrc(id) {
        return "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&enablejsapi=1&playsinline=1";
      }

      function ytClearIdent() {
        for (var i = 0; i < ytIdentTimers.length; i++) clearTimeout(ytIdentTimers[i]);
        ytIdentTimers = [];
        ytIdentActive = false;
        if (ytIdent) ytIdent.classList.remove("show");
      }

      function ytAmbient(id) {
        if (!ytGlow) return;
        function apply(rgb) {
          ytGlow.style.background = "radial-gradient(ellipse 90% 80% at 50% 42%, rgba(" + rgb + ", 0.55) 0%, rgba(" + rgb + ", 0.18) 45%, rgba(" + rgb + ", 0) 72%)";
        }
        if (ytColorCache[id]) { apply(ytColorCache[id]); return; }
        var img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = function () {
          try {
            var cv = document.createElement("canvas");
            cv.width = 12; cv.height = 12;
            var cx = cv.getContext("2d");
            cx.drawImage(img, 0, 0, 12, 12);
            var px = cx.getImageData(0, 0, 12, 12).data;
            var r = 0, g = 0, b = 0, n = 0;
            for (var i = 0; i < px.length; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; n++; }
            r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
            var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            if (mx - mn < 24) { r = 216; g = 120; b = 74; }
            var rgb = r + ", " + g + ", " + b;
            ytColorCache[id] = rgb;
            apply(rgb);
          } catch (err) {}
        };
        img.src = "https://i.ytimg.com/vi/" + encodeURIComponent(id) + "/hqdefault.jpg";
      }

      function initYtPlayer() {
        if (ytPlayer || !window.YT || !window.YT.Player) return;
        if (!ytIframeEl()) return;
        ytPlayer = new window.YT.Player("yt-lb-iframe", {
          events: {
            onStateChange: function (e) {
              if (e.data === window.YT.PlayerState.PLAYING) {
                if (ytIdentActive) { ytIdentActive = false; if (ytIdent) ytIdent.classList.remove("show"); }
              }
              else if (e.data === window.YT.PlayerState.ENDED) { ytAutoAdvance(); }
            }
          }
        });
      }

      function ensureYtApi() {
        if (window.YT && window.YT.Player) { initYtPlayer(); return; }
        if (ytApiLoading) return;
        ytApiLoading = true;
        var prevReady = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = function () {
          if (typeof prevReady === "function") prevReady();
          initYtPlayer();
        };
        var tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }

      function ytRender() {
        var cur = ytList[ytIdx];
        if (!cur) return;
        if (ytCard) ytCard.classList.toggle("is-short-mode", !!cur.short);
        ytAmbient(cur.id);
      }

      function ytLoad() {
        var cur = ytList[ytIdx];
        if (!cur) return;
        ytRender();
        if (ytPlayer && typeof ytPlayer.loadVideoById === "function") {
          ytPlayer.loadVideoById(cur.id);
        } else {
          var el = ytIframeEl();
          if (el) el.src = ytEmbedSrc(cur.id);
          ensureYtApi();
        }
      }

      function ytStep(d) {
        var n = ytIdx + d;
        if (n < 0 || n >= ytList.length) return false;
        ytClearIdent();
        ytIdx = n;
        ytLoad();
        return true;
      }

      function ytAutoAdvance() {
        if (ytIdx >= ytList.length - 1) return;
        var next = ytList[ytIdx + 1];
        ytClearIdent();
        if (ytIdent && ytIdentTitle && next) {
          ytIdentTitle.textContent = next.title || "";
          ytIdentActive = true;
          ytIdent.classList.add("show");
        }
        ytIdentTimers.push(setTimeout(function () {
          ytIdx = ytIdx + 1;
          ytLoad();
        }, 900));
        ytIdentTimers.push(setTimeout(function () {
          ytIdentActive = false;
          if (ytIdent) ytIdent.classList.remove("show");
        }, 4000));
      }

      function openYtLightbox(ytId, title, url, isShort) {
        if (!ytLb || !ytId) return false;
        var raw = (typeof flowRaw !== "undefined" && flowRaw && Array.isArray(flowRaw.videos)) ? flowRaw.videos : [];
        ytList = [];
        for (var i = 0; i < raw.length; i++) {
          var v = raw[i];
          if (v && v.id) ytList.push({ id: v.id, title: v.title || "", url: v.url || "", short: !!v.is_short });
        }
        ytIdx = -1;
        for (var j = 0; j < ytList.length; j++) { if (ytList[j].id === ytId) { ytIdx = j; break; } }
        if (ytIdx < 0) { ytList = [{ id: ytId, title: title || "", url: url || "", short: !!isShort }]; ytIdx = 0; }
        ytLb.hidden = false;
        ytVvOn();
        hovered = true;
        shortsHovered = true;
        ytLoad();
        if (ytCap && !ytCapShown) {
          ytCapShown = true;
          ytCap.classList.add("show");
          if (ytCapTimer) clearTimeout(ytCapTimer);
          ytCapTimer = setTimeout(function () { ytCap.classList.remove("show"); }, 2400);
        }
        if (ytClose) ytClose.focus();
        return true;
      }

      function closeYtLightbox() {
        if (!ytLb) return;
        ytLb.hidden = true;
        ytVvOff();
        ytClearIdent();
        if (ytPlayer && typeof ytPlayer.stopVideo === "function") {
          try { ytPlayer.stopVideo(); } catch (err) {}
        } else {
          var el = ytIframeEl();
          if (el) el.src = "";
        }
        hovered = false;
        shortsHovered = false;
      }

      if (ytClose) ytClose.addEventListener("click", closeYtLightbox);
      if (ytLb) {
        ytLb.addEventListener("click", function (e) { if (e.target === ytLb) closeYtLightbox(); });
      }
      document.addEventListener("keydown", function (e) {
        if (!ytLb || ytLb.hidden) return;
        if (e.key === "Escape") closeYtLightbox();
      });

      function bindYtPlayClicks(container) {
        if (!container) return;
        container.addEventListener("click", function (e) {
          var a = e.target.closest('a[data-yt-play="1"]');
          if (!a) return;
          if (window.__externalYoutubeOnly !== false) return;
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
          var ytId = a.getAttribute("data-yt-id");
          if (!ytId) return;
          if (openYtLightbox(ytId, a.getAttribute("data-yt-title") || "", a.getAttribute("href"), a.getAttribute("data-yt-short") === "1")) {
            e.preventDefault();
          }
        });
      }
      bindYtPlayClicks(trackEl);
      bindYtPlayClicks(shortsTrack);

      renderMainFlow();
      renderShortsShelf();
      resetMainAuto();
      resetShortsAuto();

      fetch("./data/videos.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        var list = Array.isArray(d) ? d : (d && Array.isArray(d.videos) ? d.videos : null);
        if (list && list.length) { flowRaw.videos = list; renderMainFlow(); renderShortsShelf(); }
      }).catch(function () {});

      /* upcoming.json is no longer fetched here: its only consumer was the
         flow-pages releases branch, unreachable since the v3.0.4.1 split-track
         redesign. Dated upcoming releases live in release-days.json (Archive). */

      fetch("./data/latest.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (Array.isArray(d) && d.length) {
          flowRaw.releases = d.slice(0, 6);
          renderMainFlow();
          return;
        }
        /* Fallback for deploys without latest.json: the full catalogue. */
        return fetch("./data/works.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (w) {
          if (Array.isArray(w) && w.length) {
            var sorted = w.slice().sort(function (a, b) {
              var da = a[2] || "", db = b[2] || "";
              return da > db ? -1 : (da < db ? 1 : 0);
            });
            flowRaw.releases = sorted.slice(0, 6);
            renderMainFlow();
          }
        });
      }).catch(function () {});

      fetch("./data/milestones.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d) return;
        applyFlagshipOverride(d);
        var list = Array.isArray(d) ? d : (Array.isArray(d.milestones) ? d.milestones : null);
        if (list && list.length) { flowRaw.milestones = list; renderMainFlow(); }
      }).catch(function () {});
    })();

    /* ---------- v3.0.3.0 Subordinate Other-Platform Exclusives Annex (/data/annex-works.json) ---------- */
    (function initAnnexModule() {
      var secEl = $("annex-sec");
      var listEl = $("annex-list");
      var gateBar = $("annex-gate-bar");
      var gateMsg = $("annex-gate-msg");
      var unlockBtn = $("annex-unlock-btn");
      if (!secEl || !listEl) return;

      var ANNEX = [];

      function normalizeEntry(e) {
        return {
          title: e.title || "",
          circle: e.circle || "",
          platform: e.platform || "OTHER",
          url: e.url || e.platform_url || "",
          id: e.id || e.platform_id || "",
          date: e.date || e.release_date || "",
          r18: typeof e.r18 === "boolean" ? e.r18 : (String(e.platform || "").toUpperCase() === "FANZA")
        };
      }

      function renderAnnex() {
        if (!ANNEX.length) { secEl.hidden = true; return; }
        secEl.hidden = false;
        var total = ANNEX.length;
        if ($("annex-cnt-ja")) $("annex-cnt-ja").textContent = total;
        if ($("annex-cnt-cn")) $("annex-cnt-cn").textContent = total;
        if ($("annex-cnt-en")) $("annex-cnt-en").textContent = total;

        var visible = ANNEX.filter(function (e) { return includeR18 || !e.r18; });
        var hiddenCount = total - visible.length;

        if (gateBar && gateMsg) {
          if (hiddenCount > 0 && !window.__ownerHideR18) {
            gateBar.hidden = false;
            gateMsg.textContent = currentLang === "cn"
              ? ("另有 " + hiddenCount + " 部 R18 附表作品当前隐藏（需确认年龄后查看）。")
              : (currentLang === "en"
                ? (hiddenCount + " R18 annex entries are hidden until age confirmation.")
                : ("ほか " + hiddenCount + " 作のR18収録分は年齢確認後に表示されます。"));
          } else {
            gateBar.hidden = true;
          }
        }

        listEl.innerHTML = visible.map(function (e) {
          var titleHtml = e.url
            ? '<a class="annex-link" href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.title) + ' <span aria-hidden="true">↗</span></a>'
            : '<span class="annex-link">' + esc(e.title) + '</span>';
          return '<div class="annex-row">'
            + '<div class="annex-meta">'
            +   '<span class="annex-plat">' + esc(e.platform) + '</span>'
            +   (e.date ? '<span class="annex-date">' + esc(e.date) + '</span>' : '')
            +   (e.id ? '<span class="annex-id">' + esc(e.id) + '</span>' : '')
            + '</div>'
            + '<div class="annex-main">'
            +   '<div class="annex-name">' + titleHtml + '</div>'
            +   (e.circle ? '<div class="annex-circle">' + esc(e.circle) + '</div>' : '')
            + '</div>'
            + '</div>';
        }).join("");
      }

      if (unlockBtn) unlockBtn.addEventListener("click", requestR18);
      /* The annex lives on the Archive view; fetch its data on first
         refresh (Archive entry / works load), not at boot. */
      var annexStarted = false;
      function ensureAnnexData() {
        if (annexStarted) return;
        annexStarted = true;
        fetch("./data/annex-works.json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
          var list = Array.isArray(d) ? d : (d && Array.isArray(d.entries) ? d.entries : (d && Array.isArray(d.works) ? d.works : null));
          if (list && list.length) {
            ANNEX = list.map(normalizeEntry).sort(function (a, b) {
              return (a.date || "") > (b.date || "") ? -1 : ((a.date || "") < (b.date || "") ? 1 : 0);
            });
            renderAnnex();
          }
        }).catch(function () {});
      }
      window.refreshAnnex = function () { ensureAnnexData(); renderAnnex(); };
    })();

    var bootRoute = routeFromLocation();
    if (bootRoute.view === "archive") {
      if (bootRoute.year) openArchiveWithYear(bootRoute.year, "replace");
      else showView("archive", null, null, "replace");
    } else if (bootRoute.view === "history") {
      showView("history", null, null, "replace");
    } else if (bootRoute.view === "about") {
      showView("about", null, null, "replace");
    }
  })();
    // === v1.5.0 Living Kinetic Typography (Character-Split Ripple + Acoustic Chime Wave) ===
    (function initKineticTitle() {
      const stage = document.getElementById("hero-kinetic-title");
      if (!stage) return;
      const chars = Array.from(stage.querySelectorAll(".kt-char"));
      const bars = Array.from(document.querySelectorAll(".kt-bar"));
      const playedSet = new Set();
      const glyphs = ["♪", "✦", "˚", "✧"];
      let chimeCtx = null;
      let chimeLastAt = 0;

      function playChime(freq, vol) {
        try {
          const AC = window.AudioContext || window["webkitAudioContext"];
          if (!AC) return;
          if (!chimeCtx) chimeCtx = new AC();
          if (chimeCtx.state === "suspended") chimeCtx.resume();
          const now = chimeCtx.currentTime;
          const o1 = chimeCtx.createOscillator();
          const o2 = chimeCtx.createOscillator();
          const g = chimeCtx.createGain();
          const g2 = chimeCtx.createGain();
          o1.type = "sine";
          o2.type = "triangle";
          o1.frequency.setValueAtTime(freq, now);
          o2.frequency.setValueAtTime(freq * 2, now);
          g2.gain.value = 0.16;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(vol || 0.068, now + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
          o1.connect(g);
          o2.connect(g2);
          g2.connect(g);
          g.connect(chimeCtx.destination);
          o1.start(now);
          o2.start(now);
          o1.stop(now + 0.75);
          o2.stop(now + 0.75);
          chimeLastAt = Date.now();
          setTimeout(function () {
            if (chimeCtx && Date.now() - chimeLastAt >= 800 && chimeCtx.state === "running") { try { chimeCtx.suspend(); } catch (e) {} }
          }, 880);
        } catch (e) {}
      }

      function spawnNotes(btn, color) {
        const r = btn.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height * 0.35;
        for (let i = 0; i < 4; i++) {
          const p = document.createElement("span");
          p.className = "kt-particle";
          p.textContent = glyphs[i % glyphs.length];
          p.style.color = color;
          p.style.left = (cx + (Math.random() - 0.5) * 26) + "px";
          p.style.top = (cy + (Math.random() - 0.5) * 14) + "px";
          p.style.setProperty("--dx", ((Math.random() - 0.5) * 52).toFixed(1) + "px");
          p.style.setProperty("--dy", (-28 - Math.random() * 34).toFixed(1) + "px");
          p.style.setProperty("--dr", ((Math.random() - 0.5) * 50).toFixed(0) + "deg");
          document.body.appendChild(p);
          setTimeout(() => p.remove(), 920);
        }
      }

      function applyNeighborRipple(centerIdx) {
        chars.forEach((el, idx) => {
          const d = idx - centerIdx;
          if (d === 0) {
            el.style.setProperty("--nx", "0px");
            el.style.setProperty("--ny", "-10px");
            el.style.setProperty("--nr", "0deg");
            el.style.setProperty("--nsx", "1.07");
            el.style.setProperty("--nsy", "1.07");
            el.classList.add("is-active");
          } else if (Math.abs(d) === 1) {
            el.style.setProperty("--nx", (d * 4.5) + "px");
            el.style.setProperty("--ny", "-3.5px");
            el.style.setProperty("--nr", (d * 3.2) + "deg");
            el.style.setProperty("--nsx", "1.02");
            el.style.setProperty("--nsy", "1.02");
            el.classList.remove("is-active");
          } else {
            el.style.removeProperty("--nx");
            el.style.removeProperty("--ny");
            el.style.removeProperty("--nr");
            el.style.removeProperty("--nsx");
            el.style.removeProperty("--nsy");
            el.classList.remove("is-active");
          }
        });
      }

      function clearRipple() {
        chars.forEach((el) => {
          el.style.removeProperty("--nx");
          el.style.removeProperty("--ny");
          el.style.removeProperty("--nr");
          el.style.removeProperty("--nsx");
          el.style.removeProperty("--nsy");
          el.classList.remove("is-active");
        });
      }

      function triggerWaveFinale() {
        chars.forEach((el, idx) => {
          setTimeout(() => {
            el.classList.remove("is-bouncing", "is-wave");
            void el.offsetWidth;
            el.classList.add("is-wave");
            const f = parseFloat(el.dataset.freq || "523.25");
            playChime(f * 1.5, 0.045);
            spawnNotes(el, el.dataset.color || (THEME_NOTE_COLORS[getSiteTheme()] || "#e08d03"));
          }, idx * 85);
        });
        setTimeout(() => {
          playedSet.clear();
          bars.forEach((b) => b.classList.remove("lit"));
        }, 1450);
      }

      chars.forEach((btn, idx) => {
        btn.addEventListener("mouseenter", () => applyNeighborRipple(idx));
        btn.addEventListener("click", () => {
          btn.classList.remove("is-bouncing", "is-wave");
          void btn.offsetWidth;
          btn.classList.add("is-bouncing");
          const freq = parseFloat(btn.dataset.freq || "523.25");
          const color = btn.dataset.color || (THEME_NOTE_COLORS[getSiteTheme()] || "#e08d03");
          playChime(freq, 0.072);
          spawnNotes(btn, color);
          playedSet.add(idx);
          if (bars[idx]) bars[idx].classList.add("lit");
          if (playedSet.size === chars.length) {
            setTimeout(triggerWaveFinale, 220);
          }
        });
        btn.addEventListener("animationend", (e) => {
          if (e.animationName === "ktElasticBounce" || e.animationName === "ktWaveDance") {
            btn.classList.remove("is-bouncing", "is-wave");
          }
        });
      });

      stage.addEventListener("mouseleave", clearRipple);
    })();
    // === v1.6.0 Tactile Logo Bounce + Soft Crystal Chime (Decoupled from Bird Trigger) ===
    (function initHeroLogoTap() {
      const stage = document.getElementById("hero-logo-switcher");
      if (!stage) return;
      const notes = [523.25, 587.33, 659.25, 783.99, 880.00];
      let idx = 0, ctx = null, logoLastAt = 0;

      function chime() {
        try {
          const AC = window.AudioContext || window["webkitAudioContext"];
          if (!AC) return;
          if (!ctx) ctx = new AC();
          if (ctx.state === "suspended") ctx.resume();
          const f = notes[idx++ % notes.length];
          const now = ctx.currentTime;
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "sine";
          o.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
          o.connect(g); g.connect(ctx.destination);
          o.start(now); o.stop(now + 0.68);
          logoLastAt = Date.now();
          setTimeout(function () {
            if (ctx && Date.now() - logoLastAt >= 700 && ctx.state === "running") { try { ctx.suspend(); } catch (e) {} }
          }, 780);
        } catch (e) {}
      }

      stage.addEventListener("click", () => {
        stage.classList.remove("is-pop");
        void stage.offsetWidth;
        stage.classList.add("is-pop");
        chime();
      });
    })();


  
    // === v2.9.4 Live State (/api/state) + Guest Contact Window / Straight-to-Admin Redirect ===
    (function initOwnerConsoleAndState() {
      const trigger = document.getElementById("owner-console-trigger");
      const modal = document.getElementById("owner-modal");
      const closeGuest = document.getElementById("owner-modal-close");
      const goLink = document.getElementById("owner-oauth-go");
      const localHint = document.getElementById("owner-local-hint");
      const viewGuest = document.getElementById("owner-view-guest");
      const noticeBanner = document.getElementById("owner-notice-banner");
      const noticeText = document.getElementById("owner-notice-text");

      const isLiveOrigin = window.location.protocol === "https:" || window.location.hostname === "localhost";
      let liveState = { hide_r18: false, custom_notice: "", kill_switch: false };

      function applyPublicState(st) {
        if (!st || typeof st !== "object") return;
        liveState = Object.assign(liveState, st);
        if (noticeBanner && noticeText) {
          const msg = (liveState.custom_notice || "").trim();
          if (msg) {
            noticeText.textContent = msg;
            noticeBanner.hidden = false;
          } else {
            noticeBanner.hidden = true;
          }
        }
        window.__ownerHideR18 = !!liveState.hide_r18;
        window.__externalYoutubeOnly = (liveState.flags && typeof liveState.flags.external_youtube_only === "boolean") ? liveState.flags.external_youtube_only : true;
        var otdEl = document.getElementById("otd-strip");
        if (otdEl) otdEl.hidden = liveState.flags ? liveState.flags.hide_almanac === true : false;
        ["seg-all", "year-unlock-btn"].forEach(function (bid) {
          var bb = document.getElementById(bid);
          if (bb) bb.style.display = liveState.hide_r18 ? "none" : "";
        });
        if (liveState.hide_r18 && window.__forceScopeNoR18) window.__forceScopeNoR18();
        if (typeof window.refreshOtd === "function") window.refreshOtd();
      }

      async function fetchPublicState() {
        if (!isLiveOrigin) return;
        try {
          const r = await fetch("/api/state", { cache: "no-store" });
          if (r.ok) applyPublicState(await r.json());
        } catch (_) {}
      }

      // If already signed in as a verified owner, go straight to /admin; otherwise show the guest contact window
      async function openModalOrAdmin() {
        if (isLiveOrigin) {
          try {
            const r = await fetch("/api/owner/me", { cache: "no-store", credentials: "same-origin" });
            if (r.ok) {
              const data = await r.json();
              if (data && data.ok) {
                window.location.href = "/admin";
                return;
              }
            }
          } catch (_) {}
        }
        if (!modal) return;
        if (viewGuest) viewGuest.hidden = false;
        if (localHint) localHint.style.display = "none";
        modal.hidden = false;
      }

      function closeModal() {
        if (!modal || modal.hidden || modal.classList.contains("is-closing")) return;
        if (typeof window.playTsubameSe === "function") window.playTsubameSe("close");
        if (window.location.hash === "#owner") {
          history.replaceState(null, "", window.location.pathname + window.location.search);
        }
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          modal.hidden = true;
          return;
        }
        modal.classList.add("is-closing");
        setTimeout(function () {
          modal.classList.remove("is-closing");
          modal.hidden = true;
        }, 185);
      }

      if (trigger) trigger.addEventListener("click", openModalOrAdmin);
      document.querySelectorAll("[data-open-owner-modal]").forEach(function (btn) {
        btn.addEventListener("click", openModalOrAdmin);
      });
      if (closeGuest) closeGuest.addEventListener("click", closeModal);
      if (modal) modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal && !modal.hidden) closeModal(); });

      if (goLink) {
        goLink.addEventListener("click", (e) => {
          if (!isLiveOrigin) {
            e.preventDefault();
            if (localHint) localHint.style.display = "block";
          }
        });
      }

      // Initial public state fetch + straight-to-admin check on /#owner OAuth return
      fetchPublicState();
      if (window.location.hash === "#owner") openModalOrAdmin();
    })();

    // === v2.1.0 Floating Back-to-Top Pill ===
    (function initBackTop() {
      const btn = document.getElementById("back-top-btn");
      if (!btn) return;
      const onScroll = () => {
        btn.classList.toggle("is-show", window.scrollY > 420);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    })();


  
    /* ---------- v2.9.4 Audiophile Micro-SE Engine (Unified WebAudio, Non-Repeating Chimes & Throttled) ---------- */
    (function initTsubameSeEngine() {
      var seCtx = null;
      var seGen = 0;
      var lastPlayed = {};
      var SE_COOLDOWN_MS = 68;
      var SWALLOW_MOTIFS = [
        [1046.50, 1568.00, 0.048], // C6 -> G6 (signature first chime)
        [1174.66, 1760.00, 0.045], // D6 -> A6
        [1318.51, 1975.53, 0.040], // E6 -> B6
        [880.00, 1318.51, 0.050],  // A5 -> E6
        [1046.50, 1318.51, 0.048], // C6 -> E6
        [1567.98, 2093.00, 0.036]  // G6 -> C7 (softer high shimmer)
      ];
      var swallowClicks = 0;
      var lastSwallowIdx = -1;

      function getSeCtx() {
        if (!seCtx) {
          var Ctx = window.AudioContext || window["webkitAudioContext"];
          if (!Ctx) return null;
          seCtx = new Ctx();
        }
        if (seCtx.state === "suspended") { try { seCtx.resume(); } catch (_) {} }
        return seCtx;
      }

      // Release the audio session as soon as the SE burst is over, so the OS
      // does not keep ducking the user's background music (v1.3.12.6).
      function scheduleSeSuspend(delayMs) {
        var gen = seGen;
        setTimeout(function () {
          if (gen !== seGen) return;
          if (seCtx && seCtx.state === "running") { try { seCtx.suspend(); } catch (_) {} }
        }, delayMs);
      }

      function nextSwallowMotif() {
        if (swallowClicks === 0) {
          swallowClicks = 1;
          lastSwallowIdx = 0;
          return SWALLOW_MOTIFS[0];
        }
        swallowClicks++;
        var nextIdx = Math.floor(Math.random() * (SWALLOW_MOTIFS.length - 1));
        if (nextIdx >= lastSwallowIdx) nextIdx++;
        lastSwallowIdx = nextIdx;
        return SWALLOW_MOTIFS[nextIdx];
      }

      function playSynthSe(kind) {
        var ctx = getSeCtx();
        if (!ctx) return;
        var now = ctx.currentTime;
        var jitter = 0.97 + Math.random() * 0.06;
        if (kind === "dial") {
          // Soft 32ms Japanese hi-fi turntable detent / cardstock page-turn tick
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          var f = ctx.createBiquadFilter();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(440 * jitter, now);
          osc.frequency.exponentialRampToValueAtTime(185 * jitter, now + 0.03);
          f.type = "lowpass";
          f.frequency.setValueAtTime(1150, now);
          g.gain.setValueAtTime(0.0008, now);
          g.gain.linearRampToValueAtTime(0.062, now + 0.0035);
          g.gain.exponentialRampToValueAtTime(0.0006, now + 0.034);
          osc.connect(f); f.connect(g); g.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.038);
        } else if (kind === "pop") {
          // Warm 58ms felt-mallet marimba bloom with subtle octave shimmer
          var o2 = ctx.createOscillator(), o2h = ctx.createOscillator();
          var g2 = ctx.createGain(), g2h = ctx.createGain();
          o2.type = "sine";
          o2.frequency.setValueAtTime(520 * jitter, now);
          o2.frequency.exponentialRampToValueAtTime(780 * jitter, now + 0.052);
          g2.gain.setValueAtTime(0.0008, now);
          g2.gain.linearRampToValueAtTime(0.054, now + 0.007);
          g2.gain.exponentialRampToValueAtTime(0.0006, now + 0.064);
          o2h.type = "sine";
          o2h.frequency.setValueAtTime(1040 * jitter, now);
          o2h.frequency.exponentialRampToValueAtTime(1560 * jitter, now + 0.048);
          g2h.gain.setValueAtTime(0.0004, now);
          g2h.gain.linearRampToValueAtTime(0.012, now + 0.006);
          g2h.gain.exponentialRampToValueAtTime(0.0004, now + 0.05);
          o2.connect(g2); g2.connect(ctx.destination);
          o2h.connect(g2h); g2h.connect(ctx.destination);
          o2.start(now); o2.stop(now + 0.068);
          o2h.start(now); o2h.stop(now + 0.054);
        } else if (kind === "close") {
          // Gentle 48ms descending felt-settle tone
          var oc = ctx.createOscillator(), gc = ctx.createGain();
          oc.type = "sine";
          oc.frequency.setValueAtTime(600, now);
          oc.frequency.exponentialRampToValueAtTime(400, now + 0.045);
          gc.gain.setValueAtTime(0.0008, now);
          gc.gain.linearRampToValueAtTime(0.038, now + 0.006);
          gc.gain.exponentialRampToValueAtTime(0.0006, now + 0.052);
          oc.connect(gc); gc.connect(ctx.destination);
          oc.start(now); oc.stop(now + 0.056);
        } else if (kind === "swallow") {
          // Unified delicate pentatonic two-note crystal windchime (consistent click 1..N, zero consecutive repeats)
          var motif = nextSwallowMotif();
          var peak = motif[2];
          [motif[0], motif[1]].forEach(function (freq, idx) {
            var t = now + idx * 0.072;
            var o = ctx.createOscillator();
            var g = ctx.createGain();
            o.type = "sine";
            o.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0.0006, t);
            g.gain.linearRampToValueAtTime(peak, t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0005, t + 0.34);
            o.connect(g); g.connect(ctx.destination);
            o.start(t); o.stop(t + 0.36);
          });
        }
      }

      window.playTsubameSe = function (kind) {
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        var nowMs = Date.now();
        if (lastPlayed[kind] && (nowMs - lastPlayed[kind]) < SE_COOLDOWN_MS) return;
        lastPlayed[kind] = nowMs;
        seGen++;
        // v1.3.12.6 / v1.4.17: SE run exclusively via unified WebAudio synthesis (no mid-session swap to MP3),
        // suspending right after each burst so external BGM apps are never ducked.
        playSynthSe(kind);
        scheduleSeSuspend(500);
      };

      // Wire cleanly to key tactile interactions
      var swBtn = document.getElementById("swallow-btn");
      if (swBtn) swBtn.addEventListener("click", function () { window.playTsubameSe("swallow"); });

      var dialEl = document.getElementById("year-dial");
      if (dialEl) dialEl.addEventListener("click", function (e) {
        if (e.target.closest(".dial-btn")) window.playTsubameSe("dial");
      });
      ["seg-gen", "seg-all", "mem-prev", "mem-next"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener("click", function () { window.playTsubameSe("dial"); });
      });
      document.querySelectorAll("[data-view], [data-goto]").forEach(function (el) {
        el.addEventListener("click", function () { window.playTsubameSe("dial"); });
      });
      ["lang-btn", "owner-console-trigger"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.addEventListener("click", function () { window.playTsubameSe("pop"); });
      });
      document.querySelectorAll("[data-lang-opt]").forEach(function (el) {
        el.addEventListener("click", function () { window.playTsubameSe("pop"); });
      });
    })();

    /* ---------- v2.9.4 Editorial Scroll Choreography, Stagger & Glass Navbar Progress ---------- */
    (function initEditorialMotionCraft() {
      var navEl = document.querySelector("nav");
      var progEl = null;
      if (navEl && !document.getElementById("scroll-progress")) {
        progEl = document.createElement("div");
        progEl.id = "scroll-progress";
        progEl.setAttribute("aria-hidden", "true");
        navEl.appendChild(progEl);
      }

      var rafPending = false;
      function updateScrollChrome() {
        rafPending = false;
        var y = window.scrollY || document.documentElement.scrollTop || 0;
        if (navEl) navEl.classList.toggle("is-scrolled", y > 24);
        if (progEl) {
          var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          var ratio = Math.min(1, Math.max(0, y / maxScroll));
          progEl.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
        }
      }
      function onScroll() {
        if (!rafPending) {
          rafPending = true;
          window.requestAnimationFrame(updateScrollChrome);
        }
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      updateScrollChrome();

      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (!("IntersectionObserver" in window)) return;

      document.documentElement.classList.add("js-motion-ready");
      var secs = Array.prototype.slice.call(document.querySelectorAll(".folder-sec"));
      secs.forEach(function (sec) {
        sec.classList.add("reveal-ready");
        var items = sec.querySelectorAll(".starter-card, .link-card, .yt-card");
        items.forEach(function (it, idx) {
          it.classList.add("reveal-item");
          it.style.setProperty("--stagger-i", String(Math.min(idx, 6)));
        });
      });

      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var sec = entry.target;
          sec.classList.add("is-revealed");
          io.unobserve(sec);
          // Unlock 0ms instant hover after entrance stagger settles
          setTimeout(function () {
            sec.querySelectorAll(".reveal-item").forEach(function (it) {
              it.classList.add("is-hover-ready");
            });
          }, 720);
        });
      }, { threshold: 0, rootMargin: "0px 0px -36px 0px" });

      secs.forEach(function (sec) { io.observe(sec); });
    })();
