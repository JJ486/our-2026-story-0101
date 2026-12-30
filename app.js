/* =========================================================
   杨旭 & 刘文喆 · 2026 恋爱年度总结 · Full-Page Chapter Engine
   ========================================================= */
(function () {
  "use strict";

  const DATA = window.STORY_DATA;
  if (!DATA) return;

  const photoMap = new Map(DATA.photos.map((p) => [p.id, p]));

  // ---------------- 1. 4-TRACK VINYL BGM PLAYER ----------------
  const tracks = DATA.bgm;
  let curTrack = 0;
  let isPlaying = false;
  let userPaused = false;

  const audio = document.getElementById("bgmAudio");
  const vinylDisc = document.getElementById("vinylDisc");
  const bgmCurTitle = document.getElementById("bgmCurTitle");
  const bgmCurStatus = document.getElementById("bgmCurStatus");
  const bgmDrawer = document.getElementById("bgmDrawer");
  const bgmPlayPause = document.getElementById("bgmPlayPause");
  const bgmBarFill = document.getElementById("bgmBarFill");
  const bgmTimeCur = document.getElementById("bgmTimeCur");
  const bgmTimeDur = document.getElementById("bgmTimeDur");
  const bgmList = document.getElementById("bgmList");

  function fmtTime(s) {
    if (!isFinite(s) || s < 0) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, "0")}`;
  }

  function renderTrackList() {
    bgmList.innerHTML = tracks.map((t, i) => `
      <li class="${i === curTrack ? "active" : ""}" data-idx="${i}">
        <span>${String(i + 1).padStart(2, "0")} · ${t.title}</span>
        <span class="trk-artist">${t.artist}</span>
      </li>
    `).join("");
    const t = tracks[curTrack];
    bgmCurTitle.textContent = `${t.title} · ${t.artist}`;
  }

  function updatePlayUI() {
    vinylDisc.classList.toggle("spinning", isPlaying);
    bgmPlayPause.textContent = isPlaying ? "⏸" : "▶";
    bgmCurStatus.textContent = isPlaying
      ? `正在循环 (${curTrack + 1}/${tracks.length})`
      : (userPaused ? "已暂停 · 点此展开歌单" : "点按屏幕开启音乐");
  }

  function closestEl(target, sel) {
    if (!target) return null;
    const el = target.nodeType === 1 ? target : target.parentElement;
    return el && el.closest ? el.closest(sel) : null;
  }

  function loadAndPlayTrack(idx, isAuto) {
    const nextIdx = (idx + tracks.length) % tracks.length;
    const needSrc = !audio.src || curTrack !== nextIdx || !audio.src.endsWith(tracks[nextIdx].file);
    curTrack = nextIdx;
    renderTrackList();
    try {
      if (needSrc) {
        audio.src = tracks[curTrack].file;
        audio.load();
      }
      const p = audio.play();
      if (p && p.then) {
        p.then(() => {
          isPlaying = true;
          if (!isAuto) userPaused = false;
          updatePlayUI();
        }).catch(() => {
          isPlaying = false;
          updatePlayUI();
        });
      }
    } catch (_) {
      isPlaying = false;
      updatePlayUI();
    }
  }

  function tryAutoPlay() {
    if (isPlaying || userPaused) return;
    loadAndPlayTrack(curTrack, true);
  }

  audio.addEventListener("ended", () => loadAndPlayTrack(curTrack + 1, false));
  audio.addEventListener("timeupdate", () => {
    if (!audio.duration) return;
    bgmBarFill.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
    bgmTimeCur.textContent = fmtTime(audio.currentTime);
    bgmTimeDur.textContent = fmtTime(audio.duration);
  });

  document.getElementById("bgmToggleBtn").addEventListener("click", () => {
    bgmDrawer.classList.toggle("open");
    bgmDrawer.setAttribute("aria-hidden", String(!bgmDrawer.classList.contains("open")));
  });
  document.getElementById("bgmDrawerClose").addEventListener("click", () => {
    bgmDrawer.classList.remove("open");
    bgmDrawer.setAttribute("aria-hidden", "true");
  });
  bgmPlayPause.addEventListener("click", () => {
    if (isPlaying) {
      isPlaying = false;
      userPaused = true;
      audio.pause();
      updatePlayUI();
    } else if (audio.src) {
      userPaused = false;
      audio.play().then(() => { isPlaying = true; updatePlayUI(); }).catch(() => loadAndPlayTrack(curTrack, false));
    } else {
      userPaused = false;
      loadAndPlayTrack(curTrack, false);
    }
  });
  document.getElementById("bgmPrev").addEventListener("click", () => { userPaused = false; loadAndPlayTrack(curTrack - 1, false); });
  document.getElementById("bgmNext").addEventListener("click", () => { userPaused = false; loadAndPlayTrack(curTrack + 1, false); });
  bgmList.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-idx]");
    if (li) { userPaused = false; loadAndPlayTrack(Number(li.dataset.idx), false); }
  });
  document.getElementById("bgmSeekBar").addEventListener("click", (e) => {
    if (!audio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
  });

  renderTrackList();
  updatePlayUI();

  // Autoplay immediately on page entry + WeChat WeixinJSBridgeReady + first-touch unlock fallback
  audio.preload = "auto";
  tryAutoPlay();
  document.addEventListener("WeixinJSBridgeReady", tryAutoPlay, false);
  if (window.WeixinJSBridge && typeof window.WeixinJSBridge.invoke === "function") {
    try { window.WeixinJSBridge.invoke("getNetworkType", {}, tryAutoPlay); } catch (_) {}
  }
  const unlockAutoPlay = () => {
    tryAutoPlay();
    if (isPlaying || userPaused) {
      document.removeEventListener("touchstart", unlockAutoPlay, true);
      document.removeEventListener("pointerdown", unlockAutoPlay, true);
      document.removeEventListener("click", unlockAutoPlay, true);
    }
  };
  document.addEventListener("touchstart", unlockAutoPlay, { capture: true, passive: true });
  document.addEventListener("pointerdown", unlockAutoPlay, { capture: true, passive: true });
  document.addEventListener("click", unlockAutoPlay, { capture: true, passive: true });

  // ---------------- 2. FULL-PAGE CHAPTER DECK NAVIGATION ----------------
  const deck = document.getElementById("chapterDeck");
  const chapters = Array.from(document.querySelectorAll(".chapter-page"));
  const rail = document.getElementById("chapterRail");
  const scrollBar = document.getElementById("scrollBar");
  const ambientBg = document.getElementById("ambientBg");
  const chapterHud = document.getElementById("chapterHud");
  const hudLabel = document.getElementById("hudLabel");
  const hudPrevBtn = document.getElementById("hudPrevBtn");
  const hudNextBtn = document.getElementById("hudNextBtn");
  const pullIndicator = document.getElementById("pullIndicator");

  const TOTAL_PAGES = chapters.length; // 0 (Cover) + 1..6 (Chapters 01..06)
  let currentChapter = 0;
  let isTransitioning = false;
  let lastTransitionAt = 0;

  const moodGradients = [
    "radial-gradient(ellipse 70% 55% at 20% 18%, rgba(240,190,130,0.14), transparent 70%), radial-gradient(ellipse 65% 55% at 85% 78%, rgba(230,126,110,0.12), transparent 72%)",
    "radial-gradient(ellipse 70% 55% at 75% 22%, rgba(240,190,130,0.15), transparent 70%), radial-gradient(ellipse 60% 50% at 15% 80%, rgba(141,162,214,0.11), transparent 72%)",
    "radial-gradient(ellipse 70% 55% at 30% 25%, rgba(230,126,110,0.16), transparent 70%), radial-gradient(ellipse 65% 55% at 80% 75%, rgba(217,122,139,0.13), transparent 72%)",
    "radial-gradient(ellipse 70% 55% at 50% 20%, rgba(114,182,176,0.15), transparent 70%), radial-gradient(ellipse 65% 55% at 80% 82%, rgba(240,190,130,0.12), transparent 72%)",
    "radial-gradient(ellipse 70% 55% at 75% 25%, rgba(217,122,139,0.15), transparent 70%), radial-gradient(ellipse 60% 55% at 20% 80%, rgba(141,162,214,0.13), transparent 72%)",
    "radial-gradient(ellipse 65% 55% at 20% 30%, rgba(114,182,176,0.14), transparent 70%), radial-gradient(ellipse 65% 55% at 82% 72%, rgba(230,126,110,0.13), transparent 72%)",
    "radial-gradient(ellipse 75% 60% at 50% 45%, rgba(240,190,130,0.19), transparent 70%), radial-gradient(ellipse 65% 55% at 25% 85%, rgba(230,126,110,0.15), transparent 72%)",
  ];

  rail.innerHTML = chapters.map((sec, idx) =>
    `<button class="rail-dot ${idx === 0 ? "active" : ""}" data-idx="${idx}" data-label="${sec.dataset.title}" aria-label="${sec.dataset.title}"></button>`
  ).join("");
  const railDots = Array.from(rail.querySelectorAll(".rail-dot"));

  function isOverlayOpen() {
    return (
      document.getElementById("lightbox").classList.contains("open") ||
      document.getElementById("posterModal").classList.contains("open")
    );
  }

  function animateCountUp(el) {
    if (el.classList.contains("done")) return;
    el.classList.add("done");
    const target = parseFloat(el.dataset.target);
    const dec = Number(el.dataset.dec || 0);
    const dur = 1050;
    const t0 = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const val = target * ease;
      el.textContent = dec > 0 ? val.toFixed(dec) : Math.round(val).toLocaleString("zh-CN");
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function revealElementsInChapter(pageEl) {
    const viewH = pageEl.clientHeight || window.innerHeight;
    const pageTop = pageEl.getBoundingClientRect().top;
    pageEl.querySelectorAll(".reveal:not(.visible)").forEach((el) => {
      const relTop = el.getBoundingClientRect().top - pageTop;
      if (relTop < viewH + 120) {
        el.classList.add("visible");
        el.querySelectorAll(".countup:not(.done)").forEach(animateCountUp);
      }
    });
  }

  function updateProgress() {
    const page = chapters[currentChapter];
    const maxScroll = Math.max(0, page.scrollHeight - page.clientHeight);
    const subRatio = maxScroll > 0 ? page.scrollTop / maxScroll : 0;
    const totalPct = ((currentChapter + subRatio * 0.85) / (TOTAL_PAGES - 1)) * 100;
    scrollBar.style.width = `${Math.min(100, Math.max(0, totalPct))}%`;
  }

  const viewportEl = document.getElementById("chapterViewport");
  let pageHeight = viewportEl.clientHeight || window.innerHeight;

  function syncViewportHeight() {
    pageHeight = viewportEl.clientHeight || window.innerHeight;
    chapters.forEach((p) => { p.style.height = `${pageHeight}px`; });
    deck.style.height = `${pageHeight * TOTAL_PAGES}px`;
    if (!tDraggingDeck) setDeckOffset(0);
  }

  function setDeckOffset(extraPx) {
    const h = pageHeight || viewportEl.clientHeight || window.innerHeight;
    const y = -currentChapter * h + (extraPx || 0);
    deck.style.transform = `translate3d(0, ${y}px, 0)`;
  }

  window.addEventListener("resize", syncViewportHeight);
  window.addEventListener("orientationchange", () => setTimeout(syncViewportHeight, 150));

  function goToChapter(idx) {
    const target = Math.max(0, Math.min(TOTAL_PAGES - 1, idx));
    if (target === currentChapter && !deck.classList.contains("dragging")) {
      chapters[target].scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    isTransitioning = true;
    lastTransitionAt = Date.now();
    currentChapter = target;

    // Reset target chapter strictly to the very top BEFORE sliding into view!
    const targetPage = chapters[target];
    targetPage.scrollTop = 0;

    deck.classList.remove("dragging");
    setDeckOffset(0);

    chapters.forEach((p, i) => p.classList.toggle("active", i === currentChapter));
    railDots.forEach((d, i) => d.classList.toggle("active", i === currentChapter));
    if (moodGradients[currentChapter]) ambientBg.style.background = moodGradients[currentChapter];

    // Update top-left HUD
    if (currentChapter === 0) {
      chapterHud.classList.remove("show");
    } else {
      chapterHud.classList.add("show");
      const compact = window.innerWidth <= 520;
      hudLabel.textContent = compact
        ? `CH 0${currentChapter} / 0${TOTAL_PAGES - 1}`
        : `CHAPTER 0${currentChapter} / 0${TOTAL_PAGES - 1}`;
      hudPrevBtn.disabled = false;
      hudNextBtn.disabled = currentChapter >= TOTAL_PAGES - 1;
    }

    hidePullIndicator();
    updateProgress();

    // Reveal visible blocks inside the newly active chapter immediately & after transition
    revealElementsInChapter(targetPage);
    setTimeout(() => {
      targetPage.scrollTop = 0;
      revealElementsInChapter(targetPage);
    }, 120);
    setTimeout(() => {
      revealElementsInChapter(targetPage);
      isTransitioning = false;
    }, 700);
  }

  function showPullIndicator(text, isTop) {
    pullIndicator.textContent = text;
    pullIndicator.classList.toggle("top", Boolean(isTop));
    pullIndicator.classList.add("visible");
  }
  function hidePullIndicator() {
    pullIndicator.classList.remove("visible");
  }

  // Bind internal scroll listeners on each Chapter page for reveal + progress
  chapters.forEach((page, idx) => {
    page.addEventListener("scroll", () => {
      if (idx !== currentChapter) return;
      revealElementsInChapter(page);
      updateProgress();
    }, { passive: true });
  });

  // Cover open button -> ensure music plays + enter Chapter 01
  const openBtn = document.getElementById("openArchiveBtn");
  openBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!isPlaying && !userPaused) loadAndPlayTrack(curTrack, false);
    goToChapter(1);
  });

  // Rail dots, HUD arrows & Next-Chapter Cue buttons
  rail.addEventListener("click", (e) => {
    const dot = e.target.closest(".rail-dot");
    if (dot) goToChapter(Number(dot.dataset.idx));
  });
  hudPrevBtn.addEventListener("click", () => goToChapter(currentChapter - 1));
  hudNextBtn.addEventListener("click", () => goToChapter(currentChapter + 1));
  document.querySelectorAll(".chapter-next-cue[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => goToChapter(Number(btn.dataset.next)));
  });

  // --- Wheel / Trackpad Edge-Pull to Switch Chapters ---
  let wheelEdgeAccum = 0;
  let wheelResetTimer = null;
  let edgeArmedAt = 0;
  let edgeArmedDir = 0;

  document.getElementById("chapterViewport").addEventListener("wheel", (e) => {
    if (isOverlayOpen()) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; // ignore horizontal scroll
    if (e.target.closest(".bgm-drawer.open")) return;

    const now = Date.now();
    if (isTransitioning || now - lastTransitionAt < 720) {
      e.preventDefault();
      return;
    }

    const page = chapters[currentChapter];
    const atTop = page.scrollTop <= 2;
    const atBottom = page.scrollTop + page.clientHeight >= page.scrollHeight - 4;
    const dir = e.deltaY > 0 ? 1 : (e.deltaY < 0 ? -1 : 0);
    if (!dir) return;

    // On Cover (chapter 0), scrolling down enters Chapter 01 immediately
    if (currentChapter === 0 && dir > 0) {
      e.preventDefault();
      if (e.deltaY > 18) goToChapter(1);
      return;
    }

    const canNext = dir > 0 && atBottom && currentChapter < TOTAL_PAGES - 1;
    const canPrev = dir < 0 && atTop && currentChapter > 0;

    if (!canNext && !canPrev) {
      wheelEdgeAccum = 0;
      edgeArmedDir = 0;
      return;
    }

    e.preventDefault();
    if (edgeArmedDir !== dir) {
      edgeArmedDir = dir;
      edgeArmedAt = now;
      wheelEdgeAccum = 0;
    }
    wheelEdgeAccum += Math.abs(e.deltaY);

    clearTimeout(wheelResetTimer);
    wheelResetTimer = setTimeout(() => {
      wheelEdgeAccum = 0;
      edgeArmedDir = 0;
      hidePullIndicator();
    }, 450);

    // Require either a deliberate second pull after 180ms OR strong pull >= 115px
    if (wheelEdgeAccum >= 115 || (now - edgeArmedAt >= 180 && wheelEdgeAccum >= 45)) {
      wheelEdgeAccum = 0;
      edgeArmedDir = 0;
      goToChapter(currentChapter + dir);
    } else {
      const targetIdx = currentChapter + dir;
      const hint = dir > 0
        ? `继续下滑进入 ${chapters[targetIdx].dataset.short} ↓`
        : `继续上滑返回 ${chapters[targetIdx].dataset.short} ↑`;
      showPullIndicator(hint, dir < 0);
    }
  }, { passive: false });

  // --- Touch Drag at Top/Bottom Edge (Mobile & Touch) ---
  let tStartY = 0;
  let tStartX = 0;
  let tEdgeDir = 0; // 1 = dragging up at bottom (next), -1 = dragging down at top (prev)
  let tLockedHoriz = false;
  let tDraggingDeck = false;
  let tLastDeltaY = 0;
  let tStartedOnBtn = false;

  viewportEl.addEventListener("touchstart", (e) => {
    if (isOverlayOpen() || isTransitioning || e.touches.length !== 1) return;
    if (closestEl(e.target, ".bgm-drawer.open")) return;

    const page = chapters[currentChapter];
    tStartY = e.touches[0].clientY;
    tStartX = e.touches[0].clientX;
    tLastDeltaY = 0;
    tLockedHoriz = false;
    tDraggingDeck = false;
    tStartedOnBtn = Boolean(closestEl(e.target, "button, a, .wax-seal-btn, .hm-cell, .hr-col, .polaroid-card, .emo-thumb"));

    const atTop = page.scrollTop <= 2;
    const atBottom = page.scrollTop + page.clientHeight >= page.scrollHeight - 4;
    // Allow pull only if already resting at edge when touch starts!
    tEdgeDir = 0;
    if (currentChapter === 0) tEdgeDir = 2; // special cover mode
    else if (atTop && atBottom) tEdgeDir = 3; // fits on one screen -> either direction
    else if (atBottom) tEdgeDir = 1;
    else if (atTop) tEdgeDir = -1;
  }, { passive: true });

  viewportEl.addEventListener("touchmove", (e) => {
    if (isOverlayOpen() || isTransitioning || !tEdgeDir || e.touches.length !== 1) return;

    const dy = e.touches[0].clientY - tStartY;
    const dx = e.touches[0].clientX - tStartX;

    // If horizontal swipe (e.g. Chapter 4 photo strip, sticker shelf, or heatmap), yield completely!
    const inHScroll = Boolean(closestEl(e.target, ".polaroid-hstrip, .heatmap-scroll, .sticker-grid"));
    if (!tDraggingDeck && ((inHScroll && Math.abs(dx) * 1.4 >= Math.abs(dy) && Math.abs(dx) > 6) || (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8))) {
      tLockedHoriz = true;
      return;
    }
    if (tLockedHoriz) return;

    // Never hijack taps on buttons/interactive elements unless dragged deliberately (> 28px)
    const minPull = tStartedOnBtn ? 28 : 16;
    const pullingNext = dy < -minPull && (tEdgeDir === 1 || tEdgeDir === 2 || tEdgeDir === 3) && currentChapter < TOTAL_PAGES - 1;
    const pullingPrev = dy > minPull && (tEdgeDir === -1 || tEdgeDir === 3) && currentChapter > 0;

    if (!pullingNext && !pullingPrev) return;

    if (e.cancelable) e.preventDefault();
    tDraggingDeck = true;
    tLastDeltaY = dy;
    deck.classList.add("dragging");

    const resist = Math.max(-96, Math.min(96, dy * 0.34));
    setDeckOffset(resist);

    const dir = dy < 0 ? 1 : -1;
    const targetIdx = currentChapter + dir;
    const ready = Math.abs(dy) >= 58;
    const msg = ready
      ? (dir > 0 ? `松手进入 ${chapters[targetIdx].dataset.short} ↓` : `松手返回 ${chapters[targetIdx].dataset.short} ↑`)
      : (dir > 0 ? `继续向上拖动进入 ${chapters[targetIdx].dataset.short}` : `继续向下拖动返回 ${chapters[targetIdx].dataset.short}`);
    showPullIndicator(msg, dir < 0);
  }, { passive: false });

  function finishTouchDrag() {
    if (!tDraggingDeck) {
      tEdgeDir = 0;
      tStartedOnBtn = false;
      return;
    }
    tDraggingDeck = false;
    tEdgeDir = 0;
    tStartedOnBtn = false;
    hidePullIndicator();

    if (tLastDeltaY <= -58 && currentChapter < TOTAL_PAGES - 1) {
      goToChapter(currentChapter + 1);
    } else if (tLastDeltaY >= 58 && currentChapter > 0) {
      goToChapter(currentChapter - 1);
    } else {
      deck.classList.remove("dragging");
      setDeckOffset(0);
    }
  }
  viewportEl.addEventListener("touchend", finishTouchDrag, { passive: true });
  viewportEl.addEventListener("touchcancel", finishTouchDrag, { passive: true });

  // Keyboard PageUp / PageDown chapter switching
  document.addEventListener("keydown", (e) => {
    if (isOverlayOpen() || isTransitioning) return;
    if (e.key === "PageDown") { e.preventDefault(); goToChapter(currentChapter + 1); }
    if (e.key === "PageUp") { e.preventDefault(); goToChapter(currentChapter - 1); }
  });

  // ---------------- 3. CHAPTER 01: BUSIEST DAY, 365 HEATMAP & 24H CLOCK ----------------
  function initChapter1() {
    const bd = DATA.overview.busiestDay;
    document.getElementById("busiestSummary").textContent = bd.summary;

    // 365-day Heatmap
    const hmMonths = document.getElementById("heatmapMonths");
    const hmGrid = document.getElementById("heatmapGrid");
    const hmInspector = document.getElementById("heatmapInspector");
    hmMonths.innerHTML = Array.from({ length: 12 }, (_, i) => `<span>${i + 1}月</span>`).join("");

    const frag = document.createDocumentFragment();
    for (let i = 0; i < 3; i++) {
      const sp = document.createElement("div");
      sp.style.visibility = "hidden";
      frag.appendChild(sp);
    }
    DATA.overview.heatmap365.forEach((item) => {
      const cell = document.createElement("div");
      let lv = "lv0";
      if (item.c >= 340) lv = "lv4";
      else if (item.c >= 220) lv = "lv3";
      else if (item.c >= 120) lv = "lv2";
      else if (item.c >= 45) lv = "lv1";
      cell.className = `hm-cell ${lv}${item.note ? " special" : ""}${item.future ? " future" : ""}`;
      cell.title = `${item.d} · ${item.future ? item.note : item.c + " 条"}`;
      const showInfo = () => {
        hmGrid.querySelectorAll(".hm-cell.selected").forEach((c) => c.classList.remove("selected"));
        cell.classList.add("selected");
        if (item.future) {
          hmInspector.innerHTML = `<strong>${item.d}</strong> · ✨ ${item.note}`;
        } else {
          const lowHint = item.c <= 35 && !item.note ? "（消息很少的日子，大概率是我们就在彼此身边 💛）" : "";
          hmInspector.innerHTML = `<strong>${item.d}</strong> · 当天聊了 <strong>${item.c}</strong> 条${item.note ? " · ✨ " + item.note : lowHint}`;
        }
      };
      cell.addEventListener("mouseenter", showInfo);
      cell.addEventListener("click", showInfo);
      frag.appendChild(cell);
    });
    hmGrid.appendChild(frag);

    // 24-hour bar chart
    const hrChart = document.getElementById("hourlyChart");
    const hrTip = document.getElementById("hourlyTip");
    const hours = DATA.overview.hourlyAll;
    const maxH = Math.max(...hours, 1);

    hrChart.innerHTML = hours.map((cnt, h) => {
      const pct = Math.max(3, Math.round((cnt / maxH) * 100));
      const isNight = h <= 5 || h >= 23;
      const lbl = h % 3 === 0 ? `${String(h).padStart(2, "0")}` : "";
      return `
        <div class="hr-col ${isNight ? "night" : ""}" data-h="${h}" data-c="${cnt}">
          <div class="hr-bar" style="height:${pct}%"></div>
          <span class="hr-lbl">${lbl}</span>
        </div>
      `;
    }).join("");

    const hrNotes = {
      0: "零点后的不舍，聊了 336 条深夜电波",
      5: "最早清晨 05:28 返程互道「上车接着睡」",
      12: "午休干饭高峰：每天最纠结的是中午吃什么",
      18: "全年最活跃时刻（6,358条）！下班第一时间找你分享",
      22: "睡前黏人时间，也是视频通话与互道晚安的高峰",
      23: "12月8日 23:31 打出 2小时58分26秒 的全年最长视频",
    };
    const showHr = (col) => {
      const h = Number(col.dataset.h);
      const c = Number(col.dataset.c);
      hrTip.innerHTML = `<strong>${String(h).padStart(2, "0")}:00 — ${String(h).padStart(2, "0")}:59</strong> · 共 <strong>${c.toLocaleString()}</strong> 条消息${hrNotes[h] ? " · " + hrNotes[h] : ""}`;
    };
    hrChart.addEventListener("mouseover", (e) => { const col = e.target.closest(".hr-col"); if (col) showHr(col); });
    hrChart.addEventListener("click", (e) => {
      const col = e.target.closest(".hr-col");
      if (!col) return;
      hrChart.querySelectorAll(".hr-col.active").forEach((x) => x.classList.remove("active"));
      col.classList.add("active");
      showHr(col);
    });
  }

  // ---------------- 4. CHAPTER 02: VOCAB, PK, FOOD RADAR, EMOJIS & STICKERS ----------------
  function initChapter2() {
    const cloud = document.getElementById("wordCloud");
    const detail = document.getElementById("wordDetail");
    const words = DATA.vocab.words;
    const maxW = Math.max(...words.map((w) => w.total), 1);

    cloud.innerHTML = words.map((w, idx) => {
      const scale = 0.85 + Math.pow(w.total / maxW, 0.36) * 0.85;
      return `
        <button class="wc-bubble ${idx === 2 ? "active" : ""}" data-idx="${idx}" style="font-size:${scale.toFixed(2)}rem">
          ${w.word}<small>${w.total.toLocaleString()}</small>
        </button>
      `;
    }).join("");

    function showWord(idx) {
      const w = words[idx];
      cloud.querySelectorAll(".wc-bubble").forEach((b, i) => b.classList.toggle("active", i === idx));
      const sum = Math.max(1, w.yangxu + w.liuwenzhe);
      const yxPct = Math.round((w.yangxu / sum) * 100);
      const lwzPct = 100 - yxPct;
      detail.innerHTML = `
        <div class="wd-top">
          <span class="wd-title">「${w.word}」 · 共 ${w.total.toLocaleString()} 次</span>
          <span class="wd-tag">${w.cat} · ${w.tag}</span>
        </div>
        <div class="wd-split-bar">
          <div class="wd-bar-yx" style="width:${yxPct}%"></div>
          <div class="wd-bar-lwz" style="width:${lwzPct}%"></div>
        </div>
        <div class="wd-split-labels">
          <span>杨旭：${w.yangxu.toLocaleString()} 次 (${yxPct}%)</span>
          <span>刘文喆：${w.liuwenzhe.toLocaleString()} 次 (${lwzPct}%)</span>
        </div>
        <div class="wd-quotes">
          ${w.quotes.slice(0, 3).map((q) => `
            <div class="wd-quote"><strong>${q.who}：</strong>${formatBubbleText(q.text)}<span>${q.day}</span></div>
          `).join("")}
        </div>
      `;
    }
    cloud.addEventListener("click", (e) => { const btn = e.target.closest(".wc-bubble"); if (btn) showWord(Number(btn.dataset.idx)); });
    showWord(2);

    const pkWords = ["好嘟", "宝宝", "爱你", "亲亲", "笑死", "哈哈"];
    document.getElementById("pkList").innerHTML = pkWords.map((name) => {
      const w = words.find((x) => x.word === name);
      if (!w) return "";
      const sum = Math.max(1, w.yangxu + w.liuwenzhe);
      const yxP = Math.round((w.yangxu / sum) * 100);
      const lwzP = 100 - yxP;
      return `
        <div class="pk-row">
          <div class="pk-row-top">
            <span>杨旭 ${w.yangxu}</span>
            <span class="pk-word">「${w.word}」</span>
            <span>刘文喆 ${w.liuwenzhe}</span>
          </div>
          <div class="pk-track">
            <div class="wd-bar-yx" style="width:${yxP}%"></div>
            <div class="wd-bar-lwz" style="width:${lwzP}%"></div>
          </div>
        </div>
      `;
    }).join("");

    document.getElementById("foodTags").innerHTML = DATA.vocab.foods.map((f) =>
      `<span class="food-tag">${f.name}<small>${f.count}</small></span>`
    ).join("");

    document.getElementById("wxEmojiGrid").innerHTML = DATA.vocab.wxEmojis.slice(0, 8).map((em, i) => `
      <div class="wx-emo-item ${i === 0 ? "top1" : ""}">
        <span class="wx-emo-rank">#${i + 1}</span>
        <div class="wx-emo-icon"><img class="wx-emo-img" src="${em.img}" alt="[${escapeHtml(em.name)}]" loading="lazy" /></div>
        <div class="wx-emo-info">
          <div class="wx-emo-name">${em.name}</div>
          <div class="wx-emo-who">杨旭 ${em.yangxu} · 刘文喆 ${em.liuwenzhe}</div>
        </div>
        <div class="wx-emo-cnt">${em.count.toLocaleString()} 次</div>
      </div>
    `).join("");

    document.getElementById("stickerGrid").innerHTML = DATA.vocab.topStickers.map((st, i) => {
      const whoText = st.yangxu > 0 && st.liuwenzhe > 0
        ? `杨旭 ${st.yangxu} · 刘文喆 ${st.liuwenzhe}`
        : (st.yangxu > 0 ? `杨旭专属 ${st.yangxu} 次` : `刘文喆专属 ${st.liuwenzhe} 次`);
      return `
        <div class="sticker-card ${i === 0 ? "top1" : ""}">
          <span class="st-rank">TOP ${i + 1}</span>
          <div class="st-img-box">
            <img src="${st.file}" alt="高频动画表情包 #${i + 1}" loading="lazy" />
          </div>
          <div class="st-cnt">${st.count} 次</div>
          <div class="st-who">${whoText}</div>
        </div>
      `;
    }).join("");
  }

  // ---------------- 5. CHAPTER 03: 生活旭 vs 工作旭 CONTRAST ----------------
  function initChapter3() {
    const dc = DATA.dualContrast;
    const duoEl = document.getElementById("personaDuo");

    function renderPersonaCard(key, cls, eyebrow) {
      const p = dc.personas[key];
      return `
        <div class="p-card ${cls}">
          <div class="p-card-eyebrow">${eyebrow}</div>
          <h3>${p.title}</h3>
          <p class="p-card-sub">${p.subtitle}</p>
          <div class="p-tags">${p.tags.map((t) => `<span>${t}</span>`).join("")}</div>
          <ul class="p-traits">${p.traits.map((tr) => `<li>${tr}</li>`).join("")}</ul>
        </div>
      `;
    }

    duoEl.innerHTML =
      renderPersonaCard("life", "life", "🌙 OFF-DUTY MODE · 人物画像") +
      renderPersonaCard("work", "work", "💼 ON-DUTY MODE · 人物画像");

    document.getElementById("contrastList").innerHTML = dc.contrasts.map((c) => `
      <article class="contrast-item reveal">
        <div class="ci-top">
          <h4 class="ci-title">${c.title}</h4>
          <span class="ci-badge">${c.date} · ${c.gap}</span>
        </div>
        <div class="ci-split">
          <div class="ci-box work">
            <div class="ci-box-meta">💼 ${c.work.w} · ${c.work.t}</div>
            <div class="ci-box-txt">${formatBubbleText(c.work.c)}</div>
          </div>
          <div class="ci-vs">VS</div>
          <div class="ci-box life">
            <div class="ci-box-meta">🌙 ${c.life.w} · ${c.life.t}</div>
            <div class="ci-box-txt">${formatBubbleText(c.life.c)}</div>
          </div>
        </div>
      </article>
    `).join("");
  }

  // ---------------- 6. CHAPTER 04: CHINA MAP + HORIZONTAL 79 PHOTOS FILMSTRIP ----------------
  let currentGalleryPhotos = [];

  function initChapter4() {
    const mapWrap = document.getElementById("chinaMapWrap");
    const pillsWrap = document.getElementById("cityPills");
    const cardWrap = document.getElementById("cityCard");
    const igTitle = document.getElementById("igTitle");
    const igCount = document.getElementById("igCount");
    const strip = document.getElementById("polaroidStrip");
    const showAllBtn = document.getElementById("showAllPhotosBtn");
    const hstripPrev = document.getElementById("hstripPrev");
    const hstripNext = document.getElementById("hstripNext");

    const fps = DATA.footprints;
    const bj = fps.find((f) => f.id === "beijing");
    const toPx = ([xp, yp]) => [xp * 6, yp * 4.8];
    const [bx, by] = toPx(bj.mapXY);

    let arcsSvg = "";
    fps.forEach((f) => {
      if (f.id === "beijing") return;
      const [tx, ty] = toPx(f.mapXY);
      const mx = (bx + tx) / 2;
      const my = Math.min(by, ty) - 36;
      arcsSvg += `<path class="map-arc" d="M ${bx} ${by} Q ${mx} ${my} ${tx} ${ty}" />`;
    });

    let nodesSvg = fps.map((f, idx) => {
      const [cx, cy] = toPx(f.mapXY);
      const dx = f.id === "nanjing" ? 12 : (f.id === "fujian" ? 12 : (f.id === "hometown" ? -52 : 10));
      const dy = f.id === "beijing" ? -10 : 4;
      return `
        <g class="map-node ${idx === 0 ? "active" : ""}" data-id="${f.id}">
          <circle class="node-pulse" cx="${cx}" cy="${cy}" r="11" />
          <circle class="node-dot" cx="${cx}" cy="${cy}" r="6.5" />
          <text x="${cx + dx}" y="${cy + dy}">${f.short}</text>
        </g>
      `;
    }).join("");

    mapWrap.innerHTML = `
      <svg viewBox="0 0 600 480" role="img" aria-label="2026中国足迹地图">
        <defs>
          <linearGradient id="chinaFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="rgba(240,190,130,0.12)" />
            <stop offset="100%" stop-color="rgba(114,182,176,0.10)" />
          </linearGradient>
        </defs>
        <path fill="url(#chinaFill)" stroke="rgba(240,190,130,0.3)" stroke-width="1.4" stroke-linejoin="round"
          d="M 108 122 L 152 104 L 195 112 L 242 142 L 298 150 L 352 132 L 408 98 L 444 58 L 490 66 L 526 108 L 512 152 L 480 170 L 456 206 L 442 222 L 458 242 L 480 264 L 484 294 L 468 338 L 434 374 L 386 392 L 348 394 L 326 376 L 288 386 L 250 364 L 222 330 L 166 312 L 106 276 L 78 232 L 90 184 L 76 154 Z" />
        <path fill="url(#chinaFill)" stroke="rgba(240,190,130,0.35)" stroke-width="1.3"
          d="M 360 416 Q 376 410 384 422 Q 380 438 364 438 Q 354 428 360 416 Z" />
        <path fill="url(#chinaFill)" stroke="rgba(240,190,130,0.3)" stroke-width="1.2"
          d="M 484 346 Q 494 348 492 368 Q 486 382 478 376 Q 476 356 484 346 Z" />
        ${arcsSvg}
        ${nodesSvg}
      </svg>
    `;

    pillsWrap.innerHTML = fps.map((f, idx) =>
      `<button class="city-pill ${idx === 0 ? "active" : ""}" data-id="${f.id}">${f.short} (${f.photoCount})</button>`
    ).join("");

    function renderPolaroids(list, titleText) {
      currentGalleryPhotos = list;
      igTitle.textContent = titleText;
      igCount.textContent = `共 ${list.length} 张 · 横向滑动浏览 · 点击放大并翻转背面`;
      strip.innerHTML = list.map((p, idx) => `
        <figure class="polaroid-card" data-fidx="${idx}">
          <div class="pol-img-wrap">
            <img src="${p.thumb}" alt="${escapeHtml(p.caption)}" loading="lazy" draggable="false" />
          </div>
          <div class="pol-meta">
            <span>${p.day.slice(5)}</span>
            <span>${p.city.split("·").pop()}</span>
          </div>
          <figcaption class="pol-cap">${escapeHtml(p.caption)}</figcaption>
        </figure>
      `).join("");
      strip.scrollLeft = 0;
    }

    function selectCity(id) {
      const f = fps.find((x) => x.id === id) || fps[0];
      mapWrap.querySelectorAll(".map-node").forEach((n) => n.classList.toggle("active", n.dataset.id === f.id));
      pillsWrap.querySelectorAll(".city-pill").forEach((p) => p.classList.toggle("active", p.dataset.id === f.id));
      showAllBtn.classList.remove("active");

      cardWrap.innerHTML = `
        <span class="cc-badge">${f.badge}</span>
        <h3 class="cc-title">${f.name}</h3>
        <div class="cc-dates">${f.dates}</div>
        <p class="cc-story">${f.story}</p>
        <div class="cc-quote">
          “${formatBubbleText(f.quote.text)}”
          <small>— ${f.quote.who} · ${f.quote.day}</small>
        </div>
      `;

      const cityPhotos = DATA.photos.filter((p) => p.fpId === f.id);
      renderPolaroids(cityPhotos, `${f.name} · 珍藏胶片`);
    }

    // Horizontal strip controls (buttons + desktop mouse drag-to-scroll!)
    hstripPrev.addEventListener("click", () => {
      strip.scrollBy({ left: -Math.max(260, strip.clientWidth * 0.72), behavior: "smooth" });
    });
    hstripNext.addEventListener("click", () => {
      strip.scrollBy({ left: Math.max(260, strip.clientWidth * 0.72), behavior: "smooth" });
    });

    let isDown = false;
    let startX = 0;
    let scrollLeftStart = 0;
    let draggedDist = 0;

    strip.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      isDown = true;
      draggedDist = 0;
      startX = e.pageX - strip.offsetLeft;
      scrollLeftStart = strip.scrollLeft;
      strip.classList.add("grabbing");
    });
    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      strip.classList.remove("grabbing");
    });
    strip.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - strip.offsetLeft;
      const walk = x - startX;
      draggedDist = Math.max(draggedDist, Math.abs(walk));
      strip.scrollLeft = scrollLeftStart - walk * 1.15;
    });

    mapWrap.addEventListener("click", (e) => {
      const node = e.target.closest(".map-node");
      if (node) selectCity(node.dataset.id);
    });
    pillsWrap.addEventListener("click", (e) => {
      const pill = e.target.closest(".city-pill");
      if (pill) selectCity(pill.dataset.id);
    });
    showAllBtn.addEventListener("click", () => {
      showAllBtn.classList.add("active");
      pillsWrap.querySelectorAll(".city-pill").forEach((p) => p.classList.remove("active"));
      renderPolaroids(DATA.photos.slice(), `2026 全部山海足迹 · 完整 ${DATA.photos.length} 帧`);
    });
    strip.addEventListener("click", (e) => {
      if (draggedDist > 7) return; // ignore click after horizontal drag
      const card = e.target.closest(".polaroid-card");
      if (card) openLightbox(currentGalleryPhotos, Number(card.dataset.fidx));
    });

    selectCity("beijing");
  }

  // ---------------- 7. CHAPTER 05: EMOTIONS (100% VERBATIM CHAT RECORDS) ----------------
  function initChapter5Emotions() {
    const grid = document.getElementById("emotionGrid");
    const filters = document.getElementById("emotionFilters");

    function renderEmotions(cat) {
      const list = cat === "all" ? DATA.emotions : DATA.emotions.filter((e) => e.cat === cat);
      grid.innerHTML = list.map((em) => {
        const ph = photoMap.get(em.photo);
        const bubblesHtml = em.bubbles.map((b) => {
          const cls = b.w === "刘文喆" ? "lwz" : "yx";
          return `
            <div class="bubble-row ${cls}">
              <span class="bubble-meta">${b.w} · ${b.t}</span>
              <div class="bubble-msg">${formatBubbleText(b.c)}</div>
            </div>
          `;
        }).join("");
        return `
          <article class="emo-card">
            <div class="emo-top">
              ${ph ? `<img class="emo-thumb" src="${ph.thumb}" data-photo-id="${ph.id}" alt="${escapeHtml(em.title)}" loading="lazy" />` : ""}
              <div>
                <div class="emo-cat">${em.catLabel}</div>
                <h4 class="emo-title">${em.title}</h4>
                <div class="emo-date">${em.date}</div>
              </div>
            </div>
            <div class="chat-stage">${bubblesHtml}</div>
          </article>
        `;
      }).join("");
    }

    filters.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      filters.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderEmotions(btn.dataset.cat);
    });
    grid.addEventListener("click", (e) => {
      const img = e.target.closest(".emo-thumb[data-photo-id]");
      if (img) openLightboxById(img.dataset.photoId);
    });
    renderEmotions("all");
  }

  // ---------------- 8. LIGHTBOX (3D POLAROID FLIP) ----------------
  let lbList = DATA.photos;
  let lbIndex = 0;
  const lightbox = document.getElementById("lightbox");
  const lbCard = document.getElementById("lbCard");
  const lbImg = document.getElementById("lbImg");
  const lbDate = document.getElementById("lbDate");
  const lbCity = document.getElementById("lbCity");
  const lbCaption = document.getElementById("lbCaption");
  const lbBackTitle = document.getElementById("lbBackTitle");
  const lbBackCam = document.getElementById("lbBackCam");
  const lbBackQuotes = document.getElementById("lbBackQuotes");
  const lbCounter = document.getElementById("lbCounter");
  const lbFlipBtn = document.getElementById("lbFlipBtn");

  function renderLightboxItem() {
    const p = lbList[lbIndex];
    if (!p) return;
    lbCard.classList.remove("flipped");
    lbFlipBtn.textContent = "🔄 翻转背面 · 看那天聊了什么";
    lbImg.src = p.src;
    lbImg.alt = p.caption;
    lbDate.textContent = p.dt.slice(0, 16);
    lbCity.textContent = p.city;
    lbCaption.textContent = p.caption;
    lbBackTitle.textContent = `${p.day} · ${p.city}`;
    lbBackCam.textContent = p.camera ? `拍摄设备：${p.camera}` : "手机 / 微信珍藏原图";
    if (p.quotes && p.quotes.length > 0) {
      lbBackQuotes.innerHTML = p.quotes.map((q) => `
        <div class="lb-q-card">
          <small>${q.w} · ${q.t}</small>
          <div>${formatBubbleText(q.c)}</div>
        </div>
      `).join("");
    } else {
      lbBackQuotes.innerHTML = `<p class="lb-no-quotes">这一天我们就在彼此身边，微信里没有留下太多文字记录。</p>`;
    }
    lbCounter.textContent = `${lbIndex + 1} / ${lbList.length}`;
  }

  function openLightbox(list, idx) {
    lbList = list;
    lbIndex = idx;
    renderLightboxItem();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }
  function openLightboxById(photoId) {
    const idx = DATA.photos.findIndex((p) => p.id === photoId);
    if (idx !== -1) openLightbox(DATA.photos, idx);
  }
  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  document.getElementById("lbClose").addEventListener("click", closeLightbox);
  document.getElementById("lbBackdrop").addEventListener("click", closeLightbox);
  document.getElementById("lbPrev").addEventListener("click", () => { lbIndex = (lbIndex - 1 + lbList.length) % lbList.length; renderLightboxItem(); });
  document.getElementById("lbNext").addEventListener("click", () => { lbIndex = (lbIndex + 1) % lbList.length; renderLightboxItem(); });
  lbFlipBtn.addEventListener("click", () => {
    const flipped = lbCard.classList.toggle("flipped");
    lbFlipBtn.textContent = flipped ? "🖼️ 翻回正面 · 查看照片" : "🔄 翻转背面 · 看那天聊了什么";
  });

  let lbTouchX = 0;
  lightbox.addEventListener("touchstart", (e) => { lbTouchX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - lbTouchX;
    if (Math.abs(dx) > 55) {
      lbIndex = dx > 0 ? (lbIndex - 1 + lbList.length) % lbList.length : (lbIndex + 1) % lbList.length;
      renderLightboxItem();
    }
  }, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") { lbIndex = (lbIndex - 1 + lbList.length) % lbList.length; renderLightboxItem(); }
    if (e.key === "ArrowRight") { lbIndex = (lbIndex + 1) % lbList.length; renderLightboxItem(); }
  });

  // ---------------- 9. CHAPTER 06: FINALE & HD POSTER GENERATOR ----------------
  function initChapter6Finale() {
    document.getElementById("backTopBtn").addEventListener("click", () => {
      goToChapter(0);
    });

    const modal = document.getElementById("posterModal");
    const posterImg = document.getElementById("posterImg");
    const posterDownload = document.getElementById("posterDownload");

    function closePoster() {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    }
    document.getElementById("posterClose").addEventListener("click", closePoster);
    document.getElementById("posterBackdrop").addEventListener("click", closePoster);

    document.getElementById("genPosterBtn").addEventListener("click", () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");

      const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
      bg.addColorStop(0, "#1c1520");
      bg.addColorStop(0.5, "#141018");
      bg.addColorStop(1, "#221519");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      const glow = ctx.createRadialGradient(540, 420, 40, 540, 420, 620);
      glow.addColorStop(0, "rgba(240, 190, 130, 0.28)");
      glow.addColorStop(1, "rgba(240, 190, 130, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1080, 1100);

      ctx.strokeStyle = "rgba(240, 190, 130, 0.38)";
      ctx.lineWidth = 3;
      ctx.strokeRect(42, 42, 996, 1836);

      const finishRender = (heroImg) => {
        ctx.fillStyle = "#f0be82";
        ctx.font = "600 26px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("2026 ANNUAL SUMMARY · 2ND ANNIVERSARY", 540, 128);

        ctx.fillStyle = "#f6efe4";
        ctx.font = "bold 68px 'Songti SC', 'STSong', Georgia, serif";
        ctx.fillText("杨旭 & 刘文喆 · 2026", 540, 224);

        ctx.fillStyle = "rgba(246, 239, 228, 0.78)";
        ctx.font = "32px 'Songti SC', Georgia, serif";
        ctx.fillText("2026 恋爱年度总结 · 2025.01.01 — 2027.01.01", 540, 288);

        ctx.save();
        ctx.fillStyle = "#f7f1e6";
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.shadowBlur = 40;
        ctx.fillRect(120, 345, 840, 680);
        ctx.restore();

        if (heroImg) {
          const boxW = 792, boxH = 560;
          const scale = Math.max(boxW / heroImg.width, boxH / heroImg.height);
          const dw = heroImg.width * scale, dh = heroImg.height * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(144, 369, boxW, boxH);
          ctx.clip();
          ctx.drawImage(heroImg, 144 + (boxW - dw) / 2, 369 + (boxH - dh) * 0.25, dw, dh);
          ctx.restore();
        }
        ctx.fillStyle = "#5a4b40";
        ctx.font = "28px 'Songti SC', Georgia, serif";
        ctx.fillText("2026 · 走过山海，也走进彼此长大的家乡", 540, 985);

        const cards = [
          ["365 天", "年度全勤 · 持续每天聊天"],
          ["70,970 条", "392,968 字 · 三部长篇小说"],
          ["520 次", "不多不少的「爱你」"],
          ["143.4 小时", "323 次视频 · 6天6夜"],
          ["2,099 次", "专属暗号「好嘟」"],
          ["6 大足迹", "京·琼·豫冀·闽·新·苏"],
        ];
        cards.forEach((c, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 110 + col * 444;
          const y = 1085 + row * 172;
          ctx.fillStyle = "rgba(255,255,255,0.055)";
          ctx.strokeStyle = "rgba(240,190,130,0.32)";
          ctx.lineWidth = 2;
          roundRect(ctx, x, y, 416, 148, 20);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#ffd9a8";
          ctx.font = "bold 50px 'Songti SC', Georgia, serif";
          ctx.fillText(c[0], x + 208, y + 76);
          ctx.fillStyle = "rgba(246,239,228,0.75)";
          ctx.font = "25px sans-serif";
          ctx.fillText(c[1], x + 208, y + 120);
        });

        ctx.fillStyle = "#f0be82";
        ctx.font = "28px 'Songti SC', Georgia, serif";
        ctx.fillText("“感谢你和我并肩作战，让平淡的日子充满幸福”", 540, 1685);

        ctx.fillStyle = "rgba(246,239,228,0.55)";
        ctx.font = "22px sans-serif";
        ctx.fillText("BGM：暗号 · 花束 · 特别的人 · 最后一次亲吻你 · Perfect", 540, 1755);
        ctx.fillText("Made with love by 刘文喆 for us · 2026 Annual Summary", 540, 1815);

        try {
          const url = canvas.toDataURL("image/png");
          posterImg.src = url;
          posterDownload.href = url;
        } catch (_) {
          posterImg.alt = "请在部署后的 HTTPS 页面或本地服务器中生成海报";
        }
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
      };

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => finishRender(img);
      img.onerror = () => finishRender(null);
      img.src = "assets/photos/retouch_2026010117465876.jpg";
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBubbleText(s) {
    const emojiFiles = DATA.wxEmojiFiles || {};
    return escapeHtml(s)
      .replace(/\[([^\[\]\s]{1,8})\]/g, (full, name) => {
        const src = emojiFiles[name];
        if (!src) return full;
        return `<img class="wx-inline-emo" src="${src}" alt="[${escapeHtml(name)}]" />`;
      })
      .replace(/\n/g, "<br />");
  }

  syncViewportHeight();
  initChapter1();
  initChapter2();
  initChapter3();
  initChapter4();
  initChapter5Emotions();
  initChapter6Finale();
})();
