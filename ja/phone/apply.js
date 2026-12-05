(() => {
  const settings = window.JIN_PHONE;
  if (!settings) throw new Error("Jin Phone configuration is missing.");
  const form = document.getElementById("phone-form");
  const steps = [...form.querySelectorAll("fieldset[data-step]")];
  const progress = [...document.querySelectorAll(".phone-progress li")];
  const status = document.getElementById("phone-status");
  const submit = document.getElementById("phone-submit");
  const pay = document.getElementById("phone-pay");
  const paymentStatus = document.getElementById("payment-status");
  const fields = Object.fromEntries(["name", "email", "useCase", "aiTool", "plan", "note", "consent", "website"]
    .map(name => [name, form.elements.namedItem(name)]));
  const params = new URLSearchParams(location.search);
  const from = settings.sources.includes(params.get("from")) ? params.get("from") : "hero";
  let step = 0;
  let sending = false;
  let paying = false;
  let requestId = null;
  let lastPayload = null;
  let applicationId = null;
  let savedPlan = null;

  document.querySelectorAll("a[data-cta]").forEach(link => { link.href = settings.applyUrl(link.dataset.cta); });
  settings.renderPricing(document.getElementById("phone-pricing"));
  if (Object.hasOwn(settings.useCases, params.get("use"))) fields.useCase.value = params.get("use");
  if (Object.hasOwn(settings.aiTools, params.get("ai"))) fields.aiTool.value = params.get("ai");
  document.getElementById("phone-prefill").hidden = !(from === "quiz" &&
    Object.hasOwn(settings.useCases, params.get("use")) && Object.hasOwn(settings.aiTools, params.get("ai")));
  const planLabel = plan => `${plan.name} 月額 ${plan.monthlyYenTaxIncluded.toLocaleString("ja-JP")}円（税込）`;
  if (settings.pricingConfirmed) {
    document.getElementById("plan-field").hidden = false;
    fields.plan.required = true;
    settings.plans.forEach(plan => {
      const option = document.createElement("option");
      option.value = plan.id;
      option.textContent = plan.name;
      fields.plan.append(option);
    });
    const summary = document.getElementById("phone-plan-summary");
    const updatePlanSummary = () => {
      const selected = settings.plans.find(plan => plan.id === fields.plan.value);
      summary.hidden = !selected;
      if (selected) summary.textContent = `${planLabel(selected)} ※`;
    };
    fields.plan.addEventListener("change", updatePlanSummary);
    updatePlanSummary();
  }

  function values() {
    return {
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      useCase: fields.useCase.value,
      aiTool: fields.aiTool.value,
      plan: settings.pricingConfirmed ? fields.plan.value : null,
      note: fields.note.value.trim(),
      consentVersion: settings.consentVersion,
      from,
      website: fields.website.value
    };
  }
  function fieldError(name, message) {
    document.getElementById(`${name}-error`).textContent = message ? `入力エラー: ${message}` : "";
    if (message) fields[name].setAttribute("aria-invalid", "true");
    else fields[name].removeAttribute("aria-invalid");
  }
  function validate(names, focus = true) {
    const data = values();
    const messages = {
      name: data.name && data.name.length <= 100 ? "" : "お名前を入力してください。",
      email: data.email && data.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ? "" : "メールアドレスを正しく入力してください。",
      useCase: Object.hasOwn(settings.useCases, data.useCase) ? "" : "任せたい電話を選んでください。",
      aiTool: Object.hasOwn(settings.aiTools, data.aiTool) ? "" : "使っている AI を選んでください。",
      plan: !settings.pricingConfirmed || settings.plans.some(plan => plan.id === data.plan) ? "" : "プランを選んでください。",
      note: Array.from(data.note).length <= 500 ? "" : "ひとことは500字以内で入力してください。",
      consent: fields.consent.checked ? "" : "個人情報の取り扱いと案内メールの受信に同意してください。"
    };
    names.forEach(name => fieldError(name, messages[name]));
    const invalid = names.find(name => messages[name]);
    if (invalid && focus) fields[invalid].focus();
    return !invalid;
  }
  for (const name of ["name", "email", "useCase", "aiTool", "plan", "note", "consent"]) {
    const revalidate = () => {
      if (fields[name].getAttribute("aria-invalid") === "true") validate([name], false);
    };
    fields[name].addEventListener("input", revalidate);
    fields[name].addEventListener("change", revalidate);
  }
  const stepFields = [["useCase", "aiTool", "plan"], ["name", "email", "note"], ["consent"]];
  function review() {
    const data = values();
    const entries = [
      ["任せたい電話", settings.useCases[data.useCase]],
      ["使っている AI", settings.aiTools[data.aiTool]],
      ["お名前", data.name], ["メールアドレス", data.email], ["ひとこと", data.note || "なし"]
    ];
    if (settings.pricingConfirmed) {
      const selected = settings.plans.find(plan => plan.id === data.plan);
      if (selected) entries.splice(2, 0, ["プラン", `${planLabel(selected)} ※`]);
    }
    const list = document.getElementById("phone-review");
    list.replaceChildren();
    entries.forEach(([label, value]) => {
      const row = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = label;
      dd.textContent = value;
      row.append(dt, dd);
      list.append(row);
    });
  }
  function showStep(next, focus = true) {
    step = next;
    steps.forEach((fieldset, index) => { fieldset.hidden = index !== step; });
    progress.forEach((item, index) => {
      if (index === step) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    if (step === 2) review();
    if (focus) steps[step].querySelector("legend").focus();
  }
  form.querySelectorAll("[data-next]").forEach(button => button.addEventListener("click", () => {
    if (validate(stepFields[step])) showStep(step + 1);
  }));
  form.querySelectorAll("[data-back]").forEach(button => button.addEventListener("click", () => showStep(step - 1)));
  form.querySelectorAll("[data-next], [data-back], [type=submit]").forEach(button => { button.hidden = false; });
  form.addEventListener("keydown", event => {
    if (event.key === "Enter" && step < 2 && ["INPUT", "SELECT"].includes(event.target.tagName)) {
      event.preventDefault();
      if (validate(stepFields[step])) showStep(step + 1);
    }
  });
  showStep(0, false);

  const serverErrors = {
    invalid_name: ["name", "お名前を確認してください。"],
    invalid_email: ["email", "メールアドレスを確認してください。"],
    invalid_use_case: ["useCase", "任せたい電話を選び直してください。"],
    invalid_ai_tool: ["aiTool", "使っている AI を選び直してください。"],
    invalid_consent: ["consent", "同意内容を確認し、チェックを入れてください。"]
  };
  async function post(endpoint, payload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      if (settings.mock) {
        if (settings.mockState === "error") return { status: 500, data: { ok: false, error: "storage_error" } };
        if (endpoint === "phone-checkout") {
          if (settings.mockState === "nopay") return { status: 503, data: { ok: false, error: "payments_not_configured" } };
          return { status: 200, data: { ok: true, url: new URL("/ja/phone/welcome/?api=mock&mock=ok&session_id=mock_session", location.origin).href } };
        }
        return {
          status: 200,
          data: { ok: true, applicationId: "00000000-0000-4000-8000-000000000001", paymentsEnabled: settings.mockState !== "nopay" }
        };
      }
      const response = await fetch(`${settings.apiBase}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      return { status: response.status, data: await response.json() };
    } finally { clearTimeout(timeout); }
  }
  function lockForm(locked) {
    sending = locked;
    steps.forEach(fieldset => { fieldset.disabled = locked; });
    submit.textContent = locked ? "送信しています…" : "申し込みを送る";
    form.setAttribute("aria-busy", String(locked));
  }
  function applicationError(message, focus = true) {
    status.dataset.state = "error";
    status.textContent = message;
    if (focus) {
      showStep(2, false);
      status.focus();
      status.scrollIntoView({ block: "center" });
    }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || applicationId) return;
    if (fields.website.value) {
      applicationError("送信できませんでした。お手数ですが、ページを読み込み直して、もう一度お試しください。");
      return;
    }
    for (let index = 0; index < stepFields.length; index++) {
      showStep(index, false);
      if (!validate(stepFields[index])) return;
    }
    const payload = values();
    const snapshot = JSON.stringify(payload);
    if (lastPayload !== snapshot || !requestId) {
      requestId = crypto.randomUUID();
      lastPayload = snapshot;
    }
    lockForm(true);
    status.dataset.state = "sending";
    status.textContent = "先行申込を送信しています。";
    try {
      const response = await post("phone-apply", { requestId, ...payload });
      const data = response.data;
      if (response.status !== 200 || data?.ok !== true) {
        const error = serverErrors[data?.error];
        if (response.status === 400 && error) {
          const [name, message] = error;
          showStep(stepFields.findIndex(names => names.includes(name)), false);
          fieldError(name, message);
          lockForm(false);
          fields[name].focus();
          applicationError("入力内容を確認してください。修正して、もう一度送信できます。", false);
        } else {
          applicationError(response.status === 429 ? "ただいま混み合っています。少し待って、もう一度『申し込みを送る』を押してください。" :
            response.status === 400 ? "送信内容を確認できませんでした。入力を確認して、もう一度送信してください。" :
              "先行申込を送信できませんでした。入力はそのままです。もう一度『申し込みを送る』を押してください。");
        }
        console.error("Jin Phone application failed.", { status: response.status, error: data?.error });
        return;
      }
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(data.applicationId) ||
          typeof data.paymentsEnabled !== "boolean") throw new Error("Invalid phone-apply response.");
      applicationId = data.applicationId;
      savedPlan = payload.plan;
      document.getElementById("complete-email").textContent = payload.email;
      form.hidden = true;
      document.querySelector(".phone-progress").hidden = true;
      document.getElementById("application-intro").hidden = true;
      document.getElementById("application-notice").hidden = true;
      document.querySelector(".phone-form-summary").hidden = true;
      document.querySelector(".phone-form-layout").dataset.state = "complete";
      document.getElementById("phone-complete").hidden = false;
      pay.hidden = !(data.paymentsEnabled && settings.pricingConfirmed);
      const paymentNote = document.getElementById("complete-payment-note");
      paymentNote.hidden = !pay.hidden;
      if (settings.pricingConfirmed && pay.hidden) paymentNote.textContent = "お支払いの受付については、メールでご案内します。いまお支払いは必要ありません。";
      if (!pay.hidden) {
        const selected = settings.plans.find(plan => plan.id === savedPlan);
        document.getElementById("payment-plan").textContent = `${planLabel(selected)} ※`;
        document.getElementById("payment-plan").hidden = false;
        document.getElementById("payment-notice").hidden = false;
        const source = document.getElementById("payment-source");
        source.textContent = settings.preview ? "※ 仮料金はローカル検証専用です（実際の料金ではありません）。" : "※ Jin Phone の確定料金設定に基づきます。";
        source.hidden = false;
      }
      const heading = document.getElementById("complete-heading");
      heading.textContent = "先行申込を受け付けました";
      document.title = "先行申込を受け付けました | Jin Phone";
      heading.focus();
      heading.scrollIntoView({ block: "start" });
      status.textContent = "";
    } catch (error) {
      console.error("Jin Phone application could not be completed.", error);
      applicationError(error.name === "AbortError" ? "通信が時間切れになりました。入力はそのままです。もう一度『申し込みを送る』を押してください。" :
        "通信できませんでした。入力はそのままです。接続を確認して、もう一度『申し込みを送る』を押してください。");
    } finally { lockForm(false); }
  });

  pay.addEventListener("click", async () => {
    if (paying || !applicationId || !settings.pricingConfirmed || !savedPlan) return;
    paying = true;
    pay.disabled = true;
    paymentStatus.dataset.state = "sending";
    paymentStatus.textContent = "お支払いページを準備しています。";
    try {
      const response = await post("phone-checkout", { applicationId, requestId, plan: savedPlan });
      if (response.status !== 200 || response.data?.ok !== true || typeof response.data.url !== "string") {
        throw new Error(`phone-checkout failed (${response.status}: ${response.data?.error || "invalid_response"}).`);
      }
      const url = new URL(response.data.url);
      const stripe = url.protocol === "https:" && url.hostname === "checkout.stripe.com" && !url.port && !url.username && !url.password;
      const mockWelcome = settings.mock && url.origin === location.origin && url.pathname === "/ja/phone/welcome/";
      if (!stripe && !mockWelcome) throw new Error("Untrusted checkout URL.");
      location.assign(url.href);
    } catch (error) {
      console.error("Jin Phone checkout could not be opened.", error);
      paymentStatus.dataset.state = "error";
      paymentStatus.textContent = "先行申込は受け付けました。お支払いの受付は準備中です。メールでご案内します。";
      paymentStatus.focus();
      paymentStatus.scrollIntoView({ block: "center" });
    } finally {
      paying = false;
      pay.disabled = false;
    }
  });
})();
