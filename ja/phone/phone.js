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
      document.getElementById("welcome-message").textContent = "先行申込は受け付け済みです。\nお支払いの方法は、メールであらためてご案内します。";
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

  const word = document.querySelector("[data-hero-ai-name]");
  const slot = word.parentElement;
  const heroVisual = document.querySelector("[data-hero-visual]");
  const chatName = document.querySelector("[data-hero-chat-name]");
  const conversations = [...heroVisual.querySelectorAll("[data-hero-chat]")];
  const names = settings.heroAiNames;
  if (!Array.isArray(names) || names[0] !== "AI" || names.some(name => typeof name !== "string" || !name.trim())) {
    throw new Error("Jin Phone heroAiNames must start with AI and contain nonempty names.");
  }
  document.querySelector("[data-hero-ai-static]").textContent = "AI";
  slot.setAttribute("aria-hidden", "true");
  let nameIndex = 0;
  let conversationIndex = 0;
  let rotationTimer;
  let swapTimer;
  function renderHero() {
    word.textContent = names[nameIndex];
    chatName.textContent = names[nameIndex];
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
      recordingLabel.textContent = entry.label;
      recordingLabel.hidden = false;
      heroCaption.textContent = "実際の画面の録画です。";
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
