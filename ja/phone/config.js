window.JIN_PHONE_CONFIG = {
  apiBase: "https://vkfqeyjtrrliutruhdnh.supabase.co/functions/v1",
  pricingConfirmed: false,
  // 表示する名前はここで追加・削除できます。提供開始時の対応を示す一覧ではありません。
  heroAiNames: ["AI", "Muse", "Grok Bot", "OpenClaw", "Claude", "ChatGPT", "Gemini"],
  // { name: "Grok Bot", src: "/ja/phone/img/rec-grok-bot.mp4", poster: "/ja/phone/img/rec-grok-bot.webp", width: 720, height: 1296, label: "Grok Bot の実際の画面" }
  heroRecordings: [],
  plans: [
    { id: "standard", name: "スタンダード", monthlyYenTaxIncluded: 0, includes: ["050 番号ひとつ", "AI による発信と着信", "通話履歴と文字起こし"], notes: [] }
  ],
  campaign: {
    enabled: false,
    label: "先行申込 受付中",
    title: "先行申込の順に、メールでご案内します",
    benefits: ["提供開始のお知らせをメールでお届け", "提供開始後、本人確認と番号の発行を順番にご案内"],
    extraBenefit: null,
    period: null,
    conditions: ["先行申込に料金はかかりません。", "提供開始の時期は、決まりしだいメールでお知らせします。"]
  },
  consentVersion: "phone-preorder-v1"
};

(() => {
  const params = new URLSearchParams(location.search);
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const preview = local && params.get("pricing") === "preview";
  const mock = local && params.get("api") === "mock";
  const config = window.JIN_PHONE_CONFIG;
  const plans = preview ? config.plans.map(plan => ({ ...plan, monthlyYenTaxIncluded: 980 })) : config.plans;
  const pricingConfirmed = preview || config.pricingConfirmed;
  const useCases = { reserve: "予約・変更・キャンセル", callback: "折り返しの電話", inquiry: "問い合わせ", undecided: "まだ決めていない" };
  const aiTools = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini", other: "その他", none: "まだ使っていない" };
  const sources = ["header", "hero", "sticky", "float", "quiz", "exit", "pricing", "final", "campaign",
    "scenes", "how", "features", "safety", "flow", "faq"];

  function applyUrl(from, selections = {}) {
    const url = new URL("/ja/phone/apply/", location.origin);
    url.searchParams.set("from", sources.includes(from) ? from : "hero");
    for (const [key, choices] of [["use", useCases], ["ai", aiTools]]) {
      if (Object.hasOwn(choices, selections[key])) url.searchParams.set(key, selections[key]);
    }
    if (preview) url.searchParams.set("pricing", "preview");
    if (mock) {
      url.searchParams.set("api", "mock");
      url.searchParams.set("mock", ["ok", "nopay", "error"].includes(params.get("mock")) ? params.get("mock") : "ok");
    }
    return url.pathname + url.search;
  }

  function renderPricing(container, sectionSource = null) {
    if (!container || !pricingConfirmed) return;
    container.replaceChildren();
    const table = document.createElement("table");
    table.className = "phone-plan-table";
    const caption = document.createElement("caption");
    caption.textContent = preview ? "料金プレビュー（ローカル検証専用）" : "Jin Phone のプラン";
    table.append(caption);
    for (const plan of plans) {
      const body = document.createElement("tbody");
      const row = document.createElement("tr");
      const heading = document.createElement("th");
      heading.scope = "row";
      heading.textContent = plan.name;
      const details = document.createElement("td");
      const amount = document.createElement("p");
      amount.className = "phone-price";
      const monthly = document.createElement("span");
      monthly.textContent = "月額";
      const number = document.createElement("strong");
      number.textContent = plan.monthlyYenTaxIncluded.toLocaleString("ja-JP");
      const unit = document.createElement("span");
      unit.textContent = "円（税込）";
      const marker = document.createElement("sup");
      marker.textContent = "※";
      amount.append(monthly, number, unit, marker);
      const list = document.createElement("ul");
      plan.includes.forEach(item => {
        const li = document.createElement("li");
        li.textContent = item;
        list.append(li);
      });
      details.append(amount, list);
      plan.notes.forEach(note => {
        const p = document.createElement("p");
        p.textContent = note;
        details.append(p);
      });
      row.append(heading, details);
      body.append(row);
      table.append(body);
    }
    container.append(table);
    const source = sectionSource || document.createElement("p");
    source.className = "phone-source";
    source.textContent = preview ?
      "※ 仮料金はローカル検証専用です。番号・保存期間は、Jin Phone の仕様によるものです。" :
      "※ 料金は Jin Phone の確定料金設定、番号・保存期間は製品仕様に基づきます。";
    if (sectionSource) source.textContent += " 番号は 050 のみ、おひとりにひとつ。文字起こしは30日保存します。";
    if (!sectionSource) container.append(source);
  }

  function renderCampaign(container) {
    container.hidden = !config.campaign.enabled;
    if (container.hidden) return;
    for (const key of ["label", "title", "extraBenefit", "period"]) {
      const slot = container.querySelector(`[data-campaign-${key}]`);
      if (!slot) continue;
      const text = config.campaign[key] || "";
      if (key === "title") {
        slot.replaceChildren(...text.split(/(?<=、)/u).filter(Boolean).map(text => {
          const phrase = document.createElement("span");
          phrase.className = "ja-phrase";
          phrase.textContent = text;
          return phrase;
        }));
      } else slot.textContent = text;
      slot.hidden = !config.campaign[key];
    }
    for (const key of ["benefits", "conditions"]) {
      const list = container.querySelector(`[data-campaign-${key}]`);
      if (!list) continue;
      list.replaceChildren();
      config.campaign[key].forEach(text => {
        const item = document.createElement("li");
        item.textContent = text;
        list.append(item);
      });
    }
  }

  window.JIN_PHONE = {
    ...config, plans, pricingConfirmed, preview, mock,
    mockState: ["ok", "nopay", "error"].includes(params.get("mock")) ? params.get("mock") : "ok",
    useCases, aiTools, sources, applyUrl, renderPricing, renderCampaign
  };
})();
