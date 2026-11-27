(() => {
  const ALL = window.MCQ_QUESTIONS || [];
  const SET_SIZE = 25;
  const STORAGE_KEY = "chuong1_mcq_state_v2";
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
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const qGrid = document.getElementById("qGrid");
  const scorePill = document.getElementById("scorePill");

  let state = loadState();
  let activeQuestions = [];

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

    const totalSets = Math.ceil(ALL.length / SET_SIZE);
    for (let i = 0; i < totalSets; i++) {
      const start = i * SET_SIZE + 1;
      const end = Math.min((i + 1) * SET_SIZE, ALL.length);
      const opt = document.createElement("option");
      opt.value = `set_${i}`;
      opt.textContent = `Bộ ${i + 1} (${start}–${end})`;
      setSelect.appendChild(opt);
    }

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
      const idx = parseInt(state.setKey.replace("set_", ""), 10) || 0;
      activeQuestions = ALL.slice(idx * SET_SIZE, (idx + 1) * SET_SIZE);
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

  function render() {
    if (!activeQuestions.length) return;
    const q = activeQuestions[state.currentIdx];
    const displayNum = state.currentIdx + 1;

    qBadge.textContent = displayNum;
    qText.textContent = q.q;
    qOrig.textContent = `Câu gốc #${q.orig}`;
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

    prevBtn.disabled = state.currentIdx === 0;
    nextBtn.disabled = state.currentIdx === activeQuestions.length - 1;

    renderProgressAndScore();
    renderGrid();
  }

  function renderProgressAndScore() {
    const total = activeQuestions.length;
    let answered = 0;
    let correct = 0;
    activeQuestions.forEach((q) => {
      const ans = state.answers[q.id];
      if (ans !== undefined) {
        answered++;
        if (ans === q.answer) correct++;
      }
    });

    const pct = total ? Math.round((answered / total) * 100) : 0;
    progressStat.textContent = `${pct}% (${answered}/${total})`;
    progressFill.style.width = `${pct}%`;

    const isExamSubmitted = Boolean(state.submitted[state.setKey]);
    submitBtn.classList.toggle("hidden", state.mode === "instant");

    if (state.mode === "instant") {
      scorePill.textContent = answered ? `${correct}/${answered} đúng` : "";
      resultBanner.classList.add("hidden");
    } else if (isExamSubmitted) {
      const scorePct = total ? Math.round((correct / total) * 100) : 0;
      scorePill.textContent = `${correct}/${total} (${scorePct}%)`;
      resultBanner.textContent = `Đã nộp bài! Điểm: ${correct}/${total} (${scorePct}%). Nhấn vào ô số bên phải để xem lại đáp án.`;
      resultBanner.classList.remove("hidden");
    } else {
      scorePill.textContent = `${answered}/${total}`;
      resultBanner.classList.add("hidden");
    }
  }

  function renderGrid() {
    qGrid.innerHTML = "";
    activeQuestions.forEach((q, idx) => {
      const box = document.createElement("button");
      box.type = "button";
      box.className = "grid-box";
      box.textContent = idx + 1;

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
    if (state.mode === "exam" && state.submitted[state.setKey]) return;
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
    state.submitted[state.setKey] = true;
    saveState();
    render();
  });

  resetBtn.addEventListener("click", () => {
    activeQuestions.forEach((q) => {
      delete state.answers[q.id];
      delete state.flags[q.id];
    });
    delete state.submitted[state.setKey];
    if (state.setKey === "random_25") {
      state.randomIds = pickRandom25();
      loadActiveQuestions();
    }
    state.currentIdx = 0;
    saveState();
    render();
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
