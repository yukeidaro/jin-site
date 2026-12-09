window.JIN_PHONE_CONFIG = {
  apiBase: "https://vkfqeyjtrrliutruhdnh.supabase.co/functions/v1",
  pricingConfirmed: false,
  // 表示する名前はここで追加・削除できます。提供開始時の対応を示す一覧ではありません。
  heroAiNames: ["AI", "Muse", "Grok Bot", "OpenClaw", "Claude", "ChatGPT", "Gemini"],
  // 実機の録画を入れるときは caption を省く（「実際の画面の録画です。」と表示される）。
  // notes: false の項目は、実機の録画ではない画面イメージ。動画だけを見せ、下にラベルも注釈も出さない（label は読み上げ用の名前にだけ使う）。
  // caption を書いた項目は、その文言を注釈として表示する。
  // 例: { name: "Grok Bot", src: "/ja/phone/img/rec-grok-bot.mp4", poster: "/ja/phone/img/rec-grok-bot.webp", width: 720, height: 1296, label: "Grok Bot の実際の画面" }
  // 動画の中の名前はどれも「Assistant」。実在の製品名は、対応を確認できるまで動画に出さない。
  heroRecordings: [
    { name: "Assistant 1", src: "/ja/phone/img/rec-muse-mock.mp4", poster: "/ja/phone/img/rec-muse-mock.webp", width: 720, height: 1296, label: "AI アシスタントの画面イメージ 1", notes: false },
    { name: "Assistant 2", src: "/ja/phone/img/rec-grok-bot-mock.mp4", poster: "/ja/phone/img/rec-grok-bot-mock.webp", width: 720, height: 1296, label: "AI アシスタントの画面イメージ 2", notes: false },
    { name: "Assistant 3", src: "/ja/phone/img/rec-dots-mock.mp4", poster: "/ja/phone/img/rec-dots-mock.webp", width: 720, height: 1296, label: "AI アシスタントの画面イメージ 3", notes: false }
  ],
  // 「1本の電話が終わるまで」に入れる通話の録音。null のあいだは、ページに書いてある例文をそのまま出す。
  // 録音を入れると、例文は録音の文字起こし（lines）に置き換わり、再生ボタンが出る。at は発言が始まる秒。
  // 例: { src: "/ja/phone/img/call-example.m4a", duration: 48, heading: "実際の通話の録音と文字起こし", play: "音声を聞く", pause: "止める",
  //       aiLabel: "AI", otherLabel: "お店", request: "「…」", confirm: "相手：… / 用件：…", result: "…", note: "※ …",
  //       lines: [{ who: "ai", text: "…", at: 0 }, { who: "other", text: "…", at: 6.2 }] }
  callAudio: null,
  plans: [
    { id: "standard", name: "スタンダード", monthlyYenTaxIncluded: 0, includes: ["050 番号ひとつ", "AI アシスタントによる発信と着信", "通話履歴と文字起こし"], notes: [] }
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
  consentVersion: "phone-preorder-v1",
  locale: "ja-JP",
  basePath: "/ja/phone/",
  useCases: {"reserve":"予約・変更・キャンセル","callback":"折り返しの電話","inquiry":"問い合わせ","undecided":"まだ決めていない"},
  aiTools: {"claude":"Claude","chatgpt":"ChatGPT","gemini":"Gemini","other":"その他","none":"まだ使っていない"},
  ui: {
    "welcomeCanceledHeading": "お支払いは完了していません",
    "welcomeCanceledMessage": "先行申込は受け付けました。\nお支払いの方法は、メールであらためてご案内します。",
    "welcomeCanceledTitle": "お支払いは完了していません | Jin Phone",
    "welcomePendingHeading": "お支払いを確認しています",
    "welcomePendingMessage": "確認が取れしだい、メールでご案内します。",
    "welcomeUnavailableHeading": "お手続き後のご案内",
    "welcomeUnavailableMessage": "お支払いの手続きをした方へのご案内です。",
    "welcomePaidHeading": "お支払いを確認しました",
    "welcomePaidMessage": "お手続きありがとうございます。提供開始については、メールでご案内します。",
    "welcomeErrorHeading": "お支払いを確認できませんでした",
    "welcomeErrorMessage": "お支払いが完了している場合は、メールであらためてご案内します。",
    "useRequired": "任せたい電話を選んでください。",
    "aiRequired": "使っている AI を選んでください。",
    "suggestReserve": "予約・変更・キャンセルの電話を、AI アシスタントに任せる使い方が合いそうです。",
    "suggestCallback": "折り返しの電話を AI アシスタントが受けて、用件を文字起こしで残す使い方が合いそうです。",
    "suggestInquiry": "窓口への問い合わせを、AI アシスタントに任せる使い方が合いそうです。",
    "suggestUndecided": "まずは、電話でしかできない予約や、折り返しの電話を受ける場面から考えてみませんか。",
    "suggestClaude": "Claude とつなぐ手順は、提供開始前にご案内します。",
    "suggestKnownAi": "お使いの AI で使えるかどうかは、提供開始前にご案内します。",
    "suggestOtherAi": "対応する AI アシスタントと設定の詳細は、提供開始前にご案内します。",
    "quizResult": "結果",
    "recordingCaption": "実際の画面の録画です。",
    "nameRequired": "お名前を100字以内で入力してください。",
    "emailRequired": "メールアドレスを正しく入力してください。",
    "planRequired": "プランを選んでください。",
    "noteTooLong": "ひとことは500字以内で入力してください。",
    "consentRequired": "個人情報の取り扱いと案内メールの受信に同意してください。",
    "nameInvalid": "お名前を入力し直してください。",
    "useInvalid": "任せたい電話を選び直してください。",
    "aiInvalid": "使っている AI を選び直してください。",
    "consentInvalid": "同意内容を確認し、チェックを入れてください。",
    "submitBusy": "送信しています…",
    "submit": "先行申込を送信する",
    "honeypotError": "送信できませんでした。お手数ですが、ページを再読み込みして、もう一度お試しください。",
    "sending": "先行申込を送信しています。",
    "fieldErrors": "入力内容を確認してください。修正のうえ、もう一度送信してください。",
    "rateLimited": "ただいま混み合っています。少し時間をおいて、もう一度「先行申込を送信する」を押してください。",
    "invalidPayload": "送信内容に不備がありました。入力を確認して、もう一度送信してください。",
    "submitError": "先行申込を送信できませんでした。入力内容は残っています。もう一度「先行申込を送信する」を押してください。",
    "paymentLater": "お支払いの受付については、メールでご案内します。いま、お支払いは必要ありません。",
    "previewPaymentSource": "※ 仮料金はローカル検証専用です（実際の料金ではありません）。",
    "confirmedPriceSource": "※ 料金は確定した金額です。",
    "completeHeading": "先行申込を受け付けました",
    "completeTitle": "先行申込を受け付けました | Jin Phone",
    "timeoutError": "通信に時間がかかりすぎました。入力内容は残っています。もう一度「先行申込を送信する」を押してください。",
    "networkError": "通信できませんでした。入力内容は残っています。接続を確認して、もう一度「先行申込を送信する」を押してください。",
    "checkoutBusy": "お支払いページを準備しています。",
    "checkoutError": "先行申込は受け付けました。お支払いの受付は準備中です。メールでご案内します。",
    "previewCaption": "料金プレビュー（ローカル検証専用）",
    "planCaption": "Jin Phone のプラン",
    "monthly": "月額",
    "currencyUnit": "円（税込）",
    "priceMarker": "※",
    "previewPriceSource": "※ 仮料金はローカル検証専用です。",
    "aiName": "AI",
    "planLabel": "{name} 月額{amount}円（税込）",
    "titleReserve": [
      "予約の電話を",
      "任せる"
    ],
    "titleCallback": [
      "折り返しを",
      "AI が受ける"
    ],
    "titleInquiry": [
      "問い合わせを",
      "任せる"
    ],
    "titleUndecided": [
      "電話を任せる",
      "場面を探す"
    ]
  },
  ...window.JIN_PHONE_CONFIG
};

(() => {
  const params = new URLSearchParams(location.search);
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const preview = local && params.get("pricing") === "preview";
  const mock = local && params.get("api") === "mock";
  const config = window.JIN_PHONE_CONFIG;
  const plans = preview ? config.plans.map(plan => ({ ...plan, monthlyYenTaxIncluded: 980 })) : config.plans;
  const pricingConfirmed = preview || config.pricingConfirmed;
  const { useCases, aiTools, ui: text } = config;
  const sources = ["header", "hero", "sticky", "float", "quiz", "exit", "pricing", "final", "campaign",
    "scenes", "how", "features", "safety", "flow", "faq"];

  function applyUrl(from, selections = {}) {
    const url = new URL(`${config.basePath}apply/`, location.origin);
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

  function renderPricing(container) {
    if (!container || !pricingConfirmed) return;
    container.replaceChildren();
    const table = document.createElement("table");
    table.className = "phone-plan-table";
    const caption = document.createElement("caption");
    caption.textContent = preview ? text.previewCaption : text.planCaption;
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
      monthly.textContent = text.monthly;
      const number = document.createElement("strong");
      number.textContent = plan.monthlyYenTaxIncluded.toLocaleString(config.locale);
      const unit = document.createElement("span");
      unit.textContent = text.currencyUnit;
      const marker = document.createElement("sup");
      marker.textContent = text.priceMarker;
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
    const source = document.createElement("p");
    source.className = "phone-source";
    source.textContent = preview ?
      text.previewPriceSource :
      text.confirmedPriceSource;
    container.append(source);
  }

  function renderCampaign(container) {
    container.hidden = !config.campaign.enabled;
    if (container.hidden) return;
    for (const key of ["label", "title", "extraBenefit", "period"]) {
      const slot = container.querySelector(`[data-campaign-${key}]`);
      if (!slot) continue;
      const text = config.campaign[key] || "";
      if (key === "title" && config.locale === "ja-JP") {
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
    useCases, aiTools, sources, applyUrl, renderPricing, renderCampaign,
    format: (key, values) => text[key].replace(/\{(\w+)\}/g, (_, name) => values[name])
  };
})();
