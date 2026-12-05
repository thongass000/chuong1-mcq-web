(() => {
  const ALL = window.MCQ_QUESTIONS || [];
  const SUBJECT = window.MCQ.subject;
  const SETS = window.MCQ.getSets(ALL);
  const qLabel = window.MCQ.qLabel;
  const STORAGE_KEY = SUBJECT.storageKey;
  document.title = `Kết quả bài làm — ${SUBJECT.name}`;
  document.getElementById("backLink").href = window.MCQ.url("quiz.html");
  const LETTERS = ["A", "B", "C", "D"];

  const resultsSetLabel = document.getElementById("resultsSetLabel");
  const retryBtn = document.getElementById("retryBtn");
  const statsCard = document.getElementById("statsCard");
  const reviewFilters = document.getElementById("reviewFilters");
  const reviewList = document.getElementById("reviewList");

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

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  const state = loadState();

  function getActiveQuestions() {
    if (state.setKey === "all") {
      resultsSetLabel.textContent = `${SUBJECT.name} — Tất cả (${ALL.length} câu)`;
      return ALL;
    }
    if (state.setKey === "random_25") {
      resultsSetLabel.textContent = "Ngẫu nhiên 25 câu";
      const map = new Map(ALL.map((q) => [q.id, q]));
      return (state.randomIds || []).map((id) => map.get(id)).filter(Boolean);
    }
    const set = SETS.find((x) => x.key === state.setKey);
    if (!set) {
      resultsSetLabel.textContent = `Tất cả (${ALL.length} câu)`;
      return ALL;
    }
    resultsSetLabel.textContent = set.label;
    return set.questions;
  }

  const activeQuestions = getActiveQuestions();

  function computeStats() {
    const total = activeQuestions.length;
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    activeQuestions.forEach((q) => {
      const ans = state.answers[q.id];
      if (ans !== undefined) {
        answered++;
        if (ans === q.answer) correct++;
        else wrong++;
      }
    });
    const unanswered = total - answered;
    const scorePct = total ? Math.round((correct / total) * 100) : 0;
    const accPct = answered ? Math.round((correct / answered) * 100) : 0;
    return { total, answered, unanswered, correct, wrong, scorePct, accPct };
  }

  function render() {
    const s = computeStats();
    statsCard.innerHTML = `
      <h1 class="stats-title">Thống kê kết quả</h1>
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
      title.textContent = `Câu ${qLabel(q)}: ${q.q}`;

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

        let tagText = "";
        let tagCls = "";
        if (isChosenOpt && isRightOpt) {
          tagText = "✓ Bạn đã chọn (Đúng)";
          tagCls = "tag-correct";
        } else if (isChosenOpt) {
          tagText = "✗ Bạn đã chọn";
          tagCls = "tag-wrong";
        } else if (isRightOpt) {
          tagText = "✓ Đáp án đúng";
          tagCls = "tag-correct";
        }

        if (tagText) {
          const tagEl = document.createElement("span");
          tagEl.className = `review-opt-tag ${tagCls}`;
          tagEl.textContent = tagText;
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

  reviewFilters.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-chip");
    if (!btn) return;
    reviewFilter = btn.dataset.filter;
    reviewFilters.querySelectorAll(".filter-chip").forEach((b) => {
      b.classList.toggle("active", b === btn);
    });
    render();
  });

  retryBtn.addEventListener("click", () => {
    activeQuestions.forEach((q) => {
      delete state.answers[q.id];
      delete state.flags[q.id];
    });
    delete state.submitted[state.setKey];
    delete state.attemptIds[state.setKey];
    delete state.startedAt[state.setKey];
    if (state.setKey === "random_25") {
      const copy = [...ALL];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      state.randomIds = copy.slice(0, 25).map((q) => q.id);
    }
    state.currentIdx = 0;
    saveState(state);
    window.location.href = window.MCQ.url("quiz.html");
  });

  render();

  window.MCQ_REPORT.sendAttempt(
    state,
    activeQuestions,
    resultsSetLabel.textContent,
    saveState,
    document.getElementById("sendStatus")
  );
})();
