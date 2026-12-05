(function () {
  const OTHER = "Other";

  const QUESTIONS = [
    {
      id: "q1",
      text: "Be honest: how often do you end the day with work still waiting?",
      multi: false,
      options: ["Every day", "Most days", "Sometimes", "Rarely"]
    },
    {
      id: "q2",
      text: "Which tasks keep coming back, week after week, and pull you away from real work?",
      multi: true,
      allowOther: true,
      options: [
        "Drafting documents and letters",
        "Filing and records",
        "Data capture",
        "Follow-ups and reminders",
        "Invoicing and chasing payments",
        "Scheduling",
        "Reports",
        "Renewals and compliance paperwork"
      ]
    },
    {
      id: "q3",
      text: "Of those, which would you hand off tomorrow if you could?",
      multi: true,
      fromQ2: true
    },
    {
      id: "q4",
      text: "How many hours a week disappear into this work?",
      multi: false,
      options: ["Under 5", "5 to 10", "10 to 20", "More than 20", "I'd rather not count"]
    },
    {
      id: "q5",
      text: "What has it already cost you?",
      multi: false,
      allowOther: true,
      options: [
        "Overtime",
        "An extra hire",
        "Mistakes you had to fix",
        "A missed deadline",
        "A client kept waiting"
      ]
    },
    {
      id: "q6",
      text: "When work piles up, who ends up doing it?",
      multi: false,
      options: ["Me", "My senior people", "Whoever is free", "It just doesn't get done"]
    },
    {
      id: "q7",
      text: "What worries you most if nothing changes?",
      multi: false,
      allowOther: true,
      options: ["Burnout", "Losing clients", "Growing costs", "Falling behind competitors"]
    },
    {
      id: "q8",
      text: "How soon do you want this off your plate?",
      multi: false,
      options: ["Now", "Within a month", "Just exploring"]
    }
  ];

  const RECAP_LABELS = [
    "Still waiting",
    "Recurring tasks",
    "Would hand off",
    "Hours a week",
    "Already cost",
    "Who does it",
    "Biggest worry",
    "How soon"
  ];

  const WHATSAPP_NUMBER = "26773860718";

  const answers = {
    q1: null,
    q2: [],
    q3: [],
    q4: null,
    q5: null,
    q6: null,
    q7: null,
    q8: null
  };

  const otherText = { q2: "", q5: "", q7: "" };

  let stepIndex = -1;
  let advanceTimer = null;

  const check = document.getElementById("check");
  const site = document.getElementById("site");
  const footer = document.querySelector(".site-footer");
  const intro = document.getElementById("check-intro");
  const stepEl = document.getElementById("check-step");
  const resultEl = document.getElementById("check-result");
  const progressLabel = document.getElementById("progress-label");
  const progressFill = document.getElementById("progress-fill");
  const questionTitle = document.getElementById("question-title");
  const optionsEl = document.getElementById("options");
  const nextBtn = document.getElementById("next-btn");
  const backBtn = document.getElementById("back-btn");
  const drainList = document.getElementById("drain-list");
  const drainHours = document.getElementById("drain-hours");
  const drainCost = document.getElementById("drain-cost");
  const waLink = document.getElementById("wa-send");
  const emailLink = document.getElementById("email-send");
  const EMAIL_ADDRESS = "stacklineandco@gmail.com";
  const MAILTO_BODY_MAX_ENCODED = 1800;
  let checkCompleted = false;

  /* GoatCounter site code lives only on the script tag's data-goatcounter attribute. */
  function goatcounterEndpoint() {
    var el = document.querySelector("script[data-goatcounter]");
    return (el && el.getAttribute("data-goatcounter")) || "";
  }

  var trackQueue = [];
  function flushGoatQueue() {
    if (!trackQueue.length) return;
    if (!(window.goatcounter && typeof window.goatcounter.count === "function")) return;
    var items = trackQueue.splice(0, trackQueue.length);
    items.forEach(function (payload) {
      try { window.goatcounter.count(payload); } catch (err) {}
    });
  }

  function trackEvent(path, title) {
    var payload = {
      path: String(path),
      title: String(title || path),
      event: true
    };
    try {
      goatcounterEndpoint();
      if (window.goatcounter && typeof window.goatcounter.count === "function") {
        window.goatcounter.count(payload);
        return;
      }
    } catch (err) {}
    trackQueue.push(payload);
  }

  var flushTries = 0;
  var flushTimer = setInterval(function () {
    flushTries += 1;
    flushGoatQueue();
    if (flushTries >= 20) clearInterval(flushTimer);
  }, 250);

  function slugifyOption(label) {
    return String(label)
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function isTypedOtherValue(question, option) {
    if (option === OTHER) return true;
    if (question && question.fromQ2 && option === otherValue("q2")) return true;
    return false;
  }

  function optionEventPath(question, option) {
    if (isTypedOtherValue(question, option)) return question.id + "/other";
    return question.id + "/" + slugifyOption(option);
  }

  function trackCommittedAnswers(question) {
    if (!question) return;
    var selected;
    if (question.multi) selected = (answers[question.id] || []).slice();
    else if (answers[question.id] != null) selected = [answers[question.id]];
    else return;
    selected.forEach(function (option) {
      var path = optionEventPath(question, option);
      trackEvent(path, path);
    });
  }

  function showSite() {
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    check.hidden = true;
    site.hidden = false;
    if (footer) footer.hidden = false;
    document.body.classList.add("has-site");
    window.scrollTo(0, 0);
    const heading = site.querySelector("h1");
    if (heading) heading.focus({ preventScroll: true });
  }

  function currentQuestion() {
    return QUESTIONS[stepIndex];
  }

  function otherValue(id) {
    return (otherText[id] || "").trim();
  }

  function q2SelectionsForNext() {
    return answers.q2
      .map(function (item) {
        if (item === OTHER) return otherValue("q2");
        return item;
      })
      .filter(Boolean);
  }

  /* Other is never taken from the listed options; it is always appended last. */
  function optionsFor(question) {
    if (question.fromQ2) return q2SelectionsForNext();
    const opts = (question.options || []).filter(function (option) {
      return option !== OTHER;
    });
    if (question.allowOther) opts.push(OTHER);
    return opts;
  }

  function isSelected(question, option) {
    if (question.multi) return answers[question.id].includes(option);
    return answers[question.id] === option;
  }

  function isOtherSelected(question) {
    return !!(question.allowOther && isSelected(question, OTHER));
  }

  function syncQ3WithQ2(previousOther) {
    const allowed = q2SelectionsForNext();
    answers.q3 = answers.q3.map(function (item) {
      if (previousOther && item === previousOther) return otherValue("q2");
      return item;
    }).filter(function (item) {
      return allowed.indexOf(item) !== -1;
    });
  }

  function setSingle(question, option) {
    answers[question.id] = option;
  }

  function toggleMulti(question, option) {
    const previousOther = otherValue(question.id);
    const list = answers[question.id];
    const i = list.indexOf(option);
    if (i >= 0) list.splice(i, 1);
    else list.push(option);
    if (question.id === "q2") syncQ3WithQ2(previousOther);
  }

  function hasAnswer(question) {
    if (question.multi) {
      const list = answers[question.id];
      if (!list.length) return false;
      if (list.indexOf(OTHER) !== -1 && !otherValue(question.id)) return false;
      if (question.id === "q2") return q2SelectionsForNext().length > 0;
      return true;
    }
    if (answers[question.id] == null) return false;
    if (answers[question.id] === OTHER) return !!otherValue(question.id);
    return true;
  }

  function needsContinue(question) {
    return question.multi || isOtherSelected(question);
  }

  function updateContinue(question) {
    if (needsContinue(question)) {
      nextBtn.hidden = false;
      nextBtn.textContent = "Continue";
      nextBtn.disabled = !hasAnswer(question);
    } else {
      nextBtn.hidden = true;
    }
  }

  function renderIntro() {
    intro.hidden = false;
    stepEl.hidden = true;
    resultEl.hidden = true;
  }

  function addOptionButton(question, option, li) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "opt";
    btn.setAttribute("aria-pressed", isSelected(question, option) ? "true" : "false");
    const mark = document.createElement("span");
    mark.className = "opt-mark";
    mark.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = option;
    btn.appendChild(mark);
    btn.appendChild(label);
    btn.addEventListener("click", function () {
      onPick(question, option, btn);
    });
    li.appendChild(btn);
    return btn;
  }

  function addOtherField(question, li) {
    const wrap = document.createElement("div");
    wrap.className = "other-field";
    wrap.hidden = !isOtherSelected(question);
    const fieldId = "other-input-" + question.id;
    const label = document.createElement("label");
    label.className = "visually-hidden";
    label.setAttribute("for", fieldId);
    label.textContent = "Tell us in a few words";
    const input = document.createElement("input");
    input.id = fieldId;
    input.type = "text";
    input.maxLength = 80;
    input.autocomplete = "off";
    input.spellcheck = true;
    input.placeholder = "Tell us in a few words";
    input.value = otherText[question.id] || "";
    input.addEventListener("input", function () {
      const previousOther = otherValue(question.id);
      otherText[question.id] = input.value;
      if (question.id === "q2") syncQ3WithQ2(previousOther);
      updateContinue(question);
    });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        if (hasAnswer(question)) goTo(stepIndex + 1);
      }
    });
    wrap.appendChild(label);
    wrap.appendChild(input);
    li.appendChild(wrap);
    return input;
  }

  function renderStep() {
    const question = currentQuestion();
    intro.hidden = true;
    resultEl.hidden = true;
    stepEl.hidden = false;

    const n = stepIndex + 1;
    progressLabel.textContent = "Question " + n + " of 8";
    progressFill.style.width = (n / 8) * 100 + "%";
    backBtn.hidden = false;
    questionTitle.textContent = question.text;

    const opts = optionsFor(question);
    if (question.allowOther && (opts[opts.length - 1] !== OTHER || opts.indexOf(OTHER) !== opts.length - 1)) {
      throw new Error("Other must be the last option");
    }

    optionsEl.classList.toggle("is-multi", question.multi);
    optionsEl.innerHTML = "";

    opts.forEach(function (option) {
      const li = document.createElement("li");
      if (option === OTHER) {
        li.className = "opt-other";
        addOptionButton(question, option, li);
        addOtherField(question, li);
      } else {
        addOptionButton(question, option, li);
      }
      optionsEl.appendChild(li);
    });

    updateContinue(question);
    questionTitle.focus({ preventScroll: true });
  }

  function onPick(question, option, btn) {
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }

    if (question.multi) {
      toggleMulti(question, option);
      btn.setAttribute("aria-pressed", isSelected(question, option) ? "true" : "false");
      const field = optionsEl.querySelector(".other-field");
      if (field) {
        field.hidden = !isOtherSelected(question);
        if (isOtherSelected(question) && option === OTHER) {
          const input = field.querySelector("input");
          if (input) input.focus();
        }
      }
      updateContinue(question);
      return;
    }

    setSingle(question, option);
    optionsEl.querySelectorAll(".opt").forEach(function (el) {
      el.setAttribute("aria-pressed", el === btn ? "true" : "false");
    });
    const field = optionsEl.querySelector(".other-field");
    if (field) {
      field.hidden = option !== OTHER;
      if (option === OTHER) {
        const input = field.querySelector("input");
        if (input) input.focus();
      }
    }
    updateContinue(question);
    if (option === OTHER) return;
    advanceTimer = setTimeout(function () {
      advanceTimer = null;
      goTo(stepIndex + 1);
    }, 220);
  }

  function answerValue(id) {
    const value = answers[id];
    if (Array.isArray(value)) {
      return value
        .map(function (item) {
          if (item === OTHER) return otherValue(id);
          return item;
        })
        .filter(Boolean)
        .join(", ");
    }
    if (value === OTHER) return otherValue(id) || "Other";
    return value || "—";
  }

  const Q1_SCORE = {
    "Rarely": 0,
    "Sometimes": 1,
    "Most days": 2,
    "Every day": 3
  };

  const Q4_SCORE = {
    "Under 5": 0,
    "5 to 10": 1,
    "10 to 20": 2,
    "More than 20": 3,
    "I'd rather not count": 1
  };

  function overallDrainScore() {
    const q1 = Object.prototype.hasOwnProperty.call(Q1_SCORE, answerValue("q1")) ? Q1_SCORE[answerValue("q1")] : 0;
    const q4 = Object.prototype.hasOwnProperty.call(Q4_SCORE, answerValue("q4")) ? Q4_SCORE[answerValue("q4")] : 0;
    const cost = answerValue("q5");
    const q5 = cost && cost !== "—" ? 1 : 0;
    return { q1: q1, q4: q4, q5: q5, total: q1 + q4 + q5 };
  }

  function ratingFromScore(score) {
    if (score >= 6) return "High";
    if (score >= 3) return "Medium";
    return "Low";
  }

  function handoffTasks() {
    const value = answers.q3;
    if (!Array.isArray(value)) return [];
    return value
      .map(function (item) {
        if (item === OTHER) return otherValue("q3") || otherValue("q2");
        return item;
      })
      .filter(Boolean);
  }

  function drainItems() {
    const overall = overallDrainScore();
    const recurring = q2SelectionsForNext();
    return handoffTasks().map(function (task) {
      var score = overall.total;
      var alsoRecurring = recurring.indexOf(task) !== -1;
      if (alsoRecurring) score += 1;
      return {
        task: task,
        rating: ratingFromScore(score),
        score: score,
        alsoRecurring: alsoRecurring
      };
    });
  }

  function shareText(compact) {
    const items = drainItems();
    const lines = [
      "Hello Stackline & Co., here are my check answers:",
      "",
      "1. How often work is still waiting: " + answerValue("q1"),
      "2. Recurring tasks: " + answerValue("q2"),
      "3. Would hand off: " + answerValue("q3"),
      "4. Hours a week: " + answerValue("q4"),
      "5. What it has already cost: " + answerValue("q5"),
      "6. Who ends up doing it: " + answerValue("q6"),
      "7. Biggest worry: " + answerValue("q7"),
      "8. How soon: " + answerValue("q8")
    ];
    if (compact) return lines.join("\n");
    lines.push("");
    lines.push("Where I'm losing time and money:");
    if (items.length) {
      items.forEach(function (item) {
        lines.push("- " + item.task + ": " + item.rating);
      });
    } else {
      lines.push("- No tasks were selected to hand off.");
    }
    lines.push("Hours a week: " + answerValue("q4"));
    lines.push("Already cost you: " + answerValue("q5"));
    lines.push("Ratings are an estimate based on my answers.");
    return lines.join("\n");
  }

  function isWhatsAppHref(href) {
    href = String(href || "");
    return href.indexOf("https://wa.me/") === 0 || href.indexOf("https://api.whatsapp.com/") === 0;
  }

  function isEmailHref(href) {
    href = String(href || "");
    return href.indexOf("mailto:" + EMAIL_ADDRESS) === 0;
  }

  function whatsappUrl(message) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  }

  function emailUrl(message) {
    var body = message;
    var encoded = encodeURIComponent(body);
    if (encoded.length > MAILTO_BODY_MAX_ENCODED) {
      body = shareText(true);
      encoded = encodeURIComponent(body);
    }
    return "mailto:" + EMAIL_ADDRESS + "?subject=" + encodeURIComponent("Business check answers") + "&body=" + encoded;
  }

  function allWhatsAppLinks() {
    return Array.prototype.slice.call(document.querySelectorAll('a[href^="https://wa.me/"], a[href^="https://api.whatsapp.com/"]'));
  }

  function allEmailLinks() {
    return Array.prototype.slice.call(document.querySelectorAll('a[href^="mailto:' + EMAIL_ADDRESS + '"]'));
  }

  function applyShareLinks() {
    var message = shareText();
    var wa = whatsappUrl(message);
    var em = emailUrl(message);
    allWhatsAppLinks().forEach(function (el) {
      el.href = wa;
    });
    allEmailLinks().forEach(function (el) {
      el.href = em;
    });
  }

  function openShareUrl(url) {
    try {
      if (typeof window.__onShareNavigate === "function") {
        window.__onShareNavigate(url);
        return;
      }
    } catch (errHook) {}
    try {
      window.location.href = url;
    } catch (err) {
      try { window.open(url, "_blank"); } catch (err2) {}
    }
  }

  function renderResult() {
    intro.hidden = true;
    stepEl.hidden = true;
    resultEl.hidden = false;

    const items = drainItems();
    drainList.innerHTML = "";
    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "drain-empty";
      empty.textContent = "No tasks were selected to hand off.";
      drainList.appendChild(empty);
    } else {
      items.forEach(function (item) {
        const li = document.createElement("li");
        li.className = "drain-item";
        const name = document.createElement("p");
        name.className = "drain-task";
        name.textContent = item.task;
        const badge = document.createElement("span");
        badge.className = "drain-badge is-" + item.rating.toLowerCase();
        badge.textContent = item.rating;
        li.appendChild(name);
        li.appendChild(badge);
        drainList.appendChild(li);
      });
    }

    drainHours.textContent = "Hours a week: " + answerValue("q4");
    drainCost.textContent = "Already cost you: " + answerValue("q5");

    checkCompleted = true;
    applyShareLinks();

    trackEvent("check-complete", "check-complete");
    items.forEach(function (item) {
      var ratingPath = "rating/" + item.rating.toLowerCase();
      trackEvent(ratingPath, ratingPath);
    });

    resultEl.querySelector("h2").focus({ preventScroll: true });
  }

  function goTo(index) {
    if (advanceTimer) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    if (stepIndex >= 0 && stepIndex < QUESTIONS.length && index > stepIndex) {
      trackCommittedAnswers(QUESTIONS[stepIndex]);
    }
    stepIndex = index;
    window.scrollTo(0, 0);
    if (stepIndex < 0) renderIntro();
    else if (stepIndex >= QUESTIONS.length) renderResult();
    else renderStep();
  }

  document.getElementById("start-btn").addEventListener("click", function () {
    trackEvent("check-start", "check-start");
    goTo(0);
  });

  document.querySelectorAll("[data-skip]").forEach(function (el) {
    el.addEventListener("click", function (e) {
      e.preventDefault();
      if (el.classList.contains("skip-link-inline")) trackEvent("skip-to-website", "skip-to-website");
      else trackEvent("see-how-we-help", "see-how-we-help");
      showSite();
    });
  });

  document.addEventListener("click", function (e) {
    if (!checkCompleted) return;
    var link = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!link) return;
    var raw = link.getAttribute("href") || "";
    var resolved = link.href || "";
    var isWa = isWhatsAppHref(raw) || isWhatsAppHref(resolved);
    var isEmail = isEmailHref(raw) || isEmailHref(resolved);
    if (!isWa && !isEmail) return;
    applyShareLinks();
    var url = isWa ? whatsappUrl(shareText()) : emailUrl(shareText());
    link.href = url;
    if (isWa) trackEvent("whatsapp-tap", "whatsapp-tap");
    else trackEvent("email-tap", "email-tap");
    e.preventDefault();
    openShareUrl(url);
  });

  backBtn.addEventListener("click", function () {
    goTo(stepIndex - 1);
  });

  nextBtn.addEventListener("click", function () {
    const question = currentQuestion();
    if (!question || !hasAnswer(question)) return;
    goTo(stepIndex + 1);
  });

  document.querySelectorAll(".site-nav a, a.brand").forEach(function (el) {
    el.addEventListener("click", function (e) {
      if (check.hidden) return;
      const href = el.getAttribute("href");
      if (!href || href.charAt(0) !== "#") return;
      e.preventDefault();
      showSite();
      if (href !== "#top") {
        const target = document.querySelector(href);
        if (target) target.scrollIntoView();
      }
    });
  });

  window.__checkPreview = {
    goTo: goTo,
    showSite: showSite,
    answers: answers,
    otherText: otherText,
    optionsFor: optionsFor,
    QUESTIONS: QUESTIONS,
    OTHER: OTHER,
    drainItems: drainItems,
    shareText: shareText,
    whatsappUrl: whatsappUrl,
    emailUrl: emailUrl,
    applyShareLinks: applyShareLinks,
    isCheckCompleted: function () { return checkCompleted; },
    ratingFromScore: ratingFromScore,
    overallDrainScore: overallDrainScore,
    optionEventPath: optionEventPath,
    trackEvent: trackEvent,
    goatcounterEndpoint: goatcounterEndpoint,
    fill: function (data) {
      Object.keys(data).forEach(function (key) {
        if (key === "otherText") {
          Object.keys(data.otherText).forEach(function (id) {
            otherText[id] = data.otherText[id];
          });
        } else {
          answers[key] = data[key];
        }
      });
    }
  };
})();
