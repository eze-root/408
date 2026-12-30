// 4:3 Classroom Presentation App for 408 OS Past Papers

const STAGE_WIDTH = 1280;
const STAGE_HEIGHT = 960;
const THEMES = [
  { id: "light", label: "白板" },
  { id: "warm", label: "暖纸" },
  { id: "dark", label: "黑板" },
];
const STORAGE_KEY = "kaoyan408-slides-prefs-v1";

const state = {
  deckIndex: null,
  deck: null,
  filtered: [],
  slideIndex: 0, // Each question maps to 2 slides: 2*i (question), 2*i+1 (answer)
  filters: {
    topic: "all",
    type: "all",
    year: "all",
    order: "year-desc",
  },
  themeIndex: 0,
  userFontScale: 1.0,
  hudHidden: false,
  drawerQuery: "",
};

const els = {
  shell: document.getElementById("app-shell"),
  viewport: document.getElementById("stage-viewport"),
  scaler: document.getElementById("stage-scaler"),
  canvas: document.getElementById("slide-canvas"),
  yearNum: document.getElementById("slide-year-num"),
  type: document.getElementById("slide-type"),
  topic: document.getElementById("slide-topic"),
  sidePill: document.getElementById("slide-side-pill"),
  body: document.getElementById("slide-body"),
  overflowHint: document.getElementById("overflow-hint"),
  footerHint: document.getElementById("slide-footer-hint"),
  counter: document.getElementById("slide-counter"),
  progressFill: document.getElementById("slide-progress-fill"),
  statSummary: document.getElementById("stat-summary"),
  bottomPos: document.getElementById("bottom-pos"),
  filterTopic: document.getElementById("filter-topic"),
  filterType: document.getElementById("filter-type"),
  filterYear: document.getElementById("filter-year"),
  filterOrder: document.getElementById("filter-order"),
  btnDrawer: document.getElementById("btn-drawer"),
  btnDrawerClose: document.getElementById("btn-drawer-close"),
  drawer: document.getElementById("drawer"),
  drawerBackdrop: document.getElementById("drawer-backdrop"),
  drawerSub: document.getElementById("drawer-sub"),
  drawerSearch: document.getElementById("drawer-search"),
  drawerSubjects: document.getElementById("drawer-subjects"),
  drawerList: document.getElementById("drawer-list"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  btnPrevQ: document.getElementById("btn-prev-q"),
  btnNextQ: document.getElementById("btn-next-q"),
  btnToggleSide: document.getElementById("btn-toggle-side"),
  edgePrev: document.getElementById("edge-prev"),
  edgeNext: document.getElementById("edge-next"),
  btnFontDown: document.getElementById("btn-font-down"),
  btnFontReset: document.getElementById("btn-font-reset"),
  btnFontUp: document.getElementById("btn-font-up"),
  btnTheme: document.getElementById("btn-theme"),
  themeLabel: document.getElementById("theme-label"),
  btnHud: document.getElementById("btn-hud"),
  hudRestore: document.getElementById("hud-restore"),
  btnFullscreen: document.getElementById("btn-fullscreen"),
  btnHelp: document.getElementById("btn-help"),
  helpModal: document.getElementById("help-modal"),
  btnHelpClose: document.getElementById("btn-help-close"),
  lightbox: document.getElementById("lightbox"),
  lightboxImg: document.getElementById("lightbox-img"),
  lightboxClose: document.getElementById("lightbox-close"),
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.themeIndex === "number" && THEMES[saved.themeIndex]) {
      state.themeIndex = saved.themeIndex;
    }
    if (typeof saved.userFontScale === "number") {
      state.userFontScale = Math.min(1.25, Math.max(0.8, saved.userFontScale));
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function savePrefs() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        themeIndex: state.themeIndex,
        userFontScale: state.userFontScale,
      })
    );
  } catch {
    // Ignore storage errors.
  }
}

function applyTheme() {
  const theme = THEMES[state.themeIndex];
  document.documentElement.setAttribute("data-theme", theme.id);
  els.themeLabel.textContent = theme.label;
}

function applyUserFontScale() {
  document.documentElement.style.setProperty("--user-font-scale", String(state.userFontScale));
}

function updateStageScale() {
  const rect = els.viewport.getBoundingClientRect();
  const styles = window.getComputedStyle(els.viewport);
  const padX = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
  const padY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
  const availW = Math.max(240, rect.width - padX);
  const availH = Math.max(180, rect.height - padY);
  const scale = Math.min(availW / STAGE_WIDTH, availH / STAGE_HEIGHT);
  els.scaler.style.transform = `scale(${scale.toFixed(4)})`;
}

function populateFilters() {
  const { topics, subject } = state.deck;

  els.filterTopic.innerHTML = "";
  const allTopicOpt = document.createElement("option");
  allTopicOpt.value = "all";
  allTopicOpt.textContent = `全部专题 (${subject.questionCount} 题)`;
  els.filterTopic.appendChild(allTopicOpt);
  for (const t of topics) {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = `${t.id} ${t.short} (${t.count})`;
    els.filterTopic.appendChild(opt);
  }

  els.filterYear.innerHTML = "";
  const yearOptions = [
    ["all", `全部年份 (${subject.years[0]}–${subject.years[subject.years.length - 1]})`],
    ["recent5", "近五年 (2022–2026)"],
    ["recent10", "近十年 (2017–2026)"],
  ];
  for (const [val, label] of yearOptions) {
    const opt = document.createElement("option");
    opt.value = val;
    opt.textContent = label;
    els.filterYear.appendChild(opt);
  }
  for (const y of [...subject.years].reverse()) {
    const opt = document.createElement("option");
    opt.value = String(y);
    opt.textContent = `${y} 年`;
    els.filterYear.appendChild(opt);
  }

  if (state.deckIndex && state.deckIndex.subjects) {
    els.drawerSubjects.innerHTML = "";
    for (const s of state.deckIndex.subjects) {
      const chip = document.createElement("span");
      chip.className = "subject-chip" + (s.status === "ready" ? " active" : "");
      chip.textContent =
        s.status === "ready" ? `${s.name} · ${s.questionCount} 题` : `${s.name}（待补充）`;
      els.drawerSubjects.appendChild(chip);
    }
  }
}

function applyFilters({ preserveId = null, preserveSide = "q" } = {}) {
  const { topic, type, year, order } = state.filters;
  const topicOrder = new Map(state.deck.topics.map((t, i) => [t.id, i]));

  const list = state.deck.questions.filter((q) => {
    if (topic !== "all" && q.topic !== topic) return false;
    if (type !== "all" && q.type !== type) return false;
    if (year === "recent5" && q.year < 2022) return false;
    if (year === "recent10" && q.year < 2017) return false;
    if (/^\d{4}$/.test(year) && q.year !== Number(year)) return false;
    return true;
  });

  list.sort((a, b) => {
    if (order === "year-desc") {
      return b.year - a.year || a.number - b.number;
    }
    if (order === "year-asc") {
      return a.year - b.year || a.number - b.number;
    }
    return (
      (topicOrder.get(a.topic) ?? 0) - (topicOrder.get(b.topic) ?? 0) ||
      b.year - a.year ||
      a.number - b.number
    );
  });

  state.filtered = list;
  const totalSlides = list.length * 2;
  els.statSummary.textContent = `共 ${list.length} 题 · ${totalSlides} 页`;
  els.drawerSub.textContent = `${state.deck.subject.name} · 当前筛选 ${list.length} 题（共 ${state.deck.subject.questionCount} 题）`;

  if (preserveId) {
    const idx = list.findIndex((q) => q.id === preserveId);
    if (idx >= 0) {
      state.slideIndex = idx * 2 + (preserveSide === "a" ? 1 : 0);
    } else {
      state.slideIndex = 0;
    }
  } else {
    state.slideIndex = 0;
  }

  renderSlide();
  if (!els.drawer.hidden) renderDrawerList();
}

function renderMathIn(container) {
  if (!window.katex) return;
  const nodes = container.querySelectorAll("[data-math]");
  for (const el of nodes) {
    const tex = el.getAttribute("data-math") || "";
    const displayMode = el.classList.contains("math-block");
    try {
      window.katex.render(tex, el, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      el.textContent = tex;
    }
  }
}

function autoFitSlideBody() {
  const body = els.body;
  body.scrollTop = 0;
  els.overflowHint.hidden = true;

  const splitRoot = body.querySelector(".answer-split");
  if (splitRoot) {
    const qCol = splitRoot.querySelector(".split-question-col");
    const aCol = splitRoot.querySelector(".split-answer-col");
    if (qCol) qCol.scrollTop = 0;
    if (aCol) aCol.scrollTop = 0;

    const splitScales = [0.86, 0.82, 0.78, 0.74, 0.7, 0.66];
    let chosen = splitScales[splitScales.length - 1];
    for (const s of splitScales) {
      document.documentElement.style.setProperty("--slide-font-scale", String(s));
      const qFits = !qCol || qCol.scrollHeight <= qCol.clientHeight + 4;
      const aFits = !aCol || aCol.scrollHeight <= aCol.clientHeight + 4;
      if (qFits && aFits) {
        chosen = s;
        break;
      }
    }
    document.documentElement.style.setProperty("--slide-font-scale", String(chosen));
    const qOver = qCol && qCol.scrollHeight > qCol.clientHeight + 8;
    const aOver = aCol && aCol.scrollHeight > aCol.clientHeight + 8;
    els.overflowHint.textContent = "↓ 栏内内容较长，可按 ↑ / ↓ 滚动解析（或鼠标滚轮分别滚动左右两栏）";
    els.overflowHint.hidden = !(qOver || aOver);
    return;
  }

  const isAnswer = els.canvas.dataset.side === "answer";
  const scales = isAnswer
    ? [0.96, 0.9, 0.84, 0.78, 0.73, 0.68, 0.64]
    : [1.08, 1.0, 0.94, 0.88, 0.82, 0.76, 0.7, 0.65];
  let chosen = scales[scales.length - 1];
  for (const s of scales) {
    document.documentElement.style.setProperty("--slide-font-scale", String(s));
    if (body.scrollHeight <= body.clientHeight + 4) {
      chosen = s;
      break;
    }
  }
  document.documentElement.style.setProperty("--slide-font-scale", String(chosen));
  els.overflowHint.textContent = "↓ 本页内容较长，可按 ↑ / ↓ 键或滚轮滚动阅读";
  els.overflowHint.hidden = body.scrollHeight <= body.clientHeight + 8;
}

function updateHash(q, isAnswer) {
  const target = `#${q.id}/${isAnswer ? "a" : "q"}`;
  if (window.location.hash !== target) {
    window.history.replaceState(null, "", target);
  }
}

function renderSlide() {
  const totalQuestions = state.filtered.length;
  const totalSlides = totalQuestions * 2;

  if (totalQuestions === 0) {
    els.canvas.dataset.side = "question";
    els.yearNum.textContent = "无匹配题目";
    els.type.textContent = "请调整筛选";
    els.topic.textContent = "操作系统";
    els.sidePill.textContent = "提示";
    els.body.innerHTML = `<div class="slide-empty">当前筛选条件下没有题目。<br>可切换为「全部专题」或「全部年份」。</div>`;
    els.counter.textContent = "0 / 0";
    els.bottomPos.textContent = "0 / 0";
    els.progressFill.style.width = "0%";
    els.overflowHint.hidden = true;
    return;
  }

  state.slideIndex = Math.max(0, Math.min(totalSlides - 1, state.slideIndex));
  const qIndex = Math.floor(state.slideIndex / 2);
  const isAnswer = state.slideIndex % 2 === 1;
  const q = state.filtered[qIndex];

  els.canvas.dataset.side = isAnswer ? "answer" : "question";
  els.yearNum.textContent = `${q.year} · 第 ${q.number} 题`;
  els.type.textContent = q.type === "choice" ? `单选题 · ${q.score} 分` : `综合应用题 · ${q.score} 分`;
  els.topic.textContent = `${q.topic} · ${q.topicShort}`;
  els.sidePill.textContent = isAnswer ? "答案与解析" : "题目页";

  if (!isAnswer) {
    let optionsHtml = "";
    if (q.type === "choice" && q.options.length > 0) {
      const colClass = q.optionColumns === 2 ? " cols-2" : "";
      const cards = q.options
        .map(
          (opt) =>
            `<div class="option-card">
              <span class="option-badge">${opt.label}</span>
              <div class="option-content">${opt.html}</div>
            </div>`
        )
        .join("");
      optionsHtml = `<div class="options-grid${colClass}">${cards}</div>`;
    }
    els.body.classList.remove("split-mode");
    els.body.innerHTML = `<div class="slide-stem">${q.stemHtml}</div>${optionsHtml}`;
    els.footerHint.textContent = "按 → / 空格 翻到解析页";
    els.btnToggleSide.textContent = "查看解析页";
  } else {
    if (q.type === "choice" && q.choice) {
      els.body.classList.remove("split-mode");
      const colClass = q.optionColumns === 2 ? " cols-2" : "";
      const recapOptions = q.options
        .map((opt) => {
          const isCorrect = opt.label === q.choice;
          return `<div class="recap-option${isCorrect ? " is-correct" : ""}">
            <span class="recap-badge">${opt.label}</span>
            <div class="recap-option-content">${opt.html}</div>
          </div>`;
        })
        .join("");
      els.body.innerHTML = `
        <div class="question-recap">
          <div class="recap-label">原题回顾</div>
          <div class="recap-stem">${q.stemHtml}</div>
          <div class="recap-options${colClass}">${recapOptions}</div>
        </div>
        <div class="answer-panel">
          <div class="answer-panel-head">
            <span class="answer-letter-box">正确答案：${q.choice}</span>
            <span class="answer-section-label">解析说明</span>
          </div>
          <div class="answer-prose">${q.answerHtml}</div>
        </div>
      `;
    } else {
      els.body.classList.add("split-mode");
      els.body.innerHTML = `
        <div class="answer-split">
          <div class="split-col split-question-col">
            <div class="split-col-label question-label">原题</div>
            <div class="slide-stem">${q.stemHtml}</div>
          </div>
          <div class="split-col split-answer-col">
            <div class="split-col-label answer-label">参考答案与详细解析</div>
            <div class="answer-prose">${q.answerHtml}</div>
          </div>
        </div>
      `;
    }
    els.footerHint.textContent =
      state.slideIndex < totalSlides - 1 ? "按 → / 空格 进入下一题 · ← 回看原题放大页" : "已是最后一页 · ← 回看原题放大页";
    els.btnToggleSide.textContent = "返回题目页";
  }

  renderMathIn(els.body);

  // Bind zoom lightbox on figures & re-fit once images load
  const imgs = els.body.querySelectorAll("img.slide-figure");
  for (const img of imgs) {
    img.addEventListener("click", () => openLightbox(img.src));
    if (!img.complete) {
      img.addEventListener("load", () => autoFitSlideBody(), { once: true });
    }
  }

  autoFitSlideBody();

  const slideNum = state.slideIndex + 1;
  els.counter.textContent = `${slideNum} / ${totalSlides}`;
  els.bottomPos.textContent = `第 ${qIndex + 1} / ${totalQuestions} 题 · ${isAnswer ? "解析页" : "题目页"}`;
  els.progressFill.style.width = `${((slideNum / totalSlides) * 100).toFixed(2)}%`;

  els.btnPrev.disabled = state.slideIndex <= 0;
  els.edgePrev.disabled = state.slideIndex <= 0;
  els.btnPrevQ.disabled = qIndex <= 0;
  els.btnNext.disabled = state.slideIndex >= totalSlides - 1;
  els.edgeNext.disabled = state.slideIndex >= totalSlides - 1;
  els.btnNextQ.disabled = qIndex >= totalQuestions - 1;

  updateHash(q, isAnswer);
}

function goSlide(delta) {
  const totalSlides = state.filtered.length * 2;
  if (totalSlides === 0) return;
  const next = Math.max(0, Math.min(totalSlides - 1, state.slideIndex + delta));
  if (next !== state.slideIndex) {
    state.slideIndex = next;
    renderSlide();
  }
}

function goQuestion(delta) {
  const totalQuestions = state.filtered.length;
  if (totalQuestions === 0) return;
  const qIndex = Math.floor(state.slideIndex / 2);
  const nextQ = Math.max(0, Math.min(totalQuestions - 1, qIndex + delta));
  state.slideIndex = nextQ * 2;
  renderSlide();
}

function toggleSide() {
  if (state.filtered.length === 0) return;
  const qIndex = Math.floor(state.slideIndex / 2);
  const isAnswer = state.slideIndex % 2 === 1;
  state.slideIndex = qIndex * 2 + (isAnswer ? 0 : 1);
  renderSlide();
}

function openDrawer() {
  els.drawer.hidden = false;
  els.drawerBackdrop.hidden = false;
  renderDrawerList();
  els.drawerSearch.focus();
}

function closeDrawer() {
  els.drawer.hidden = true;
  els.drawerBackdrop.hidden = true;
  els.viewport.focus();
}

function renderDrawerList() {
  const q = state.drawerQuery.trim().toLowerCase();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];
  const activeQ = state.filtered[Math.floor(state.slideIndex / 2)];

  const matches = state.filtered.filter((item) =>
    terms.every((term) => item.searchText.includes(term))
  );

  els.drawerList.innerHTML = "";
  if (matches.length === 0) {
    const empty = document.createElement("div");
    empty.className = "drawer-sub";
    empty.style.padding = "20px";
    empty.textContent = "没有找到匹配的题目。";
    els.drawerList.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const item of matches) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "drawer-item" + (activeQ && activeQ.id === item.id ? " active" : "");
    btn.setAttribute("role", "listitem");

    const rawSnippet = item.stemHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const snippet = rawSnippet.length > 88 ? rawSnippet.slice(0, 88) + "…" : rawSnippet;

    btn.innerHTML = `
      <div class="drawer-item-top">
        <span>${item.year} · 第 ${item.number} 题</span>
        <span class="drawer-item-meta">
          <span class="mini-tag ${item.type === "essay" ? "essay" : ""}">${item.type === "choice" ? "单选" : "综合题"}</span>
          <span class="mini-tag">${item.topic}</span>
        </span>
      </div>
      <div class="drawer-item-snippet"></div>
    `;
    btn.querySelector(".drawer-item-snippet").textContent = snippet;
    btn.addEventListener("click", () => {
      const idx = state.filtered.findIndex((x) => x.id === item.id);
      if (idx >= 0) {
        state.slideIndex = idx * 2;
        renderSlide();
        closeDrawer();
      }
    });
    frag.appendChild(btn);
  }
  els.drawerList.appendChild(frag);
}

function openLightbox(src) {
  els.lightboxImg.src = src;
  els.lightbox.hidden = false;
}

function closeLightbox() {
  els.lightbox.hidden = true;
  els.lightboxImg.src = "";
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function toggleHud() {
  state.hudHidden = !state.hudHidden;
  els.shell.classList.toggle("hud-hidden", state.hudHidden);
  els.hudRestore.hidden = !state.hudHidden;
  updateStageScale();
}

function adjustFont(delta) {
  state.userFontScale =
    delta === 0 ? 1.0 : Math.min(1.25, Math.max(0.8, Number((state.userFontScale + delta).toFixed(2))));
  applyUserFontScale();
  savePrefs();
  autoFitSlideBody();
}

function cycleTheme() {
  state.themeIndex = (state.themeIndex + 1) % THEMES.length;
  applyTheme();
  savePrefs();
}

function parseHash() {
  const hash = window.location.hash.replace(/^#/, "");
  const match = /^(\d{4}-\d{1,2})(?:\/([qa]))?$/.exec(hash);
  if (!match) return null;
  return { id: match[1], side: match[2] || "q" };
}

function bindEvents() {
  window.addEventListener("resize", updateStageScale);
  document.addEventListener("fullscreenchange", () => {
    els.btnFullscreen.textContent = document.fullscreenElement ? "退出全屏" : "全屏";
    updateStageScale();
  });

  els.filterTopic.addEventListener("change", () => {
    state.filters.topic = els.filterTopic.value;
    applyFilters();
  });
  els.filterType.addEventListener("change", () => {
    state.filters.type = els.filterType.value;
    applyFilters();
  });
  els.filterYear.addEventListener("change", () => {
    state.filters.year = els.filterYear.value;
    applyFilters();
  });
  els.filterOrder.addEventListener("change", () => {
    state.filters.order = els.filterOrder.value;
    const current = state.filtered[Math.floor(state.slideIndex / 2)];
    applyFilters({
      preserveId: current?.id || null,
      preserveSide: state.slideIndex % 2 === 1 ? "a" : "q",
    });
  });

  els.btnPrev.addEventListener("click", () => goSlide(-1));
  els.btnNext.addEventListener("click", () => goSlide(1));
  els.edgePrev.addEventListener("click", () => goSlide(-1));
  els.edgeNext.addEventListener("click", () => goSlide(1));
  els.btnPrevQ.addEventListener("click", () => goQuestion(-1));
  els.btnNextQ.addEventListener("click", () => goQuestion(1));
  els.btnToggleSide.addEventListener("click", toggleSide);

  els.btnDrawer.addEventListener("click", openDrawer);
  els.btnDrawerClose.addEventListener("click", closeDrawer);
  els.drawerBackdrop.addEventListener("click", closeDrawer);
  els.drawerSearch.addEventListener("input", () => {
    state.drawerQuery = els.drawerSearch.value;
    renderDrawerList();
  });

  els.btnFontDown.addEventListener("click", () => adjustFont(-0.08));
  els.btnFontReset.addEventListener("click", () => adjustFont(0));
  els.btnFontUp.addEventListener("click", () => adjustFont(0.08));
  els.btnTheme.addEventListener("click", cycleTheme);
  els.btnHud.addEventListener("click", toggleHud);
  els.hudRestore.addEventListener("click", toggleHud);
  els.btnFullscreen.addEventListener("click", toggleFullscreen);

  els.btnHelp.addEventListener("click", () => {
    els.helpModal.hidden = false;
  });
  els.btnHelpClose.addEventListener("click", () => {
    els.helpModal.hidden = true;
  });
  els.helpModal.addEventListener("click", (e) => {
    if (e.target === els.helpModal) els.helpModal.hidden = true;
  });

  els.lightboxClose.addEventListener("click", closeLightbox);
  els.lightbox.addEventListener("click", (e) => {
    if (e.target === els.lightbox) closeLightbox();
  });

  // Touch swipe for iPad / classroom tablets
  let touchStartX = null;
  let touchStartY = null;
  els.viewport.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    },
    { passive: true }
  );
  els.viewport.addEventListener(
    "touchend",
    (e) => {
      if (touchStartX === null || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        goSlide(dx < 0 ? 1 : -1);
      }
    },
    { passive: true }
  );

  // Keyboard & presentation clicker controls
  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

    if (e.key === "Escape") {
      if (!els.lightbox.hidden) return closeLightbox();
      if (!els.helpModal.hidden) return (els.helpModal.hidden = true);
      if (!els.drawer.hidden) return closeDrawer();
      return;
    }

    if (isTyping) return;
    if (!els.lightbox.hidden || !els.helpModal.hidden) return;

    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault();
      if (e.shiftKey) goQuestion(1);
      else goSlide(1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      if (e.shiftKey) goQuestion(-1);
      else goSlide(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      toggleSide();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const target =
        (e.shiftKey
          ? els.body.querySelector(".split-question-col")
          : els.body.querySelector(".split-answer-col")) || els.body;
      target.scrollBy({ top: 180, behavior: "smooth" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const target =
        (e.shiftKey
          ? els.body.querySelector(".split-question-col")
          : els.body.querySelector(".split-answer-col")) || els.body;
      target.scrollBy({ top: -180, behavior: "smooth" });
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === "g" || e.key === "G") {
      e.preventDefault();
      if (els.drawer.hidden) openDrawer();
      else closeDrawer();
    } else if (e.key === "t" || e.key === "T") {
      e.preventDefault();
      cycleTheme();
    } else if (e.key === "h" || e.key === "H") {
      e.preventDefault();
      toggleHud();
    } else if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      adjustFont(0.08);
    } else if (e.key === "-") {
      e.preventDefault();
      adjustFont(-0.08);
    } else if (e.key === "0") {
      e.preventDefault();
      adjustFont(0);
    } else if (e.key === "?") {
      e.preventDefault();
      els.helpModal.hidden = !els.helpModal.hidden;
    }
  });
}

async function init() {
  loadPrefs();
  applyTheme();
  applyUserFontScale();
  updateStageScale();
  bindEvents();

  try {
    const [indexRes, deckRes] = await Promise.all([
      fetch("data/deck-index.json"),
      fetch("data/os-deck.json"),
    ]);
    if (!indexRes.ok || !deckRes.ok) {
      throw new Error("无法加载真题数据包");
    }
    state.deckIndex = await indexRes.json();
    state.deck = await deckRes.json();
    populateFilters();
    const initial = parseHash();
    applyFilters(initial ? { preserveId: initial.id, preserveSide: initial.side } : {});
  } catch (err) {
    els.body.innerHTML = `<div class="slide-empty">加载真题数据失败：${err.message}</div>`;
  }
}

init();
