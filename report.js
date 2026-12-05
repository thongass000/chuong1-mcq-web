(() => {
  const cfg = window.MCQ_CONFIG || {};
  const NAME_KEY = "mcq_student_name";

  function enabled() {
    return Boolean(cfg.reportUrl);
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getName() {
    try {
      return localStorage.getItem(NAME_KEY) || "";
    } catch (_) {
      return "";
    }
  }

  function askName() {
    if (!enabled() || getName()) return;
    const typed = window.prompt(
      "Chế độ thi: kết quả bài làm sẽ được gửi cho người quản lý trang.\nNhập tên của bạn (có thể để trống):",
      ""
    );
    try {
      localStorage.setItem(NAME_KEY, (typed || "").trim());
    } catch (_) {}
  }

  function build(state, questions, setLabel) {
    const subject = window.MCQ.subject;
    const qLabel = window.MCQ.qLabel;
    let answered = 0;
    let correct = 0;
    questions.forEach((q) => {
      const a = state.answers[q.id];
      if (a !== undefined) {
        answered++;
        if (a === q.answer) correct++;
      }
    });
    const total = questions.length;
    const started = (state.startedAt || {})[state.setKey];
    return {
      v: 1,
      attemptId: state.attemptIds[state.setKey],
      sentAt: new Date().toISOString(),
      name: getName() || "Ẩn danh",
      subjectId: subject.id,
      subject: subject.name,
      set: setLabel,
      mode: "exam",
      total,
      answered,
      correct,
      wrong: answered - correct,
      scorePct: total ? Math.round((correct / total) * 100) : 0,
      durationSec: started ? Math.round((Date.now() - started) / 1000) : null,
      items: questions.map((q) => {
        const a = state.answers[q.id];
        return [qLabel(q), a === undefined ? null : a, q.answer];
      }),
    };
  }

  async function post(payload) {
    await fetch(cfg.reportUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
  }

  async function sendAttempt(state, questions, setLabel, saveState, statusEl) {
    const id = state.attemptIds[state.setKey];
    if (!enabled() || !id) return;
    if (state.sent[id]) {
      show(statusEl, "ok", "✓ Báo cáo bài thi này đã được gửi.");
      return;
    }
    show(statusEl, "pending", "Đang gửi báo cáo bài thi…");
    try {
      await post(build(state, questions, setLabel));
      state.sent[id] = true;
      saveState(state);
      show(statusEl, "ok", "✓ Đã gửi báo cáo bài thi cho người quản lý.");
    } catch (_) {
      show(statusEl, "bad", "⚠ Gửi báo cáo thất bại (kiểm tra mạng).", () =>
        sendAttempt(state, questions, setLabel, saveState, statusEl)
      );
    }
  }

  function show(el, kind, text, retry) {
    if (!el) return;
    el.className = `send-status send-${kind}`;
    el.textContent = text;
    if (retry) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline";
      btn.textContent = "Gửi lại";
      btn.addEventListener("click", retry);
      el.appendChild(btn);
    }
  }

  window.MCQ_REPORT = { enabled, askName, newId, sendAttempt };
})();
