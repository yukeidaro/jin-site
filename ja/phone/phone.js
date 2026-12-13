(() => {
  const settings = window.JIN_PHONE;
  if (!settings) throw new Error("Jin Phone configuration is missing.");
  const text = settings.ui;
  document.querySelectorAll('a[data-cta]').forEach(link => {
    link.href = settings.applyUrl(link.dataset.cta);
  });
  settings.renderPricing(document.getElementById("phone-pricing"));
  settings.renderPricing(document.getElementById("phone-faq-pricing"));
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
      document.getElementById("welcome-heading").textContent = text.welcomeCanceledHeading;
      document.getElementById("welcome-message").textContent = text.welcomeCanceledMessage;
      document.getElementById("welcome-apply").hidden = false;
      document.title = text.welcomeCanceledTitle;
    } else if (params.get("session_id")?.trim()) {
      async function checkPayment() {
        const message = document.getElementById("welcome-message");
        const heading = document.getElementById("welcome-heading");
        const setResult = (title, text, state) => {
          heading.textContent = title;
          document.title = `${title} | Jin Phone`;
          message.textContent = text;
          message.dataset.state = state;
          document.getElementById("welcome-apply").hidden = state === "paid";
        };
        setResult(text.welcomePendingHeading, text.welcomePendingMessage, "pending");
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
            setResult(text.welcomeUnavailableHeading, text.welcomeUnavailableMessage, "unavailable");
          } else {
            if (status !== 200 || data?.ok !== true || typeof data.paid !== "boolean") {
              throw new Error(`Invalid phone-checkout-status response (${status}).`);
            }
            if (data.paid) {
              setResult(text.welcomePaidHeading, text.welcomePaidMessage, "paid");
            }
          }
        } catch (error) {
          console.error("Jin Phone checkout status could not be confirmed.", error);
          setResult(text.welcomeErrorHeading, text.welcomeErrorMessage, "error");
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

  const connectTabList = document.getElementById("connect-tabs");
  if (connectTabList) {
    const connectTabs = [...connectTabList.querySelectorAll("a")];
    const connectPanels = connectTabs.map(tab => document.querySelector(tab.getAttribute("href")));
    const selectConnection = (index, focus = false) => {
      connectTabs.forEach((tab, position) => {
        tab.setAttribute("aria-selected", String(position === index));
        tab.tabIndex = position === index ? 0 : -1;
        connectPanels[position].hidden = position !== index;
      });
      if (focus) connectTabs[index].focus();
    };
    connectTabList.setAttribute("role", "tablist");
    connectTabs.forEach((tab, index) => {
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", connectPanels[index].id);
      connectPanels[index].setAttribute("role", "tabpanel");
      tab.addEventListener("click", event => { event.preventDefault(); selectConnection(index); });
      tab.addEventListener("keydown", event => {
        let next;
        if (["ArrowRight", "ArrowDown"].includes(event.key)) next = (index + 1) % connectTabs.length;
        if (["ArrowLeft", "ArrowUp"].includes(event.key)) next = (index + connectTabs.length - 1) % connectTabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = connectTabs.length - 1;
        if (next !== undefined) { event.preventDefault(); selectConnection(next, true); }
      });
    });
    const connectionFromHash = () => connectPanels.findIndex(panel => `#${panel.id}` === location.hash);
    selectConnection(Math.max(0, connectionFromHash()));
    window.addEventListener("hashchange", () => {
      const index = connectionFromHash();
      if (index >= 0) selectConnection(index);
    });
  }
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    document.querySelectorAll("[data-code-copy]").forEach(button => {
      const code = button.closest(".phone-code-panel").querySelector("code");
      const status = document.querySelector("[data-copy-status]");
      const announce = text => { if (status) status.textContent = text; };
      let reset;
      button.hidden = false;
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
        } catch (error) {
          console.warn("Jin Phone connection code could not be copied.", error);
          announce(status?.dataset.failedLabel || "");
          return;
        }
        clearTimeout(reset);
        button.textContent = button.dataset.copiedLabel;
        button.setAttribute("data-copied", "");
        announce(button.dataset.copiedLabel);
        reset = setTimeout(() => {
          button.textContent = button.dataset.copyLabel;
          button.removeAttribute("data-copied");
          announce("");
        }, 2000);
      });
    });
  }

  const tabList = document.getElementById("scene-tabs");
  const tabs = [...tabList.querySelectorAll("a")];
  const panels = tabs.map(tab => document.querySelector(tab.getAttribute("href")));
  let selectedPanel = null;
  let sceneStage;
  let sceneGhost;
  tabList.setAttribute("role", "tablist");
  function selectTab(index, focus = false) {
    const fading = Boolean(sceneGhost);
    sceneGhost?.remove();
    sceneGhost = null;
    if (!fading && selectedPanel && selectedPanel !== panels[index] && moving() && typeof selectedPanel.animate === "function") {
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
      animate(ghost, [{ opacity: 1 }, { opacity: 0 }]).addEventListener("finish", () => {
        ghost.remove();
        if (sceneGhost === ghost) sceneGhost = null;
      });
      animate(panels[index], [{ opacity: 0 }, { opacity: 1 }]);
    }
    tabs.forEach((tab, position) => {
      tab.setAttribute("aria-selected", String(position === index));
      tab.tabIndex = position === index ? 0 : -1;
      panels[position].hidden = position !== index;
    });
    if (focus) tabs[index].focus();
    selectedPanel = panels[index];
  }
  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[index].id);
    panels[index].setAttribute("role", "tabpanel");
    panels[index].tabIndex = 0;
    tab.addEventListener("click", event => { event.preventDefault(); selectTab(index); scrollToScene(index, "smooth"); });
    tab.addEventListener("keydown", event => {
      let next;
      if (["ArrowRight", "ArrowDown"].includes(event.key)) next = (index + 1) % tabs.length;
      if (["ArrowLeft", "ArrowUp"].includes(event.key)) next = (index + tabs.length - 1) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); selectTab(next, true); scrollToScene(next, "instant"); }
    });
  });
  selectTab(Math.max(0, panels.findIndex(panel => `#${panel.id}` === location.hash)));

  // Scenes follow the scroll position while the section is pinned; tabs stay as controls.
  const scenesSection = document.getElementById("scenes");
  const scenesWrap = scenesSection?.querySelector(".wrap");
  let scenesSpacer = null;
  let scenesFrame = null;
  let scenesLock = null;
  let scenesLockTimer = null;
  let scenesWidth = 0;
  function viewportHeight() { return document.documentElement.clientHeight || window.innerHeight; }
  function scenesStep() { return Math.round(viewportHeight() * 0.5); }
  function scenesTop() {
    const bar = document.querySelector(".phone-header");
    return Math.round((bar ? bar.getBoundingClientRect().bottom : 0) + 24);
  }
  function scenesStart() {
    return scenesSection.getBoundingClientRect().top + (parseFloat(getComputedStyle(scenesSection).paddingTop) || 0);
  }
  function scenesIndex() {
    return Math.min(tabs.length - 1, Math.max(0, Math.floor((scenesTop() - scenesStart()) / scenesStep())));
  }
  function releaseScenesLock() {
    clearTimeout(scenesLockTimer);
    scenesLock = null;
    scenesLockTimer = null;
  }
  function syncScenes() {
    scenesFrame = null;
    if (!scenesSpacer) return;
    const index = scenesIndex();
    // While a tab click, key press or hash link is scrolling to its scene, keep that scene selected.
    if (scenesLock !== null) {
      if (index !== scenesLock) return;
      releaseScenesLock();
    }
    if (panels[index] !== selectedPanel) selectTab(index);
  }
  function requestScenesSync() {
    if (scenesFrame === null) scenesFrame = requestAnimationFrame(syncScenes);
  }
  function unpinScenes() {
    if (!scenesSpacer) return;
    const travelled = Math.min(scenesSpacer.offsetHeight, Math.max(0, scenesTop() - scenesStart()));
    scenesSpacer.remove();
    scenesSpacer = null;
    scenesSection.classList.remove("phone-scenes-pinned");
    scenesWrap.style.top = "";
    releaseScenesLock();
    // Removing the extra scroll distance must not move the reader to the next section.
    if (travelled > 0) window.scrollTo({ top: window.scrollY - travelled, behavior: "instant" });
  }
  function layoutScenes() {
    if (!scenesSection || !scenesWrap || typeof scenesWrap.getBoundingClientRect !== "function") return;
    const top = scenesTop();
    const tallest = scenesWrap.getBoundingClientRect().height;
    // The fixed application bar covers the bottom of narrow screens.
    const bottomBar = window.innerWidth < 960 ? 72 : 0;
    const fits = !motionPreference.matches && tallest > 0 && tallest <= viewportHeight() - top - bottomBar - 16;
    if (!fits) { unpinScenes(); return; }
    if (!scenesSpacer) {
      scenesSpacer = document.createElement("div");
      scenesSpacer.className = "phone-scenes-spacer";
      scenesSpacer.setAttribute("aria-hidden", "true");
      scenesWrap.after(scenesSpacer);
      scenesSection.classList.add("phone-scenes-pinned");
      // Hidden scenes would otherwise start loading their drawing only when first shown.
      panels.forEach(panel => panel.querySelector("img")?.setAttribute("loading", "eager"));
    }
    scenesWrap.style.top = `${top}px`;
    scenesSpacer.style.height = `${scenesStep() * tabs.length}px`;
    requestScenesSync();
  }
  function scrollToScene(index, behavior) {
    if (!scenesSpacer) return false;
    releaseScenesLock();
    scenesLock = index;
    scenesLockTimer = setTimeout(releaseScenesLock, 1500);
    const target = window.scrollY + scenesStart() - scenesTop() + scenesStep() * index + Math.round(scenesStep() * 0.2);
    window.scrollTo({ top: target, behavior: motionPreference.matches ? "instant" : behavior });
    return true;
  }
  function showSceneFromHash() {
    const index = panels.findIndex(panel => `#${panel.id}` === location.hash);
    if (index < 0) return;
    selectTab(index);
    scrollToScene(index, "instant");
  }
  if (scenesSection && scenesWrap && typeof requestAnimationFrame === "function") {
    scenesWidth = window.innerWidth;
    layoutScenes();
    showSceneFromHash();
    window.addEventListener("scroll", requestScenesSync, { passive: true });
    // Phone browsers resize the window while the address bar slides; only a width change needs a new layout.
    window.addEventListener("resize", () => {
      if (window.innerWidth === scenesWidth && scenesSpacer) return;
      scenesWidth = window.innerWidth;
      layoutScenes();
    });
    window.addEventListener("orientationchange", layoutScenes);
    window.addEventListener("load", layoutScenes);
    window.addEventListener("hashchange", showSceneFromHash);
    motionPreference.addEventListener("change", layoutScenes);
  }

  const hero = document.getElementById("hero-apply");
  const header = document.querySelector(".phone-header");
  const heroSection = document.querySelector(".phone-hero");
  const footer = document.querySelector("footer");
  const sectionApplications = [...document.getElementById("main").querySelectorAll("a[data-cta]")]
    .filter(link => link !== hero);
  const sticky = document.getElementById("phone-sticky");
  const headerApplication = document.querySelector('a[data-cta="header"]');
  const quiz = document.getElementById("phone-quiz");
  const exit = document.getElementById("phone-exit");
  const quizKey = "jin-phone-quiz-seen";
  const exitKey = "jin-phone-exit-seen";
  const dialogsAvailable = typeof quiz.showModal === "function";
  let quizSeen = false;
  let exitUntil = 0;
  let activeDialog = null;
  let returnFocus = null;
  let previousBodyStyles;
  let dialogScrollY;
  let keyboardNavigation = false;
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
  quizSeen = readStorage("sessionStorage", quizKey) === "1";
  exitUntil = Number(readStorage("localStorage", exitKey)) || 0;
  const exitSeen = () => exitUntil > Date.now();
  const visible = element => {
    if (!element.getClientRects().length) return false;
    const rect = element.getBoundingClientRect();
    return rect.bottom > header.getBoundingClientRect().bottom && rect.top < window.innerHeight;
  };
  function updatePromotions() {
    const desktop = matchMedia("(min-width: 960px)").matches;
    headerApplication.hidden = !desktop;
    const heroPassed = heroSection.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom;
    const footerReached = footer.getBoundingClientRect().top < window.innerHeight;
    sticky.hidden = desktop || !heroPassed || footerReached || sectionApplications.some(visible) || activeDialog !== null;
  }
  function openDialog(dialog, manual = false) {
    if (!dialogsAvailable || activeDialog || document.hidden) return;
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
  }
  document.querySelectorAll("[data-quiz-open]").forEach(button => {
    button.hidden = !dialogsAvailable;
    button.addEventListener("click", () => openDialog(quiz, true));
  });

  const quizForm = document.getElementById("quiz-form");
  const quizIntro = document.getElementById("quiz-intro");
  const quizUse = document.getElementById("quiz-use");
  const quizAi = document.getElementById("quiz-ai");
  function quizError(fieldset, message) {
    document.getElementById(fieldset === quizUse ? "quiz-error" : "quiz-ai-error").textContent = message;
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
    quizError(quizUse, choice ? "" : text.useRequired);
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
      quizError(quizUse, Object.hasOwn(settings.useCases, use) ? "" : text.useRequired);
      quizError(quizAi, Object.hasOwn(settings.aiTools, ai) ? "" : text.aiRequired);
      quizStep(!Object.hasOwn(settings.aiTools, ai) && Object.hasOwn(settings.useCases, use));
      const input = (quizAi.hidden ? quizUse : quizAi).querySelector("input");
      input.focus();
      return;
    }
    const suggestions = {
      reserve: text.suggestReserve,
      callback: text.suggestCallback,
      inquiry: text.suggestInquiry,
      undecided: text.suggestUndecided
    };
    const aiSuggestion = ai === "claude" ? text.suggestClaude :
      ["chatgpt", "gemini"].includes(ai) ? text.suggestKnownAi :
        text.suggestOtherAi;
    document.getElementById("quiz-suggestion").textContent = suggestions[use] + aiSuggestion;
    const resultTitles = { reserve: text.titleReserve, callback: text.titleCallback, inquiry: text.titleInquiry, undecided: text.titleUndecided };
    document.getElementById("quiz-result-title").replaceChildren(...resultTitles[use].map(text => {
      const phrase = document.createElement("span");
      if (settings.locale === "ja-JP") phrase.className = "ja-phrase";
      phrase.textContent = text;
      return phrase;
    }));
    document.getElementById("quiz-progress").textContent = text.quizResult;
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

  let scheduled = false;
  window.addEventListener("scroll", () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      updatePromotions();
    });
  }, { passive: true });
  window.addEventListener("resize", updatePromotions);
  if (typeof IntersectionObserver === "function") {
    const observer = new IntersectionObserver(updatePromotions);
    [heroSection, footer, ...sectionApplications].forEach(element => observer.observe(element));
  }
  document.addEventListener("mouseout", event => {
    if (!event.relatedTarget && event.clientY <= 0 && matchMedia("(min-width: 960px) and (hover: hover) and (pointer: fine)").matches &&
        !quizSeen && !exitSeen() && canMoveFocus()) {
      openDialog(exit);
    }
  });
  window.addEventListener("storage", event => {
    if (event.key === exitKey) exitUntil = Number(event.newValue) || 0;
  });
  if (!dialogsAvailable) {
    console.warn("Jin Phone promotional dialogs are unavailable in this browser.");
  }
  updatePromotions();

  // A real call recording, when configured, replaces the written example with the recording's own words.
  // Without one (callAudio: null) the written example in the HTML stays as it is.
  const callAudio = settings.callAudio;
  const callScript = document.querySelector(".phone-script");
  if (callAudio && callScript) {
    const lines = callAudio.lines;
    if (typeof callAudio.src !== "string" || !Array.isArray(lines) || !lines.length ||
        lines.some(line => !["ai", "other"].includes(line.who) || typeof line.text !== "string" || !(line.at >= 0))) {
      throw new Error("Jin Phone callAudio needs src and lines of { who, text, at }.");
    }
    const section = document.getElementById("call-example");
    const setText = (selector, value) => {
      const target = section.querySelector(selector);
      if (target && value) target.textContent = value;
    };
    setText(".phone-request p", callAudio.request);
    setText(".phone-confirm-example p", callAudio.confirm);
    setText(".phone-call-result p", callAudio.result);
    setText(".phone-source", callAudio.note);
    callScript.querySelector("h3").textContent = callAudio.heading;
    const failure = section.querySelector(".phone-failure-example");
    if (failure) failure.hidden = true;

    const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
    const audio = document.createElement("audio");
    audio.setAttribute("src", callAudio.src);
    audio.setAttribute("preload", "none");
    const player = document.createElement("div");
    player.className = "phone-call-player";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "phone-call-play";
    const time = document.createElement("span");
    time.className = "phone-call-time";
    const bar = document.createElement("span");
    bar.className = "phone-call-bar";
    bar.setAttribute("aria-hidden", "true");
    const fill = document.createElement("span");
    bar.append(fill);
    player.append(toggle, time, bar, audio);

    const list = callScript.querySelector(".phone-transcript");
    list.textContent = "";
    const rows = lines.map(line => {
      const row = document.createElement("div");
      if (line.who === "other") row.className = "phone-shop-line";
      const who = document.createElement("dt");
      who.textContent = line.who === "ai" ? callAudio.aiLabel : callAudio.otherLabel;
      const said = document.createElement("dd");
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "phone-line-play";
      jump.textContent = line.text;
      jump.addEventListener("click", () => {
        audio.currentTime = line.at;
        audio.play()?.catch?.(() => {});
      });
      said.append(jump);
      row.append(who, said);
      list.append(row);
      return row;
    });
    list.before(player);

    const total = () => Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : callAudio.duration;
    let playing = false;
    function renderCall() {
      const now = audio.currentTime || 0;
      toggle.textContent = playing ? callAudio.pause : callAudio.play;
      toggle.setAttribute("aria-pressed", String(playing));
      time.textContent = `${clock(now)} / ${clock(total())}`;
      fill.style.width = `${Math.min(100, (now / total()) * 100)}%`;
      let current = -1;
      if (playing || now > 0) lines.forEach((line, index) => { if (line.at <= now) current = index; });
      rows.forEach((row, index) => {
        if (index === current) row.setAttribute("data-active", "true");
        else row.removeAttribute("data-active");
      });
    }
    toggle.addEventListener("click", () => {
      if (playing) audio.pause();
      else audio.play()?.catch?.(() => {});
    });
    audio.addEventListener("play", () => { playing = true; renderCall(); });
    audio.addEventListener("pause", () => { playing = false; renderCall(); });
    ["timeupdate", "loadedmetadata", "seeked"].forEach(name => audio.addEventListener(name, renderCall));
    audio.addEventListener("ended", () => {
      playing = false;
      audio.currentTime = 0;
      renderCall();
    });
    audio.addEventListener("error", () => {
      player.hidden = true;
      console.warn("Jin Phone call audio could not be loaded.");
    });
    renderCall();
  }

  const word = document.querySelector("[data-hero-ai-name]");
  const slot = word.parentElement;
  const heroVisual = document.querySelector("[data-hero-visual]");
  const chatName = document.querySelector("[data-hero-chat-name]");
  const conversations = [...heroVisual.querySelectorAll("[data-hero-chat]")];
  const names = settings.heroAiNames;
  if (!Array.isArray(names) || names[0] !== "AI" || names.some(name => typeof name !== "string" || !name.trim())) {
    throw new Error("Jin Phone heroAiNames must start with AI and contain nonempty names.");
  }
  document.querySelector("[data-hero-ai-static]").textContent = text.aiName;
  slot.setAttribute("aria-hidden", "true");
  let nameIndex = 0;
  let conversationIndex = 0;
  let rotationTimer;
  let swapTimer;
  function renderHero() {
    word.textContent = names[nameIndex] === "AI" ? text.aiName : names[nameIndex];
    word.dataset.brand = names[nameIndex].toLowerCase().replace(/[^a-z]/g, "");
    chatName.textContent = names[nameIndex] === "AI" ? text.aiName : names[nameIndex];
    heroVisual.dataset.nameIndex = nameIndex;
    heroVisual.dataset.conversationIndex = conversationIndex;
    conversations.forEach((conversation, index) => {
      conversation.dataset.active = String(index === conversationIndex);
    });
  }
  function clearRotation() {
    clearTimeout(rotationTimer);
    clearTimeout(swapTimer);
    word.removeAttribute("data-phase");
  }
  function scheduleRotation() {
    if (!moving() || names.length < 2) return;
    const nextName = (nameIndex + 1) % names.length;
    rotationTimer = setTimeout(() => {
      if (!moving()) return;
      word.dataset.phase = "out";
      swapTimer = setTimeout(() => {
        if (!moving()) return;
        nameIndex = nextName;
        conversationIndex = (conversationIndex + 1) % conversations.length;
        renderHero();
        word.dataset.phase = "in";
        scheduleRotation();
      }, 180);
    }, 2220);
  }
  renderHero();
  scheduleRotation();

  const recordings = settings.heroRecordings;
  if (!Array.isArray(recordings)) throw new Error("Jin Phone heroRecordings must be a list.");
  const mock = document.querySelector("[data-hero-mock]");
  const recordingStage = document.querySelector("[data-hero-recordings]");
  const recordingLabel = document.querySelector("[data-hero-recording-label]");
  const heroCaption = document.querySelector("[data-hero-caption]");
  const mockCaption = heroCaption.textContent;
  let recordingInView = typeof IntersectionObserver !== "function";
  let recordingFailed = false;
  let currentRecording = null;
  let pendingRecording = null;
  let fadeTimer;
  const recordingVisible = media => media === currentRecording || media === pendingRecording;
  const canPlayRecording = () => moving() && recordingInView;
  function removeRecording(media) {
    if (media.tagName === "VIDEO") {
      media.pause();
      media.removeAttribute("autoplay");
      media.removeAttribute("src");
    }
    media.remove();
  }
  function clearRecordings() {
    clearTimeout(fadeTimer);
    currentRecording = null;
    pendingRecording = null;
    [...recordingStage.children].forEach(removeRecording);
  }
  function recordingFallback(error) {
    console.error("Jin Phone hero recording could not be loaded; showing the chat example.", error);
    recordingFailed = true;
    clearRecordings();
    recordingStage.hidden = true;
    mock.hidden = false;
    recordingLabel.hidden = true;
    heroCaption.textContent = mockCaption;
    heroCaption.hidden = false;
    heroVisual.dataset.mode = "mock";
  }
  function syncRecordingPlayback() {
    [...recordingStage.children].filter(media => media.tagName === "VIDEO").forEach(video => {
      if (video !== (pendingRecording || currentRecording) || !canPlayRecording()) {
        video.removeAttribute("autoplay");
        video.pause();
        return;
      }
      video.setAttribute("autoplay", "");
      video.play().catch(error => {
        if (!recordingVisible(video) || !canPlayRecording()) return;
        if (error.name === "NotAllowedError") console.warn("Jin Phone hero recording autoplay was blocked.", error);
        else recordingFallback(error);
      });
    });
  }
  function showRecording(index) {
    const entry = recordings[index];
    const posterOnly = motionPreference.matches;
    const media = document.createElement(posterOnly ? "img" : "video");
    media.className = "phone-hero-recording";
    media.dataset.active = "false";
    media.setAttribute("width", entry.width);
    media.setAttribute("height", entry.height);
    if (posterOnly) {
      media.setAttribute("alt", entry.label);
    } else {
      media.muted = true;
      media.defaultMuted = true;
      media.setAttribute("muted", "");
      media.setAttribute("playsinline", "");
      media.setAttribute("preload", "metadata");
      media.setAttribute("poster", entry.poster);
      media.addEventListener("ended", () => {
        if (currentRecording === media && !pendingRecording) showRecording((index + 1) % recordings.length);
      });
    }
    pendingRecording = media;
    media.addEventListener("error", () => {
      if (recordingVisible(media)) recordingFallback(new Error(`Unable to load ${entry.src}`));
    });
    media.addEventListener(posterOnly ? "load" : "loadeddata", () => {
      if (pendingRecording !== media) return;
      const previous = currentRecording;
      // Commit the initial transparent frame before starting the cross-fade.
      media.getBoundingClientRect();
      media.dataset.active = "true";
      if (previous) previous.dataset.active = "false";
      currentRecording = media;
      pendingRecording = null;
      mock.hidden = true;
      recordingStage.hidden = false;
      // An entry with notes: false is a screen image shown on its own: no label and no caption under it.
      // It never gets the real-recording caption. Its label stays as the accessible name only.
      const notes = entry.notes !== false;
      recordingLabel.textContent = entry.label;
      recordingLabel.hidden = !notes;
      heroCaption.textContent = notes ? entry.caption || text.recordingCaption : mockCaption;
      heroCaption.hidden = !notes;
      heroVisual.dataset.mode = posterOnly ? "poster" : "recording";
      heroVisual.dataset.recordingIndex = index;
      clearTimeout(fadeTimer);
      // Only the outgoing frame survives the fade; it must never resume playback.
      [...recordingStage.children].filter(item => item !== media).forEach(item => {
        if (item.tagName === "VIDEO") item.pause();
        if (item !== previous) removeRecording(item);
      });
      if (previous) fadeTimer = setTimeout(() => removeRecording(previous), 300);
      syncRecordingPlayback();
    }, { once: true });
    recordingStage.append(media);
    media.setAttribute("src", posterOnly ? entry.poster : entry.src);
    syncRecordingPlayback();
  }
  function resetRecordings() {
    clearRecordings();
    recordingStage.hidden = true;
    mock.hidden = false;
    recordingLabel.hidden = true;
    heroCaption.textContent = mockCaption;
    heroCaption.hidden = false;
    heroVisual.dataset.mode = "mock";
    if (recordings.length && !recordingFailed) showRecording(0);
  }
  if (recordings.length && typeof IntersectionObserver === "function") {
    const recordingObserver = new IntersectionObserver(entries => {
      recordingInView = entries.some(entry => entry.isIntersecting);
      syncRecordingPlayback();
    }, { threshold: 0 });
    recordingObserver.observe(heroVisual);
  }
  resetRecordings();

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
      ".phone-request, .phone-call-result, .phone-number-tiles > li, .phone-connection > li, .phone-safety-list > li, " +
      ".phone-application-flow > li, .phone-section tbody > tr, .phone-tabs > a, .phone-faq details, " +
      ".phone-facts-list li, .phone-cannot, .phone-failure-example, .phone-requirements, .phone-steps-art, .phone-transcript > div"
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
    syncRecordingPlayback();
  });
  motionPreference.addEventListener("change", () => {
    clearRotation();
    if (motionPreference.matches) {
      nameIndex = 0;
      conversationIndex = 0;
      renderHero();
      revealObserver?.disconnect();
      document.querySelectorAll("[data-phone-reveal]").forEach(target => { target.dataset.phoneReveal = "shown"; });
      settleMotion();
      document.documentElement.classList.remove("phone-motion-ready");
    } else {
      document.documentElement.classList.add("phone-motion-ready");
      scheduleRotation();
    }
    resetRecordings();
  });
  document.documentElement.classList.toggle("phone-tab-hidden", document.hidden);
  if (!motionPreference.matches) document.documentElement.classList.add("phone-motion-ready");
})();
