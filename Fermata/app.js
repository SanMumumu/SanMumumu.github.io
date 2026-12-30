/* ==========================================================================
   Fermata Project Page — Interactive Controllers, Scroll Animations & Videos
   ========================================================================== */
(function () {
  "use strict";

  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const VIDEO_MANIFEST = window.FERMATA_VIDEOS || {};

  /* ========================================================================
     0. REAL-ROBOT VIDEO CONFIG (Populated via videos_real/manifest.js)
     ======================================================================== */
  const HERO_REELS = [
    {
      title: "01 · Stack Block",
      titleZh: "01 · 叠方块",
      src: "hero_02_logic_stackblock",
      srcZh: "hero_02_logic_stackblock_zh"
    },
    {
      title: "02 · Insert Pen",
      titleZh: "02 · 插笔",
      src: "hero_03_logic_insertpen",
      srcZh: "hero_03_logic_insertpen_zh"
    },
    {
      title: "03 · Stack Bowl",
      titleZh: "03 · 叠碗",
      src: "stackbowl_bg_s",
      srcZh: "stackbowl_bg_s"
    },
    {
      title: "04 · Open Drawer",
      titleZh: "04 · 开抽屉",
      src: "hero_04_drawer_ood",
      srcZh: "hero_04_drawer_ood"
    }
  ];

  function isZh() {
    return !!(window.FERMATA_I18N && window.FERMATA_I18N.isZh());
  }

  function resolveManifestSrc(expectedPath) {
    if (!expectedPath) return "";
    const key = expectedPath.replace(/^videos_real\//, "").replace(/\.mp4$/i, "");
    return VIDEO_MANIFEST[key] || VIDEO_MANIFEST[expectedPath] || expectedPath;
  }

  function tryAttachVideo(container, videoEl, expectedPath) {
    container.classList.remove("has-video");
    const realSrc = resolveManifestSrc(expectedPath);
    if (!videoEl || !realSrc) {
      if (videoEl && videoEl.getAttribute("src")) {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.removeAttribute("data-tried");
        videoEl.load();
      }
      return;
    }
    if (videoEl.getAttribute("data-tried") === realSrc) {
      if (videoEl.readyState >= 2) container.classList.add("has-video");
      return;
    }
    videoEl.setAttribute("data-tried", realSrc);
    videoEl.onloadeddata = () => {
      container.classList.add("has-video");
      if (!reduceMotion) {
        const p = videoEl.play();
        if (p && p.catch) p.catch(() => {});
      }
    };
    videoEl.onerror = () => container.classList.remove("has-video");
    videoEl.src = realSrc;
  }

  /* ========================================================================
     1. FLOATING TOOLTIPS (.tip)
     ======================================================================== */
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  tip.innerHTML = '<div class="tv"></div><div class="tl"><i></i><span></span></div><div class="tn"></div>';
  document.body.appendChild(tip);

  const tipV = tip.querySelector(".tv");
  const tipI = tip.querySelector(".tl i");
  const tipL = tip.querySelector(".tl span");
  const tipN = tip.querySelector(".tn");

  function placeTip(x, y) {
    const w = tip.offsetWidth || 200;
    const h = tip.offsetHeight || 60;
    tip.style.left = Math.max(10, Math.min(x + 14, window.innerWidth - w - 10)) + "px";
    tip.style.top = Math.max(10, y + 18 + h > window.innerHeight - 10 ? y - h - 12 : y + 18) + "px";
  }

  function showTip(el, x, y) {
    tipV.textContent = el.getAttribute("data-tv") || "";
    tipL.textContent = el.getAttribute("data-tl") || "";
    tipI.style.background = el.getAttribute("data-tc") || "var(--fermata)";
    const note = el.getAttribute("data-tn") || "";
    tipN.textContent = note;
    tipN.hidden = !note;
    if (window.renderFermataMath) window.renderFermataMath(tip);
    tip.classList.add("on");
    placeTip(x, y);
  }

  function hideTip() { tip.classList.remove("on"); }

  function bindTooltips(root) {
    (root || document).querySelectorAll("[data-tv]").forEach((el) => {
      if (el._tipBound) return;
      el._tipBound = true;
      el.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") showTip(el, e.clientX, e.clientY); });
      el.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") placeTip(e.clientX, e.clientY); });
      el.addEventListener("pointerleave", hideTip);
      el.addEventListener("click", (e) => { if (e.pointerType === "touch") showTip(el, e.clientX, e.clientY); });
    });
  }
  window.addEventListener("scroll", hideTip, { passive: true });

  /* ========================================================================
     2. TRANSPARENT-TO-FROSTED NAVBAR, PROGRESS BAR & SCROLL SPY
     ======================================================================== */
  const nav = document.getElementById("topnav");
  const navProg = document.getElementById("nav-prog");
  const cover = document.getElementById("top");
  const navLinks = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
  const spySections = navLinks.map((a) => document.getElementById(a.getAttribute("href").slice(1)));

  function updateNav() {
    const coverH = cover ? cover.offsetHeight : 600;
    if (nav) nav.classList.toggle("solid", window.scrollY > coverH - 96);
    if (navProg) {
      const maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      navProg.style.transform = `scaleX(${Math.min(1, Math.max(0, window.scrollY / maxS)).toFixed(4)})`;
    }
    const triggerY = window.innerHeight * 0.35;
    let activeIdx = -1;
    spySections.forEach((sec, idx) => {
      if (sec && sec.getBoundingClientRect().top <= triggerY) activeIdx = idx;
    });
    navLinks.forEach((a, idx) => {
      if (idx === activeIdx) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  let navTick = false;
  window.addEventListener("scroll", () => {
    if (navTick) return;
    navTick = true;
    requestAnimationFrame(() => { navTick = false; updateNav(); });
  }, { passive: true });
  updateNav();

  /* ========================================================================
     3. FULL-SCREEN HERO VIDEO COVER REEL CONTROLLER
     ======================================================================== */
  function setupHeroCover() {
    const video = document.getElementById("hero-video");
    const tabs = Array.from(document.querySelectorAll("#hero-tabs .reel-btn"));
    const slotTitle = document.getElementById("cover-slot-title");
    const slotPath = document.getElementById("cover-slot-path");
    const ppBtn = document.getElementById("cover-pp");
    if (!cover || !tabs.length) return;

    let cur = 0;
    let slideT0 = performance.now();
    let paused = reduceMotion;
    let pausedElapsed = 0;
    const SLIDE_MS = 6500;
    const ICON_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2.5" width="3.5" height="11" rx="1"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1"/></svg>';
    const ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5l9 5.5-9 5.5z"/></svg>';

    function syncPP() {
      if (!ppBtn) return;
      ppBtn.setAttribute("aria-pressed", String(paused));
      ppBtn.setAttribute("aria-label", paused ? "Play hero reel" : "Pause hero reel");
      ppBtn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE;
    }

    function selectReel(idx) {
      cur = (idx + HERO_REELS.length) % HERO_REELS.length;
      slideT0 = performance.now();
      pausedElapsed = 0;
      const item = HERO_REELS[cur];
      tabs.forEach((b, k) => {
        b.setAttribute("aria-pressed", String(k === cur));
        const fill = b.querySelector(".reel-track i");
        if (fill) fill.style.transform = "scaleX(0)";
      });
      const zh = isZh();
      const srcKey = zh ? (item.srcZh || item.src) : item.src;
      if (slotTitle) slotTitle.textContent = zh ? (item.titleZh || item.title) : item.title;
      const resolved = resolveManifestSrc(srcKey);
      if (slotPath) slotPath.textContent = resolved;
      tryAttachVideo(cover, video, srcKey);
      if (video) {
        const rate = cur >= 2 ? 2.0 : 1.0;
        video.playbackRate = rate;
        video.addEventListener("loadedmetadata", () => { video.playbackRate = rate; }, { once: true });
      }
      if (paused && video && cover.classList.contains("has-video")) video.pause();
    }

    tabs.forEach((b, i) => b.addEventListener("click", () => selectReel(i)));
    if (window.FERMATA_I18N) window.FERMATA_I18N.onChange(() => selectReel(cur));
    if (ppBtn) {
      ppBtn.addEventListener("click", () => {
        paused = !paused;
        if (paused) {
          pausedElapsed = performance.now() - slideT0;
          if (video && cover.classList.contains("has-video")) video.pause();
        } else {
          slideT0 = performance.now() - pausedElapsed;
          if (video && cover.classList.contains("has-video")) {
            const p = video.play();
            if (p && p.catch) p.catch(() => {});
          }
        }
        syncPP();
      });
      syncPP();
    }

    function tick(now) {
      if (!document.hidden && !paused) {
        const fill = tabs[cur].querySelector(".reel-track i");
        if (cover.classList.contains("has-video") && video.duration) {
          if (fill) fill.style.transform = `scaleX(${(video.currentTime / video.duration).toFixed(3)})`;
        } else {
          const frac = Math.min(1, (now - slideT0) / SLIDE_MS);
          if (fill) fill.style.transform = `scaleX(${frac.toFixed(3)})`;
          if (frac >= 1) selectReel(cur + 1);
        }
      }
      requestAnimationFrame(tick);
    }

    selectReel(0);
    requestAnimationFrame(tick);
  }

  /* ========================================================================
     4. SCROLL-DRIVEN DYNAMIC BAR CHARTS, COUNT-UPS & LINE-DRAW SVGs
     ======================================================================== */
  function animateBarNumbers(chart) {
    const valEls = Array.from(chart.querySelectorAll(".cc-v"));
    if (!valEls.length) return;
    const parsed = valEls
      .map((el) => {
        const raw = el.getAttribute("data-orig") || el.textContent.trim();
        el.setAttribute("data-orig", raw);
        const m = /^([+-]?)(\d+(?:\.\d+)?)(.*)$/.exec(raw);
        if (!m) return null;
        return { el, prefix: m[1], num: parseFloat(m[2]), dec: (m[2].split(".")[1] || "").length, suffix: m[3] };
      })
      .filter(Boolean);
    if (!parsed.length) return;
    const t0 = performance.now();
    const dur = 760;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - k, 3);
      parsed.forEach((p) => { p.el.textContent = p.prefix + (p.num * ease).toFixed(p.dec) + p.suffix; });
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function setupScrollAnimations() {
    const chartEls = document.querySelectorAll(".cc, .xo-cmp, .finding-bars");
    chartEls.forEach((c) => {
      c.classList.add("rise");
      c.querySelectorAll(".cc-c, .xo-e, .fb-row").forEach((b, i) => b.style.setProperty("--d", i * 55 + "ms"));
      if (reduceMotion) c.classList.add("in");
    });

    if (reduceMotion || !("IntersectionObserver" in window)) {
      chartEls.forEach((c) => c.classList.add("in"));
      document.querySelectorAll(".rb").forEach((r) => r.classList.add("in"));
      return;
    }

    const riseIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) {
            en.target.classList.remove("in");
          } else if (en.intersectionRatio >= 0.16) {
            const wasIn = en.target.classList.contains("in");
            requestAnimationFrame(() => {
              en.target.classList.add("in");
              if (!wasIn && en.target.classList.contains("cc")) animateBarNumbers(en.target);
            });
          }
        });
      },
      { threshold: [0, 0.16] }
    );
    chartEls.forEach((c) => riseIO.observe(c));

    const rbEls = document.querySelectorAll(".rb");
    rbEls.forEach((r) => r.classList.add("anim"));
    const rbIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) en.target.classList.remove("in");
          else if (en.intersectionRatio >= 0.22) requestAnimationFrame(() => en.target.classList.add("in"));
        });
      },
      { threshold: [0, 0.22] }
    );
    rbEls.forEach((r) => rbIO.observe(r));

    // KPI Grid Count-Up + Bar Expansion
    const kpiGrid = document.getElementById("kpi-grid");
    if (kpiGrid) {
      kpiGrid.classList.add("anim");
      kpiGrid.querySelectorAll(".kpi-card").forEach((card, i) => card.style.setProperty("--d", i * 95 + "ms"));
      const nums = Array.from(kpiGrid.querySelectorAll("[data-count]"));
      const runKPI = () => {
        kpiGrid.classList.add("in");
        const t0 = performance.now();
        const dur = 950;
        const step = (now) => {
          const k = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - k, 3);
          nums.forEach((el) => {
            const target = parseFloat(el.getAttribute("data-count"));
            const dec = parseInt(el.getAttribute("data-dec") || "1", 10);
            const tpl = el.getAttribute("data-tpl") || "{}";
            el.textContent = tpl.replace("{}", (target * ease).toFixed(dec));
          });
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      };
      new IntersectionObserver(
        (es) => {
          es.forEach((en) => {
            if (!en.isIntersecting) kpiGrid.classList.remove("in");
            else if (en.intersectionRatio >= 0.22) runKPI();
          });
        },
        { threshold: [0, 0.22] }
      ).observe(kpiGrid);
    }
  }

  /* ========================================================================
     5. ANIMATED EXPLANATORY DIAGRAM #1: UNIFIED TASK + MUTUAL EXCLUSION (.h7)
     ======================================================================== */
  function setupHowDiagram() {
    const root = document.getElementById("h7-diagram");
    if (!root) return;

    const renderMath = (el) => { if (window.renderFermataMath && el) window.renderFermataMath(el); };

    const PHASES = [
      {
        activeSys: 1,
        bridgeMode: "down",
        bridgeEn: "↓ Off-center grasp miss & stall (\\(g_t = 1,\\; A_\\lambda = 0.172 > 0.14\\)) → Pause VLA briefly & wake AGENT",
        bridgeZh: "↓ 抓偏卡死（\\(g_t = 1,\\; A_\\lambda = 0.172 > 0.14\\)）→ 短暂暂停 VLA 并唤起 AGENT 校准",
        summaryEn: "Active: System 1 · VLA Primary (System 2 Standby)",
        summaryZh: "当前运行：System 1 · VLA 主导执行（System 2 灰色待机）",
        s1Badge: "VLA · 25 Hz → STALL",
        s1ObsEn: "Phase 1: VLA approaches red block, misses off-center on cloth & stalls",
        s1ObsZh: "阶段 1：VLA 接近红块，受桌布偏移影响抓偏并卡死在旁",
        s1ThinkEn: "Frozen 25 Hz VLA drives routine control. Cloth shift causes an off-center miss & stall (\\(g_t = 1\\)) → Router reuses \\(\\boldsymbol{H}_t^a\\) (\\(A_\\lambda = 0.172 > 0.14\\)).",
        s1ThinkZh: "冻结 25 Hz VLA 主导常规执行。桌布偏移导致抓偏卡死（\\(g_t = 1\\)），路由器零开销复用 \\(\\boldsymbol{H}_t^a\\)（\\(A_\\lambda = 0.172 > 0.14\\)）申请短暂校准。",
        s1Code: "W(ACT) = W_frozen\nA_t = h_phi(H_t^a)\n// off-center stall: g_t=1 -> A=0.172",
        s1TagEn: "Frozen VLA · Off-Center Stall",
        s1TagZh: "冻结 VLA · 抓偏卡死触发门控",
        s1VizNote: "stall · pause",
        s1Arm: { j2: [70, 48], ee: [114, 78], block: [128, 96], stall: 1, done: 0 },
        s2Tool: "ground",
        s2Viz: "ground",
        s2Badge: "STANDBY · LoRA OFF",
        s2ObsEn: "System 2 dormant (zero compute while VLA executes)",
        s2ObsZh: "System 2 灰色休眠待机（VLA 执行期间零算力开销）",
        s2ThinkEn: "“Standby — invoked only briefly when VLA stalls off-center (\\(g_t = 1\\) and \\(A_\\lambda > \\tau_\\lambda\\)).”",
        s2ThinkZh: "「灰色待机中 —— 仅在 VLA 抓偏卡死且 \\(A_\\lambda > \\tau_\\lambda\\) 时短暂介入校准。」",
        s2Code: "// System 2 dormant\n// LoRA bypassed (0 ms)",
        s2TagEn: "Standby · Zero Overhead",
        s2TagZh: "待机休眠 · 零延迟开销",
        s2Arm: { j2: [70, 48], ee: [114, 78], block: [128, 96], hull: 0, arrow: 0, handoff: 0 },
        recentEn: "VLA: nominal approach → off-center stall (\\(g_t = 1\\))",
        recentZh: "VLA：原生接近 → 记录抓偏停滞 \\(g_t = 1\\)"
      },
      {
        activeSys: 2,
        bridgeMode: "down",
        bridgeEn: "↓ Brief AGENT Hold (1/2) · System 1 PAUSED · System 2 calls ground() to locate true block pose",
        bridgeZh: "↓ AGENT 短暂接管（1/2）· System 1 灰色暂停 · 调用 ground() 定位红块真实 3D 坐标",
        summaryEn: "Active: System 2 · Brief Calibration 1/2 (VLA Paused)",
        summaryZh: "当前运行：System 2 · 短暂校准 1/2（VLA 灰色暂停）",
        s1Badge: "PAUSED · FERMATA",
        s1ObsEn: "VLA paused cleanly in place while AGENT measures exact offset",
        s1ObsZh: "VLA 原地暂停保持（权重冻结，零漂移等待校准）",
        s1ThinkEn: "Paused in Fermata hold while System 2 locates the red block's true 3D grasp center.",
        s1ThinkZh: "处于 Fermata 短暂保持态，等待 System 2 测出红色方块的精确 3D 中心。",
        s1Code: "// VLA paused briefly\n// H_t^a passed to Router",
        s1TagEn: "Paused · Waiting for Calibration",
        s1TagZh: "短暂暂停 · 等待校准",
        s1VizNote: "paused (hold)",
        s1Arm: { j2: [70, 48], ee: [114, 78], block: [128, 96], stall: 1, done: 0 },
        s2Tool: "ground",
        s2Viz: "ground",
        s2Badge: "AGENT · ground()",
        s2ObsEn: "Phase 2: Multi-view rays lift red block 3D hull & 1.8× crop (Δx = +3.8 cm)",
        s2ObsZh: "阶段 2：三视角射线重建红块 3D 视觉壳与 1.8× 局部放大裁剪（偏差 +3.8 cm）",
        s2ThinkEn: "“VLA stalled 3.8 cm left of red block. Calling ground() to lift true 3D pose so I can recenter the gripper and hand right back.”",
        s2ThinkZh: "「VLA 在红块左侧偏心 3.8 cm 卡死。调用 ground() 重建红块真实 3D 坐标，准备将夹爪校准回正后立即交还。」",
        s2Code: '{\n  "tool": "ground",\n  "args": {"target": "red block"},\n  "out": "3D hull + 1.8x crop"\n}',
        s2TagEn: "Tool Output: 3D Visual Hull + 1.8× Crop",
        s2TagZh: "工具可视化结果：3D 视觉壳 + 1.8× 放大裁剪",
        s2Arm: { j2: [70, 48], ee: [114, 78], block: [128, 96], hull: 1, arrow: 0, handoff: 0 },
        recentEn: "R1: ground() → Δx=+3.8 cm offset measured",
        recentZh: "R1: ground() → 测得抓偏量 Δx=+3.8 cm"
      },
      {
        activeSys: 2,
        bridgeMode: "up",
        bridgeEn: "↑ Brief AGENT Hold (2/2) · Recalibrates pre-grasp pose above block → Immediate handoff() to VLA!",
        bridgeZh: "↑ AGENT 短暂校准（2/2）· 移回正上方适合夹取位姿 → 立即 handoff() 交还 VLA！",
        summaryEn: "Active: System 2 · Pre-Grasp Align → Handoff",
        summaryZh: "当前运行：System 2 · 校准夹取位姿 → 立即交还 VLA",
        s1Badge: "READY · PRE-GRASP",
        s1ObsEn: "Gripper aligned directly above red block — ready for VLA resume",
        s1ObsZh: "夹爪已校准至红块正上方理想抓取位，准备交还 VLA",
        s1ThinkEn: "Receiving calibrated pre-grasp pose inside ACT support manifold; preparing to flush stale chunk.",
        s1ThinkZh: "即将接收校准后的预抓取位姿并清空旧动作块，由原生 VLA 接手抓取与叠放。",
        s1Code: "// Pre-grasp pose ready\n// flushing stale chunk...",
        s1TagEn: "Ready to Resume",
        s1TagZh: "就绪待恢复",
        s1VizNote: "ready · resume",
        s1Arm: { j2: [80, 45], ee: [139, 76], block: [128, 96], stall: 0, done: 0 },
        s2Tool: "move_pose",
        s2Viz: "ik",
        s2Badge: "AGENT · Align + Handoff",
        s2ObsEn: "Phase 3: Short 14-cand IK nudge (+3.8 cm) centers open gripper above red block → handoff()",
        s2ObsZh: "阶段 3：14 候选 IK 微调 +3.8 cm 将张开的夹爪回正至红块正上方 → 立即交还 VLA",
        s2ThinkEn: "“Nudging gripper +3.8 cm to centered pre-grasp pose above red block, then calling handoff(direct_keep) so VLA performs the grasp & stack.”",
        s2ThinkZh: "「仅通过 move_pose() 将夹爪微调 +3.8 cm 至红块正上方适合抓取的位置，随即调用 handoff(direct_keep) 交还 VLA 执行后续全部操作。」",
        s2Code: '{\n  "tool": "move_pose",\n  "args": {"xyz": [0.479,-0.143,0.230],\n           "then": "handoff(direct_keep)"}\n}',
        s2TagEn: "Tool Output: Pre-Grasp Align → Handoff ✓",
        s2TagZh: "工具可视化结果：回正预抓取位 → 立即交还 VLA ✓",
        s2Arm: { j2: [80, 45], ee: [139, 76], block: [128, 96], hull: 0, arrow: 1, handoff: 0 },
        recentEn: "R2: move_pose(+3.8cm) + handoff() → VLA",
        recentZh: "R2: 回正校准 +3.8cm → 立即 handoff() 给 VLA"
      },
      {
        activeSys: 1,
        bridgeMode: "up",
        bridgeEn: "↑ Control Restored · System 2 SLEEPS (Gray) → Frozen 25 Hz VLA grasps, lifts & stacks onto blue block!",
        bridgeZh: "↑ 控制权已交还 · System 2 灰色休眠 → 冻结 25 Hz VLA 自主完成抓取、搬运与叠放！",
        summaryEn: "Active: System 1 · VLA Grasps & Stacks ✓ (AGENT Sleeps)",
        summaryZh: "当前运行：System 1 · VLA 自主抓起并完成叠放 ✓（AGENT 休眠）",
        s1Badge: "VLA RESUMED · 25 Hz",
        s1ObsEn: "Phase 4: Frozen VLA closes jaws cleanly, lifts red block over distractor & stacks on blue block!",
        s1ObsZh: "阶段 4：冻结 25 Hz VLA 从校准位顺畅抓起红块，自主跨越黄块并平稳叠放到蓝块上方！",
        s1ThinkEn: "Guarded handoff flushed stale chunk & turned LoRA OFF. Native 25 Hz VLA completes the entire grasp, lift, transit, and stack.",
        s1ThinkZh: "守护交接已清空旧动作块并关闭 LoRA。冻结 25 Hz VLA 自主完成抓取、抬升、跨越干扰物与最终精准叠放。",
        s1Code: "W(ACT) = W_frozen   // LoRA OFF\nA_t = h_phi(H_t^a)  // grasp -> carry -> stack\n// Completed by native VLA",
        s1TagEn: "VLA Resumed · Grasp & Stack ✓",
        s1TagZh: "VLA 自主抓取与叠放完成 ✓",
        s1VizNote: "VLA resumed · ✓",
        s1Arm: { j2: [46, 46], ee: [45, 68], block: [34, 78], stall: 0, done: 1 },
        s2Tool: "handoff",
        s2Viz: "handoff",
        s2Badge: "SLEEP · LoRA OFF",
        s2ObsEn: "AGENT back in zero-cost gray sleep while VLA finishes the task",
        s2ObsZh: "AGENT 已退回零算力灰色休眠态，剩余全部动作由 VLA 主导完成",
        s2ThinkEn: "“Calibration complete — handed back to System 1 (ACT). Adapter physically bypassed.”",
        s2ThinkZh: "「校准已完成并交还 System 1（VLA），门控 LoRA 已关闭进入休眠。」",
        s2Code: '{\n  "tool": "handoff",\n  "args": {"mode": "direct_keep",\n           "flush_chunk": true}\n}',
        s2TagEn: "Back in ACT Manifold · AGENT Sleeping ✓",
        s2TagZh: "回归 ACT 流形 · AGENT 休眠 ✓",
        s2Arm: { j2: [46, 46], ee: [45, 68], block: [34, 78], hull: 0, arrow: 0, handoff: 1 },
        recentEn: "VLA: resumed → grasped & stacked red on blue ✓",
        recentZh: "VLA：恢复后自主抓起并完成红蓝方块叠放 ✓"
      }
    ];

    const rowSys1 = document.getElementById("h7-sys1");
    const rowSys2 = document.getElementById("h7-ours");
    const s1Pill = document.getElementById("sys1-state-pill");
    const s2Pill = document.getElementById("sys2-state-pill");
    const bridgePill = document.getElementById("h7-bridge-pill");
    const activeSummary = document.getElementById("h7-active-summary");

    // Sys 1 elements
    const s1Badge = document.getElementById("s1-badge");
    const s1ObsCap = document.getElementById("s1-obs-cap");
    const s1Think = document.getElementById("s1-think-txt");
    const s1Code = document.getElementById("s1-code-txt");
    const s1Tag = document.getElementById("ex-sys1-tag");
    const s1VizNote = document.getElementById("s1-viz-note");
    const s1RedBlock = document.getElementById("s1-red-block");
    const s1StallRing = document.getElementById("s1-stall-ring");
    const s1DoneBadge = document.getElementById("s1-done-badge");
    const s1L1 = document.getElementById("s1-l1");
    const s1J2 = document.getElementById("s1-j2");
    const s1L2 = document.getElementById("s1-l2");
    const s1EE = document.getElementById("s1-ee");
    const s1ChipAct = document.getElementById("s1-chip-act");
    const s1ChipMon = document.getElementById("s1-chip-mon");
    const exSys1 = document.getElementById("ex-sys1");
    const scanSys1 = document.getElementById("scan-sys1");
    const sys1Dot = document.getElementById("sys1-dot");

    // Sys 2 elements
    const thinkEl = document.getElementById("h7-think-txt");
    const codeEl = document.getElementById("h7-code-txt");
    const obsCapEl = document.getElementById("h7-obs-cap");
    const sceneBadge = document.getElementById("scene-badge");
    const exOurs = document.getElementById("ex-ours");
    const exTag = document.getElementById("ex-ours-tag");
    const cxRecent = document.getElementById("cx-recent-lbl");
    const scanOurs = document.getElementById("scan-ours");
    const toolChips = Array.from(root.querySelectorAll("#h7-tool-rack .h7-tool-chip"));

    const armL1 = document.getElementById("arm-l1");
    const armJ2 = document.getElementById("arm-j2");
    const armL2 = document.getElementById("arm-l2");
    const armEE = document.getElementById("arm-ee");
    const s2RedBlock = document.getElementById("s2-red-block");
    const sceneHull = document.getElementById("scene-hull");
    const sceneArrow = document.getElementById("scene-arrow");
    const sceneHandoff = document.getElementById("scene-handoff");

    const vizGround = document.getElementById("viz-ground");
    const vizIk = document.getElementById("viz-ik");
    const vizHandoff = document.getElementById("viz-handoff");
    const ikCur = document.getElementById("ik-cur");

    const roundBtns = Array.from(root.querySelectorAll(".h7-rp"));
    const headSpans = Array.from(root.querySelectorAll(".h7-head span[data-col]"));
    const toggleBtn = document.getElementById("h7-toggle");
    const rfNodes = Array.from(document.querySelectorAll("#runtime-flow .rf-node"));
    const rfLoopTop = document.getElementById("rf-loop-top");
    const rfLoopBot = document.getElementById("rf-loop-bot");

    const PHASE_DUR = 10800;
    let elapsed = 0;
    let lastTs = null;
    let paused = reduceMotion;
    let inView = true;
    let lastPhaseKey = "";

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const win = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
    const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    const lerp = (a, b, k) => a + (b - a) * k;

    function setArm(l1, j2, l2, ee, blk, pA, pB, k) {
      const j2x = lerp(pA.j2[0], pB.j2[0], k), j2y = lerp(pA.j2[1], pB.j2[1], k);
      const eex = lerp(pA.ee[0], pB.ee[0], k), eey = lerp(pA.ee[1], pB.ee[1], k);
      const bx = lerp(pA.block[0], pB.block[0], k), by = lerp(pA.block[1], pB.block[1], k);
      l1.setAttribute("x2", j2x.toFixed(1)); l1.setAttribute("y2", j2y.toFixed(1));
      j2.setAttribute("cx", j2x.toFixed(1)); j2.setAttribute("cy", j2y.toFixed(1));
      l2.setAttribute("x1", j2x.toFixed(1)); l2.setAttribute("y1", j2y.toFixed(1));
      l2.setAttribute("x2", eex.toFixed(1)); l2.setAttribute("y2", eey.toFixed(1));
      ee.setAttribute("transform", `translate(${eex.toFixed(1)} ${eey.toFixed(1)})`);
      blk.setAttribute("transform", `translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
    }

    function render(ms) {
      const zh = isZh();
      const total = PHASE_DUR * PHASES.length;
      const tAll = ((ms % total) + total) % total;
      const rIdx = Math.floor(tAll / PHASE_DUR);
      const t = tAll - rIdx * PHASE_DUR;
      const ph = PHASES[rIdx];
      const prev = PHASES[(rIdx + PHASES.length - 1) % PHASES.length];
      const s1On = ph.activeSys === 1;
      const phaseKey = `${rIdx}_${zh ? 1 : 0}`;

      // Only toggle discrete phase UI & classes on phase/language change so CSS transitions stay silky-smooth
      if (phaseKey !== lastPhaseKey) {
        lastPhaseKey = phaseKey;
        roundBtns.forEach((b, idx) => b.classList.toggle("active", idx === rIdx));

        // Sync 5-stage Closed-Loop Runtime Flow Schematic above #h7-diagram
        const activeRfSteps = rIdx === 0 ? [0, 1] : rIdx === 1 ? [2, 3] : rIdx === 2 ? [3, 4] : [0, 4];
        rfNodes.forEach((n, idx) => n.classList.toggle("is-on", activeRfSteps.includes(idx)));
        if (rfLoopTop) rfLoopTop.classList.toggle("is-on", rIdx === 3);
        if (rfLoopBot) rfLoopBot.classList.toggle("is-on", rIdx === 2 || rIdx === 3);

        // Mutual Exclusion: One System ACTIVE, the other smoothly fades to GRAY DORMANT
        rowSys1.classList.toggle("dormant", !s1On);
        rowSys2.classList.toggle("dormant", s1On);

        if (s1On) {
          s1Pill.className = "h7-state-pill active-act";
          s1Pill.innerHTML = `<i></i>${zh ? "运行中" : "ACTIVE"}`;
          s2Pill.className = "h7-state-pill sleep";
          s2Pill.innerHTML = `<i></i>${zh ? "灰色待机" : "STANDBY"}`;
        } else {
          s1Pill.className = "h7-state-pill sleep";
          s1Pill.innerHTML = `<i></i>${zh ? "暂停保持" : "PAUSED"}`;
          s2Pill.className = "h7-state-pill active-agent";
          s2Pill.innerHTML = `<i></i>${zh ? "短暂校准" : "CALIBRATING"}`;
        }

        if (activeSummary) activeSummary.textContent = zh ? ph.summaryZh : ph.summaryEn;
        if (bridgePill) {
          bridgePill.className = `h7-bridge-pill ${ph.bridgeMode}`;
          bridgePill.textContent = zh ? ph.bridgeZh : ph.bridgeEn;
          renderMath(bridgePill);
        }

        s1Badge.textContent = ph.s1Badge;
        s1ObsCap.textContent = zh ? ph.s1ObsZh : ph.s1ObsEn;
        s1Think.textContent = zh ? ph.s1ThinkZh : ph.s1ThinkEn;
        renderMath(s1Think);
        s1Code.textContent = ph.s1Code;
        s1Tag.textContent = zh ? ph.s1TagZh : ph.s1TagEn;
        s1VizNote.textContent = ph.s1VizNote;
        s1ChipAct.classList.toggle("on", s1On);
        exSys1.classList.toggle("on", s1On);

        sceneBadge.textContent = ph.s2Badge;
        obsCapEl.textContent = zh ? ph.s2ObsZh : ph.s2ObsEn;
        exTag.textContent = zh ? ph.s2TagZh : ph.s2TagEn;
        cxRecent.textContent = zh ? ph.recentZh : ph.recentEn;
        renderMath(cxRecent);

        if (s1On) {
          thinkEl.textContent = zh ? ph.s2ThinkZh : ph.s2ThinkEn;
          thinkEl.classList.remove("ty-caret");
          renderMath(thinkEl);
          codeEl.textContent = ph.s2Code;
          codeEl.classList.remove("ty-caret");
        }

        toolChips.forEach((c) => {
          const tm = c.getAttribute("data-tool");
          const activeTool = !s1On && (tm === ph.s2Tool || (ph.s2Tool === "move_pose" && tm === "handoff"));
          c.classList.toggle("on", activeTool);
        });

        vizGround.setAttribute("opacity", ph.s2Viz === "ground" ? "1" : "0");
        vizIk.setAttribute("opacity", ph.s2Viz === "ik" ? "1" : "0");
        vizHandoff.setAttribute("opacity", ph.s2Viz === "handoff" ? "1" : "0");
      }

      const spans = [[0, 2200], [2200, 5000], [5000, 7600], [7600, 10200]];
      headSpans.forEach((sp, i) => {
        sp.style.setProperty("--p", win(t, spans[i][0], spans[i][1]).toFixed(3));
        sp.style.setProperty("--po", "1");
      });

      // Scanlines only on the ACTIVE system
      const kScan = win(t, 200, 1900);
      scanSys1.style.top = (kScan * 100).toFixed(1) + "%";
      scanSys1.style.opacity = s1On && kScan > 0 && kScan < 1 ? "1" : "0";
      scanOurs.style.top = (kScan * 100).toFixed(1) + "%";
      scanOurs.style.opacity = !s1On && kScan > 0 && kScan < 1 ? "1" : "0";

      s1ChipMon.classList.toggle("on", rIdx === 0 && t > 3800);

      if (sys1Dot && s1On) {
        const kDot = (ms % 3200) / 3200;
        sys1Dot.setAttribute("cx", (16 + 126 * kDot).toFixed(1));
        sys1Dot.setAttribute("cy", (36 - 10 * Math.sin(kDot * Math.PI * 2)).toFixed(1));
      }

      // System 1 Arm Animation:
      // Phase 0: VLA approaches red block -> misses off-center & stalls
      // Phase 3: VLA resumes from calibrated pre-grasp [139,76], descends & grasps [139,88], lifts over distractor, stacks on blue block [34,78]
      if (rIdx === 3) {
        const pPre = { j2: [80, 45], ee: [139, 76], block: [128, 96] };
        const pGrasp = { j2: [82, 52], ee: [139, 88], block: [128, 96] };
        const pApex = { j2: [58, 36], ee: [86, 52], block: [75, 60] };
        const pDone = ph.s1Arm;
        if (t < 3200) {
          setArm(s1L1, s1J2, s1L2, s1EE, s1RedBlock, pPre, pGrasp, ease(win(t, 900, 3000)));
        } else if (t < 6200) {
          setArm(s1L1, s1J2, s1L2, s1EE, s1RedBlock, pGrasp, pApex, ease(win(t, 3200, 6000)));
        } else {
          setArm(s1L1, s1J2, s1L2, s1EE, s1RedBlock, pApex, pDone, ease(win(t, 6200, 8800)));
        }
      } else {
        const s1ArmK = ease(win(t, 1600, 6800));
        setArm(s1L1, s1J2, s1L2, s1EE, s1RedBlock, rIdx === 0 ? { j2: [60, 42], ee: [92, 62], block: [128, 96] } : prev.s1Arm, ph.s1Arm, s1ArmK);
      }
      s1StallRing.setAttribute("opacity", (ph.s1Arm.stall * win(t, 4200, 5800)).toFixed(2));
      s1DoneBadge.setAttribute("opacity", (ph.s1Arm.done * win(t, 7800, 9200)).toFixed(2));

      // System 2 rationale & JSON typewriter (only during active System 2 phases; System 1 standby already rendered w/ KaTeX)
      const s2ThinkFull = zh ? ph.s2ThinkZh : ph.s2ThinkEn;
      if (!s1On) {
        const kThink = win(t, 1400, 4800);
        thinkEl.textContent = s2ThinkFull.slice(0, Math.round(kThink * s2ThinkFull.length));
        thinkEl.classList.toggle("ty-caret", kThink > 0 && kThink < 1);
        const kCode = win(t, 4600, 7400);
        codeEl.textContent = ph.s2Code.slice(0, Math.round(kCode * ph.s2Code.length));
        codeEl.classList.toggle("ty-caret", kCode > 0 && kCode < 1);
      }

      exOurs.classList.toggle("on", !s1On && t >= 6600);

      // VIZ B pre-grasp alignment curve M44 36 Q78 16 116 24
      if (ikCur && ph.s2Viz === "ik") {
        const kIk = ease(win(t, 5600, 9200));
        const om = 1 - kIk;
        const x = 44 * om * om + 2 * 78 * om * kIk + 116 * kIk * kIk;
        const y = 36 * om * om + 2 * 16 * om * kIk + 24 * kIk * kIk;
        ikCur.setAttribute("cx", x.toFixed(1));
        ikCur.setAttribute("cy", y.toFixed(1));
      }

      const s2ArmK = ease(win(t, 5400, 9200));
      setArm(armL1, armJ2, armL2, armEE, s2RedBlock, prev.s2Arm, ph.s2Arm, s2ArmK);
      sceneHull.setAttribute("opacity", (ph.s2Arm.hull * win(t, 1200, 2600)).toFixed(2));
      sceneArrow.setAttribute("opacity", (ph.s2Arm.arrow * win(t, 1200, 2600)).toFixed(2));
      sceneHandoff.setAttribute("opacity", (ph.s2Arm.handoff * win(t, 800, 2000)).toFixed(2));
    }

    function loop(ts) {
      if (!paused && inView && !document.hidden) {
        if (lastTs !== null) elapsed += Math.min(ts - lastTs, 80);
        lastTs = ts;
        render(elapsed);
      } else {
        lastTs = null;
      }
      requestAnimationFrame(loop);
    }

    roundBtns.forEach((b) => b.addEventListener("click", () => {
      elapsed = parseInt(b.getAttribute("data-round"), 10) * PHASE_DUR + (paused ? 5200 : 120);
      render(elapsed);
    }));
    rfNodes.forEach((n) => n.addEventListener("click", () => {
      const targetRound = parseInt(n.getAttribute("data-jump-round") || "0", 10);
      elapsed = targetRound * PHASE_DUR + (paused ? 5200 : 120);
      render(elapsed);
    }));

    function syncToggleText() {
      if (!toggleBtn) return;
      const zh = isZh();
      toggleBtn.textContent = paused
        ? (zh ? "播放动画" : "Play animation")
        : (zh ? "暂停动画" : "Pause animation");
      toggleBtn.setAttribute("aria-pressed", String(paused));
    }
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => { paused = !paused; syncToggleText(); render(elapsed); });
      syncToggleText();
    }
    if (window.FERMATA_I18N) {
      window.FERMATA_I18N.onChange(() => { syncToggleText(); render(elapsed); });
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => { inView = es[0].isIntersecting; }, { threshold: 0.1 }).observe(root);
    }

    render(paused ? 5200 : 0);
    requestAnimationFrame(loop);
  }

  /* ========================================================================
     6. ANIMATED EXPLANATORY DIAGRAM #2: 3-PANEL SCROLL SCHEMATIC (.pp4)
     ======================================================================== */
  function setupPP4Diagram() {
    const grid = document.getElementById("pp4-grid");
    if (!grid) return;

    const animEls = Array.from(grid.querySelectorAll("[data-a]"));
    const replayBtn = document.getElementById("pp4-replay");
    const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
    const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
    const maxT = animEls.reduce((m, el) => Math.max(m, +el.getAttribute("data-b")), 4100);
    let rafId = 0;

    function applyAt(t) {
      animEls.forEach((el) => {
        const a = +el.getAttribute("data-a");
        const b = +el.getAttribute("data-b");
        const k = ease(clamp((t - a) / (b - a)));
        if (el.classList.contains("pp4-anim-path")) {
          el.style.strokeDasharray = "1 2";
          el.style.strokeDashoffset = String((1 - k).toFixed(4));
        } else if (el.classList.contains("pp4-bar")) {
          el.setAttribute("width", (Math.max(0.01, k) * +el.getAttribute("data-w")).toFixed(2));
        } else {
          el.style.opacity = k.toFixed(3);
        }
      });
    }

    function play() {
      if (reduceMotion) { applyAt(maxT); return; }
      cancelAnimationFrame(rafId);
      const t0 = performance.now();
      const step = (now) => {
        const dt = now - t0;
        applyAt(Math.min(dt, maxT));
        if (dt < maxT) rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    }

    if (replayBtn) replayBtn.addEventListener("click", play);
    if (reduceMotion || !("IntersectionObserver" in window)) { applyAt(maxT); return; }

    applyAt(0);
    new IntersectionObserver(
      (es) => {
        const en = es[0];
        if (!en.isIntersecting) { cancelAnimationFrame(rafId); applyAt(0); }
        else if (en.intersectionRatio >= 0.25) play();
      },
      { threshold: [0, 0.25] }
    ).observe(grid);
  }

  /* ========================================================================
     7. INTERACTIVE PARETO FRONTIER + LAMBDA SLIDER
     ======================================================================== */
  function setupPareto() {
    const svg = document.getElementById("pareto-svg");
    const slider = document.getElementById("lam-slider");
    if (!svg || !slider) return;

    const PARETO = [
      { lam: 0.005, tag: "λ = 0.005 (Pure ACT)", tex: "\\(\\lambda = 0.005\\) (Pure ACT)", sr: 69.33, t: 121.79, intv: 0.0, harm: 0.0 },
      { lam: 0.0035, tag: "λ = 0.0035", tex: "\\(\\lambda = 0.0035\\)", sr: 69.96, t: 121.85, intv: 0.63, harm: 0.0 },
      { lam: 0.002, tag: "λ = 0.002 (Conservative)", tex: "\\(\\lambda = 0.002\\) (Conservative)", sr: 74.16, t: 125.23, intv: 5.67, harm: 0.0 },
      { lam: 0.0012, tag: "λ_high = 0.0012 (Elbow)", tex: "\\(\\lambda_{\\mathrm{high}} = 0.0012\\) (Elbow)", sr: 81.51, t: 128.60, intv: 14.29, harm: 0.0 },
      { lam: 0.0008, tag: "λ = 0.0008", tex: "\\(\\lambda = 0.0008\\)", sr: 82.98, t: 136.61, intv: 17.23, harm: 0.0 },
      { lam: 0.0005, tag: "λ = 0.0005", tex: "\\(\\lambda = 0.0005\\)", sr: 83.19, t: 145.36, intv: 19.96, harm: 0.0 },
      { lam: 0.0003, tag: "λ* = 0.0003 (Default)", tex: "\\(\\lambda^* = 0.0003\\) (Default)", sr: 83.40, t: 150.89, intv: 22.69, harm: 0.0 },
      { lam: 0.0002, tag: "λ = 0.0002", tex: "\\(\\lambda = 0.0002\\)", sr: 84.03, t: 162.26, intv: 26.47, harm: 0.0 },
      { lam: 0.0001, tag: "λ = 0.0001", tex: "\\(\\lambda = 0.0001\\)", sr: 84.87, t: 165.12, intv: 28.57, harm: 0.0 },
      { lam: 0.0, tag: "λ = 0.0 (Accuracy-First)", tex: "\\(\\lambda = 0.0\\) (Accuracy-First)", sr: 84.87, t: 166.43, intv: 29.20, harm: 0.0 }
    ];
    const KIN = [
      { t: 121.79, sr: 69.33 }, { t: 125.2, sr: 69.33 }, { t: 128.6, sr: 75.63 },
      { t: 138.0, sr: 79.2 }, { t: 145.0, sr: 82.4 }, { t: 150.27, sr: 83.40 }, { t: 166.4, sr: 83.82 }
    ];
    const BASELINES = [
      { name: "Micro-Nudge", sr: 71.01, t: 119.82, harm: 0.0, color: "#2563EB", dx: 6, dy: -12 },
      { name: "Matched-Rate Random", sr: 79.85, t: 169.72, harm: 0.79, color: "#475569", dx: 10, dy: 4 },
      { name: "Chunk Dispersion", sr: 75.63, t: 191.90, harm: 1.21, color: "#F59E0B", dx: -10, dy: -11 },
      { name: "Rule Router", sr: 86.34, t: 200.49, harm: 1.21, color: "#EF4444", dx: -14, dy: -11 }
    ];

    const px = (t) => 56 + ((t - 115) / 90) * (788 - 56);
    const py = (sr) => 248 - ((sr - 65) / 24) * (248 - 24);
    const NS = "http://www.w3.org/2000/svg";
    const mk = (tag, attrs) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    };

    const pStr = PARETO.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.t).toFixed(1)} ${py(p.sr).toFixed(1)}`).join(" ");
    document.getElementById("pareto-main").setAttribute("d", pStr);
    document.getElementById("pareto-area").setAttribute(
      "d",
      `${pStr} L${px(PARETO[PARETO.length - 1].t).toFixed(1)} 248 L${px(PARETO[0].t).toFixed(1)} 248 Z`
    );
    document.getElementById("pareto-kin").setAttribute(
      "d",
      KIN.map((p, i) => `${i === 0 ? "M" : "L"}${px(p.t).toFixed(1)} ${py(p.sr).toFixed(1)}`).join(" ")
    );

    const ptsGroup = document.getElementById("pareto-points");
    const activeGroup = document.getElementById("pareto-active");

    BASELINES.forEach((b) => {
      const cx = px(b.t), cy = py(b.sr);
      ptsGroup.appendChild(mk("rect", {
        x: (cx - 4.5).toFixed(1), y: (cy - 4.5).toFixed(1), width: "9", height: "9", rx: "2.5",
        fill: b.color, stroke: "#fff", "stroke-width": "1.3",
        "data-tv": `${b.sr.toFixed(1)}% · ${b.t.toFixed(1)} s`, "data-tl": b.name,
        "data-tc": b.color, "data-tn": `Nominal harm: ${b.harm.toFixed(2)}%`
      }));
      const lbl = mk("text", { x: (cx + b.dx).toFixed(1), y: (cy + b.dy).toFixed(1), "font-size": "10.5", fill: "#475569", "text-anchor": b.dx < 0 ? "end" : "start" });
      lbl.textContent = b.name;
      ptsGroup.appendChild(lbl);
    });

    PARETO.forEach((p, idx) => {
      const c = mk("circle", {
        cx: px(p.t).toFixed(1), cy: py(p.sr).toFixed(1), r: idx === 3 || idx === 6 || idx === 9 ? "5.4" : "4.2",
        fill: "#5B4BFF", stroke: "#fff", "stroke-width": "1.6", style: "cursor:pointer",
        "data-tv": `${p.sr.toFixed(1)}% SR · ${p.t.toFixed(1)} s`, "data-tl": `Fermata (${p.tex || p.tag})`,
        "data-tc": "#5B4BFF", "data-tn": `Interv. ${p.intv.toFixed(1)}% · Nominal harm 0.0%`
      });
      c.addEventListener("click", () => { slider.value = String(idx); selectLam(idx); });
      ptsGroup.appendChild(c);
    });

    const elbowX = px(128.6);
    ptsGroup.appendChild(mk("line", { x1: elbowX, y1: py(75.63) - 4, x2: elbowX, y2: py(81.51) + 6, stroke: "#3E2FD6", "stroke-width": "1.5", "stroke-dasharray": "2 2" }));
    const gTxt = mk("text", {
      x: elbowX + 8, y: (py(81.51) + py(75.63)) / 2 + 4, "font-size": "11", "font-weight": "700",
      fill: "#3E2FD6", stroke: "#FFFFFF", "stroke-width": "4", "paint-order": "stroke"
    });
    gTxt.innerHTML = '+5.9 pp w/ <tspan font-style="italic">H</tspan><tspan dy="2.5" font-size="8">t</tspan><tspan dy="-5.2" font-size="8">a</tspan>';
    ptsGroup.appendChild(gTxt);

    const elVal = document.getElementById("lam-val");
    const elSr = document.getElementById("lam-sr");
    const elTime = document.getElementById("lam-time");
    const elInt = document.getElementById("lam-int");
    const elHarm = document.getElementById("lam-harm");

    function selectLam(idx) {
      const p = PARETO[idx];
      elVal.textContent = p.tex || p.tag;
      if (window.renderFermataMath) window.renderFermataMath(elVal);
      elSr.textContent = p.sr.toFixed(1) + "%";
      elTime.textContent = p.t.toFixed(1) + " s";
      elInt.textContent = p.intv.toFixed(1) + "%";
      elHarm.textContent = p.harm.toFixed(1) + "%";

      const cx = px(p.t), cy = py(p.sr);
      activeGroup.innerHTML = "";
      activeGroup.appendChild(mk("circle", { cx, cy, r: "13", fill: "rgba(91,75,255,.18)" }));
      activeGroup.appendChild(mk("circle", { cx, cy, r: "6.5", fill: "#5B4BFF", stroke: "#fff", "stroke-width": "2" }));
      const tag = mk("text", { x: Math.min(755, Math.max(95, cx)).toFixed(1), y: (cy - 16).toFixed(1), "text-anchor": "middle", "font-size": "11.5", "font-weight": "700", fill: "#3E2FD6" });
      tag.textContent = `${p.sr.toFixed(1)}% @ ${p.t.toFixed(1)}s`;
      activeGroup.appendChild(tag);
    }

    slider.addEventListener("input", () => selectLam(parseInt(slider.value, 10)));
    selectLam(6);
    bindTooltips(svg);
  }

  /* ========================================================================
     8. MINIMALIST FERMATA MUSICAL SCORE NAVIGATION (#reading-compass)
     ======================================================================== */
  function setupReadingCompass() {
    const nav = document.getElementById("reading-compass");
    const svg = document.getElementById("score-svg");
    const measuresG = document.getElementById("score-measures");
    const slurEl = document.getElementById("score-slur");
    const progLine = document.getElementById("score-prog-line");
    const playhead = document.getElementById("score-playhead");
    const notesG = document.getElementById("score-notes");
    const fermataHold = document.getElementById("score-fermata-hold");
    const labelsOl = document.getElementById("score-labels");
    const pctEl = document.getElementById("compass-pct");
    if (!nav || !svg || !notesG || !labelsOl) return;

    // 8 Sections placed along a subtle ascending-and-resolving melodic contour across the 5 staff lines
    // Staff line x positions: 9.0, 14.5, 20.0, 25.5, 31.0 (spaces at 11.75, 17.25, 22.75, 28.25)
    const STAGES = [
      { id: "top",        en: "Cover",         zh: "视频封面",  nx: 14.5 },
      { id: "overview",   en: "Overview",      zh: "概览与图 1", nx: 20.0 },
      { id: "method",     en: "Method",        zh: "架构与图 2", nx: 22.75 },
      { id: "forking",    en: "State Forking", zh: "状态分叉",  nx: 25.5 },
      { id: "routing",    en: "Routing",       zh: "路由与发现", nx: 28.25 },
      { id: "benchmarks", en: "Benchmarks",    zh: "核心指标",  nx: 25.5 },
      { id: "realworld",  en: "Real Robot",    zh: "真机演示",  nx: 22.75 },
      { id: "bibtex",     en: "BibTeX",        zh: "论文引用",  nx: 20.0 }
    ];
    const Y0 = 26, Y1 = 254;
    const sections = STAGES
      .map((st, i) => ({
        ...st,
        el: document.getElementById(st.id),
        idx: i,
        ny: Y0 + (i / (STAGES.length - 1)) * (Y1 - Y0)
      }))
      .filter((s) => s.el);
    if (!sections.length) return;

    const DARK_SECS = new Set(["top", "realworld"]);
    const NS = "http://www.w3.org/2000/svg";
    const mk = (tag, attrs) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    };

    // 1. Subtle horizontal measure barlines between phrase groups + melodic contour curve
    if (measuresG) {
      measuresG.innerHTML = "";
      [1, 3, 5, 6].forEach((idxAfter) => {
        if (!sections[idxAfter] || !sections[idxAfter + 1]) return;
        const my = (sections[idxAfter].ny + sections[idxAfter + 1].ny) * 0.5;
        measuresG.appendChild(mk("line", { class: "s-mbar", x1: "9", y1: my.toFixed(1), x2: "31", y2: my.toFixed(1) }));
      });
    }
    if (slurEl) {
      const pts = sections.map((s) => [s.nx, s.ny]);
      let dStr = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const my = ((pts[i - 1][1] + pts[i][1]) * 0.5).toFixed(1);
        dStr += ` C ${pts[i - 1][0].toFixed(1)} ${my}, ${pts[i][0].toFixed(1)} ${my}, ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)}`;
      }
      slurEl.setAttribute("d", dStr);
    }

    // 2. Render 8 Engraved Musical Noteheads & Aligned Clickable Labels
    notesG.innerHTML = "";
    labelsOl.innerHTML = "";
    let activeIdx = 0;

    const noteEls = [];
    const labelEls = [];

    sections.forEach((sec, i) => {
      const g = mk("g", {
        class: i === 0 ? "s-note active" : "s-note",
        transform: `translate(${sec.nx.toFixed(2)} ${sec.ny.toFixed(2)})`,
        role: "button",
        tabindex: "0",
        "aria-label": sec.en
      });
      // Generous invisible touch/click hit area
      g.appendChild(mk("circle", { class: "s-note-hit", cx: "0", cy: "0", r: "11" }));
      // Delicate engraved downward stem on left of notehead (authentic music engraving — leaves top clear for Fermata 𝄐!)
      g.appendChild(mk("line", { class: "s-note-stem", x1: "-3.9", y1: "0.8", x2: "-3.9", y2: "13.0" }));
      // Classic slightly-tilted oval sheet-music notehead
      g.appendChild(mk("ellipse", { class: "s-note-head", cx: "0", cy: "0", rx: "4.4", ry: "3.1", transform: "rotate(-22)" }));

      const go = (e) => {
        if (e) e.preventDefault();
        sec.el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      };
      g.addEventListener("click", go);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(e); });
      notesG.appendChild(g);
      noteEls.push(g);

      const li = document.createElement("li");
      li.style.top = sec.ny.toFixed(1) + "px";
      const a = document.createElement("a");
      a.className = i === 0 ? "score-lbl active" : "score-lbl";
      a.href = `#${sec.id}`;
      a.textContent = isZh() ? sec.zh : sec.en;
      a.addEventListener("click", go);
      li.appendChild(a);
      labelsOl.appendChild(li);
      labelEls.push(a);
    });

    function syncLabels() {
      const zh = isZh();
      sections.forEach((sec, i) => {
        if (labelEls[i]) labelEls[i].textContent = zh ? sec.zh : sec.en;
      });
    }

    // 3. Smooth vertical drag scrubbing right on the 5-line musical staff!
    let dragging = false;
    function scrubFromClientY(clientY) {
      const r = svg.getBoundingClientRect();
      const yLocal = ((clientY - r.top) / Math.max(1, r.height)) * 288;
      const frac = Math.max(0, Math.min(1, (yLocal - 10) / (274 - 10)));
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: frac * docH, behavior: "auto" });
    }
    svg.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest(".s-note")) return;
      dragging = true;
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      scrubFromClientY(e.clientY);
    });
    svg.addEventListener("pointermove", (e) => {
      if (dragging) scrubFromClientY(e.clientY);
    });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);

    // 4. Scroll-Spy + Gliding Fermata Hold Arc + Dark/Light Contrast Adaptation
    let rafId = 0;
    function update() {
      rafId = 0;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const frac = Math.max(0, Math.min(1, window.scrollY / docH));
      const py = 10 + frac * (274 - 10);

      if (progLine) progLine.setAttribute("y2", py.toFixed(1));
      if (playhead) playhead.setAttribute("cy", py.toFixed(1));
      if (pctEl) pctEl.textContent = `${Math.round(frac * 100)}%`;

      const focalY = window.innerHeight * 0.36;
      let aIdx = 0;
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 28) {
        aIdx = sections.length - 1;
      } else {
        for (let i = 0; i < sections.length; i++) {
          if (sections[i].el.getBoundingClientRect().top <= focalY) aIdx = i;
        }
      }
      activeIdx = aIdx;

      noteEls.forEach((g, i) => {
        g.classList.toggle("active", i === aIdx);
        g.classList.toggle("done", i < aIdx);
      });
      labelEls.forEach((a, i) => {
        a.classList.toggle("active", i === aIdx);
        a.classList.toggle("done", i < aIdx);
      });

      // Glide the Fermata Hold Arc (𝄐) directly above the active chapter's musical note!
      const cur = sections[aIdx];
      if (fermataHold && cur) {
        fermataHold.setAttribute("transform", `translate(${cur.nx.toFixed(2)} ${cur.ny.toFixed(2)})`);
      }

      const midY = window.innerHeight * 0.5;
      const onDark = sections.some((s) => {
        if (!DARK_SECS.has(s.id)) return false;
        const r = s.el.getBoundingClientRect();
        return r.top <= midY && r.bottom >= midY;
      });
      nav.classList.toggle("on-dark", onDark);
    }

    function schedule() {
      if (!rafId) rafId = requestAnimationFrame(update);
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    if (window.FERMATA_I18N) window.FERMATA_I18N.onChange(syncLabels);
    syncLabels();
    update();
  }

  /* ========================================================================
     8B. CLICK-TO-ZOOM PAPER FIGURE LIGHTBOX (FIG. 1 & FIG. 2)
     ======================================================================== */
  function setupFigureLightbox() {
    const lb = document.getElementById("fig-lightbox");
    const lbImg = document.getElementById("fig-lb-img");
    const lbCap = document.getElementById("fig-lb-cap");
    const lbClose = document.getElementById("fig-lb-close");
    if (!lb || !lbImg) return;

    function closeLb() {
      lb.hidden = true;
      document.body.style.overflow = "";
    }

    document.querySelectorAll(".zoomable-fig").forEach((img) => {
      img.addEventListener("click", () => {
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt || "";
        const fig = img.closest("figure");
        const cap = fig ? fig.querySelector("figcaption") : null;
        if (lbCap) lbCap.innerHTML = cap ? cap.innerHTML : "";
        lb.hidden = false;
        document.body.style.overflow = "hidden";
      });
    });

    lb.addEventListener("click", (e) => {
      if (e.target === lb || e.target === lbClose) closeLb();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lb.hidden) closeLb();
    });
  }

  /* ========================================================================
     9. UNIFIED MULTI-BENCHMARK PERFORMANCE HUB TABS
     ======================================================================== */
  function setupBenchmarkHub() {
    const btns = Array.from(document.querySelectorAll("[data-bench]"));
    const panes = Array.from(document.querySelectorAll(".bench-pane"));
    const sub = document.getElementById("bench-subtitle");
    if (!btns.length) return;

    const SUBS = {
      rt50: "10,000 episodes · Frozen 4B StarVLA-OFT backbone (Y-axis: 70–100%)",
      rt10: "Key bottleneck tasks + 10-task Bottleneck Avg (396 eps) & 4-task Nominal Avg (80 eps)",
      dojo: "2,100 episodes across 42 bimanual tasks · Frozen WALL-OSS-1.0-lite",
      libero: "Single-arm Franka robustness · Frozen StarVLA (+4.93 pp on both)"
    };

    btns.forEach((btn) => btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-bench");
      btns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      if (sub) sub.textContent = SUBS[key] || "";
      panes.forEach((p) => {
        const show = p.getAttribute("data-pane") === key;
        p.hidden = !show;
        if (show && !reduceMotion) {
          const chart = p.querySelector(".cc");
          if (chart) {
            chart.classList.remove("in");
            void chart.offsetWidth;
            requestAnimationFrame(() => {
              chart.classList.add("in");
              animateBarNumbers(chart);
            });
          }
        }
      });
    }));
  }

  /* ========================================================================
     10. APPLE ML-AMP x FERMATA INTERACTIVE LIVE LOGIC STUDIO
     ======================================================================== */
  function setupAmpStudio() {
    const studio = document.getElementById("amp-studio");
    const video = document.getElementById("amp-video");
    if (!studio || !video) return;

    const MODE_COLORS = {
      ACT: "#3B82F6",
      ROUTER: "#7C6EFF",
      AGENT: "#F59E0B",
      OK: "#10B981"
    };
    const MODE_BADGE = {
      ACT: "SYSTEM 1 · ACT",
      ROUTER: "ENDOGENOUS ROUTER · \\(\\boldsymbol{H}_t^a\\) (0.0 MS)",
      AGENT: "SYSTEM 2 · AGENT (GATED LORA ON)",
      OK: "GUARDED HANDOFF → ACT RESTORED"
    };
    const MODE_BADGE_ZH = {
      ACT: "SYSTEM 1 · 原生 ACT",
      ROUTER: "内生模式路由 · \\(\\boldsymbol{H}_t^a\\)（0.0 ms 复用）",
      AGENT: "SYSTEM 2 · AGENT 介入（门控 LoRA）",
      OK: "守护交接 → 无损回归 ACT"
    };
    const VLM_SUB = {
      ACT: "System 1 · ACT (LoRA bypassed)",
      ROUTER: "Endogenous Router · reusing cached \\(\\boldsymbol{H}_t^a\\)",
      AGENT: "System 2 · AGENT (Gated LoRA \\(r=32\\) ON)",
      OK: "System 1 · ACT restored"
    };
    const VLM_SUB_ZH = {
      ACT: "System 1 · ACT（物理旁路 LoRA）",
      ROUTER: "内生路由器 · 零重编码复用 \\(\\boldsymbol{H}_t^a\\) 隐特征",
      AGENT: "System 2 · AGENT（开启门控 LoRA \\(r=32\\)）",
      OK: "System 1 · 已无损恢复原生 ACT"
    };
    const SPEEDS = [0.5, 1.0, 2.0, 4.0];

    const STUDIO_EPS = {
      stackblock: {
        src: VIDEO_MANIFEST.demows_stackblock_3cam || "videos_web/demows_stackblock_3cam.mp4",
        logicMp4: VIDEO_MANIFEST.logic_stackblock || "videos_demo/fermata_logic_stack_block.mp4",
        logicMp4Zh: VIDEO_MANIFEST.logic_stackblock_zh || "videos_demo/fermata_logic_stack_block_zh.mp4",
        telemKey: "stackblock",
        defaultSpeedIdx: 1,
        prompt: "“Stack the red block onto the blue block”",
        promptZh: "「将红色方块叠放到蓝色方块上方」",
        reticle: { left: "65%", top: "62%", tag: "red block · [+0.479, -0.143, +0.175]", tagZh: "红色方块 · [+0.479, -0.143, +0.175]" },
        stages: [
          { f0: 0.000, f1: 0.092, mode: "ACT", isThinking: false, title: "System 1 · VLA Stalls on Yellow Block", titleZh: "System 1 · VLA 在黄色干扰块处停滞", node: "vlm", edge: "io", chip: null,
            kicker: "SYSTEM 1 · FROZEN VLA PRIMARY", kickerZh: "SYSTEM 1 · 冻结 VLA 主导执行",
            say: "Frozen 25 Hz VLA steers over the patterned cloth with LoRA bypassed, then stalls hovering above the yellow distractor cube.",
            sayZh: "冻结 25 Hz VLA 在物理旁路 LoRA 下自主运行，受桌布与干扰物影响停滞于黄色方块正上方。",
            code: 'W(ACT) = W_frozen   # adapter disabled\nA_t = h_phi(H_t^a)  # 25 Hz chunk stream\nmonitor(g_t=0->1)   # stalled over yellow',
            rcpt: "✓ VLA STREAM · stalled near yellow distractor", rcptZh: "✓ VLA 执行流 · 黄色干扰块处触发停滞" },
          { f0: 0.092, f1: 0.142, mode: "ROUTER", isThinking: true, title: "Fermata Pause · Router Catches Stall", titleZh: "Fermata 暂停 · 路由捕获停滞并扫描腕部", node: "vlm", edge: "tc", chip: null,
            kicker: "FERMATA HOLD · ENDOGENOUS ROUTER (0.0 MS)", kickerZh: "FERMATA 暂停保持 · 内生路由复用 \\(\\boldsymbol{H}_t^a\\)",
            say: "Robot pauses in a Fermata hold (\\(g_t = 1\\)). Endogenous router reuses cached \\(\\boldsymbol{H}_t^a\\) with zero re-encoding and activates Lite Harness.",
            sayZh: "机械臂进入 Fermata 暂停保持（\\(g_t = 1\\)）；路由器零开销复用隐特征 \\(\\boldsymbol{H}_t^a\\)，唤醒 Lite Harness 检查腕部画面。",
            code: 'g_t = 1             # quasi-static stall\nA_lam(z_t) = 0.172  > tau_lam* (0.140)\nswitch_mode(ACT -> AGENT)  # Fermata hold',
            rcpt: "✓ FERMATA PAUSE · \\(\\boldsymbol{H}_t^a\\) reused (0.0 ms) · wrist scan", rcptZh: "✓ 暂停保持生效 · 复用 \\(\\boldsymbol{H}_t^a\\) · 腕部扫描中" },
          { f0: 0.142, f1: 0.240, mode: "AGENT", isThinking: true, title: "Lite Harness · Wrist 3D Ground & Align", titleZh: "Lite Harness · 腕部 3D 定位与预抓纠偏", node: "harness", edge: "tc", chip: "ground",
            kicker: "LITE HARNESS · PAUSED WRIST 3D VISUALIZATION", kickerZh: "LITE HARNESS · 暂停态腕部 3D 可视化",
            say: "While paused, Lite Harness rejects the yellow distractor, segments the red target in 3D on the wrist camera, and plans the short pre-grasp shift.",
            sayZh: "暂停期间，Lite Harness 剔除下方黄色干扰块，在腕部视角高亮重建红块 3D 目标并规划短距预抓纠偏向量。",
            code: 'ground("red block") -> [0.479,-0.143,0.175]\nreject("yellow distractor")  # off-target\nplan_align(delta_xy=[-10.0, -8.7] cm)',
            rcpt: "✓ WRIST 3D GROUNDED · red target 0.96 · yellow rejected", rcptZh: "✓ 腕部 3D 定位完成 · 红块 0.96 ✓ · 黄色干扰已剔除" },
          { f0: 0.240, f1: 0.357, mode: "AGENT", isThinking: false, title: "Brief Calibration → Handoff to VLA", titleZh: "短距预抓校准 → 立即交还 VLA", node: "harness", edge: "io", chip: "ik",
            kicker: "BRIEF PRE-GRASP SHIFT → GUARDED HANDOFF", kickerZh: "短距预抓移位 → 立即守护交还 VLA",
            say: "Executes the short horizontal shift off the yellow block onto the red block center, then immediately calls handoff(direct_keep) back to VLA.",
            sayZh: "执行短距水平移位离开黄块、对准红块正上方适合夹取的预抓位，随即调用 handoff(direct_keep) 交还 VLA。",
            code: 'move_pose(pre_grasp_xyz, ik="14cand")\nhandoff(mode="direct_keep", flush=true)\n// LoRA OFF -> returning control to VLA',
            rcpt: "✓ HANDOFF → VLA · centered above red block · LoRA OFF", rcptZh: "✓ 交还 VLA ✓ · 已居中对准红块正上方 · 关闭 LoRA" },
          { f0: 0.357, f1: 0.899, mode: "ACT", isThinking: false, title: "System 1 · VLA Grasps, Lifts & Aligns", titleZh: "System 1 · VLA 自主抓取、搬运与对准蓝块", node: "vlm", edge: "io", chip: null,
            kicker: "SYSTEM 1 · FROZEN VLA RESUMED", kickerZh: "SYSTEM 1 · 冻结 25 Hz VLA 主导后续全程",
            say: "With AGENT sleeping (0 ms overhead), frozen 25 Hz VLA descends cleanly, grasps the red block (46.4 mm), carries it across, and aligns above blue.",
            sayZh: "AGENT 退回休眠（零开销），冻结 25 Hz VLA 自主下探夹紧红块（46.4 mm）、平稳搬运并精准对准蓝色方块正上方。",
            code: 'W(ACT) = W_frozen   # 83% motion by VLA\nA_t = h_phi(H_t^a)  # grasp -> lift -> carry\n// jaw 85.0 -> 46.4 mm',
            rcpt: "✓ VLA RESUMED · 83% motion by frozen VLA · jaw 46.4 mm", rcptZh: "✓ VLA 自主执行 · 83% 动作由冻结 VLA 主导" },
          { f0: 0.899, f1: 1.010, mode: "OK", isThinking: false, title: "System 1 · VLA Completes Stack ✓", titleZh: "System 1 · VLA 松爪完成红蓝叠放 ✓", node: "robot", edge: "io", chip: "handoff",
            kicker: "COMPLETE · 83% FROZEN VLA / 1 BRIEF CALIBRATION", kickerZh: "任务完成 · 全程仅 1 次短时预抓校准",
            say: "VLA opens jaws (85.0 mm) leaving the red block squarely stacked on the blue block—only one brief Lite Harness calibration needed.",
            sayZh: "VLA 平稳松爪（85.0 mm）将红块稳固叠放于蓝块上方——全程仅调用 1 次短时预抓校准。",
            code: 'W(ACT) = W_frozen   # episode complete\n// 83% VLA · 1 brief Lite Harness hold',
            rcpt: "✓ COMPLETE · jaw 85.0 mm · stacked cleanly ✓", rcptZh: "✓ 叠放完成 · 夹爪 85.0 mm · 红蓝方块平稳叠放" }
        ]
      },
      insertpen: {
        src: VIDEO_MANIFEST.demows_insertpen_3cam || "videos_web/demows_insertpen_3cam.mp4",
        logicMp4: VIDEO_MANIFEST.logic_insertpen || "videos_demo/fermata_logic_insert_pen.mp4",
        logicMp4Zh: VIDEO_MANIFEST.logic_insertpen_zh || "videos_demo/fermata_logic_insert_pen_zh.mp4",
        telemKey: "insertpen",
        defaultSpeedIdx: 1,
        prompt: "“Insert the white marker into the pen holder”",
        promptZh: "「拾取白色马克笔并竖直插入黑色笔筒」",
        reticle: { left: "63%", top: "64%", tag: "white marker · [+0.486, -0.105, +0.162]", tagZh: "白色马克笔 · [+0.486, -0.105, +0.162]" },
        stages: [
          { f0: 0.000, f1: 0.068, mode: "ACT", isThinking: false, title: "System 1 · VLA Approaches Marker", titleZh: "System 1 · VLA 逼近白色马克笔", node: "vlm", edge: "io", chip: null,
            kicker: "SYSTEM 1 · FROZEN VLA PRIMARY", kickerZh: "SYSTEM 1 · 冻结 VLA 主导执行",
            say: "Frozen 25 Hz VLA approaches over the patterned cloth with LoRA bypassed, then pauses above the slim marker at a +40.3° yaw offset.",
            sayZh: "冻结 25 Hz VLA 在物理旁路 LoRA 下平稳逼近，因低对比度桌布在斜向白笔上方 40.3° 偏航错位处停滞。",
            code: 'W(ACT) = W_frozen   # VLA primary control\nA_t = h_phi(H_t^a)  # 25 Hz visuomotor\nmonitor(g_t=0->1)   # yaw stall (+40.3 deg)',
            rcpt: "✓ VLA STREAM · caching \\(\\boldsymbol{H}_t^a\\) · yaw stall", rcptZh: "✓ VLA 执行流 · 缓存 \\(\\boldsymbol{H}_t^a\\) · 触发偏航停滞" },
          { f0: 0.068, f1: 0.109, mode: "ROUTER", isThinking: true, title: "Fermata Pause · Router Catches Yaw Stall", titleZh: "Fermata 暂停 · 路由捕获偏航停滞", node: "vlm", edge: "tc", chip: "stereo",
            kicker: "FERMATA HOLD · ENDOGENOUS ROUTER (0.0 MS)", kickerZh: "FERMATA 暂停保持 · 内生路由复用 \\(\\boldsymbol{H}_t^a\\)",
            say: "Motion holds in a Fermata pause (\\(g_t = 1\\)). Router reuses cached \\(\\boldsymbol{H}_t^a\\) with zero re-encoding and scans the wrist view.",
            sayZh: "机械臂进入 Fermata 暂停保持（\\(g_t = 1\\)）；路由器零开销复用 \\(\\boldsymbol{H}_t^a\\) 并唤醒 Lite Harness 扫描腕部画面。",
            code: 'g_t = 1             # yaw-alignment stall\nA_lam(z_t) = 0.168  > tau_lam* (0.140)\nswitch_mode(ACT -> AGENT)  # Fermata hold',
            rcpt: "✓ FERMATA PAUSE · 0.0 ms feature reuse · wrist scan", rcptZh: "✓ 暂停保持生效 · 0.0 ms 复用 · 腕部扫描" },
          { f0: 0.109, f1: 0.191, mode: "AGENT", isThinking: true, title: "Lite Harness · Wrist 3D Axis & Yaw Plan", titleZh: "Lite Harness · 腕部 3D 轴线与偏航规划", node: "harness", edge: "tc", chip: "ground",
            kicker: "LITE HARNESS · PAUSED WRIST VISUALIZATION", kickerZh: "LITE HARNESS · 暂停态腕部 3D 可视化",
            say: "While paused, Lite Harness extracts the white marker's 3D principal axis on the wrist view and plans a −40.3° wrist yaw alignment.",
            sayZh: "暂停期间，Lite Harness 在腕部视角精准拟合白笔 3D 主轴与朝向盒，规划 −40.3° 短时腕部偏航校准。",
            code: 'ground("white marker") -> [0.486,-0.105,0.162]\nestimate_axis() -> yaw_err = +40.3 deg\nplan_yaw(delta_yaw=-40.3 deg, ik="14cand")',
            rcpt: "✓ WRIST AXIS · marker 0.97 · delta_yaw = −40.3°", rcptZh: "✓ 笔身轴线定位 · 白笔 0.97 ✓ · 规划偏航 −40.3°" },
          { f0: 0.191, f1: 0.269, mode: "AGENT", isThinking: false, title: "Brief Yaw Calibration → Handoff to VLA", titleZh: "短时偏航校准 → 立即交还 VLA", node: "harness", edge: "io", chip: "ik",
            kicker: "BRIEF YAW ROTATION → GUARDED HANDOFF", kickerZh: "短时腕部旋正 → 立即守护交还 VLA",
            say: "Rotates the wrist smoothly from +40.3° to 0° until parallel with the marker shaft, then calls handoff(direct_keep) back to VLA.",
            sayZh: "平稳旋正腕部将夹爪与白笔主轴对齐至 0° 平行，随即调用 handoff(direct_keep) 将控制权无缝交还 VLA。",
            code: 'move_pose(aligned_pre_grasp, ik="14cand")\nhandoff(mode="direct_keep", flush=true)\n// LoRA OFF -> returning control to VLA',
            rcpt: "✓ HANDOFF → VLA · yaw aligned 0° · LoRA OFF", rcptZh: "✓ 交还 VLA ✓ · 偏航已对正 · 立即关闭 LoRA" },
          { f0: 0.269, f1: 0.908, mode: "ACT", isThinking: false, title: "System 1 · VLA Grasps, Pitches & Inserts", titleZh: "System 1 · VLA 自主抓取、翻转并插笔", node: "vlm", edge: "io", chip: null,
            kicker: "SYSTEM 1 · FROZEN VLA RESUMED", kickerZh: "SYSTEM 1 · 冻结 25 Hz VLA 主导后续全程",
            say: "With AGENT dormant, frozen 25 Hz VLA descends cleanly, grasps the marker (15.0 mm), pitches upright, and inserts it into the mesh rim.",
            sayZh: "AGENT 退回休眠，冻结 25 Hz VLA 自主下探夹紧白笔（15.0 mm）、流畅翻转腕部仰角并精准插入黑色笔筒。",
            code: 'W(ACT) = W_frozen   # 84% motion by VLA\nA_t = h_phi(H_t^a)  # grasp -> pitch -> insert\n// jaw 85.0 -> 15.0 mm',
            rcpt: "✓ VLA RESUMED · 84% motion by frozen VLA · jaw 15.0 mm", rcptZh: "✓ VLA 自主执行 · 84% 动作由冻结 VLA 主导" },
          { f0: 0.908, f1: 1.010, mode: "OK", isThinking: false, title: "System 1 · VLA Completes Insert ✓", titleZh: "System 1 · VLA 松爪完成插笔任务 ✓", node: "robot", edge: "io", chip: "handoff",
            kicker: "COMPLETE · 1 BRIEF LITE HARNESS CALIBRATION", kickerZh: "任务完成 · 全程仅 1 次短时偏航校准",
            say: "Frozen VLA opens jaws (85.0 mm) to seat the marker cleanly inside the holder—84% executed by frozen System 1.",
            sayZh: "冻结 VLA 平稳松爪（85.0 mm）令白笔稳落笔筒——84% 全程由冻结 VLA 自主完成，仅 1 次短时偏航校准。",
            code: 'W(ACT) = W_frozen   # episode complete\n// 84% VLA · 1 brief AGENT yaw hold',
            rcpt: "✓ COMPLETE · jaw 85.0 mm · inserted cleanly", rcptZh: "✓ 插笔完成 · 夹爪 85.0 mm · 马克笔稳落笔筒" }
        ]
      }
    };

    // DOM handles
    const epBtns = Array.from(document.querySelectorAll("#amp-ep-tabs .ep-pill"));
    const modeBtns = Array.from(document.querySelectorAll("#amp-view-mode button"));
    const bodyEl = document.getElementById("amp-body");
    const stepBtns = Array.from(document.querySelectorAll("#amp-steps .amp-dot"));
    const railFill = document.getElementById("amp-rail-fill");
    const flagEl = document.getElementById("amp-flag");
    const nowK = document.getElementById("amp-now-k");
    const nowT = document.getElementById("amp-now-t");
    const speedIn = document.getElementById("amp-speed-in");
    const speedOut = document.getElementById("amp-speed-out");
    const ppBtn = document.getElementById("amp-pp");
    const scrubIn = document.getElementById("amp-scrub-in");

    const modeLbl = document.getElementById("amp-mode-lbl");
    const timeLbl = document.getElementById("amp-time-lbl");
    const promptPill = document.getElementById("amp-prompt-pill");
    const thinkBadge = document.getElementById("amp-think-badge");
    const thinkTxt = document.getElementById("amp-think-txt");
    const reticleEl = document.getElementById("amp-reticle");
    const reticleTag = document.getElementById("amp-reticle-tag");

    const nodeVlm = document.getElementById("amp-node-vlm");
    const nodeHarness = document.getElementById("amp-node-harness");
    const nodeRobot = document.getElementById("amp-node-robot");
    const vlmSub = document.getElementById("amp-vlm-sub");
    const mAct = document.getElementById("amp-m-act");
    const mRouter = document.getElementById("amp-m-router");
    const mAgent = document.getElementById("amp-m-agent");
    const edgeTc = document.getElementById("amp-edge-tc");
    const edgeTcLbl = document.getElementById("amp-edge-tc-lbl");
    const edgeIo = document.getElementById("amp-edge-io");
    const harnessChips = Array.from(document.querySelectorAll("#amp-node-harness .amp-chip[data-chip]"));

    const eeLine = document.getElementById("amp-ee-line");
    const spdVal = document.getElementById("amp-spd-val");
    const jawVal = document.getElementById("amp-jaw-val");
    const jawFill = document.getElementById("amp-jaw-fill");
    const sparkBg = document.getElementById("amp-spark-bg");
    const sparkFg = document.getElementById("amp-spark-fg");
    const sparkDot = document.getElementById("amp-spark-dot");

    const traceK = document.getElementById("amp-trace-k");
    const traceSay = document.getElementById("amp-trace-say");
    const traceCode = document.getElementById("amp-trace-code");
    const traceRcpt = document.getElementById("amp-trace-rcpt");

    const ICON_PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="2.5" width="3.2" height="11" rx="1"/><rect x="9.3" y="2.5" width="3.2" height="11" rx="1"/></svg>';
    const ICON_PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.5l9 5.5-9 5.5z"/></svg>';

    let curEpKey = "stackblock";
    let viewMode = "interactive";
    let telemetryDB = null;
    let isScrubbing = false;
    let lastStageIdx = -1;

    fetch("videos_web/demows_telemetry.json?v=20261229l")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { telemetryDB = d; drawStaticSpark(); })
      .catch(() => {});

    function getSparkCoords(arr, maxVal) {
      return arr.map((v, i) => {
        const x = (i / Math.max(1, arr.length - 1)) * 176 + 2;
        const y = 25 - (Math.min(v, maxVal) / maxVal) * 21;
        return [x, y];
      });
    }

    function drawStaticSpark() {
      const ep = STUDIO_EPS[curEpKey];
      if (!ep || !sparkBg) return;
      if (telemetryDB && ep.telemKey && telemetryDB[ep.telemKey]) {
        const arr = telemetryDB[ep.telemKey].jv_norm;
        const maxV = Math.max(0.32, Math.max(...arr) * 1.06);
        const pts = getSparkCoords(arr, maxV);
        sparkBg.setAttribute("points", pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "));
      } else {
        // Clean synthetic reference curve for non-npz external MP4 clips
        const synth = Array.from({ length: 40 }, (_, i) => {
          const u = i / 39;
          return 0.04 + 0.16 * Math.abs(Math.sin(u * Math.PI * 3.2)) * (u > 0.42 && u < 0.56 ? 0.18 : 1.0);
        });
        const pts = getSparkCoords(synth, 0.30);
        sparkBg.setAttribute("points", pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "));
      }
    }

    function syncPlayBtn() {
      const paused = video.paused;
      ppBtn.innerHTML = paused ? ICON_PLAY : ICON_PAUSE;
      ppBtn.setAttribute("aria-label", paused ? "Play video" : "Pause video");
    }

    function applySpeed() {
      const spd = SPEEDS[parseInt(speedIn.value, 10)] || 1.0;
      video.playbackRate = spd;
      speedOut.textContent = spd + "×";
    }

    function updateFrameUI() {
      const ep = STUDIO_EPS[curEpKey];
      const dur = video.duration || 1;
      const t = video.currentTime || 0;
      const frac = Math.max(0, Math.min(1, t / dur));

      if (!isScrubbing) scrubIn.value = String(Math.round(frac * 1000));
      railFill.style.width = (frac * 100).toFixed(1) + "%";
      timeLbl.textContent = `${t.toFixed(1).padStart(4, "0")} s / ${dur.toFixed(1)} s`;

      // Stage lookup
      let stIdx = ep.stages.length - 1;
      for (let i = 0; i < ep.stages.length; i++) {
        if (frac >= ep.stages[i].f0 && frac < ep.stages[i].f1) { stIdx = i; break; }
      }
      const st = ep.stages[stIdx];
      const col = MODE_COLORS[st.mode] || "#3B82F6";

      if (stIdx !== lastStageIdx) {
        lastStageIdx = stIdx;
        const zh = isZh();
        studio.style.setProperty("--amp-c", col);
        stepBtns.forEach((b, i) => {
          b.classList.toggle("active", i === stIdx);
          b.classList.toggle("done", i < stIdx);
        });
        flagEl.classList.toggle("done", st.mode === "OK");
        nowK.textContent = `STAGE ${stIdx + 1}`;
        nowT.textContent = zh ? (st.titleZh || st.title) : st.title;
        modeLbl.textContent = (zh ? MODE_BADGE_ZH : MODE_BADGE)[st.mode];

        // Show bottom-right 5x speed badge ONLY during Thinking / Reasoning phases; hide during VLA & execution!
        if (thinkBadge) {
          thinkBadge.classList.toggle("on", !!st.isThinking);
          if (thinkTxt) thinkTxt.textContent = zh ? "» 5× · 思考加速" : "» 5× · Thinking";
        }

        nodeVlm.classList.toggle("active", st.node === "vlm");
        nodeHarness.classList.toggle("active", st.node === "harness");
        nodeRobot.classList.toggle("active", st.node === "robot");
        vlmSub.textContent = (zh ? VLM_SUB_ZH : VLM_SUB)[st.mode];

        mAct.classList.toggle("on", st.mode === "ACT" || st.mode === "OK");
        mRouter.classList.toggle("on", st.mode === "ROUTER");
        mAgent.classList.toggle("on", st.mode === "AGENT");

        edgeTc.classList.toggle("on", st.edge === "tc");
        edgeTcLbl.textContent = st.mode === "AGENT" || st.mode === "ROUTER"
          ? (zh ? "JSON 工具调用（≤112 tok）" : "JSON tool call (≤112 tok)")
          : (zh ? "System 1 原生执行旁路" : "bypassed in System 1 ACT");
        edgeIo.classList.toggle("on", st.edge === "io");

        harnessChips.forEach((c) => c.classList.toggle("on", c.getAttribute("data-chip") === st.chip));

        const showReticle = false;
        reticleEl.classList.toggle("on", showReticle);

        traceK.textContent = zh ? (st.kickerZh || st.kicker) : st.kicker;
        traceSay.textContent = zh ? (st.sayZh || st.say) : st.say;
        traceCode.textContent = st.code;
        traceCode.style.color = st.mode === "AGENT" ? "#FDE68A" : st.mode === "ROUTER" ? "#DDD6FE" : "#93C5FD";
        traceRcpt.textContent = zh ? (st.rcptZh || st.rcpt) : st.rcpt;
        if (window.renderFermataMath) {
          window.renderFermataMath(modeLbl);
          window.renderFermataMath(vlmSub);
          window.renderFermataMath(traceK);
          window.renderFermataMath(traceSay);
          window.renderFermataMath(traceRcpt);
        }
        sparkFg.setAttribute("stroke", col);
      }

      // Live real states.npz telemetry (for 3-cam demows episodes) or smooth calibrated fallback
      if (telemetryDB && ep.telemKey && telemetryDB[ep.telemKey]) {
        const td = telemetryDB[ep.telemKey];
        const i = Math.min(td.jv_norm.length - 1, Math.floor(frac * td.jv_norm.length));
        const ee = td.ee[i];
        const v = td.jv_norm[i];
        const g = td.gw_mm[i];
        eeLine.textContent = `EE pose: x=${ee[0] >= 0 ? "+" : ""}${ee[0].toFixed(3)}  y=${ee[1] >= 0 ? "+" : ""}${ee[1].toFixed(3)}  z=${ee[2] >= 0 ? "+" : ""}${ee[2].toFixed(3)} m`;
        spdVal.textContent = `${v.toFixed(3)} rad/s`;
        jawVal.textContent = `${g.toFixed(1)} mm`;
        jawFill.style.width = `${Math.max(8, Math.min(100, (g / 85) * 100)).toFixed(0)}%`;
        jawFill.style.background = g < 55 ? "#10B981" : "#60A5FA";

        const maxV = Math.max(0.32, Math.max(...td.jv_norm) * 1.06);
        const pts = getSparkCoords(td.jv_norm.slice(0, Math.max(2, i + 1)), maxV);
        // Remap x to full timeline scale
        const nTot = Math.max(1, td.jv_norm.length - 1);
        const scaled = td.jv_norm.slice(0, Math.max(2, i + 1)).map((val, k) => [
          (k / nTot) * 176 + 2,
          25 - (Math.min(val, maxV) / maxV) * 21
        ]);
        sparkFg.setAttribute("points", scaled.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "));
        const lastP = scaled[scaled.length - 1];
        sparkDot.setAttribute("cx", lastP[0].toFixed(1));
        sparkDot.setAttribute("cy", lastP[1].toFixed(1));
      } else {
        const vEst = 0.04 + 0.16 * Math.abs(Math.sin(frac * Math.PI * 3.2)) * (st.mode === "ROUTER" ? 0.18 : 1.0);
        const closed = frac > 0.32 && frac < 0.88;
        eeLine.textContent = `Real-robot RGB · closed-loop mode: ${st.mode}`;
        spdVal.textContent = `${vEst.toFixed(3)} rad/s`;
        jawVal.textContent = closed ? "GRASPED" : "OPEN";
        jawFill.style.width = closed ? "35%" : "100%";
        jawFill.style.background = closed ? "#10B981" : "#60A5FA";
        const nPts = 40;
        const curN = Math.max(2, Math.round(frac * (nPts - 1)) + 1);
        const pts = Array.from({ length: curN }, (_, k) => {
          const u = k / (nPts - 1);
          const yv = 0.04 + 0.16 * Math.abs(Math.sin(u * Math.PI * 3.2)) * (u > 0.42 && u < 0.56 ? 0.18 : 1.0);
          return [(u * 176 + 2), (25 - (yv / 0.30) * 21)];
        });
        sparkFg.setAttribute("points", pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "));
        const lastP = pts[pts.length - 1];
        sparkDot.setAttribute("cx", lastP[0].toFixed(1));
        sparkDot.setAttribute("cy", lastP[1].toFixed(1));
      }
    }

    function loadEpisode(epKey) {
      curEpKey = epKey;
      lastStageIdx = -1;
      const zh = isZh();
      const ep = STUDIO_EPS[epKey];
      epBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-ep") === epKey)));
      promptPill.textContent = zh ? (ep.promptZh || ep.prompt) : ep.prompt;
      reticleEl.style.left = ep.reticle.left;
      reticleEl.style.top = ep.reticle.top;
      reticleTag.textContent = zh ? (ep.reticle.tagZh || ep.reticle.tag) : ep.reticle.tag;
      const logicUrl = zh ? (ep.logicMp4Zh || ep.logicMp4) : ep.logicMp4;

      const useStandalone = viewMode === "standalone";
      bodyEl.classList.toggle("standalone", useStandalone);
      const targetSrc = useStandalone ? logicUrl : ep.src;
      speedIn.value = String(useStandalone ? 1 : ep.defaultSpeedIdx);

      video.src = targetSrc;
      video.currentTime = 0;
      video.onloadedmetadata = () => {
        applySpeed();
        drawStaticSpark();
        updateFrameUI();
        if (!reduceMotion) {
          const p = video.play();
          if (p && p.catch) p.catch(() => {});
        }
        syncPlayBtn();
      };
    }

    if (window.FERMATA_I18N) {
      window.FERMATA_I18N.onChange(() => {
        lastStageIdx = -1;
        const ep = STUDIO_EPS[curEpKey];
        const zh = isZh();
        promptPill.textContent = zh ? (ep.promptZh || ep.prompt) : ep.prompt;
        reticleTag.textContent = zh ? (ep.reticle.tagZh || ep.reticle.tag) : ep.reticle.tag;
        const logicUrl = zh ? (ep.logicMp4Zh || ep.logicMp4) : ep.logicMp4;
        if (viewMode === "standalone") {
          const curT = video.currentTime || 0;
          video.src = logicUrl;
          video.onloadedmetadata = () => { video.currentTime = curT; video.play().catch(() => {}); };
        }
        updateFrameUI();
      });
    }

    epBtns.forEach((b) => b.addEventListener("click", () => loadEpisode(b.getAttribute("data-ep"))));
    modeBtns.forEach((b) => b.addEventListener("click", () => {
      viewMode = b.getAttribute("data-mode");
      modeBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      loadEpisode(curEpKey);
    }));

    stepBtns.forEach((b) => b.addEventListener("click", () => {
      const idx = parseInt(b.getAttribute("data-st"), 10);
      const ep = STUDIO_EPS[curEpKey];
      if (video.duration && ep.stages[idx]) {
        video.currentTime = ep.stages[idx].f0 * video.duration + 0.02;
        updateFrameUI();
      }
    }));

    speedIn.addEventListener("input", applySpeed);
    ppBtn.addEventListener("click", () => {
      if (video.paused) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
      else video.pause();
      syncPlayBtn();
    });
    video.addEventListener("play", syncPlayBtn);
    video.addEventListener("pause", syncPlayBtn);

    scrubIn.addEventListener("pointerdown", () => { isScrubbing = true; });
    scrubIn.addEventListener("input", () => {
      if (video.duration) {
        video.currentTime = (parseInt(scrubIn.value, 10) / 1000) * video.duration;
        updateFrameUI();
      }
    });
    const endScrub = () => { isScrubbing = false; };
    scrubIn.addEventListener("pointerup", endScrub);
    scrubIn.addEventListener("change", endScrub);

    // Info popovers (Apple ML-AMP style)
    const popBtns = Array.from(studio.querySelectorAll(".amp-info-btn"));
    const pops = Array.from(studio.querySelectorAll(".amp-pop"));
    function closePops() {
      pops.forEach((p) => { p.hidden = true; });
      popBtns.forEach((b) => b.setAttribute("aria-expanded", "false"));
    }
    popBtns.forEach((btn) => btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const target = document.getElementById(btn.getAttribute("data-pop"));
      const wasOpen = target && !target.hidden;
      closePops();
      if (target && !wasOpen) {
        target.hidden = false;
        btn.setAttribute("aria-expanded", "true");
      }
    }));
    pops.forEach((p) => {
      p.addEventListener("click", (e) => e.stopPropagation());
      const x = p.querySelector(".amp-pop-x");
      if (x) x.addEventListener("click", closePops);
    });
    document.addEventListener("click", closePops);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePops(); });

    // Smooth animation loop locked to video.currentTime
    function tick() {
      if (!video.paused && video.readyState >= 2) updateFrameUI();
      requestAnimationFrame(tick);
    }

    // Play/pause gracefully when scrolling into/out of view
    if ("IntersectionObserver" in window && !reduceMotion) {
      new IntersectionObserver((es) => {
        if (es[0].isIntersecting) {
          const p = video.play();
          if (p && p.catch) p.catch(() => {});
        } else {
          video.pause();
        }
      }, { threshold: 0.15 }).observe(studio);
    }

    loadEpisode("stackblock");
    requestAnimationFrame(tick);
  }

  /* ========================================================================
     11. FAILURE (-f) VS SUCCESS (-s) & 4-TASK x 3-CONDITION VIDEO GALLERY
     ======================================================================== */
  function setupRealWorldGallery() {
    // Synced Failure vs Success Comparison
    const vFail = document.getElementById("cmp-vid-fail");
    const vSucc = document.getElementById("cmp-vid-succ");
    const cmpSpdBtns = Array.from(document.querySelectorAll("#cmp-speed button"));
    const cmpReplay = document.getElementById("cmp-replay");

    function setCmpSpeed(spd) {
      [vFail, vSucc].forEach((v) => { if (v) v.playbackRate = spd; });
    }
    if (vFail && vSucc) {
      setCmpSpeed(2);
      cmpSpdBtns.forEach((btn) => btn.addEventListener("click", () => {
        cmpSpdBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        setCmpSpeed(parseFloat(btn.getAttribute("data-spd")) || 2);
      }));
      if (cmpReplay) {
        cmpReplay.addEventListener("click", () => {
          [vFail, vSucc].forEach((v) => {
            v.currentTime = 0;
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
          });
        });
      }
    }

    // 4-Task x 3-Condition Filter + Lazy In-View Autoplay
    const taskBtns = Array.from(document.querySelectorAll("#rw-task-filter .rv-t"));
    const condBtns = Array.from(document.querySelectorAll("#rw-cond-filter .rv-t"));
    const cells = Array.from(document.querySelectorAll("#rw-gallery .vcell"));
    let fTask = "all", fCond = "all";

    function applyFilter() {
      cells.forEach((c) => {
        const okT = fTask === "all" || c.getAttribute("data-task") === fTask;
        const okC = fCond === "all" || c.getAttribute("data-cond") === fCond;
        c.hidden = !(okT && okC);
        const v = c.querySelector("video");
        if (v && c.hidden) v.pause();
      });
    }
    taskBtns.forEach((b) => b.addEventListener("click", () => {
      fTask = b.getAttribute("data-ftask");
      taskBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      applyFilter();
    }));
    condBtns.forEach((b) => b.addEventListener("click", () => {
      fCond = b.getAttribute("data-fcond");
      condBtns.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      applyFilter();
    }));

    const rwVids = Array.from(document.querySelectorAll("#rw-gallery .rw-vid"));
    rwVids.forEach((v) => {
      v.playbackRate = 2.0;
      v.addEventListener("loadedmetadata", () => { v.playbackRate = 2.0; });
      v.style.cursor = "pointer";
      v.addEventListener("click", () => {
        if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
        else v.pause();
      });
    });

    if ("IntersectionObserver" in window && !reduceMotion) {
      const io = new IntersectionObserver((es) => {
        es.forEach((en) => {
          const v = en.target;
          if (en.isIntersecting && !v.closest(".vcell").hidden) {
            v.playbackRate = 2.0;
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
          } else {
            v.pause();
          }
        });
      }, { threshold: 0.25 });
      rwVids.forEach((v) => io.observe(v));
    }
  }

  /* ========================================================================
     12. BIBTEX COPY
     ======================================================================== */
  const copyBtn = document.getElementById("copy-bib");
  const bibCode = document.getElementById("bib-code");
  if (copyBtn && bibCode) {
    copyBtn.addEventListener("click", () => {
      const done = () => { copyBtn.textContent = "Copied!"; setTimeout(() => { copyBtn.textContent = "Copy"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(bibCode.textContent).then(done, done);
      else done();
    });
  }

  /* ========================================================================
     INIT
     ======================================================================== */
  setupHeroCover();
  setupScrollAnimations();
  setupHowDiagram();
  setupPP4Diagram();
  setupPareto();
  setupReadingCompass();
  setupFigureLightbox();
  setupBenchmarkHub();
  setupAmpStudio();
  setupRealWorldGallery();
  bindTooltips(document);
})();
