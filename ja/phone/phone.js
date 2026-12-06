(() => {
  const settings = window.JIN_PHONE;
  if (!settings) throw new Error("Jin Phone configuration is missing.");
  document.querySelectorAll('a[data-cta]').forEach(link => {
    link.href = settings.applyUrl(link.dataset.cta);
  });
  settings.renderPricing(document.getElementById("phone-pricing"), document.getElementById("phone-pricing-source"));
  settings.renderPricing(document.getElementById("phone-faq-pricing"), document.getElementById("phone-faq-source"));
  document.querySelectorAll("[data-phone-campaign]").forEach(settings.renderCampaign);
  document.querySelectorAll("[data-phone-campaign-line]").forEach(line => {
    line.hidden = !settings.campaign.enabled;
  });
  document.querySelectorAll("[data-phone-campaign-label]").forEach(label => {
    label.hidden = !settings.campaign.enabled;
    label.textContent = settings.campaign.label;
  });

  if (document.getElementById("welcome-heading")) {
    const params = new URLSearchParams(location.search);
    if (params.get("canceled") === "1") {
      document.getElementById("welcome-heading").textContent = "お支払いは完了していません";
      document.getElementById("welcome-message").textContent = "先行申込は受け付け済みです。お支払いの方法は、メールであらためてご案内します。";
      document.getElementById("welcome-apply").hidden = true;
      document.title = "お支払いは完了していません | Jin Phone";
    } else if (params.get("session_id")?.trim()) {
      async function checkPayment() {
        const message = document.getElementById("welcome-message");
        const heading = document.getElementById("welcome-heading");
        const setResult = (title, text, state) => {
          heading.textContent = title;
          document.title = `${title} | Jin Phone`;
          message.textContent = text;
          message.dataset.state = state;
        };
        setResult("お支払いを確認しています", "お支払いを確認しています。確認が取れしだいメールでご案内します。", "pending");
        document.getElementById("welcome-apply").hidden = true;
        message.setAttribute("aria-busy", "true");
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        try {
          let status;
          let data;
          if (settings.mock) {
            if (settings.mockState === "error") throw new Error("Mock checkout status failure.");
            status = 200;
            data = { ok: true, paid: settings.mockState === "ok" };
          } else {
            const response = await fetch(`${settings.apiBase}/phone-checkout-status`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId: params.get("session_id").trim() }),
              signal: controller.signal
            });
            status = response.status;
            data = await response.json();
          }
          if (status === 400 || status === 404) {
            console.warn("Jin Phone checkout session could not be found.", { status });
            setResult("お手続き後のご案内", "このページは、お支払いの手続きのあとに表示されます。", "unavailable");
            document.getElementById("welcome-apply").hidden = false;
          } else {
            if (status !== 200 || data?.ok !== true || typeof data.paid !== "boolean") {
              throw new Error(`Invalid phone-checkout-status response (${status}).`);
            }
            if (data.paid) {
              setResult("お支払いを確認しました", "お手続きありがとうございます。ご利用開始については、メールでご案内します。", "paid");
            }
          }
        } catch (error) {
          console.error("Jin Phone checkout status could not be confirmed.", error);
          setResult("お支払いを確認できませんでした", "確認できませんでした。お支払いが完了している場合は、メールでご案内します。", "error");
        } finally {
          clearTimeout(timeout);
          message.setAttribute("aria-busy", "false");
        }
      }
      checkPayment();
    }
    return;
  }

  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const moving = () => !motionPreference.matches && !document.hidden;
  const runningAnimations = new Set();
  function animate(element, frames, duration = 180) {
    if (!moving() || typeof element.animate !== "function") return null;
    const animation = element.animate(frames, { duration, easing: "ease-out" });
    runningAnimations.add(animation);
    const forget = () => runningAnimations.delete(animation);
    animation.addEventListener("finish", forget);
    animation.addEventListener("cancel", forget);
    return animation;
  }

  const tabList = document.getElementById("scene-tabs");
  const tabs = [...tabList.querySelectorAll("a")];
  const panels = tabs.map(tab => document.querySelector(tab.getAttribute("href")));
  let selectedPanel = null;
  let sceneStage;
  let sceneGhost;
  tabList.setAttribute("role", "tablist");
  function selectTab(index, focus = false) {
    sceneGhost?.remove();
    if (selectedPanel && selectedPanel !== panels[index] && moving() && typeof selectedPanel.animate === "function") {
      if (!sceneStage) {
        sceneStage = document.createElement("div");
        sceneStage.className = "phone-scene-stage";
        panels[0].before(sceneStage);
        sceneStage.append(...panels);
      }
      const ghost = selectedPanel.cloneNode(true);
      ghost.removeAttribute("id");
      ghost.removeAttribute("aria-labelledby");
      ghost.querySelectorAll("[id]").forEach(element => element.removeAttribute("id"));
      ghost.classList.add("phone-scene-ghost");
      ghost.setAttribute("aria-hidden", "true");
      ghost.inert = true;
      sceneStage.append(ghost);
      sceneGhost = ghost;
      animate(ghost, [{ opacity: 1 }, { opacity: 0 }]).addEventListener("finish", () => ghost.remove());
      animate(panels[index], [{ opacity: 0 }, { opacity: 1 }]);
    }
    tabs.forEach((tab, position) => {
      tab.setAttribute("aria-selected", String(position === index));
      tab.tabIndex = position === index ? 0 : -1;
      panels[position].hidden = position !== index;
    });
    document.getElementById("scene-cta-context").textContent = [
      "予約の電話を任せたい方へ", "折り返しの電話を任せたい方へ", "問い合わせの電話を任せたい方へ"
    ][index];
    if (focus) tabs[index].focus();
    selectedPanel = panels[index];
  }
  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[index].id);
    panels[index].setAttribute("role", "tabpanel");
    panels[index].tabIndex = 0;
    tab.addEventListener("click", event => { event.preventDefault(); selectTab(index); });
    tab.addEventListener("keydown", event => {
      let next;
      if (["ArrowRight", "ArrowDown"].includes(event.key)) next = (index + 1) % tabs.length;
      if (["ArrowLeft", "ArrowUp"].includes(event.key)) next = (index + tabs.length - 1) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); selectTab(next, true); }
    });
  });
  selectTab(Math.max(0, panels.findIndex(panel => `#${panel.id}` === location.hash)));

  const hero = document.getElementById("hero-apply");
  const header = document.querySelector(".phone-header");
  const heroSection = document.querySelector(".phone-hero");
  const footer = document.querySelector("footer");
  const final = document.getElementById("final-cta");
  const faq = document.getElementById("faq");
  const sectionApplications = [...document.getElementById("main").querySelectorAll("a[data-cta]")]
    .filter(link => link !== hero);
  const sticky = document.getElementById("phone-sticky");
  const float = document.getElementById("phone-float");
  const quiz = document.getElementById("phone-quiz");
  const exit = document.getElementById("phone-exit");
  const dismissKey = "jin-phone-dismiss-until";
  const quizKey = "jin-phone-quiz-seen";
  const exitKey = "jin-phone-exit-seen";
  const dialogsAvailable = typeof quiz.showModal === "function";
  let dismissedUntil = 0;
  let quizSeen = false;
  let exitUntil = 0;
  let activeDialog = null;
  let returnFocus = null;
  let previousBodyStyles;
  let dialogScrollY;
  let automaticTimer;
  let keyboardNavigation = false;
  let automaticPrompt = false;
  const arrivedAt = Date.now();
  const canMoveFocus = () => document.activeElement === document.body && !keyboardNavigation &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.addEventListener("keydown", event => {
    if (["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) keyboardNavigation = true;
  });
  document.addEventListener("pointerdown", () => { keyboardNavigation = false; });

  function readStorage(storageName, key) {
    try { return window[storageName].getItem(key); }
    catch (error) { console.warn("Jin Phone cannot read promotion preferences.", error); return null; }
  }
  function writeStorage(storageName, key, value) {
    try { window[storageName].setItem(key, value); }
    catch (error) { console.warn("Jin Phone cannot save promotion preferences.", error); }
  }
  dismissedUntil = Number(readStorage("localStorage", dismissKey)) || 0;
  quizSeen = readStorage("sessionStorage", quizKey) === "1";
  exitUntil = Number(readStorage("localStorage", exitKey)) || 0;
  const exitSeen = () => exitUntil > Date.now();
  const dismissed = () => dismissedUntil > Date.now();
  const visible = element => {
    if (!element.getClientRects().length) return false;
    const rect = element.getBoundingClientRect();
    return rect.bottom > header.getBoundingClientRect().bottom && rect.top < window.innerHeight;
  };
  function updatePromotions() {
    const heroPassed = heroSection.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom;
    const finalVisible = visible(final);
    const faqReached = faq.getBoundingClientRect().top < window.innerHeight;
    const footerReached = footer.getBoundingClientRect().top < window.innerHeight;
    sticky.hidden = !heroPassed || footerReached || activeDialog !== null;
    float.dataset.prompt = String(automaticPrompt);
    float.hidden = !dialogsAvailable || dismissed() || !heroPassed || !automaticPrompt ||
      faqReached || finalVisible || footerReached || activeDialog !== null;
  }
  function dismissPromotions() {
    dismissedUntil = Date.now() + 7 * 24 * 60 * 60 * 1000;
    writeStorage("localStorage", dismissKey, String(dismissedUntil));
    clearTimeout(automaticTimer);
    updatePromotions();
  }
  function openDialog(dialog, manual = false) {
    if (!dialogsAvailable || activeDialog || (!manual && dismissed()) || document.hidden) return;
    if (dialog === quiz && manual && !document.getElementById("quiz-result").hidden) restartQuiz(false);
    activeDialog = dialog;
    returnFocus = document.activeElement;
    dialogScrollY = window.scrollY;
    previousBodyStyles = Object.fromEntries(["position", "top", "width", "paddingTop"]
      .map(property => [property, document.body.style[property]]));
    const headerRect = header.getBoundingClientRect();
    document.body.style.position = "fixed";
    document.body.style.top = `-${dialogScrollY}px`;
    document.body.style.width = "100%";
    document.body.style.paddingTop = `${headerRect.bottom - headerRect.top}px`;
    document.body.classList.add("phone-modal-open");
    if (dialog === quiz) {
      quizSeen = true;
      writeStorage("sessionStorage", quizKey, "1");
    } else {
      exitUntil = Date.now() + 7 * 24 * 60 * 60 * 1000;
      writeStorage("localStorage", exitKey, String(exitUntil));
    }
    clearTimeout(automaticTimer);
    dialog.showModal();
    dialog.querySelector("[data-close]").focus();
    updatePromotions();
  }
  function closeDialog(dialog) { dialog.close(); }
  for (const dialog of [quiz, exit]) {
    dialog.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closeDialog(dialog)));
    dialog.addEventListener("cancel", event => { event.preventDefault(); closeDialog(dialog); });
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog(dialog);
    });
    dialog.addEventListener("keydown", event => {
      if (event.key !== "Tab") return;
      const controls = [...dialog.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), [tabindex="0"]')]
        .filter(control => control.getClientRects().length);
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || !controls.includes(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !controls.includes(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    });
    dialog.addEventListener("close", () => {
      document.body.classList.remove("phone-modal-open");
      Object.assign(document.body.style, previousBodyStyles);
      window.scrollTo({ top: dialogScrollY, behavior: "instant" });
      activeDialog = null;
      updatePromotions();
      if (returnFocus?.isConnected && returnFocus.getClientRects().length) returnFocus.focus({ preventScroll: true });
      else hero.focus({ preventScroll: true });
    });
    dialog.querySelectorAll("a[data-cta]").forEach(link => link.addEventListener("click", dismissPromotions));
  }
  document.getElementById("float-close").addEventListener("click", () => {
    dismissPromotions();
    (sticky.hidden ? hero : sticky.querySelector("a")).focus({ preventScroll: true });
  });
  document.querySelectorAll("[data-quiz-open]").forEach(button => {
    button.hidden = !dialogsAvailable;
    button.addEventListener("click", () => openDialog(quiz, true));
  });

  const quizForm = document.getElementById("quiz-form");
  const quizIntro = document.getElementById("quiz-intro");
  const quizUse = document.getElementById("quiz-use");
  const quizAi = document.getElementById("quiz-ai");
  function quizError(fieldset, message) {
    document.getElementById(fieldset === quizUse ? "quiz-error" : "quiz-ai-error").textContent = message ? `入力エラー: ${message}` : "";
    if (message) fieldset.setAttribute("aria-invalid", "true");
    else fieldset.removeAttribute("aria-invalid");
  }
  for (const fieldset of [quizUse, quizAi]) {
    fieldset.querySelectorAll("input").forEach(input => {
      input.addEventListener("change", () => {
        if (fieldset.querySelector("input:checked")) quizError(fieldset, "");
      });
    });
  }
  function quizStep(second) {
    quizUse.hidden = second;
    quizAi.hidden = !second;
    document.getElementById("quiz-progress").textContent = second ? "2 / 2" : "1 / 2";
    document.getElementById("quiz-progress-bar").setAttribute("data-step", second ? "2" : "1");
    const legend = (second ? quizAi : quizUse).querySelector("legend");
    legend.tabIndex = -1;
    legend.focus({ preventScroll: true });
    quizForm.scrollTop = 0;
  }
  function restartQuiz(focus = true) {
    quizForm.reset();
    quizError(quizUse, "");
    quizError(quizAi, "");
    document.getElementById("quiz-result").hidden = true;
    quizIntro.hidden = true;
    quizForm.hidden = false;
    quizUse.hidden = false;
    quizAi.hidden = true;
    document.getElementById("quiz-progress").textContent = "1 / 2";
    document.getElementById("quiz-progress-bar").setAttribute("data-step", "1");
    quizForm.scrollTop = 0;
    if (focus) quizStep(false);
  }
  document.getElementById("quiz-restart").addEventListener("click", () => restartQuiz());
  document.getElementById("quiz-start").addEventListener("click", () => {
    quizIntro.hidden = true;
    quizForm.hidden = false;
    quizStep(false);
  });
  document.getElementById("quiz-next").addEventListener("click", () => {
    const choice = quizForm.querySelector('input[name="use"]:checked');
    quizError(quizUse, choice ? "" : "任せたい電話を選んでください。");
    if (choice) quizStep(true);
    else quizUse.querySelector("input").focus();
  });
  document.getElementById("quiz-back").addEventListener("click", () => quizStep(false));
  quizForm.addEventListener("submit", event => {
    event.preventDefault();
    const values = new FormData(quizForm);
    const use = values.get("use");
    const ai = values.get("ai");
    if (!Object.hasOwn(settings.useCases, use) || !Object.hasOwn(settings.aiTools, ai)) {
      quizError(quizUse, Object.hasOwn(settings.useCases, use) ? "" : "任せたい電話を選んでください。");
      quizError(quizAi, Object.hasOwn(settings.aiTools, ai) ? "" : "使っている AI を選んでください。");
      quizStep(!Object.hasOwn(settings.aiTools, ai) && Object.hasOwn(settings.useCases, use));
      const input = (quizAi.hidden ? quizUse : quizAi).querySelector("input");
      input.focus();
      return;
    }
    const suggestions = {
      reserve: "予約・変更・キャンセルの電話を、AI に任せる使い方が合いそうです。",
      callback: "折り返しを AI が受けて、用件を文字で残す使い方が合いそうです。",
      inquiry: "窓口への確認を AI に任せる使い方が合いそうです。",
      undecided: "まずは、電話でしかできない予約や折り返しを受ける場面から、任せたい使い方を考えてみませんか。"
    };
    const aiSuggestion = ai === "claude" ? "Claude とつなぐ手順は、提供開始前にご案内します。" :
      ["chatgpt", "gemini"].includes(ai) ? "選んだ AI で使えるかどうかは、提供開始前にご案内します。" :
        "対応する AI アシスタントと設定の詳細は、提供開始前にご案内します。";
    document.getElementById("quiz-suggestion").textContent = suggestions[use] + aiSuggestion;
    const resultTitles = { reserve: ["予約の電話を", "任せる"], callback: ["折り返しを", "AI が受ける"], inquiry: ["問い合わせを", "任せる"], undecided: ["電話を任せる", "場面を探す"] };
    document.getElementById("quiz-result-title").replaceChildren(...resultTitles[use].map(text => {
      const phrase = document.createElement("span");
      phrase.className = "ja-phrase";
      phrase.textContent = text;
      return phrase;
    }));
    document.getElementById("quiz-progress").textContent = "結果";
    document.getElementById("quiz-progress-bar").setAttribute("data-step", "2");
    document.getElementById("quiz-apply").href = settings.applyUrl("quiz", { use, ai });
    quizForm.hidden = true;
    const result = document.getElementById("quiz-result");
    result.hidden = false;
    document.getElementById("quiz-result-copy").scrollTop = 0;
    const resultTitle = document.getElementById("quiz-result-title");
    resultTitle.tabIndex = -1;
    resultTitle.focus({ preventScroll: true });
  });

  function autoQuiz() {
    if (!quizSeen && !exitSeen() && !dismissed() && !document.hidden) {
      automaticPrompt = true;
      updatePromotions();
    }
  }
  let scheduled = false;
  window.addEventListener("scroll", () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      updatePromotions();
      const available = document.documentElement.scrollHeight - window.innerHeight;
      if (available > 0 && window.scrollY / available >= 0.35) autoQuiz();
    });
  }, { passive: true });
  window.addEventListener("resize", updatePromotions);
  if (typeof IntersectionObserver === "function") {
    const observer = new IntersectionObserver(updatePromotions);
    [heroSection, footer, final, faq, ...sectionApplications].forEach(element => observer.observe(element));
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - arrivedAt >= 25000) autoQuiz();
  });
  document.addEventListener("mouseout", event => {
    if (!event.relatedTarget && event.clientY <= 0 && matchMedia("(min-width: 961px) and (hover: hover) and (pointer: fine)").matches &&
        !quizSeen && !exitSeen() && !dismissed()) {
      if (canMoveFocus()) openDialog(exit);
      else {
        automaticPrompt = true;
        updatePromotions();
      }
    }
  });
  window.addEventListener("storage", event => {
    if (event.key === dismissKey) {
      dismissedUntil = Number(event.newValue) || 0;
      if (dismissed() && activeDialog) closeDialog(activeDialog);
      updatePromotions();
    }
    if (event.key === exitKey) exitUntil = Number(event.newValue) || 0;
  });
  if (dialogsAvailable) {
    automaticTimer = setTimeout(autoQuiz, 25000);
  } else {
    console.warn("Jin Phone promotional dialogs are unavailable in this browser.");
  }
  updatePromotions();

  const word = document.querySelector("[data-hero-ai-name]");
  const slot = word.parentElement;
  const names = settings.heroAiNames;
  if (!Array.isArray(names) || names[0] !== "AI" || names.some(name => typeof name !== "string" || !name.trim())) {
    throw new Error("Jin Phone heroAiNames must start with AI and contain nonempty names.");
  }
  document.querySelector("[data-hero-ai-static]").textContent = "AI";
  slot.setAttribute("aria-hidden", "true");
  let nameIndex = 0;
  let rotationTimer;
  let swapTimer;
  let scales = [];
  let widths = [];
  function fitNames() {
    const measure = document.createElement("span");
    measure.className = "phone-ai-measure";
    slot.append(measure);
    slot.style.width = "";
    const width = slot.getBoundingClientRect().width;
    const natural = names.map(name => {
      measure.textContent = name;
      return Math.max(1, measure.getBoundingClientRect().width);
    });
    scales = natural.map(value => Math.min(1, width / value));
    widths = natural.map(value => Math.ceil(Math.min(width, value)));
    measure.remove();
    word.style.setProperty("--phone-ai-scale", String(scales[nameIndex]));
    slot.style.width = widths[nameIndex] + "px";
  }
  function clearRotation() {
    clearTimeout(rotationTimer);
    clearTimeout(swapTimer);
    word.removeAttribute("data-phase");
  }
  function scheduleRotation() {
    if (!moving() || names.length < 2) return;
    rotationTimer = setTimeout(() => {
      word.dataset.phase = "out";
      swapTimer = setTimeout(() => {
        if (!moving()) return;
        nameIndex = (nameIndex + 1) % names.length;
        word.textContent = names[nameIndex];
        word.style.setProperty("--phone-ai-scale", String(scales[nameIndex]));
        slot.style.width = widths[nameIndex] + "px";
        word.dataset.phase = "in";
        scheduleRotation();
      }, 180);
    }, 2220);
  }
  fitNames();
  scheduleRotation();
  window.addEventListener("resize", fitNames);

  const counters = new Map();
  document.querySelectorAll(".phone-number-tiles strong").forEach(strong => {
    const text = strong.firstChild;
    if (text?.nodeType !== 3 || !/^\d+$/.test(text.textContent)) return;
    const counter = document.createElement("span");
    counter.className = "phone-counter";
    counter.textContent = text.textContent;
    text.replaceWith(counter);
    const accessibleValue = document.createElement("span");
    accessibleValue.className = "phone-visually-hidden";
    accessibleValue.textContent = counter.textContent;
    counter.before(accessibleValue);
    counter.style.setProperty("--phone-counter-width", `${counter.getBoundingClientRect().width}px`);
    const tile = strong.closest("li");
    counters.set(tile, { counter, final: counter.textContent, frame: null, counted: false });
    counter.setAttribute("aria-hidden", "true");
  });
  function countTile(tile, delay) {
    const state = counters.get(tile);
    if (!state || state.counted) return;
    state.counted = true;
    let started;
    function tick(now) {
      if (!moving()) { state.counter.textContent = state.final; state.frame = null; return; }
      started ??= now + delay;
      const progress = Math.max(0, Math.min(1, (now - started) / 420));
      state.counter.textContent = String(Math.round(Number(state.final) * (1 - (1 - progress) ** 3)));
      if (progress < 1) state.frame = requestAnimationFrame(tick);
      else { state.counter.textContent = state.final; state.frame = null; }
    }
    state.frame = requestAnimationFrame(tick);
  }

  let revealObserver;
  if (typeof IntersectionObserver === "function" && !motionPreference.matches) {
    const targets = [...document.querySelectorAll(
      ".phone-section .phone-card, .phone-number-tiles > li, .phone-connection > li, .phone-safety-list > li, " +
      ".phone-application-flow > li, .phone-section tbody > tr, .phone-tabs > a, .phone-faq details, " +
      ".phone-cannot, .phone-failure-example, .phone-requirements, .phone-steps-art, .phone-transcript > div"
    )];
    revealObserver = new IntersectionObserver(entries => {
      const groups = new Map();
      entries.filter(entry => entry.isIntersecting).forEach(({ target }) => {
        const group = target.parentElement;
        const index = groups.get(group) || 0;
        const delay = Math.min(index, 5) * 70;
        groups.set(group, index + 1);
        target.style.setProperty("--phone-reveal-delay", `${delay}ms`);
        target.dataset.phoneReveal = "shown";
        countTile(target, delay);
        revealObserver.unobserve(target);
      });
    }, { threshold: 0.08 });
    targets.forEach(target => {
      target.dataset.phoneReveal = "pending";
      revealObserver.observe(target);
    });
  }
  const faqClosures = new Map();
  document.querySelectorAll(".phone-faq details").forEach(details => {
    details.querySelector("summary").addEventListener("click", event => {
      if (!moving() || typeof details.animate !== "function") return;
      event.preventDefault();
      const pending = faqClosures.get(details);
      if (pending) {
        faqClosures.delete(details);
        pending.forEach(animation => animation.cancel());
        return;
      }
      const answers = [...details.children].filter(child => child.tagName !== "SUMMARY");
      if (!details.open) {
        details.open = true;
        answers.forEach(answer => animate(answer, [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "translateY(0)" }]));
      } else {
        const closing = answers.map(answer => animate(answer, [{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-6px)" }], 160));
        faqClosures.set(details, closing);
        closing[0].addEventListener("finish", () => {
          if (faqClosures.get(details) !== closing) return;
          details.open = false;
          faqClosures.delete(details);
        });
      }
    });
  });
  function settleMotion() {
    counters.forEach(state => {
      if (state.frame !== null) cancelAnimationFrame(state.frame);
      state.frame = null;
      state.counter.textContent = state.final;
    });
    faqClosures.forEach((_, details) => { details.open = false; });
    faqClosures.clear();
    runningAnimations.forEach(animation => animation.cancel());
    sceneGhost?.remove();
  }
  document.addEventListener("visibilitychange", () => {
    document.documentElement.classList.toggle("phone-tab-hidden", document.hidden);
    clearRotation();
    if (document.hidden) settleMotion();
    else scheduleRotation();
  });
  motionPreference.addEventListener("change", () => {
    clearRotation();
    if (motionPreference.matches) {
      nameIndex = 0;
      word.textContent = "AI";
      word.style.setProperty("--phone-ai-scale", String(scales[0]));
      slot.style.width = widths[0] + "px";
      revealObserver?.disconnect();
      document.querySelectorAll("[data-phone-reveal]").forEach(target => { target.dataset.phoneReveal = "shown"; });
      settleMotion();
      document.documentElement.classList.remove("phone-motion-ready");
    } else {
      document.documentElement.classList.add("phone-motion-ready");
      scheduleRotation();
    }
  });
  document.documentElement.classList.toggle("phone-tab-hidden", document.hidden);
  if (!motionPreference.matches) document.documentElement.classList.add("phone-motion-ready");
})();
