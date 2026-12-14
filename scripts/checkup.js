"use strict";

(() => {
  const config = window.SITE_CONFIG;
  const data = window.CHECKUP_DATA;
  if (!config || !data) return;

  const elements = {
    setup: document.getElementById("setup-view"),
    setupVariants: document.getElementById("setup-variants"),
    contextOptions: document.getElementById("context-options"),
    begin: document.getElementById("begin-check"),
    quiz: document.getElementById("quiz-view"),
    variantLabel: document.getElementById("variant-label"),
    counter: document.getElementById("question-counter"),
    category: document.getElementById("question-category"),
    progress: document.getElementById("question-progress"),
    progressValue: document.getElementById("progress-value"),
    questionContent: document.getElementById("question-content"),
    error: document.getElementById("question-error"),
    previous: document.getElementById("previous-question"),
    next: document.getElementById("next-question"),
    result: document.getElementById("result-view"),
    resultTitle: document.getElementById("result-title"),
    resultSummary: document.getElementById("result-summary"),
    areas: document.getElementById("area-results"),
    selfSection: document.getElementById("self-actions-section"),
    selfActions: document.getElementById("self-actions"),
    teamSection: document.getElementById("team-actions-section"),
    teamActions: document.getElementById("team-actions"),
    productsSection: document.getElementById("products-section"),
    products: document.getElementById("product-results"),
    additional: document.getElementById("additional-actions"),
    additionalActions: document.getElementById("additional-action-list"),
    deepenPrompt: document.getElementById("deepen-prompt"),
    planSection: document.getElementById("plan-section"),
    planRows: document.getElementById("plan-rows"),
    answers: document.getElementById("answer-list"),
    sources: document.getElementById("result-sources"),
    printVariant: document.getElementById("print-variant"),
    printDate: document.getElementById("print-date"),
    brochureCta: document.getElementById("brochure-result-link"),
    brochureAnchor: document.getElementById("brochure-result-anchor")
  };

  const questionById = new Map(data.questions.map((question) => [question.id, question]));
  const contextById = new Map(data.contextOptions.map((option) => [option.id, option.label]));
  const allowedModes = new Set(["kurz", "voll"]);
  const initialMode = new URLSearchParams(window.location.search).get("modus");

  let selectedMode = allowedModes.has(initialMode) ? initialMode : "";
  let activeMode = "";
  let context = "none";
  let answers = Object.create(null);
  let skippedFollowups = new Set();
  let navigationHistory = [];
  let currentTask = null;
  let pendingIssueIds = [];
  let editingFromResult = false;

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);

  const activeQuestionIds = (mode = activeMode) => mode === "kurz"
    ? data.quickQuestionIds
    : data.questions.map((question) => question.id);

  const currentQuestionNumber = (questionId, mode = activeMode) =>
    activeQuestionIds(mode).indexOf(questionId) + 1;

  const getQuestion = (questionId) => questionById.get(questionId);
  const getAnswerOption = (question, answerId) => question.answers.find((answer) => answer.id === answerId);

  const getRelevantFollowup = (question, answerId) => {
    if (!question.followUpId || activeMode !== "voll") return null;
    const followup = data.followUps[question.followUpId];
    return followup && followup.showFor.includes(answerId) ? followup : null;
  };

  function renderSetup() {
    elements.setupVariants.innerHTML = Object.entries(config.variants).map(([id, variant]) => `
      <label class="setup-variant">
        <input type="radio" name="check-mode" value="${id}" ${selectedMode === id ? "checked" : ""}>
        <strong>${escapeHtml(variant.title)}</strong>
        <span>${escapeHtml(variant.description)}</span>
        <small>${variant.questionCount} Fragen · ${escapeHtml(variant.time)}</small>
        <p>${escapeHtml(variant.result)}</p>
      </label>
    `).join("");
    elements.contextOptions.innerHTML = data.contextOptions.map((option) => `
      <label class="context-choice">
        <input type="radio" name="work-context" value="${option.id}" ${context === option.id ? "checked" : ""}>
        <span>${escapeHtml(option.label)}</span>
      </label>
    `).join("");
    elements.begin.disabled = !selectedMode;
    elements.begin.textContent = selectedMode
      ? `${selectedMode === "kurz" ? "Schnellcheck" : "Ausführlichen Check"} starten`
      : "Check auswählen";
  }

  function makeTaskList() {
    const tasks = [];
    activeQuestionIds().forEach((questionId) => {
      const question = getQuestion(questionId);
      const answer = answers[questionId];
      if (!answer) {
        tasks.push({ type: "question", questionId, key: `question:${questionId}` });
        return;
      }
      const followup = getRelevantFollowup(question, answer.answerId);
      if (followup && !answer.followupIds && !skippedFollowups.has(questionId)) {
        tasks.push({ type: "followup", questionId, key: `followup:${questionId}` });
      }
    });
    return tasks;
  }

  function startCheck(mode, preserveAnswers = false) {
    if (!allowedModes.has(mode)) return;
    activeMode = mode;
    selectedMode = mode;
    if (!preserveAnswers) {
      answers = Object.create(null);
      skippedFollowups = new Set();
      navigationHistory = [];
      context = document.querySelector('input[name="work-context"]:checked')?.value || "none";
    } else {
      skippedFollowups = new Set();
      navigationHistory = [];
    }

    const query = new URLSearchParams(window.location.search);
    query.set("modus", mode);
    window.history.replaceState(null, "", `${window.location.pathname}?${query.toString()}`);
    elements.setup.hidden = true;
    elements.result.hidden = true;
    elements.quiz.hidden = false;
    elements.variantLabel.textContent = config.variants[activeMode].title;
    const tasks = makeTaskList();
    if (tasks.length) {
      currentTask = tasks[0];
      renderTask();
    } else {
      showResult();
    }
  }

  function updateProgress(questionId, isFollowup) {
    const ids = activeQuestionIds();
    const completed = ids.filter((id) => answers[id]).length;
    const percent = Math.round((completed / ids.length) * 100);
    const number = currentQuestionNumber(questionId);
    const description = isFollowup
      ? `Zusatzfrage zu Frage ${number} von ${ids.length}; ${completed} von ${ids.length} Hauptfragen beantwortet`
      : `Frage ${number} von ${ids.length}; ${completed} von ${ids.length} Hauptfragen beantwortet`;
    elements.counter.textContent = isFollowup
      ? `Zusatzfrage zu Frage ${number} von ${ids.length} · ${completed} von ${ids.length} Hauptfragen beantwortet`
      : `Frage ${number} von ${ids.length}`;
    elements.progress.setAttribute("aria-valuenow", String(percent));
    elements.progress.setAttribute("aria-valuetext", description);
    elements.progressValue.style.width = `${percent}%`;
    elements.category.textContent = getQuestion(questionId).category
      ? data.categories[getQuestion(questionId).category].title
      : "";
  }

  function renderMainQuestion(questionId) {
    const question = getQuestion(questionId);
    const answer = answers[questionId];
    elements.questionContent.innerHTML = `
      <fieldset class="question-group" data-question-id="${questionId}">
        <legend id="question-title">${escapeHtml(question.title)}</legend>
        <details class="question-guide">
          <summary>So prüfst du es</summary>
          <p>${escapeHtml(question.help)}</p>
        </details>
        <div class="answer-options">
          ${question.answers.map((option) => `
            <label class="answer-choice">
              <input type="radio" name="main-answer" value="${option.id}" ${answer?.answerId === option.id ? "checked" : ""}>
              <span class="answer-copy"><strong>${escapeHtml(option.label)}</strong><small>${escapeHtml(option.detail)}</small></span>
            </label>
          `).join("")}
        </div>
      </fieldset>
    `;

    elements.questionContent.querySelectorAll('input[name="main-answer"]').forEach((input) => {
      input.addEventListener("change", () => {
        const previous = answers[questionId];
        const changed = previous && previous.answerId !== input.value;
        if (changed) {
          delete previous.followupIds;
          skippedFollowups.delete(questionId);
        }
        answers[questionId] = {
          answerId: input.value,
          followupIds: changed ? undefined : previous?.followupIds
        };
        elements.next.disabled = false;
        elements.error.hidden = true;
      });
    });
  }

  function issueControlMarkup(questionId, followup, selectedIds) {
    const inputType = followup.type === "single" ? "radio" : "checkbox";
    const name = followup.type === "single" ? `followup-${questionId}` : `followup-${questionId}[]`;
    return followup.options.map((option) => `
      <label class="followup-choice">
        <input type="${inputType}" name="${name}" value="${option.id}" data-exclusive="${option.exclusive ? "true" : "false"}" ${selectedIds.includes(option.id) ? "checked" : ""}>
        <span>${escapeHtml(option.label)}</span>
      </label>
    `).join("");
  }

  function renderFollowup(questionId) {
    const question = getQuestion(questionId);
    const answer = answers[questionId];
    const followup = getRelevantFollowup(question, answer.answerId);
    if (!followup) {
      elements.questionContent.innerHTML = "<p>Diese Zusatzfrage ist für deine Antwort nicht erforderlich.</p>";
      return;
    }

    const savedIds = answer.followupIds || [];
    pendingIssueIds = [...savedIds];
    const isMultiple = followup.type === "multiple";
    elements.questionContent.innerHTML = `
      <p class="followup-context"><strong>${escapeHtml(question.title)}</strong><br>Deine Antwort: ${escapeHtml(getAnswerOption(question, answer.answerId).label)}</p>
      <fieldset class="followup-group" data-question-id="${questionId}">
        <legend id="question-title">${escapeHtml(followup.prompt)}</legend>
        ${isMultiple ? '<p class="followup-hint">Du kannst mehrere Gründe auswählen. „Ursache unklar“ lässt sich nicht mit anderen Gründen kombinieren.</p>' : ""}
        <div class="followup-options">
          ${issueControlMarkup(questionId, followup, savedIds)}
        </div>
      </fieldset>
    `;
    elements.questionContent.querySelectorAll("input").forEach((input) => {
      input.addEventListener("change", () => {
        const current = [...elements.questionContent.querySelectorAll("input:checked")];
        if (input.checked && (input.dataset.exclusive === "true" || current.some((item) => item.dataset.exclusive === "true" && item !== input))) {
          elements.questionContent.querySelectorAll("input").forEach((item) => {
            if (item !== input) item.checked = false;
          });
        }
        pendingIssueIds = [...elements.questionContent.querySelectorAll("input:checked")].map((item) => item.value);
        elements.next.disabled = pendingIssueIds.length === 0;
        elements.error.hidden = true;
      });
    });
  }

  function renderTask() {
    if (!currentTask) return;
    elements.error.hidden = true;
    const question = getQuestion(currentTask.questionId);
    const isFollowup = currentTask.type === "followup";
    updateProgress(currentTask.questionId, isFollowup);
    if (isFollowup) {
      renderFollowup(currentTask.questionId);
      const hasSaved = Boolean(answers[currentTask.questionId]?.followupIds?.length);
      elements.next.disabled = !hasSaved;
      elements.next.textContent = "Weiter zur nächsten Frage";
      document.getElementById("skip-followup").hidden = false;
    } else {
      renderMainQuestion(currentTask.questionId);
      elements.next.disabled = !answers[currentTask.questionId];
      elements.next.textContent = currentQuestionNumber(currentTask.questionId) === activeQuestionIds().length
        ? (activeMode === "kurz" ? "Weiter zur Auswertung" : "Weiter zur Auswertung")
        : "Weiter zur nächsten Frage";
      document.getElementById("skip-followup").hidden = true;
    }
    elements.previous.disabled = navigationHistory.length === 0;
    const heading = document.getElementById("question-title");
    if (heading) heading.focus({ preventScroll: true });
  }

  function nextPendingTask() {
    const tasks = makeTaskList();
    return tasks.length ? tasks[0] : null;
  }

  function advanceTask() {
    if (!currentTask) return;
    if (currentTask.type === "question" && !answers[currentTask.questionId]) {
      elements.error.hidden = false;
      return;
    }
    if (currentTask.type === "followup") {
      if (!pendingIssueIds.length) {
        elements.error.hidden = false;
        return;
      }
      answers[currentTask.questionId].followupIds = [...pendingIssueIds];
      skippedFollowups.add(currentTask.questionId);
    }
    navigationHistory.push(currentTask.key);
    const nextTask = nextPendingTask();
    if (nextTask) {
      currentTask = nextTask;
      renderTask();
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    if (editingFromResult) editingFromResult = false;
    showResult();
  }

  function skipCurrentFollowup() {
    if (!currentTask || currentTask.type !== "followup") return;
    skippedFollowups.add(currentTask.questionId);
    delete answers[currentTask.questionId].followupIds;
    navigationHistory.push(currentTask.key);
    const nextTask = nextPendingTask();
    if (nextTask) {
      currentTask = nextTask;
      renderTask();
    } else {
      editingFromResult = false;
      showResult();
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function goPrevious() {
    if (!navigationHistory.length) return;
    const key = navigationHistory.pop();
    const [type, questionId] = key.split(":");
    currentTask = { type, questionId, key };
    if (type === "followup") {
      skippedFollowups.delete(questionId);
      pendingIssueIds = [...(answers[questionId]?.followupIds || [])];
    }
    renderTask();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function getCurrentConcerns() {
    return activeQuestionIds()
      .map((id) => {
        const question = getQuestion(id);
        const answer = answers[id];
        if (!answer) return null;
        const option = getAnswerOption(question, answer.answerId);
        if (!option || !["improve", "change"].includes(option.rating)) return null;
        return { question, answer, option, rating: option.rating };
      })
      .filter(Boolean)
      .sort((left, right) => (left.rating === right.rating ? 0 : left.rating === "change" ? -1 : 1));
  }

  function getOpenPoints(question) {
    const answer = answers[question.id];
    if (!answer) return [];
    const option = getAnswerOption(question, answer.answerId);
    if (option.rating === "unknown") return [`${question.title} – deine Einschätzung steht noch aus.`];
    if (option.rating === "na") return [];
    const followup = question.followUpId ? data.followUps[question.followUpId] : null;
    if (!followup || !followup.showFor.includes(answer.answerId)) return [];
    if (activeMode === "kurz") return [`Im Schnellcheck nicht vertieft: ${followup.prompt}`];
    if (answer.followupIds?.length) {
      if (answer.followupIds.includes("unknown")) return [`${followup.prompt} – Ursache noch unklar.`];
      if (question.id === "f1" && answer.followupIds.includes("not_adjusted")) {
        return ["Sitz- und Arbeitshöhe passend einstellen und den Fußkontakt erneut prüfen."];
      }
      return [];
    }
    return [`${followup.prompt} – noch zu prüfen.`];
  }

  function getCategoryResults() {
    return Object.values(data.categories).map((category) => {
      const relevant = activeQuestionIds()
        .map((id) => getQuestion(id))
        .filter((question) => question.category === category.id && answers[question.id])
        .map((question) => ({ question, answer: answers[question.id], option: getAnswerOption(question, answers[question.id].answerId) }));
      if (!relevant.length) return null;
      const notRelevant = relevant.filter((entry) => entry.option.rating === "na");
      const good = relevant.filter((entry) => entry.option.rating === "good");
      const concerns = relevant.filter((entry) => ["improve", "change"].includes(entry.option.rating));
      const open = relevant.filter((entry) => entry.option.rating === "unknown")
        .flatMap((entry) => getOpenPoints(entry.question));
      relevant.filter((entry) => ["improve", "change"].includes(entry.option.rating))
        .forEach((entry) => open.push(...getOpenPoints(entry.question)));
      const status = concerns.length && open.length
        ? { label: "Verbesserung & Prüfung", css: "status-review" }
        : concerns.some((entry) => entry.option.rating === "change")
          ? { label: "Veränderung empfohlen", css: "status-change" }
          : concerns.length
            ? { label: "Verbesserung möglich", css: "status-change" }
            : open.length
              ? { label: "Noch zu prüfen", css: "status-review" }
              : good.length
                ? { label: "Passt bereits gut", css: "status-good" }
                : { label: "Nicht relevant", css: "status-na" };
      return { category, status, good, concerns, open: [...new Set(open)], notRelevant };
    }).filter(Boolean);
  }

  function contextHint(question) {
    if (context === "none") return "";
    if (context === "home") return "Beziehe den nächsten Schritt auf deinen Arbeitsplatz zu Hause; falls dir Ausstattung fehlt, sprich eine passende Lösung mit deinem Betrieb ab.";
    if (context === "changing") return "Prüfe, welche Anpassung sich an deinen wechselnden Arbeitsplätzen mitnehmen oder wiederholen lässt.";
    if (context === "mobile") return "Achte bei mobilen Arbeitsplätzen besonders darauf, welche Anpassung an deinem jeweiligen Einsatzort realistisch möglich ist.";
    if (context === "office" && question.category === "work") return "Stimme mögliche Änderungen an Arbeitsabläufen oder Ruhezeiten mit deinem Team ab.";
    return "";
  }

  function buildActions(concerns) {
    return concerns.map(({ question, answer, option }) => {
      const followup = getRelevantFollowup(question, answer.answerId);
      const issues = answer.followupIds || [];
      const detectedReasons = followup
        ? issues.map((id) => followup.options.find((item) => item.id === id)?.label).filter(Boolean)
        : [];
      const why = question.recommendation.why + (detectedReasons.length
        ? ` Als Grund hast du ausgewählt: ${detectedReasons.join("; ")}`
        : "");
      const hint = contextHint(question);
      return {
        questionId: question.id,
        questionTitle: question.title,
        priority: option.rating === "change" ? 2 : 1,
        why,
        self: `${question.recommendation.self}${hint ? ` ${hint}` : ""}`,
        success: question.recommendation.success,
        team: question.recommendation.team,
        issueIds: issues
      };
    }).sort((a, b) => b.priority - a.priority || activeQuestionIds().indexOf(a.questionId) - activeQuestionIds().indexOf(b.questionId));
  }

  function getProductIds() {
    const productIds = [];
    const add = (id) => {
      if (data.products[id] && !productIds.includes(id)) productIds.push(id);
    };
    activeQuestionIds().forEach((questionId) => {
      const question = getQuestion(questionId);
      const answer = answers[questionId];
      if (!answer) return;
      const option = getAnswerOption(question, answer.answerId);
      if (!option || !["improve", "change"].includes(option.rating)) return;
      const issues = answer.followupIds || [];
      if (questionId === "f1" && issues.includes("still_missing")) add("footrest");
      if (questionId === "f2" && issues.includes("yes")) add("activeSeat");
      if (questionId === "f3") add("armSupport");
      if (questionId === "f7") {
        if (issues.some((id) => ["shape", "grip", "hand"].includes(id))) add("mouseShape");
        if (issues.some((id) => ["hand", "shape"].includes(id))) add("trackball");
      }
      if (questionId === "f8") add("splitKeyboard");
      if (questionId === "f9") {
        add("laptopStand");
        add("desktopSet");
      }
      if (questionId === "f10") add("seatCushion");
      if (questionId === "f11" && !issues.includes("physical") &&
        issues.some((id) => ["forget", "tasks", "meetings"].includes(id))) add("deskBike");
      if (questionId === "f13" && issues.includes("people")) {
        add("noiseHeadset");
        add("noiseHeadsetAlt");
      }
    });
    return productIds;
  }

  function renderActionCard(action, kind) {
    const content = kind === "self"
      ? `<p><strong>Warum:</strong> ${escapeHtml(action.why)}</p><p><strong>Das probierst du:</strong> ${escapeHtml(action.self)}</p><p><strong>Woran du es erkennst:</strong> ${escapeHtml(action.success)}</p>`
      : `<p><strong>Warum:</strong> ${escapeHtml(action.why)}</p><p><strong>Das kannst du ansprechen:</strong> ${escapeHtml(action.team)}</p><p><strong>Woran du es erkennst:</strong> ${escapeHtml(action.success)}</p>`;
    return `<article class="action-card"><h4>${escapeHtml(action.questionTitle)}</h4>${content}</article>`;
  }

  function renderArea(entry) {
    const statusText = entry.status.css === "status-good" ? "✓ " + entry.status.label
      : entry.status.css === "status-change" ? "! " + entry.status.label
        : entry.status.css === "status-review" ? "? " + entry.status.label
          : "– " + entry.status.label;
    const goodItems = entry.good.map(({ question }) => `<li>${escapeHtml(question.title)}</li>`).join("");
    const concernItems = entry.concerns.map(({ question, option }) => `<li><strong>${option.rating === "change" ? "Veränderung empfohlen" : "Verbesserung möglich"}:</strong> ${escapeHtml(question.title)}</li>`).join("");
    const openItems = entry.open.map((point) => `<li>${escapeHtml(point)}</li>`).join("");
    const naItems = entry.notRelevant.map(({ question }) => `<li>${escapeHtml(question.title)}</li>`).join("");
    return `<article class="area-card ${entry.status.css}">
      <div class="area-card-header"><h4>${escapeHtml(entry.category.title)}</h4><span class="status-label">${escapeHtml(statusText)}</span></div>
      ${goodItems ? `<p><strong>Passt bereits gut:</strong></p><ul>${goodItems}</ul>` : ""}
      ${concernItems ? `<p><strong>Das kannst du verbessern:</strong></p><ul>${concernItems}</ul>` : ""}
      ${openItems ? `<p><strong>Das kannst du noch prüfen:</strong></p><ul>${openItems}</ul>` : ""}
      ${naItems ? `<p><strong>Nicht relevant:</strong></p><ul>${naItems}</ul>` : ""}
    </article>`;
  }

  function renderProducts(productIds) {
    elements.products.innerHTML = productIds.map((id) => {
      const product = data.products[id];
      return `<article class="product-card">
        <h4>${escapeHtml(product.label)}</h4>
        <p><strong>Warum vorgeschlagen?</strong> ${escapeHtml(product.why)}</p>
        <p><strong>Vorher prüfen:</strong> ${escapeHtml(product.before)}</p>
        <p><strong>So probierst du es aus:</strong> ${escapeHtml(product.trial)}</p>
        <p><strong>Woran du die Passung erkennst:</strong> ${escapeHtml(product.fit)}</p>
        <a href="${escapeHtml(product.href)}" target="_blank" rel="noopener noreferrer">In der ERGOthek ansehen</a>
      </article>`;
    }).join("");
    elements.productsSection.hidden = productIds.length === 0;
  }

  function renderSourceList(target) {
    target.innerHTML = data.sources.map((group) => `
      <details class="source-group">
        <summary>${escapeHtml(group.group)}</summary>
        <ul>${group.items.map((source) => `<li><a href="${escapeHtml(source.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a></li>`).join("")}</ul>
      </details>
    `).join("");
  }

  function renderPlan(actions) {
    elements.planRows.innerHTML = actions.map((action) => `
      <tr>
        <td contenteditable="true" role="textbox" aria-label="Was möchte ich verändern?">${escapeHtml(action.self)}</td>
        <td contenteditable="true" role="textbox" aria-label="Wer kann mich unterstützen?">${escapeHtml(action.team)}</td>
        <td contenteditable="true" role="textbox" aria-label="Bis wann möchte ich es ausprobieren?"></td>
        <td contenteditable="true" role="textbox" aria-label="Wann prüfe ich die Veränderung erneut?">${escapeHtml(action.success)}</td>
      </tr>
    `).join("");
    elements.planSection.hidden = activeMode !== "voll";
  }

  function renderAnswerReview() {
    elements.answers.innerHTML = activeQuestionIds().map((id) => {
      const question = getQuestion(id);
      const answer = answers[id];
      const option = answer ? getAnswerOption(question, answer.answerId) : null;
      const followup = answer?.followupIds?.length
        ? ` · Zusatzfrage: ${answer.followupIds.map((issueId) => {
          const item = data.followUps[question.followUpId]?.options.find((candidate) => candidate.id === issueId);
          return item?.label || issueId;
        }).join("; ")}`
        : "";
      return `<li><button type="button" data-edit-question="${id}"><strong>${escapeHtml(question.title)}</strong><br>${escapeHtml(option?.label || "Noch keine Antwort")}${escapeHtml(followup)}</button></li>`;
    }).join("");
    elements.answers.querySelectorAll("[data-edit-question]").forEach((button) => {
      button.addEventListener("click", () => editQuestion(button.dataset.editQuestion));
    });
  }

  function showResult() {
    const concerns = getCurrentConcerns();
    const actions = buildActions(concerns);
    const areas = getCategoryResults();
    const productIds = getProductIds();
    const openCount = areas.reduce((total, area) => total + area.open.length, 0);
    const goodCount = areas.reduce((total, area) => total + area.good.length, 0);
    const variant = config.variants[activeMode];

    elements.quiz.hidden = true;
    elements.setup.hidden = true;
    elements.result.hidden = false;
    elements.resultVariant = document.getElementById("result-variant");
    elements.resultVariant.textContent = variant.title;
    elements.printVariant.textContent = variant.title;
    elements.printDate.textContent = new Date().toLocaleDateString("de-DE");
    elements.resultTitle.textContent = concerns.length
      ? (activeMode === "voll" ? "Dein persönlicher Maßnahmenplan" : "Deine wichtigsten nächsten Schritte")
      : openCount
        ? "Deine Auswertung – einige Punkte sind noch offen"
        : "Deine geprüften Punkte passen bereits gut";
    elements.resultSummary.textContent = concerns.length
      ? `${concerns.length} ${concerns.length === 1 ? "Antwort" : "Antworten"} zeigen konkrete Ansatzpunkte. Beginne mit einer Veränderung, die zu deinem Arbeitsalltag passt.${openCount ? ` ${openCount} Punkt${openCount === 1 ? " ist" : "e sind"} noch zu prüfen.` : ""}`
      : openCount
        ? `Bei ${goodCount} geprüften ${goodCount === 1 ? "Punkt" : "Punkten"} passt es bereits gut. ${openCount} ${openCount === 1 ? "Punkt ist" : "Punkte sind"} noch zu prüfen; unklare Antworten zählen nicht als positive oder negative Bewertung.`
        : `Bei den ${goodCount} beurteilten Punkten sind derzeit keine Verbesserungen markiert. Nicht zutreffende Fragen zählen nicht als positive Bewertung.`;
    elements.areas.innerHTML = areas.map(renderArea).join("");

    const visibleActions = activeMode === "kurz" ? actions.slice(0, 3) : actions;
    const additionalActions = activeMode === "kurz" ? actions.slice(3) : [];
    elements.selfActions.innerHTML = visibleActions.map((action) => renderActionCard(action, "self")).join("");
    elements.teamActions.innerHTML = visibleActions
      .filter((action) => action.team)
      .map((action) => renderActionCard(action, "team"))
      .join("");
    elements.selfSection.hidden = actions.length === 0;
    elements.teamSection.hidden = !visibleActions.some((action) => action.team);
    elements.additional.hidden = additionalActions.length === 0;
    elements.additionalActions.innerHTML = additionalActions.map((action) => renderActionCard(action, "self")).join("");
    renderProducts(productIds);
    renderPlan(actions);
    renderAnswerReview();
    renderSourceList(elements.sources);
    if (config.brochure.enabled && config.brochure.onlineUrl) {
      elements.brochureCta.hidden = false;
      elements.brochureAnchor.href = config.brochure.onlineUrl;
    } else {
      elements.brochureCta.hidden = true;
    }
    elements.deepenPrompt.hidden = activeMode !== "kurz";
    elements.resultTitle.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  let collapsedResultDetails = [];
  window.addEventListener("beforeprint", () => {
    collapsedResultDetails = [...document.querySelectorAll("#result-view details:not([open])")];
    collapsedResultDetails.forEach((detail) => { detail.open = true; });
  });
  window.addEventListener("afterprint", () => {
    collapsedResultDetails.forEach((detail) => { detail.open = false; });
    collapsedResultDetails = [];
  });

  function editQuestion(questionId) {
    if (!answers[questionId]) return;
    editingFromResult = true;
    elements.result.hidden = true;
    elements.quiz.hidden = false;
    currentTask = { type: "question", questionId, key: `question:${questionId}` };
    navigationHistory = [];
    renderTask();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deepenCheck() {
    activeMode = "voll";
    selectedMode = "voll";
    skippedFollowups = new Set();
    navigationHistory = [];
    editingFromResult = false;
    const query = new URLSearchParams(window.location.search);
    query.set("modus", "voll");
    window.history.replaceState(null, "", `${window.location.pathname}?${query.toString()}`);
    elements.result.hidden = true;
    elements.quiz.hidden = false;
    elements.variantLabel.textContent = config.variants.voll.title;
    const tasks = makeTaskList();
    if (tasks.length) {
      currentTask = tasks[0];
      renderTask();
    } else {
      showResult();
    }
  }

  function restart() {
    answers = Object.create(null);
    skippedFollowups = new Set();
    navigationHistory = [];
    currentTask = null;
    editingFromResult = false;
    activeMode = "";
    selectedMode = "";
    context = "none";
    const query = new URLSearchParams(window.location.search);
    query.delete("modus");
    const suffix = query.toString();
    window.history.replaceState(null, "", suffix ? `${window.location.pathname}?${suffix}` : window.location.pathname);
    elements.result.hidden = true;
    elements.quiz.hidden = true;
    elements.setup.hidden = false;
    renderSetup();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  elements.setupVariants.addEventListener("change", (event) => {
    if (event.target.name === "check-mode") selectedMode = event.target.value;
    elements.begin.disabled = !selectedMode;
    elements.begin.textContent = selectedMode
      ? `${selectedMode === "kurz" ? "Schnellcheck" : "Ausführlichen Check"} starten`
      : "Check auswählen";
  });
  elements.begin.addEventListener("click", () => startCheck(selectedMode));
  elements.next.addEventListener("click", advanceTask);
  elements.previous.addEventListener("click", goPrevious);
  document.getElementById("skip-followup").addEventListener("click", skipCurrentFollowup);
  document.getElementById("change-mode").addEventListener("click", restart);
  document.getElementById("deepen-check").addEventListener("click", deepenCheck);
  document.getElementById("restart-check").addEventListener("click", restart);
  document.getElementById("print-results").addEventListener("click", () => window.print());

  renderSetup();
  if (allowedModes.has(initialMode)) {
    const radio = document.querySelector(`input[name="check-mode"][value="${initialMode}"]`);
    if (radio) radio.checked = true;
    elements.begin.disabled = false;
    elements.begin.textContent = `${initialMode === "kurz" ? "Schnellcheck" : "Ausführlichen Check"} starten`;
  }
})();
