(() => {
  const ALL = window.MCQ_QUESTIONS || [];
  const SUBJECT = window.MCQ.subject;
  const SETS = window.MCQ.getSets(ALL);
  const qLabel = window.MCQ.qLabel;
  const STORAGE_KEY = SUBJECT.storageKey;
  const LETTERS = ["A", "B", "C", "D"];

  const setSelect = document.getElementById("setSelect");
  const modeSelect = document.getElementById("modeSelect");
  const submitBtn = document.getElementById("submitBtn");
  const resetBtn = document.getElementById("resetBtn");
  const progressStat = document.getElementById("progressStat");
  const progressFill = document.getElementById("progressFill");
  const resultBanner = document.getElementById("resultBanner");
  const qBadge = document.getElementById("qBadge");
  const qText = document.getElementById("qText");
  const qOrig = document.getElementById("qOrig");
  const flagBtn = document.getElementById("flagBtn");
  const optionsList = document.getElementById("optionsList");
  const explainBox = document.getElementById("explainBox");
  const examNote = document.getElementById("examNote");
  document.title = `${SUBJECT.name} — Luyện tập trắc nghiệm (${ALL.length} câu)`;
  document.getElementById("progressTitle").textContent = `${SUBJECT.name.toUpperCase()} — TIẾN ĐỘ`;
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const qGrid = document.getElementById("qGrid");
  const scorePill = document.getElementById("scorePill");
  const reviewSection = document.getElementById("reviewSection");
  const statsCard = document.getElementById("statsCard");
  const reviewFilters = document.getElementById("reviewFilters");
  const reviewList = document.getElementById("reviewList");

  let state = loadState();
  let activeQuestions = [];
  let reviewFilter = "all";

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          setKey: parsed.setKey || "all",
          mode: parsed.mode || "instant",
          currentIdx: parsed.currentIdx || 0,
          answers: parsed.answers || {},
          flags: parsed.flags || {},
          submitted: parsed.submitted || {},
          randomIds: parsed.randomIds || [],
          attemptIds: parsed.attemptIds || {},
          sent: parsed.sent || {},
          startedAt: parsed.startedAt || {},
        };
      }
    } catch (_) {}
    return {
      setKey: "all",
      mode: "instant",
      currentIdx: 0,
      answers: {},
      flags: {},
      submitted: {},
      randomIds: [],
      attemptIds: {},
      sent: {},
      startedAt: {},
    };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function buildSetOptions() {
    setSelect.innerHTML = "";

    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = `Tất cả (${ALL.length} câu)`;
    setSelect.appendChild(allOpt);

    const randOpt = document.createElement("option");
    randOpt.value = "random_25";
    randOpt.textContent = "Ngẫu nhiên 25 câu";
    setSelect.appendChild(randOpt);

    SETS.forEach((set) => {
      const opt = document.createElement("option");
      opt.value = set.key;
      opt.textContent = set.label;
      setSelect.appendChild(opt);
    });

    setSelect.value = state.setKey;
    modeSelect.value = state.mode;
  }

  function pickRandom25() {
    const copy = [...ALL];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, 25).map((q) => q.id);
  }

  function loadActiveQuestions() {
    if (state.setKey === "all") {
      activeQuestions = ALL;
    } else if (state.setKey === "random_25") {
      if (!state.randomIds || state.randomIds.length !== 25) {
        state.randomIds = pickRandom25();
        saveState();
      }
      const map = new Map(ALL.map((q) => [q.id, q]));
      activeQuestions = state.randomIds.map((id) => map.get(id)).filter(Boolean);
    } else {
      const set = SETS.find((x) => x.key === state.setKey);
      if (!set) state.setKey = "all";
      activeQuestions = set ? set.questions : ALL;
    }
    if (state.currentIdx >= activeQuestions.length) {
      state.currentIdx = 0;
    }
  }

  function isRevealed(qId) {
    if (state.mode === "instant") {
      return state.answers[qId] !== undefined;
    }
    return Boolean(state.submitted[state.setKey]);
  }

  function computeStats() {
    const total = activeQuestions.length;
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    activeQuestions.forEach((q) => {
      const ans = state.answers[q.id];
      if (ans !== undefined) {
        answered++;
        if (ans === q.answer) {
          correct++;
        } else {
          wrong++;
        }
      }
    });
    const unanswered = total - answered;
    const scorePct = total ? Math.round((correct / total) * 100) : 0;
    const accPct = answered ? Math.round((correct / answered) * 100) : 0;
    return { total, answered, unanswered, correct, wrong, scorePct, accPct };
  }

  function render() {
    if (!activeQuestions.length) return;
    const q = activeQuestions[state.currentIdx];

    qBadge.textContent = qLabel(q);
    qText.textContent = q.q;
    qOrig.textContent = `Vị trí ${state.currentIdx + 1}/${activeQuestions.length}`;
    flagBtn.classList.toggle("flagged", Boolean(state.flags[q.id]));
    flagBtn.textContent = state.flags[q.id] ? "⚑ Đã đánh dấu" : "⚑ Đánh dấu";

    const chosen = state.answers[q.id];
    const revealed = isRevealed(q.id);

    optionsList.innerHTML = "";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-card";

      if (revealed) {
        if (idx === q.answer) {
          btn.classList.add("correct");
        } else if (chosen === idx) {
          btn.classList.add("wrong");
        }
      } else if (chosen === idx) {
        btn.classList.add("selected");
      }

      const badge = document.createElement("span");
      badge.className = "option-num";
      badge.textContent = LETTERS[idx] || idx + 1;

      const label = document.createElement("span");
      label.textContent = optText;

      btn.appendChild(badge);
      btn.appendChild(label);
      btn.addEventListener("click", () => selectOption(idx));
      optionsList.appendChild(btn);
    });

    if (revealed && q.explain) {
      explainBox.textContent = `💡 ${q.explain}`;
      explainBox.classList.remove("hidden");
    } else {
      explainBox.classList.add("hidden");
    }

    examNote.classList.toggle("hidden", !(state.mode === "exam" && window.MCQ_REPORT.enabled()));

    prevBtn.disabled = state.currentIdx === 0;
    nextBtn.disabled = state.currentIdx === activeQuestions.length - 1;

    renderProgressAndScore();
    renderGrid();
    renderReviewSection();
  }

  function renderProgressAndScore() {
    const s = computeStats();
    const pct = s.total ? Math.round((s.answered / s.total) * 100) : 0;
    progressStat.textContent = `${pct}% (${s.answered}/${s.total})`;
    progressFill.style.width = `${pct}%`;

    const isSubmitted = Boolean(state.submitted[state.setKey]);
    submitBtn.textContent = isSubmitted ? "Xem kết quả" : "Nộp bài";
    submitBtn.disabled = false;

    if (isSubmitted) {
      scorePill.textContent = `${s.correct}/${s.total} (${s.scorePct}%)`;
      resultBanner.textContent = `Đã nộp bài! Kết quả: ${s.correct}/${s.total} câu đúng (${s.scorePct}%). Cuộn xuống bên dưới để xem thống kê và toàn bộ đáp án.`;
      resultBanner.classList.remove("hidden");
    } else if (state.mode === "instant") {
      scorePill.textContent = s.answered ? `${s.correct}/${s.answered} đúng` : "";
      resultBanner.classList.add("hidden");
    } else {
      scorePill.textContent = `${s.answered}/${s.total}`;
      resultBanner.classList.add("hidden");
    }
  }

  function renderReviewSection() {
    const isSubmitted = Boolean(state.submitted[state.setKey]);
    if (!isSubmitted) {
      reviewSection.classList.add("hidden");
      return;
    }
    reviewSection.classList.remove("hidden");
    const s = computeStats();

    statsCard.innerHTML = `
      <h2 class="stats-title">Thống kê kết quả</h2>
      <div class="stats-grid">
        <div class="stat-box">
          <div class="stat-label">Tổng số câu</div>
          <div class="stat-value">${s.total}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Đã làm</div>
          <div class="stat-value is-blue">${s.answered}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Chưa làm</div>
          <div class="stat-value">${s.unanswered}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Số câu đúng</div>
          <div class="stat-value is-green">${s.correct}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Số câu sai</div>
          <div class="stat-value is-red">${s.wrong}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Tỷ lệ đúng</div>
          <div class="stat-value is-blue">${s.scorePct}%</div>
        </div>
      </div>
    `;

    reviewList.innerHTML = "";
    const frag = document.createDocumentFragment();
    activeQuestions.forEach((q, idx) => {
      const chosen = state.answers[q.id];
      const isAnswered = chosen !== undefined;
      const isCorrect = isAnswered && chosen === q.answer;
      const isWrong = isAnswered && chosen !== q.answer;
      const isFlagged = Boolean(state.flags[q.id]);

      if (reviewFilter === "wrong" && !isWrong) return;
      if (reviewFilter === "unanswered" && isAnswered) return;
      if (reviewFilter === "flagged" && !isFlagged) return;

      const item = document.createElement("div");
      item.className = "review-item";

      const head = document.createElement("div");
      head.className = "review-item-head";

      const title = document.createElement("div");
      title.className = "review-q-title";
      title.textContent = `Câu ${idx + 1} (#${qLabel(q)}): ${q.q}`;

      const status = document.createElement("span");
      status.className = "review-status " + (isCorrect ? "ok" : isWrong ? "bad" : "skip");
      status.textContent = isCorrect ? "Đúng" : isWrong ? "Sai" : "Chưa làm";

      head.appendChild(title);
      head.appendChild(status);
      item.appendChild(head);

      const optsWrap = document.createElement("div");
      optsWrap.className = "review-options";

      q.options.forEach((optText, optIdx) => {
        const optRow = document.createElement("div");
        optRow.className = "review-opt";
        const isRightOpt = optIdx === q.answer;
        const isChosenOpt = chosen === optIdx;

        if (isRightOpt) optRow.classList.add("is-correct");
        else if (isChosenOpt) optRow.classList.add("is-wrong-chosen");

        const left = document.createElement("div");
        left.className = "review-opt-left";
        const letter = document.createElement("strong");
        letter.textContent = `${LETTERS[optIdx] || optIdx + 1}.`;
        const txt = document.createElement("span");
        txt.textContent = optText;
        left.appendChild(letter);
        left.appendChild(txt);
        optRow.appendChild(left);

        const tags = [];
        if (isChosenOpt && isRightOpt) tags.push({ text: "✓ Bạn đã chọn (Đúng)", cls: "tag-correct" });
        else if (isChosenOpt) tags.push({ text: "✗ Bạn đã chọn", cls: "tag-wrong" });
        else if (isRightOpt) tags.push({ text: "✓ Đáp án đúng", cls: "tag-correct" });

        if (tags.length) {
          const tagEl = document.createElement("span");
          tagEl.className = `review-opt-tag ${tags[0].cls}`;
          tagEl.textContent = tags[0].text;
          optRow.appendChild(tagEl);
        }

        optsWrap.appendChild(optRow);
      });

      item.appendChild(optsWrap);
      if (q.explain) {
        const ex = document.createElement("div");
        ex.className = "explain-box";
        ex.textContent = `💡 ${q.explain}`;
        item.appendChild(ex);
      }
      frag.appendChild(item);
    });

    if (!frag.childNodes.length) {
      const empty = document.createElement("div");
      empty.className = "review-item";
      empty.textContent = "Không có câu hỏi nào trong mục lọc này.";
      frag.appendChild(empty);
    }

    reviewList.appendChild(frag);
  }

  function renderGrid() {
    qGrid.innerHTML = "";
    activeQuestions.forEach((q, idx) => {
      const box = document.createElement("button");
      box.type = "button";
      box.className = "grid-box";
      box.textContent = qLabel(q);

      if (idx === state.currentIdx) box.classList.add("active");
      if (state.flags[q.id]) box.classList.add("flagged");

      const ans = state.answers[q.id];
      if (isRevealed(q.id) && ans !== undefined) {
        box.classList.add(ans === q.answer ? "correct" : "wrong");
      } else if (ans !== undefined) {
        box.classList.add("answered");
      }

      box.addEventListener("click", () => {
        state.currentIdx = idx;
        saveState();
        render();
      });
      qGrid.appendChild(box);
    });
  }

  function selectOption(optIdx) {
    const q = activeQuestions[state.currentIdx];
    if (state.submitted[state.setKey]) return;
    if (state.mode === "exam" && !state.startedAt[state.setKey]) state.startedAt[state.setKey] = Date.now();
    state.answers[q.id] = optIdx;
    saveState();
    render();
  }

  function toggleFlag() {
    const q = activeQuestions[state.currentIdx];
    if (state.flags[q.id]) {
      delete state.flags[q.id];
    } else {
      state.flags[q.id] = true;
    }
    saveState();
    render();
  }

  setSelect.addEventListener("change", () => {
    state.setKey = setSelect.value;
    state.currentIdx = 0;
    if (state.setKey === "random_25" && (!state.randomIds || state.randomIds.length !== 25)) {
      state.randomIds = pickRandom25();
    }
    loadActiveQuestions();
    saveState();
    render();
  });

  modeSelect.addEventListener("change", () => {
    state.mode = modeSelect.value;
    saveState();
    render();
  });

  submitBtn.addEventListener("click", () => {
    const firstSubmit = !state.submitted[state.setKey];
    if (firstSubmit && state.mode === "exam" && window.MCQ_REPORT.enabled()) {
      window.MCQ_REPORT.askName();
      state.attemptIds[state.setKey] = window.MCQ_REPORT.newId();
    }
    state.submitted[state.setKey] = true;
    saveState();
    window.location.href = window.MCQ.url("results.html");
  });

  resetBtn.addEventListener("click", () => {
    activeQuestions.forEach((q) => {
      delete state.answers[q.id];
      delete state.flags[q.id];
    });
    delete state.submitted[state.setKey];
    delete state.attemptIds[state.setKey];
    delete state.startedAt[state.setKey];
    if (state.setKey === "random_25") {
      state.randomIds = pickRandom25();
      loadActiveQuestions();
    }
    state.currentIdx = 0;
    reviewFilter = "all";
    reviewFilters.querySelectorAll(".filter-chip").forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === "all");
    });
    saveState();
    render();
  });

  reviewFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    reviewFilter = btn.dataset.filter;
    reviewFilters.querySelectorAll(".filter-chip").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    renderReviewSection();
  });

  flagBtn.addEventListener("click", toggleFlag);
  prevBtn.addEventListener("click", () => {
    if (state.currentIdx > 0) {
      state.currentIdx--;
      saveState();
      render();
    }
  });
  nextBtn.addEventListener("click", () => {
    if (state.currentIdx < activeQuestions.length - 1) {
      state.currentIdx++;
      saveState();
      render();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    const key = e.key.toLowerCase();
    if (key === "arrowleft" && state.currentIdx > 0) {
      state.currentIdx--;
      saveState();
      render();
    } else if (key === "arrowright" && state.currentIdx < activeQuestions.length - 1) {
      state.currentIdx++;
      saveState();
      render();
    } else if (key === "f") {
      toggleFlag();
    } else {
      const idxMap = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
      if (idxMap[key] !== undefined) {
        const q = activeQuestions[state.currentIdx];
        if (idxMap[key] < q.options.length) {
          selectOption(idxMap[key]);
        }
      }
    }
  });

  buildSetOptions();
  loadActiveQuestions();
  render();
})();
