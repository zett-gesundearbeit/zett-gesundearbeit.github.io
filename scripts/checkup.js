"use strict";

(() => {
  const config = window.SITE_CONFIG;
  const data = window.CHECKUP_DATA;
  if (!config || !data) return;

  const elements = {
    setup: document.getElementById("setup-view"),
    setupEyebrow: document.getElementById("setup-eyebrow"),
    setupTitle: document.getElementById("setup-title"),
    setupDescription: document.getElementById("setup-description"),
    setupVariants: document.getElementById("setup-variants"),
    chooseOtherMode: document.getElementById("choose-other-mode"),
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
    reviewGuidance: document.getElementById("review-guidance"),
    areas: document.getElementById("area-results"),
    prioritySection: document.getElementById("priority-section"),
    priorityActions: document.getElementById("priority-actions"),
    contextNote: document.getElementById("context-note"),
    productsSection: document.getElementById("products-section"),
    products: document.getElementById("product-results"),
    additional: document.getElementById("additional-actions"),
    additionalActions: document.getElementById("additional-action-list"),
    deepenPrompt: document.getElementById("deepen-prompt"),
    planSection: document.getElementById("plan-section"),
    planRows: document.getElementById("plan-rows"),
    customActionForm: document.getElementById("custom-action-form"),
    customActionInput: document.getElementById("custom-action-input"),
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
  let showVariantPicker = false;
  let isDeepening = false;
  let deepeningQuestionIds = [];
  let planItems = Object.create(null);
  let customActionNumber = 0;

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
    const hasDirectMode = allowedModes.has(selectedMode) && !showVariantPicker;
    if (hasDirectMode) {
      const title = selectedMode === "kurz" ? "Dein Schnellcheck" : "Dein ausführlicher Check";
      const description = selectedMode === "kurz"
        ? "10 Fragen · ca. 2–3 Minuten"
        : "15 Fragen und individuelle Zusatzfragen · ca. 5–7 Minuten";
      elements.setupEyebrow.textContent = "Vor dem Start";
      elements.setupTitle.textContent = title;
      elements.setupDescription.textContent = selectedMode === "kurz"
        ? "Erhalte einen schnellen Überblick und deine wichtigsten Verbesserungsvorschläge."
        : "Erhalte eine genauere Auswertung mit individuellen Zusatzfragen und persönlichem Maßnahmenplan.";
      elements.setupVariants.innerHTML = `
        <div class="selected-variant-summary">
          <p>${escapeHtml(description)}</p>
        </div>`;
      elements.chooseOtherMode.hidden = false;
    } else {
      elements.setupEyebrow.textContent = "Vor dem Start";
      elements.setupTitle.textContent = "Wähle deine Checkvariante";
      elements.setupDescription.textContent = "Deine Antworten werden nur während dieses Checks im Arbeitsspeicher gehalten.";
      elements.setupVariants.innerHTML = Object.entries(config.variants).map(([id, variant]) => `
        <label class="setup-variant">
          <input type="radio" name="check-mode" value="${id}" ${selectedMode === id ? "checked" : ""}>
          <strong>${escapeHtml(variant.title)}</strong>
          <span>${id === "kurz" ? "10 Fragen" : "15 Fragen und individuelle Zusatzfragen"} · ${escapeHtml(variant.time)}</span>
          <p>${escapeHtml(variant.result)}</p>
        </label>
      `).join("");
      elements.chooseOtherMode.hidden = true;
    }
    elements.contextOptions.innerHTML = data.contextOptions.map((option) => `
      <label class="context-choice">
        <input type="radio" name="work-context" value="${option.id}" ${context === option.id ? "checked" : ""}>
        <span>${escapeHtml(option.label)}</span>
      </label>
    `).join("");
    elements.begin.disabled = !selectedMode;
    elements.begin.textContent = selectedMode ? "Los geht's" : "Check auswählen";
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
    showVariantPicker = false;
    isDeepening = false;
    deepeningQuestionIds = [];
    if (!preserveAnswers) {
      answers = Object.create(null);
      skippedFollowups = new Set();
      navigationHistory = [];
      planItems = Object.create(null);
      customActionNumber = 0;
      document.getElementById("personal-notes").value = "";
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
    const completed = ids.filter((id) => answers[id]?.answerId).length;
    const percent = Math.round((completed / ids.length) * 100);
    const number = currentQuestionNumber(questionId);
    const category = data.categories[getQuestion(questionId).category].title;
    const mainLabel = isDeepening
      ? `Ergänzende Frage ${deepeningQuestionIds.indexOf(questionId) + 1} von ${deepeningQuestionIds.length}`
      : `Frage ${number} von ${ids.length}`;
    const description = `${completed} von ${ids.length} Hauptfragen beantwortet${isFollowup ? `; Zusatzfrage zu ${category}` : ""}`;
    elements.counter.textContent = isFollowup
      ? (isDeepening ? `Zusatzfrage · ${category}` : `Zusatzfrage zu Frage ${number} von ${ids.length}`)
      : mainLabel;
    elements.progress.setAttribute("aria-valuenow", String(percent));
    elements.progress.setAttribute("aria-valuetext", description);
    elements.progressValue.style.width = `${percent}%`;
    elements.category.textContent = isFollowup && isDeepening ? description : category;
  }

  function renderMainQuestion(questionId) {
    const question = getQuestion(questionId);
    const answer = answers[questionId];
    elements.questionContent.innerHTML = `
      <fieldset class="question-group" data-question-id="${questionId}">
        <legend id="question-title" tabindex="-1">${escapeHtml(question.title)}</legend>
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
        elements.next.textContent = nextButtonLabel();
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
      ${isDeepening ? `<p class="followup-category">Zusatzfrage · ${escapeHtml(data.categories[question.category].title)}</p>` : ""}
      <fieldset class="followup-group" data-question-id="${questionId}">
        <legend id="question-title" tabindex="-1">${escapeHtml(followup.prompt)}</legend>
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

  function nextButtonLabel() {
    if (!currentTask) return "Weiter zur nächsten Frage";
    if (currentTask.type === "question") {
      const answer = answers[currentTask.questionId];
      if (answer && getRelevantFollowup(getQuestion(currentTask.questionId), answer.answerId) &&
        !answer.followupIds?.length && !skippedFollowups.has(currentTask.questionId)) {
        return "Weiter zur Zusatzfrage";
      }
    }
    return makeTaskList().some((task) => task.key !== currentTask.key)
      ? "Weiter zur nächsten Frage"
      : "Weiter zur Auswertung";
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
      elements.next.textContent = nextButtonLabel();
      document.getElementById("skip-followup").hidden = false;
    } else {
      renderMainQuestion(currentTask.questionId);
      elements.next.disabled = !answers[currentTask.questionId];
      elements.next.textContent = nextButtonLabel();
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
    if (option.rating === "unknown") return [`${question.shortLabel || question.title}: Deine Einschätzung steht noch aus.`];
    if (option.rating === "na") return [];
    const followup = question.followUpId ? data.followUps[question.followUpId] : null;
    if (!followup || !followup.showFor.includes(answer.answerId)) return [];
    if (activeMode === "kurz") return [];
    if (answer.followupIds?.length) {
      if (answer.followupIds.includes("unknown")) return [`${question.shortLabel || question.title}: Ursache noch unklar.`];
      if (question.id === "f1" && answer.followupIds.includes("not_adjusted")) {
        return ["Sitz- und Arbeitshöhe passend einstellen und den Fußkontakt erneut prüfen."];
      }
      return [];
    }
    if (skippedFollowups.has(question.id)) return [];
    return [`${question.shortLabel || question.title}: Ursache noch nicht geprüft.`];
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
      const partial = relevant.filter((entry) => entry.option.rating === "improve");
      const negative = relevant.filter((entry) => entry.option.rating === "change");
      const unknown = relevant.filter((entry) => entry.option.rating === "unknown");
      const concerns = [...negative, ...partial];
      const open = [...unknown, ...concerns].flatMap((entry) => getOpenPoints(entry.question));
      const skipped = concerns.filter(({ question }) => skippedFollowups.has(question.id))
        .map(({ question }) => question.shortLabel || question.title);
      const status = concerns.length
        ? negative.length
          ? { label: "Verbesserung nötig", css: "status-change", icon: "!" }
          : { label: "Teilweise erfüllt", css: "status-review", icon: "!" }
        : unknown.length || open.length
          ? { label: "Noch zu prüfen", css: "status-review", icon: "?" }
          : good.length
            ? { label: "Funktioniert gut", css: "status-good", icon: "✓" }
            : { label: "Nicht zutreffend", css: "status-na", icon: "–" };
      return { category, status, good, partial, negative, unknown, open: [...new Set(open)], skipped, notRelevant };
    }).filter(Boolean);
  }

  function getContextNote() {
    if (context === "home") {
      return {
        title: "Dein Arbeitsplatz im Homeoffice",
        text: "Prüfe zuerst, welche Einstellungen du selbst verändern kannst. Wenn dir geeignete Arbeitsmittel fehlen, besprich mögliche Lösungen mit deinem Betrieb."
      };
    }
    if (context === "changing") {
      return {
        title: "Deine wechselnden Arbeitsplätze",
        text: "Nimm dir beim Wechsel kurz Zeit, um Sitzhöhe, Bildschirm und Arbeitsmittel neu einzustellen."
      };
    }
    if (context === "mobile") {
      return {
        title: "Dein mobiler Arbeitsplatz",
        text: "Prüfe, welche Anpassungen an deinem jeweiligen Einsatzort möglich sind und welche Arbeitsmittel du dafür brauchst."
      };
    }
    return null;
  }

  function buildActions(concerns) {
    const actions = concerns.flatMap(({ question, answer, option }) => {
      const issues = answer.followupIds || [];
      const mapped = (data.causeRecommendations[question.id] || {});
      const specific = issues
        .map((issueId) => mapped[issueId] ? { ...mapped[issueId], id: `${question.id}-${issueId}`, issueIds: [issueId] } : null)
        .filter(Boolean);
      if (question.id === "f1" && issues.includes("not_adjusted")) {
        specific.push({
          id: "f1-not-adjusted",
          title: "Sitz- und Arbeitshöhe einstellen",
          why: "Du hast noch nicht geprüft, ob eine passende Einstellung den Fußkontakt verbessert.",
          self: "Stelle Sitz- und Arbeitshöhe so ein, dass deine Füße bequem aufliegen, und prüfe den Kontakt erneut.",
          team: "Bitte um Unterstützung beim Einstellen von Stuhl und Tisch, wenn du Hilfe brauchst.",
          success: "Beide Füße stehen bequem auf oder du weißt, welche Anpassung noch fehlt.",
          productIds: [],
          issueIds: ["not_adjusted"]
        });
      }
      if (specific.length) return specific.map((action) => ({
        ...action,
        questionId: question.id,
        shortLabel: question.shortLabel || question.title,
        priority: option.rating === "change" ? 2 : 1
      }));
      return [{
        id: question.id,
        questionId: question.id,
        shortLabel: question.shortLabel || question.title,
        title: question.recommendation.title,
        why: question.recommendation.why,
        self: question.recommendation.self,
        team: question.recommendation.team,
        success: question.recommendation.success,
        productIds: [],
        issueIds: [],
        priority: option.rating === "change" ? 2 : 1
      }];
    });
    return actions.sort((left, right) =>
      right.priority - left.priority ||
      Number(Boolean(right.issueIds.length)) - Number(Boolean(left.issueIds.length)) ||
      activeQuestionIds().indexOf(left.questionId) - activeQuestionIds().indexOf(right.questionId)
    );
  }

  function getProductIds(actions) {
    const productIds = [];
    const add = (id) => {
      if (data.products[id] && !productIds.includes(id)) productIds.push(id);
    };
    actions.forEach((action) => (action.productIds || []).forEach(add));
    activeQuestionIds().forEach((questionId) => {
      const question = getQuestion(questionId);
      const answer = answers[questionId];
      if (!answer) return;
      const option = getAnswerOption(question, answer.answerId);
      if (!option || !["improve", "change"].includes(option.rating)) return;
      const issues = answer.followupIds || [];
      if (questionId === "f1" && issues.includes("still_missing")) add("footrest");
      if (questionId === "f2" && issues.includes("yes")) add("activeSeat");
      if (questionId === "f9") {
        add("laptopStand");
        add("desktopSet");
      }
    });
    return productIds.slice(0, 3);
  }

  function renderActionCard(action) {
    const planItem = planItems[action.id];
    return `<article class="action-card" data-action-id="${escapeHtml(action.id)}">
      <h4>${escapeHtml(action.title || action.shortLabel)}</h4>
      <p class="action-lead">${escapeHtml(action.self)}</p>
      <details>
        <summary>Warum wird mir das empfohlen?</summary>
        <p>${escapeHtml(action.why)}</p>
      </details>
      <details>
        <summary>Wie kann ich das konkret umsetzen?</summary>
        <p>${escapeHtml(action.self)}</p>
        ${action.team ? `<p><strong>Im Team oder Betrieb:</strong> ${escapeHtml(action.team)}</p>` : ""}
      </details>
      <details>
        <summary>Woran erkenne ich eine Verbesserung?</summary>
        <p>${escapeHtml(action.success)}</p>
      </details>
      ${activeMode === "voll" ? `<label class="plan-toggle"><input type="checkbox" data-plan-toggle="${escapeHtml(action.id)}" ${planItem?.included ? "checked" : ""}> In den Maßnahmenplan übernehmen</label>` : ""}
    </article>`;
  }

  function renderArea(entry) {
    const labels = (entries) => entries.map(({ question }) => `<li>${escapeHtml(question.shortLabel || question.title)}</li>`).join("");
    const concernLabels = (entries, label) => entries.length
      ? `<h5>${label}</h5><ul>${labels(entries)}</ul>`
      : "";
    const openItems = entry.open.map((point) => `<li>${escapeHtml(point)}</li>`).join("");
    const skippedItems = entry.skipped.map((label) => `<li>${escapeHtml(label)}</li>`).join("");
    return `<details class="area-card ${entry.status.css}">
      <summary>
        <span class="area-status-icon" aria-hidden="true">${entry.status.icon}</span>
        <span class="area-title">${escapeHtml(entry.category.title)}</span>
        <span class="status-label">${escapeHtml(entry.status.label)}</span>
      </summary>
      <div class="area-card-content">
        ${entry.good.length ? `<h5>Was bereits gut funktioniert</h5><ul>${labels(entry.good)}</ul>` : ""}
        ${concernLabels(entry.negative, "Was du verbessern kannst")}
        ${concernLabels(entry.partial, "Was teilweise gut funktioniert")}
        ${openItems ? `<h5>Was noch geprüft werden sollte</h5><ul>${openItems}</ul>` : ""}
        ${skippedItems ? `<h5>Zusatzfragen übersprungen</h5><ul>${skippedItems}</ul>` : ""}
        ${entry.unknown.length && !openItems ? `<h5>Was noch geprüft werden sollte</h5><ul>${labels(entry.unknown)}</ul>` : ""}
        ${entry.notRelevant.length ? `<h5>Nicht zutreffend</h5><ul>${labels(entry.notRelevant)}</ul>` : ""}
      </div>
    </details>`;
  }

  function renderProducts(productIds) {
    elements.products.innerHTML = productIds.map((id) => {
      const product = data.products[id];
      return `<article class="product-card">
        <h4>${escapeHtml(product.label)}</h4>
        <p><strong>Warum vorgeschlagen?</strong> ${escapeHtml(product.why)}</p>
        <p><strong>Vorher prüfen:</strong> ${escapeHtml(product.before)}</p>
        <p><strong>So probierst du es aus:</strong> ${escapeHtml(product.trial)}</p>
        <p><strong>So merkst du, ob es dir hilft:</strong> ${escapeHtml(product.fit)}</p>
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

  function renderPlan() {
    const items = Object.values(planItems).filter((item) => item.included);
    elements.planRows.innerHTML = items.length ? items.map((item) => `
      <article class="plan-item">
        <h4>${escapeHtml(item.title)}</h4>
        <label>Was möchte ich verändern?
          <textarea data-plan-id="${escapeHtml(item.id)}" data-plan-field="action" rows="2">${escapeHtml(item.action)}</textarea>
        </label>
        <label>Wer kann mich unterstützen?
          <textarea data-plan-id="${escapeHtml(item.id)}" data-plan-field="support" rows="2">${escapeHtml(item.support)}</textarea>
        </label>
        <label>Bis wann möchte ich es ausprobieren?
          <input type="date" data-plan-id="${escapeHtml(item.id)}" data-plan-field="dueDate" value="${escapeHtml(item.dueDate)}">
        </label>
        <label>Woran erkenne ich eine Verbesserung?
          <textarea data-plan-id="${escapeHtml(item.id)}" data-plan-field="successCriterion" rows="2">${escapeHtml(item.successCriterion)}</textarea>
        </label>
        <label>Wann überprüfe ich die Veränderung erneut?
          <input type="date" data-plan-id="${escapeHtml(item.id)}" data-plan-field="reviewDate" value="${escapeHtml(item.reviewDate)}">
        </label>
        ${item.isCustom ? `<button class="text-button remove-plan-item" type="button" data-remove-plan-item="${escapeHtml(item.id)}">Eigene Maßnahme entfernen</button>` : ""}
      </article>
    `).join("") : `<p class="empty-plan-note">Noch keine Maßnahmen ausgewählt. Du kannst Empfehlungen oben übernehmen oder eine eigene Maßnahme ergänzen.</p>`;
    elements.planSection.hidden = activeMode !== "voll";
  }

  function renderAnswerReview() {
    elements.answers.innerHTML = activeQuestionIds().map((id) => {
      const question = getQuestion(id);
      const answer = answers[id];
      const option = answer ? getAnswerOption(question, answer.answerId) : null;
      const followup = answer?.followupIds?.length
        ? `Zusatzfrage: ${answer.followupIds.map((issueId) => {
          const item = data.followUps[question.followUpId]?.options.find((candidate) => candidate.id === issueId);
          return item?.label || issueId;
        }).join("; ")}`
        : question.followUpId && answer && data.followUps[question.followUpId].showFor.includes(answer.answerId)
          ? activeMode === "kurz"
            ? "Zusatzfrage im Schnellcheck nicht gestellt"
            : skippedFollowups.has(id)
              ? "Zusatzfrage übersprungen"
              : "Zusatzfrage noch nicht beantwortet"
          : "";
      return `<li><button type="button" data-edit-question="${id}">
        <strong>${escapeHtml(question.shortLabel || question.title)}</strong>
        <span>${escapeHtml(question.title)}</span>
        <span>Antwort: ${escapeHtml(option?.label || "Noch keine Antwort")}</span>
        ${followup ? `<span class="answer-followup-state">${escapeHtml(followup)}</span>` : ""}
      </button></li>`;
    }).join("");
    elements.answers.querySelectorAll("[data-edit-question]").forEach((button) => {
      button.addEventListener("click", () => editQuestion(button.dataset.editQuestion));
    });
  }

  function showResult() {
    const concerns = getCurrentConcerns();
    const actions = buildActions(concerns);
    const areas = getCategoryResults();
    const productIds = getProductIds(actions);
    const answersForMode = activeQuestionIds().map((id) => {
      const question = getQuestion(id);
      const answer = answers[id];
      return answer ? getAnswerOption(question, answer.answerId) : null;
    }).filter(Boolean);
    const counts = {
      good: answersForMode.filter((option) => option.rating === "good").length,
      partial: answersForMode.filter((option) => option.rating === "improve").length,
      negative: answersForMode.filter((option) => option.rating === "change").length,
      unknown: answersForMode.filter((option) => option.rating === "unknown").length,
      notRelevant: answersForMode.filter((option) => option.rating === "na").length
    };
    const evaluated = counts.good + counts.partial + counts.negative;
    const concernCount = counts.partial + counts.negative;
    const variant = config.variants[activeMode];

    elements.quiz.hidden = true;
    elements.setup.hidden = true;
    elements.result.hidden = false;
    isDeepening = false;
    elements.resultVariant = document.getElementById("result-variant");
    elements.resultVariant.textContent = variant.title;
    elements.printVariant.textContent = variant.title;
    elements.printDate.textContent = new Date().toLocaleDateString("de-DE");
    if (evaluated === 0 && counts.unknown > 0) {
      elements.resultTitle.textContent = "Für eine Einschätzung fehlen noch Informationen";
      elements.resultSummary.textContent = "Du konntest die Fragen bisher nicht sicher beantworten. Probiere die beschriebenen Situationen direkt an deinem Arbeitsplatz aus und wiederhole anschließend den Check.";
      elements.reviewGuidance.innerHTML = `<h3>So kannst du die Fragen prüfen</h3><ul>
        <li>Stelle Stuhl und Arbeitsfläche so ein, wie du sie gewöhnlich nutzt.</li>
        <li>Beobachte eine typische Aufgabe und achte darauf, was bequem gelingt.</li>
        <li>Wenn du eine Situation nicht selbst beurteilen kannst, bitte eine passende Ansprechperson um Unterstützung.</li>
      </ul>`;
      elements.reviewGuidance.hidden = false;
    } else if (concernCount > 0) {
      const needsDeepening = activeMode === "kurz" && concerns.some(({ question, answer }) =>
        question.followUpId && data.followUps[question.followUpId].showFor.includes(answer.answerId));
      elements.resultTitle.textContent = "Deine wichtigsten nächsten Schritte";
      elements.resultSummary.textContent = `${counts.good ? `Bei ${counts.good} ${counts.good === 1 ? "Punkt" : "Punkten"} passt dein Arbeitsplatz bereits gut zu deinen Bedürfnissen. ` : ""}Bei ${concernCount} ${concernCount === 1 ? "Punkt" : "Punkten"} kannst du etwas verbessern.${needsDeepening ? " Im ausführlichen Check kannst du die Ursachen genauer prüfen." : ""}${counts.unknown ? ` ${counts.unknown} ${counts.unknown === 1 ? "Punkt ist" : "Punkte sind"} noch offen.` : ""}${counts.notRelevant ? ` ${counts.notRelevant} ${counts.notRelevant === 1 ? "Frage trifft" : "Fragen treffen"} nicht zu und ${counts.notRelevant === 1 ? "wird" : "werden"} nicht bewertet.` : ""}`;
      elements.reviewGuidance.hidden = true;
      elements.reviewGuidance.innerHTML = "";
    } else if (counts.unknown > 0) {
      elements.resultTitle.textContent = "Einige Punkte sind noch offen";
      elements.resultSummary.textContent = `${counts.good ? `Bei ${counts.good} ${counts.good === 1 ? "Punkt" : "Punkten"} passt dein Arbeitsplatz bereits gut. ` : ""}${counts.unknown} ${counts.unknown === 1 ? "Punkt lässt" : "Punkte lassen"} sich noch nicht sicher einschätzen. Nicht beurteilbare Antworten zählen weder als positiv noch als negativ.`;
      elements.reviewGuidance.innerHTML = `<h3>Das kannst du noch prüfen</h3><ul>${activeQuestionIds()
        .filter((id) => answers[id] && getAnswerOption(getQuestion(id), answers[id].answerId).rating === "unknown")
        .slice(0, 3)
        .map((id) => `<li>${escapeHtml(getQuestion(id).shortLabel || getQuestion(id).title)}: Prüfe die Situation bei einer typischen Aufgabe direkt an deinem Arbeitsplatz.</li>`)
        .join("")}</ul>`;
      elements.reviewGuidance.hidden = false;
    } else if (counts.good > 0) {
      elements.resultTitle.textContent = "Deine geprüften Punkte passen bereits gut";
      elements.resultSummary.textContent = `Bei allen ${evaluated} beurteilten ${evaluated === 1 ? "Punkt" : "Punkten"} sind derzeit keine Verbesserungen markiert. Nicht zutreffende Fragen zählen nicht als positiv oder negativ.`;
      elements.reviewGuidance.hidden = true;
      elements.reviewGuidance.innerHTML = "";
    } else {
      elements.resultTitle.textContent = "Diese Fragen treffen auf deinen Arbeitsplatz nicht zu";
      elements.resultSummary.textContent = "Die als nicht zutreffend markierten Fragen werden nicht positiv oder negativ gewertet. Für eine allgemeine Einschätzung fehlen passende Angaben.";
      elements.reviewGuidance.hidden = true;
      elements.reviewGuidance.innerHTML = "";
    }
    elements.areas.innerHTML = areas.map(renderArea).join("");

    const knownActionIds = new Set(actions.map((action) => action.id));
    Object.keys(planItems).forEach((id) => {
      if (!planItems[id].isCustom && !knownActionIds.has(id)) delete planItems[id];
    });
    actions.forEach((action, index) => {
      if (!planItems[action.id]) {
        planItems[action.id] = {
          id: action.id,
          title: action.title || action.shortLabel,
          action: action.self,
          support: action.team || "",
          dueDate: "",
          successCriterion: action.success || "",
          reviewDate: "",
          included: index < 3,
          isCustom: false
        };
      }
    });
    const contextNote = getContextNote();
    elements.contextNote.hidden = !contextNote;
    elements.contextNote.innerHTML = contextNote
      ? `<h3>${escapeHtml(contextNote.title)}</h3><p>${escapeHtml(contextNote.text)}</p>`
      : "";
    const priorityActions = actions.slice(0, 3);
    const additionalActions = actions.slice(3);
    elements.prioritySection.hidden = priorityActions.length === 0;
    elements.priorityActions.innerHTML = priorityActions.map(renderActionCard).join("");
    elements.additional.hidden = additionalActions.length === 0;
    elements.additionalActions.innerHTML = additionalActions.map(renderActionCard).join("");
    renderProducts(productIds);
    renderPlan();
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
  let textareaPrintHeights = [];
  window.addEventListener("beforeprint", () => {
    collapsedResultDetails = [...document.querySelectorAll("#result-view:not([hidden]) details:not([open])")];
    collapsedResultDetails.forEach((detail) => { detail.open = true; });
    textareaPrintHeights = [...document.querySelectorAll("#result-view:not([hidden]) textarea")].map((textarea) => ({
      textarea,
      height: textarea.style.height,
      overflow: textarea.style.overflow
    }));
    textareaPrintHeights.forEach(({ textarea }) => {
      textarea.style.height = `${Math.max(textarea.scrollHeight, 48)}px`;
      textarea.style.overflow = "visible";
    });
  });
  window.addEventListener("afterprint", () => {
    collapsedResultDetails.forEach((detail) => { detail.open = false; });
    collapsedResultDetails = [];
    textareaPrintHeights.forEach(({ textarea, height, overflow }) => {
      textarea.style.height = height;
      textarea.style.overflow = overflow;
    });
    textareaPrintHeights = [];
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
    isDeepening = true;
    deepeningQuestionIds = activeQuestionIds("voll").filter((id) => !answers[id]?.answerId);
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
    showVariantPicker = false;
    isDeepening = false;
    deepeningQuestionIds = [];
    planItems = Object.create(null);
    customActionNumber = 0;
    document.getElementById("personal-notes").value = "";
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

  function changeMode() {
    if (Object.keys(answers).length && !window.confirm("Beim Wechsel der Checkvariante werden deine bisherigen Antworten und Notizen gelöscht. Möchtest du fortfahren?")) return;
    answers = Object.create(null);
    skippedFollowups = new Set();
    navigationHistory = [];
    currentTask = null;
    activeMode = "";
    selectedMode = "";
    context = "none";
    isDeepening = false;
    deepeningQuestionIds = [];
    planItems = Object.create(null);
    customActionNumber = 0;
    document.getElementById("personal-notes").value = "";
    showVariantPicker = true;
    elements.result.hidden = true;
    elements.quiz.hidden = true;
    elements.setup.hidden = false;
    renderSetup();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  elements.setupVariants.addEventListener("change", (event) => {
    if (event.target.name === "check-mode") selectedMode = event.target.value;
    elements.begin.disabled = !selectedMode;
    elements.begin.textContent = selectedMode ? "Los geht's" : "Check auswählen";
  });
  elements.chooseOtherMode.addEventListener("click", () => {
    showVariantPicker = true;
    renderSetup();
    const selected = elements.setupVariants.querySelector('input[name="check-mode"]:checked');
    selected?.focus();
  });
  elements.begin.addEventListener("click", () => startCheck(selectedMode));
  elements.next.addEventListener("click", advanceTask);
  elements.previous.addEventListener("click", goPrevious);
  elements.result.addEventListener("change", (event) => {
    const toggle = event.target.closest("[data-plan-toggle]");
    if (!toggle) return;
    const item = planItems[toggle.dataset.planToggle];
    if (!item) return;
    item.included = toggle.checked;
    renderPlan();
  });
  elements.planRows.addEventListener("input", (event) => {
    const field = event.target.closest("[data-plan-id][data-plan-field]");
    if (!field) return;
    const item = planItems[field.dataset.planId];
    if (item) item[field.dataset.planField] = field.value;
  });
  elements.planRows.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove-plan-item]");
    if (!removeButton) return;
    delete planItems[removeButton.dataset.removePlanItem];
    renderPlan();
  });
  elements.customActionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = elements.customActionInput.value.trim();
    if (!title) {
      elements.customActionInput.focus();
      return;
    }
    const id = `custom-${++customActionNumber}`;
    planItems[id] = {
      id,
      title: "Eigene Maßnahme",
      action: title,
      support: "",
      dueDate: "",
      successCriterion: "",
      reviewDate: "",
      included: true,
      isCustom: true
    };
    elements.customActionInput.value = "";
    renderPlan();
    elements.planSection.open = true;
    elements.planRows.querySelector(`[data-plan-id="${id}"][data-plan-field="action"]`)?.focus();
  });
  document.getElementById("skip-followup").addEventListener("click", skipCurrentFollowup);
  document.getElementById("change-mode").addEventListener("click", changeMode);
  document.getElementById("deepen-check").addEventListener("click", deepenCheck);
  document.getElementById("restart-check").addEventListener("click", restart);
  document.getElementById("print-results").addEventListener("click", () => window.print());

  renderSetup();
})();
