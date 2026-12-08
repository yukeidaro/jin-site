(() => {
  const settings = window.JIN_PHONE;
  if (!settings) throw new Error("Jin Phone configuration is missing.");
  const text = settings.ui;
  const form = document.getElementById("phone-form");
  const controls = [...form.querySelectorAll("input, select, textarea, button")];
  const status = document.getElementById("phone-status");
  const submit = document.getElementById("phone-submit");
  const submitLabel = document.getElementById("phone-submit-label");
  const pay = document.getElementById("phone-pay");
  const paymentStatus = document.getElementById("payment-status");
  const fields = Object.fromEntries(["name", "email", "useCase", "aiTool", "plan", "note", "consent", "website"]
    .map(name => [name, form.elements.namedItem(name)]));
  const params = new URLSearchParams(location.search);
  const from = settings.sources.includes(params.get("from")) ? params.get("from") : "hero";
  let sending = false;
  let paying = false;
  let requestId = null;
  let lastPayload = null;
  let applicationId = null;
  let savedPlan = null;

  document.querySelectorAll("a[data-cta]").forEach(link => { link.href = settings.applyUrl(link.dataset.cta); });
  settings.renderPricing(document.getElementById("phone-pricing"));
  function choose(name, value) {
    form.querySelectorAll(`input[name="${name}"]`).forEach(input => { input.checked = input.value === value; });
  }
  if (Object.hasOwn(settings.useCases, params.get("use"))) choose("useCase", params.get("use"));
  if (Object.hasOwn(settings.aiTools, params.get("ai"))) choose("aiTool", params.get("ai"));
  document.getElementById("phone-prefill").hidden = !(from === "quiz" &&
    Object.hasOwn(settings.useCases, params.get("use")) && Object.hasOwn(settings.aiTools, params.get("ai")));
  const planLabel = plan => settings.format("planLabel", { name: plan.name, amount: plan.monthlyYenTaxIncluded.toLocaleString(settings.locale) });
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
      if (selected) summary.textContent = `${planLabel(selected)} ${text.priceMarker}`;
    };
    fields.plan.addEventListener("change", updatePlanSummary);
    updatePlanSummary();
  }

  function values() {
    return {
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      useCase: form.querySelector('input[name="useCase"]:checked')?.value || "",
      aiTool: form.querySelector('input[name="aiTool"]:checked')?.value || "",
      plan: settings.pricingConfirmed ? fields.plan.value : null,
      note: fields.note.value.trim(),
      consentVersion: settings.consentVersion,
      from,
      website: fields.website.value
    };
  }
  function fieldError(name, message) {
    document.getElementById(`${name}-error`).textContent = message;
    form.querySelectorAll(`[name="${name}"]`).forEach(control => {
      if (message) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
    });
    const group = document.getElementById(`${name}-group`);
    if (group) {
      if (message) group.setAttribute("aria-invalid", "true");
      else group.removeAttribute("aria-invalid");
    }
    if (message && name === "note") document.querySelector(".phone-optional-note").open = true;
  }
  function focusField(name) {
    const field = form.querySelector(`[name="${name}"]:checked`) || form.querySelector(`[name="${name}"]`);
    field.focus();
  }
  function validate(names, focus = true) {
    const data = values();
    const messages = {
      name: data.name && data.name.length <= 100 ? "" : text.nameRequired,
      email: data.email && data.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ? "" : text.emailRequired,
      useCase: Object.hasOwn(settings.useCases, data.useCase) ? "" : text.useRequired,
      aiTool: Object.hasOwn(settings.aiTools, data.aiTool) ? "" : text.aiRequired,
      plan: !settings.pricingConfirmed || settings.plans.some(plan => plan.id === data.plan) ? "" : text.planRequired,
      note: Array.from(data.note).length <= 500 ? "" : text.noteTooLong,
      consent: fields.consent.checked ? "" : text.consentRequired
    };
    names.forEach(name => fieldError(name, messages[name]));
    const invalid = names.find(name => messages[name]);
    if (invalid && focus) focusField(invalid);
    return !invalid;
  }
  for (const name of ["name", "email", "useCase", "aiTool", "plan", "note", "consent"]) {
    form.querySelectorAll(`[name="${name}"]`).forEach(control => {
      const revalidate = () => {
        if (control.getAttribute("aria-invalid") === "true") validate([name], false);
      };
      control.addEventListener("input", revalidate);
      control.addEventListener("change", revalidate);
    });
  }
  submit.hidden = false;

  const serverErrors = {
    invalid_name: ["name", text.nameInvalid],
    invalid_email: ["email", text.emailRequired],
    invalid_use_case: ["useCase", text.useInvalid],
    invalid_ai_tool: ["aiTool", text.aiInvalid],
    invalid_consent: ["consent", text.consentInvalid]
  };
  async function post(endpoint, payload) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      if (settings.mock) {
        if (settings.mockState === "error") return { status: 500, data: { ok: false, error: "storage_error" } };
        if (endpoint === "phone-checkout") {
          if (settings.mockState === "nopay") return { status: 503, data: { ok: false, error: "payments_not_configured" } };
          return { status: 200, data: { ok: true, url: new URL(`${settings.basePath}welcome/?api=mock&mock=ok&session_id=mock_session`, location.origin).href } };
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
    controls.forEach(control => { control.disabled = locked; });
    submitLabel.textContent = locked ? text.submitBusy : text.submit;
    form.setAttribute("aria-busy", String(locked));
  }
  function applicationError(message, focus = true) {
    status.dataset.state = "error";
    status.textContent = message;
    if (focus) {
      status.focus();
      status.scrollIntoView({ block: "center" });
    }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending || applicationId) return;
    if (fields.website.value) {
      applicationError(text.honeypotError);
      return;
    }
    if (!validate(["name", "email", "useCase", "aiTool", "plan", "note", "consent"])) return;
    const payload = values();
    const snapshot = JSON.stringify(payload);
    if (lastPayload !== snapshot || !requestId) {
      requestId = crypto.randomUUID();
      lastPayload = snapshot;
    }
    lockForm(true);
    status.dataset.state = "sending";
    status.textContent = text.sending;
    try {
      const response = await post("phone-apply", { requestId, ...payload });
      const data = response.data;
      if (response.status !== 200 || data?.ok !== true) {
        const error = serverErrors[data?.error];
        if (response.status === 400 && error) {
          const [name, message] = error;
          fieldError(name, message);
          lockForm(false);
          focusField(name);
          applicationError(text.fieldErrors, false);
        } else {
          applicationError(response.status === 429 ? text.rateLimited :
            response.status === 400 ? text.invalidPayload :
              text.submitError);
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
      document.getElementById("application-intro").hidden = true;
      document.getElementById("application-notice").hidden = true;
      document.querySelector(".phone-form-summary").hidden = true;
      document.querySelector(".phone-form-layout").dataset.state = "complete";
      document.getElementById("phone-complete").hidden = false;
      pay.hidden = !(data.paymentsEnabled && settings.pricingConfirmed);
      const paymentNote = document.getElementById("complete-payment-note");
      paymentNote.hidden = !pay.hidden;
      if (settings.pricingConfirmed && pay.hidden) paymentNote.textContent = text.paymentLater;
      if (!pay.hidden) {
        const selected = settings.plans.find(plan => plan.id === savedPlan);
        document.getElementById("payment-plan").textContent = `${planLabel(selected)} ${text.priceMarker}`;
        document.getElementById("payment-plan").hidden = false;
        document.getElementById("payment-notice").hidden = false;
        const source = document.getElementById("payment-source");
        source.textContent = settings.preview ? text.previewPaymentSource : text.confirmedPriceSource;
        source.hidden = false;
      }
      const heading = document.getElementById("complete-heading");
      heading.textContent = text.completeHeading;
      document.title = text.completeTitle;
      heading.focus();
      heading.scrollIntoView({ block: "start" });
      status.textContent = "";
    } catch (error) {
      console.error("Jin Phone application could not be completed.", error);
      applicationError(error.name === "AbortError" ? text.timeoutError :
        text.networkError);
    } finally { lockForm(false); }
  });

  pay.addEventListener("click", async () => {
    if (paying || !applicationId || !settings.pricingConfirmed || !savedPlan) return;
    paying = true;
    pay.disabled = true;
    paymentStatus.dataset.state = "sending";
    paymentStatus.textContent = text.checkoutBusy;
    try {
      const response = await post("phone-checkout", { applicationId, requestId, plan: savedPlan });
      if (response.status !== 200 || response.data?.ok !== true || typeof response.data.url !== "string") {
        throw new Error(`phone-checkout failed (${response.status}: ${response.data?.error || "invalid_response"}).`);
      }
      const url = new URL(response.data.url);
      const stripe = url.protocol === "https:" && url.hostname === "checkout.stripe.com" && !url.port && !url.username && !url.password;
      const mockWelcome = settings.mock && url.origin === location.origin && url.pathname === `${settings.basePath}welcome/`;
      if (!stripe && !mockWelcome) throw new Error("Untrusted checkout URL.");
      location.assign(url.href);
    } catch (error) {
      console.error("Jin Phone checkout could not be opened.", error);
      paymentStatus.dataset.state = "error";
      paymentStatus.textContent = text.checkoutError;
      paymentStatus.focus();
      paymentStatus.scrollIntoView({ block: "center" });
    } finally {
      paying = false;
      pay.disabled = false;
    }
  });
})();
