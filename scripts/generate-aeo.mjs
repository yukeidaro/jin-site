import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { CONSENT_VERSION, WAITLIST_CONSENT_VERSION, WAITLIST_FIELDS, isAppsScriptEndpoint } from "../waitlist.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");
const dataPath = path.join(root, "agent", "content.json");
const data = JSON.parse(await readFile(dataPath, "utf8"));

const allowedStatuses = new Set(["live", "building", "next"]);
const statusLabels = {
  live: "Live",
  building: "Building",
  next: "Next"
};
const statusGuidance = "Live means available now. Building means active development. Next means intended next work. Never present Building or Next as shipped.";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function validate(source) {
  assert(source.product?.name === "Jin AI", "Product name must be Jin AI.");
  assert(source.canonical_url === "https://jinai.md/", "Canonical URL must be the root URL.");
  assert(/^\d{4}-\d{2}-\d{2}$/.test(source.last_updated), "last_updated must use YYYY-MM-DD.");
  assert(allowedStatuses.has(source.product.status), "Product status is invalid.");
  assert(allowedStatuses.has(source.solution?.status), "Solution status is invalid.");
  assert(Array.isArray(source.direct_answers) && source.direct_answers.length >= 5,
    "At least five direct answers are required.");
  assert(source.identity?.legal_name === "Jin AI, Inc.", "Identity legal name must be Jin AI, Inc.");
  assert(/^\d{13}$/.test(source.identity.corporate_number), "Identity needs its 13-digit corporate number.");
  assert(["street", "locality", "region", "postal_code", "country"].every(key => source.identity.address?.[key]?.trim()),
    "Identity needs its registered address.");
  assert(source.phone?.name === "Jin Phone" && allowedStatuses.has(source.phone.status) &&
    source.phone.url === "https://jinai.md/phone/" && source.phone.category?.trim() && source.phone.description?.trim(),
  "Jin Phone needs its name, status, URL, category and description.");
  assert(Array.isArray(source.identity.same_as) && source.identity.same_as.length >= 1, "Identity must declare a sameAs list for entity disambiguation.");
  assert(typeof source.product.harness_definition === "string" && source.product.harness_definition.trim(),
    "The product needs an AI harness definition.");
  assert(typeof source.problem?.headline === "string" && source.problem.headline.trim(),
    "The problem needs a headline.");
  for (const [name, items] of [["Home steps", source.how_it_works?.steps],
    ["How it works features", source.how_it_works?.features]]) {
    assert(Array.isArray(items) && items.length > 0, `${name} must not be empty.`);
    for (const item of items) {
      assert(typeof item.name === "string" && item.name.trim() &&
        typeof item.description === "string" && item.description.trim(),
      `${name} need names and descriptions.`);
    }
  }
  assert(typeof source.data_principles?.headline === "string" && source.data_principles.headline.trim(),
    "Data principles need a headline.");
  assert(source.product.headline === "AI GTM Agent for Earning Trust",
    "The product headline must match the approved English H1.");
  assert(source.problem.headline === "AI can send more emails. It can't earn trust." &&
    source.solution.headline === "Every business earns trust in its own way." &&
    source.solution.description === "Agents tailored to your company support your lead generation. They work out who to contact, when and what to say, and draft outreach with sources. Your team meets potential customers and builds the relationship." &&
    source.how_it_works.headline === "From the right person to a real conversation." &&
    source.how_it_works.steps.length === 4 && source.how_it_works.introduction?.trim(),
  "Problem, Solution and How it works need their approved copy.");
  assert(source.data_principles.headline === "Nothing goes out until you approve it." &&
    source.data_principles.introduction === "Jin uses only the sources and tools your company connects. Every email is approved by a person before it is sent, with a daily sending limit and an opt-out line in every message." &&
    source.data_principles.model_training === "It is never used to train AI models.",
    "Data principles need the approved control and model-training copy.");
  assert(Object.keys(source.problem).join() === "headline" &&
    Object.keys(source.solution).join() === "status,headline,description" &&
    Object.keys(source.data_principles).join() === "headline,introduction,model_training",
    "Home facts must not restore retired Problem paragraphs, comparison steps or trust promises.");

  const access = source.early_access;
  assert(access?.label && access?.note && access?.hero_label && access?.hero_note,
    "Early access needs form and hero labels and notes.");
  assert(access.form?.provider === "apps_script", "The demo form must use Apps Script directly.");
  assert(isAppsScriptEndpoint(access.form.endpoint) ||
    (access.form.endpoint === null && access.status === "setup_pending"),
  "The demo form needs a deployed Apps Script /exec endpoint, or an explicit setup_pending state.");
  assert(access.form.consent_version === CONSENT_VERSION, "The demo consent version has drifted.");
  assert(access.label === "Join the waitlist" && access.hero_label === access.label &&
    access.form.demo_label === "Request a demo", "The waitlist and demo labels have drifted.");
  assert(access.form.waitlist?.consent_version === WAITLIST_CONSENT_VERSION &&
    JSON.stringify(access.form.waitlist.fields) === JSON.stringify(WAITLIST_FIELDS),
  "The waitlist needs its existing consent and five required fields.");
  assert(Object.keys(access.form.waitlist.budget || {}).join() === "price,question,yes,no" &&
    Object.values(access.form.waitlist.budget).every(value => typeof value === "string" && value.trim()),
  "The waitlist needs its price, budget question and two answers.");
  assert(access.form.demo_note?.trim() && access.form.demo_booking?.note?.trim() &&
    access.form.demo_booking.label?.trim() &&
    /^https:\/\/cal\.com\/[a-z0-9-]+\/[a-z0-9-]+$/.test(access.form.demo_booking.url),
  "Demo booking needs its note, label and a Cal.com event URL without query parameters.");
  assert(access.contact_email === "hello@jinai.md", "Demo confirmations must send from hello@jinai.md.");
  assert(access.form.privacy_url === "privacy/" && access.form.privacy_note?.trim(),
    "The demo form must explain its purpose and link to the Privacy Policy.");
  assert(!access.survey, "Demo requests must not include a survey.");
  const fields = access.form.fields;
  assert(Array.isArray(fields) && fields.map((field) => field.name).join() ===
    "email,firstName,lastName,jobTitle,phone,company,industry,companySize,country",
  "The demo form fields must follow the approved order.");
  for (const field of fields) {
    assert(typeof field.label === "string" && field.label.trim(), "Each form field needs a label.");
    assert(field.required === true, "Every demo field must be required.");
    if (field.type === "select") {
      assert(field.placeholder?.trim() && Array.isArray(field.options) && field.options.length > 0 &&
        field.options.every((option) => typeof option === "string" && option.trim()) &&
        new Set(field.options).size === field.options.length,
      `The ${field.name} select needs a placeholder and unique choices.`);
    } else {
      assert(["text", "email", "tel"].includes(field.type) && field.autocomplete?.trim() &&
        Number.isInteger(field.max_length) && field.max_length > 0,
      `The ${field.name} input needs its type, autocomplete and length limit.`);
    }
  }
  const countries = fields.find((field) => field.name === "country").options;
  assert(countries[0] === "United States" && countries[1] === "Japan" &&
    countries.length === 249 && countries.every((country) => country.length <= 80) &&
    JSON.stringify(countries.slice(2)) === JSON.stringify([...countries.slice(2)].sort()),
  "Country choices must cover ISO countries and territories, with United States and Japan first, then alphabetical English names.");
  assert(access.community?.name === "Discord" && access.community.label === "Discord" &&
    access.community.url === "https://discord.gg/C5m4jGgKXD", "Community must use the approved Discord invite.");

  const ids = new Set();
  for (const answer of source.direct_answers) {
    assert(answer.id && answer.question && answer.answer, "Each direct answer needs an id, question and answer.");
    assert(!ids.has(answer.id), `Duplicate direct-answer id: ${answer.id}`);
    ids.add(answer.id);
  }

  assert(Array.isArray(source.capabilities) && source.capabilities.length > 0, "Capabilities must not be empty.");
  const capabilityIds = new Set();
  for (const capability of source.capabilities) {
    assert(capability.id && capability.name, "Each capability needs an id and name.");
    assert(!capabilityIds.has(capability.id), `Duplicate capability id: ${capability.id}`);
    capabilityIds.add(capability.id);
    assert(allowedStatuses.has(capability.status), `Invalid capability status: ${capability.id}`);
    assert(capability.status === "live" ||
      (typeof capability.description === "string" && capability.description.trim()),
    `A capability in development needs a description: ${capability.id}`);
  }

  // Yu's 2026-10-27 home sentences retain their approved final periods.
  for (const heading of [...source.how_it_works.steps.map(item => item.name),
    ...source.how_it_works.features.map(item => item.name),
    ...source.capabilities.map(item => item.name)]) {
    assert(typeof heading === "string" && !heading.trim().endsWith("."),
      `English fact headings must not end with a period: ${heading}`);
  }

  const serialized = JSON.stringify(source);
  assert(!serialized.includes("JinAI"), "Customer-facing data must spell the product name Jin AI.");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function decodeHtmlReferences(value) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  return value.replace(/&([a-z][a-z0-9]*|#(?:[xX][0-9a-fA-F]+|[0-9]+));/g, (reference, entity) => {
    if (!entity.startsWith("#")) {
      assert(Object.hasOwn(named, entity), `Unsupported HTML character reference: ${reference}`);
      return named[entity];
    }
    const codePoint = /^[xX]/.test(entity[1]) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    assert(codePoint > 0 && codePoint <= 0x10ffff && !(codePoint >= 0xd800 && codePoint <= 0xdfff),
      `Invalid HTML character reference: ${reference}`);
    return String.fromCodePoint(codePoint);
  });
}

function renderEmail(address, japanese) {
  return `<span class="email-contact"><span class="email-address">${escapeHtml(address)}</span> <button type="button" class="copy-email" data-copy="${escapeHtml(address)}">${japanese ? "コピー" : "Copy"}</button></span>`;
}

function replaceBlock(document, blockName, generated, script = false) {
  const start = script ? `// GENERATED:${blockName}:START` : `<!-- GENERATED:${blockName}:START -->`;
  const end = script ? `// GENERATED:${blockName}:END` : `<!-- GENERATED:${blockName}:END -->`;
  const startIndex = document.indexOf(start);
  const endIndex = document.indexOf(end);
  assert(startIndex >= 0 && endIndex > startIndex, `Missing generated block: ${blockName}`);
  return `${document.slice(0, startIndex)}${start}\n${generated.trim()}\n${end}${document.slice(endIndex + end.length)}`;
}

const japaneseForm = {
  label: "ウェイトリストに登録",
  demoLabel: "デモを申し込む",
  note: "ご案内の準備ができしだい、メールでお知らせします。登録後、デモもお申し込みいただけます。",
  demoNote: "次に、デモの日時をお選びいただけます。",
  bookingNote: "ご都合のよい時間を20分でお選びください。時間はお使いの地域の時刻で表示されます。",
  bookingLabel: "日時を選ぶ",
  budget: {
    price: "無料トライアルのあとは、月額 2,000 ドル以上かかります。",
    question: "ご予算に合いますか？",
    yes: "はい、トライアルで成果が出れば",
    no: "いいえ、いまは予算に合いません"
  },
  labels: {
    email: "会社のメールアドレス", lastName: "姓", firstName: "名", jobTitle: "役職",
    phone: "電話番号", company: "会社名", industry: "業種", companySize: "従業員数", country: "国"
  },
  placeholders: { industry: "業種を選んでください", companySize: "範囲を選んでください", country: "国を選んでください" },
  industries: ["テクノロジー", "金融", "専門サービス", "教育", "エネルギー", "官公庁", "医療", "製造", "メディア", "非営利", "不動産", "小売", "通信", "運輸", "その他"],
  companySizes: ["1〜49 人", "50〜199 人", "200〜999 人", "1,000 人以上"]
};

function japaneseCountries(countries) {
  const english = new Intl.DisplayNames(["en"], { type: "region" });
  const japanese = new Intl.DisplayNames(["ja"], { type: "region" });
  const normalize = (name) => name.normalize("NFD").replace(/\p{M}/gu, "")
    .replaceAll("&", "and").replaceAll("\u2019", "'");
  const codes = new Map();
  for (let first = 65; first <= 90; first++) {
    for (let second = 65; second <= 90; second++) {
      const code = String.fromCharCode(first, second);
      const name = english.of(code);
      if (name !== code) codes.set(normalize(name), code);
    }
  }
  const aliases = {
    "Bonaire, Sint Eustatius and Saba": "BQ", "Cabo Verde": "CV", "Congo": "CG",
    "Democratic Republic of the Congo": "CD", "Heard Island and McDonald Islands": "HM",
    "Hong Kong": "HK", "Macao": "MO", "Myanmar": "MM", "Palestine": "PS",
    "Saint Barthelemy": "BL", "Saint Helena, Ascension and Tristan da Cunha": "SH",
    "Saint Kitts and Nevis": "KN", "Saint Lucia": "LC", "Saint Martin": "MF",
    "Saint Pierre and Miquelon": "PM", "Saint Vincent and the Grenadines": "VC",
    "South Georgia and the South Sandwich Islands": "GS", "Turkey": "TR",
    "United States Minor Outlying Islands": "UM", "United States Virgin Islands": "VI"
  };
  return new Map(countries.map((country) => {
    const code = aliases[country] || codes.get(normalize(country));
    assert(code, `Missing ISO region code for ${country}.`);
    return [country, japanese.of(code)];
  }));
}

function renderCta(source, { centred, language = "en" }) {
  const access = source.early_access;
  const ja = language === "ja";
  const label = ja ? japaneseForm.label : access.label;

  if (!centred) {
    return `<div class="wait">
      <a class="btn btn-p" href="#demo">${escapeHtml(ja ? label : access.hero_label)}</a>
    </div>`;
  }

  const endpoint = access.form.endpoint || "";
  const action = endpoint ? ` action="${escapeHtml(endpoint)}"` : "";
  const sharedNames = [...access.form.waitlist.fields];
  if (ja) [sharedNames[0], sharedNames[1]] = [sharedNames[1], sharedNames[0]];
  const specifications = [...sharedNames.map(name => access.form.fields.find(field => field.name === name)),
    ...access.form.fields.filter(field => !sharedNames.includes(field.name))];
  const countries = ja ? japaneseCountries(specifications.find((field) => field.name === "country").options) : null;
  const fields = specifications.map((field) => {
    const id = `demo-${field.name}`;
    const attributes = `id="${id}" name="${field.name}"` +
      (field.autocomplete ? ` autocomplete="${escapeHtml(field.autocomplete)}"` : "") +
      ` aria-describedby="${id}-error"` + (field.required ? ' required aria-required="true"' : "");
    const options = field.type === "select" ? [...field.options] : [];
    if (ja && field.name === "country") [options[0], options[1]] = [options[1], options[0]];
    const optionLabel = (option) => {
      if (!ja) return option;
      if (field.name === "country") return countries.get(option);
      return (field.name === "industry" ? japaneseForm.industries : japaneseForm.companySizes)[field.options.indexOf(option)];
    };
    const control = field.type === "select" ?
      `<select ${attributes}>
            <option value="">${escapeHtml(ja ? japaneseForm.placeholders[field.name] : field.placeholder)}</option>
${options.map((option) => `            <option value="${escapeHtml(option)}">${escapeHtml(optionLabel(option))}</option>`).join("\n")}
          </select>` :
      `<input ${attributes} type="${field.type}" maxlength="${field.max_length}">`;
    return `        <div class="signup-field">
          <label for="${id}">${escapeHtml(ja ? japaneseForm.labels[field.name] : field.label)}</label>
          ${control}
          <p class="signup-error" id="${id}-error" hidden></p>
        </div>`;
  });
  const budget = ja ? japaneseForm.budget : access.form.waitlist.budget;
  const rows = (groups) => groups.map(row =>
    `      <div class="signup-row">\n${row.join("\n")}\n      </div>`).join("\n");
  return `<form class="signup" id="waitlistForm"${action} data-endpoint="${escapeHtml(endpoint)}" data-flow="waitlist" method="post" novalidate>
${rows([fields.slice(0, 2), fields.slice(2, 3), fields.slice(3, 5)])}
      <fieldset class="signup-budget" id="budgetFields">
        <legend><span class="budget-price">${escapeHtml(budget.price)}</span> <span>${escapeHtml(budget.question)}</span></legend>
${["yes", "no"].map(answer => `        <label class="budget-choice"><input id="demo-budgetFit-${answer}" name="budgetFit" type="radio" value="${answer}" aria-describedby="demo-budgetFit-error" required> <span>${escapeHtml(budget[answer])}</span></label>`).join("\n")}
        <p class="signup-error" id="demo-budgetFit-error" hidden></p>
      </fieldset>
      <fieldset class="signup-extra" id="demoFields" disabled hidden>
        <legend>${escapeHtml(ja ? japaneseForm.demoLabel : access.form.demo_label)}</legend>
${rows([fields.slice(5, 7), fields.slice(7, 9)])}
      </fieldset>
      <div class="signup-trap" aria-hidden="true">
        <label for="wl-website">${ja ? "この欄は空のままにしてください" : "Leave this field empty"}</label>
        <input id="wl-website" name="website" type="text" tabindex="-1" autocomplete="off">
      </div>
      <button class="btn btn-p" type="submit" disabled>${escapeHtml(label)}</button>
      <p class="waitnote" id="waitlistNote">${escapeHtml(ja ? japaneseForm.note : access.note)}</p>
      <p class="waitnote" id="demoNote" hidden>${escapeHtml(ja ? japaneseForm.demoNote : access.form.demo_note)}</p>
      <p class="signup-privacy">${ja ?
    `いただいた情報は、ウェイトリストのご案内と、ご希望の場合はデモの日程調整に使います。詳しくは<a href="${escapeHtml(access.form.privacy_url)}">プライバシーポリシー</a>をご覧ください。` :
    `${escapeHtml(access.form.privacy_note)} See our <a href="${escapeHtml(access.form.privacy_url)}">Privacy Policy</a>.`}</p>
    </form>
    <noscript><p class="waitalt">${ja ? "ウェイトリストの登録には JavaScript を有効にしてください。メールでも受け付けています: " : "Please enable JavaScript to join the waitlist here. You can also email "}${renderEmail(access.contact_email, ja)}${ja ? "。" : "."}</p></noscript>
    <p class="signup-status" id="waitlistStatus" role="status" aria-live="polite" aria-atomic="true" hidden></p>
    <div class="signup-done" id="waitlistDone" role="status" aria-live="polite" aria-atomic="true" tabindex="-1" hidden>
      <h3 id="waitlistHeading"></h3>
      <dl class="signup-results">
        <div><dt>${ja ? "お申し込み" : "Request"}</dt><dd id="waitlistRegistration"></dd></div>
        <div><dt>${ja ? "確認メール" : "Confirmation email"}</dt><dd id="waitlistEmail"></dd></div>
      </dl>
      <p id="waitlistDetail"></p>
      <div id="demoBooking" hidden>
        <p>${escapeHtml(ja ? japaneseForm.bookingNote : access.form.demo_booking.note)}</p>
        <a class="btn btn-p" id="demoBookingLink" href="${escapeHtml(access.form.demo_booking.url)}" target="_blank" rel="noopener">${escapeHtml(ja ? japaneseForm.bookingLabel : access.form.demo_booking.label)}</a>
      </div>
    </div>
    <div class="signup-offer" id="demoOffer" hidden>
      <h3 id="demoQuestion">${ja ? "デモも申し込みますか？" : "Want a demo too?"}</h3>
      <button class="btn btn-p" id="openDemo" type="button" aria-controls="waitlistForm" aria-expanded="false">${escapeHtml(ja ? japaneseForm.demoLabel : access.form.demo_label)}</button>
    </div>
    <p class="waitalt">${ja ? "ご質問・ご意見: " : "Questions or feedback? "}${renderEmail(access.contact_email, ja)}</p>`;
}

// Registered Japanese names (National Tax Agency corporate number site, 2026-12-22). English pages must not contain Japanese.
const japaneseIdentity = {
  legalName: "株式会社Jin AI",
  reading: "ジンエーアイ",
  founder: "浅野 悠",
  address: { street: "恵比寿西2丁目8-4 EX恵比寿西ビル5F", locality: "渋谷区", region: "東京都" },
  phoneCategory: "AI アシスタント向けの電話サービス"
};

function organizationNode(source, language) {
  const ja = language === "ja";
  const { legal_name: legalName, corporate_number: corporateNumber, address, same_as: sameAs } = source.identity;
  const place = ja ? japaneseIdentity.address : address;
  return {
    "@type": "Organization",
    "@id": `${source.canonical_url}#organization`,
    name: source.product.name,
    legalName: ja ? japaneseIdentity.legalName : legalName,
    alternateName: ja ? [japaneseIdentity.legalName, japaneseIdentity.reading, legalName] : [legalName, "jinai.md"],
    url: source.canonical_url,
    logo: "https://jinai.md/brand/jin-mark.svg",
    email: source.early_access.contact_email,
    identifier: { "@type": "PropertyValue", propertyID: ja ? "法人番号" : "Japan Corporate Number", value: corporateNumber },
    address: {
      "@type": "PostalAddress",
      streetAddress: place.street,
      addressLocality: place.locality,
      addressRegion: place.region,
      postalCode: address.postal_code,
      addressCountry: address.country
    },
    sameAs
  };
}

// One entity for both Phone pages. No offers or prices: the service is before launch.
function phoneNode(source, { language, description, provider }) {
  const ja = language === "ja";
  return {
    "@type": "Service",
    "@id": "https://jinai.md/ja/phone/#service",
    name: source.phone.name,
    serviceType: ja ? japaneseIdentity.phoneCategory : source.phone.category,
    url: ja ? "https://jinai.md/ja/phone/" : source.phone.url,
    description,
    areaServed: { "@type": "Country", name: ja ? "日本" : "Japan" },
    provider
  };
}

function renderJsonLd(source) {
  const citations = source.evidence.filter((item) => item.source_url).map((item) => item.source_url);
  const graph = [
    {
      ...organizationNode(source, "en"),
      description: source.product.description,
      founder: source.founders.map((founder) => ({ "@id": `${source.canonical_url}#${founder.name === "Yu Asano" ? "yu-asano" : "tomoya-kato"}` }))
    },
    ...source.founders.map((founder) => ({
      "@type": "Person",
      "@id": `${source.canonical_url}#${founder.name === "Yu Asano" ? "yu-asano" : "tomoya-kato"}`,
      name: founder.name,
      jobTitle: founder.role,
      description: founder.bio,
      url: founder.profile_url,
      sameAs: [founder.profile_url],
      worksFor: { "@id": `${source.canonical_url}#organization` }
    })),
    {
      "@type": "WebSite",
      "@id": `${source.canonical_url}#website`,
      url: source.canonical_url,
      name: source.product.name,
      description: source.product.description,
      inLanguage: ["en", "ja"],
      publisher: { "@id": `${source.canonical_url}#organization` }
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${source.canonical_url}#software`,
      name: source.product.name,
      url: source.canonical_url,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: source.product.category,
      description: source.product.description,
      audience: {
        "@type": "Audience",
        audienceType: source.audience.primary
      },
      creator: { "@id": `${source.canonical_url}#organization` }
    },
    phoneNode(source, {
      language: "en",
      description: source.phone.description,
      provider: { "@id": `${source.canonical_url}#organization` }
    }),
    {
      "@type": "WebPage",
      "@id": `${source.canonical_url}#webpage`,
      url: source.canonical_url,
      name: `${source.product.name} | ${source.product.headline}`,
      description: source.product.meta_description,
      dateModified: source.last_updated,
      inLanguage: source.language,
      isPartOf: { "@id": `${source.canonical_url}#website` },
      about: { "@id": `${source.canonical_url}#software` },
      mainEntity: { "@id": `${source.canonical_url}#software` },
      ...(citations.length ? { citation: citations } : {})
    }
  ];

  return `<script type="application/ld+json">
${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2).replaceAll("<", "\\u003c")}
</script>`;
}

function renderFaqJsonLd(source) {
  return `<script type="application/ld+json">
${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${source.resources.agent_page}#webpage`,
    url: source.resources.agent_page,
    inLanguage: source.language,
    isPartOf: { "@id": `${source.canonical_url}#website` },
    publisher: { "@id": `${source.canonical_url}#organization` },
    mainEntity: source.direct_answers.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer }
    }))
  }, null, 2).replaceAll("<", "\\u003c")}
</script>`;
}

// `entity` spells out the page's subject in the page language: the company, or Jin Phone with its provider.
function renderPageJsonLd(source, document, language, entity) {
  assert(["en", "ja"].includes(language), "WebPage JSON-LD needs a supported page language.");
  const url = document.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
  const title = document.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = document.match(/<meta name="description" content="([^"]+)">/)?.[1];
  assert(url && title && description,
    "WebPage JSON-LD needs the page's canonical URL, title and meta description.");
  const name = language === "en" ? title.replaceAll("&amp;", "&") : title;
  const publisher = { "@id": `${source.canonical_url}#organization` };
  return `<script type="application/ld+json">
${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: language,
    isPartOf: { "@id": `${source.canonical_url}#website` },
    about: entity === "phone" ? phoneNode(source, { language, description, provider: publisher }) :
      { "@id": `${source.canonical_url}#software` },
    publisher: entity ? organizationNode(source, language) : publisher
  }, null, 2).replaceAll("<", "\\u003c")}
</script>`;
}

function renderAgent(source) {
  const homeSteps = source.how_it_works.steps.map((step) => `
    <h3>${escapeHtml(step.name)}</h3>
    <p>${escapeHtml(step.description)}</p>`).join("");
  const howFeatures = source.how_it_works.features.map(feature => `
    <h3>${escapeHtml(feature.name)}</h3>
    <p>${escapeHtml(feature.description)}</p>`).join("");

  const capabilities = source.capabilities.map((capability) => `
      <section>
        <span class="badge" data-status="${capability.status}">${statusLabels[capability.status]}</span>
        <h3>${escapeHtml(capability.name)}</h3>${capability.description ? `
        <p>${escapeHtml(capability.description)}</p>` : ""}${capability.note ? `
        <p>${escapeHtml(capability.note)}</p>` : ""}
      </section>`).join("");

  const answers = source.direct_answers.map((item) => `
      <section id="${escapeHtml(item.id)}">
        <h3>${escapeHtml(item.question)}</h3>
        <p>${escapeHtml(item.answer)}</p>
      </section>`).join("");

  const evidence = source.evidence.map((item) => `<section id="${escapeHtml(item.claim_id)}">
      <h3>${escapeHtml(item.finding)}</h3>
      <p class="caveat"><strong>Scope:</strong> ${escapeHtml(item.scope)}${item.caveat ? ` <strong>Caveat:</strong> ${escapeHtml(item.caveat)}` : ""}</p>
      ${item.source_url ? `<p><a href="${escapeHtml(item.source_url)}">${escapeHtml(item.source_title)}</a> (${escapeHtml(item.published)})</p>` : `<p>Source: ${escapeHtml(item.source_type)}.</p>`}
    </section>`).join("\n    ");

  const founderList = source.founders.map((founder) => `
      <dt><a href="${escapeHtml(founder.profile_url)}">${escapeHtml(founder.name)}</a> - ${escapeHtml(founder.role)}</dt>
      <dd>${escapeHtml(founder.bio)}</dd>`).join("");

  return `<article data-content-version="${escapeHtml(source.content_version)}">
  <h1>${escapeHtml(source.product.name)} for agents</h1>
  <p class="dek">${escapeHtml(source.product.description)}</p>
  <div class="statusline">
    <span class="badge" data-status="${source.product.status}">${statusLabels[source.product.status]}</span>
    <span class="badge">Updated: ${escapeHtml(source.last_updated)}</span>
  </div>
  <p>${escapeHtml(source.product.availability)}</p>

  <h2>AI harness</h2>
  <p class="answer">${escapeHtml(source.product.harness_definition)}</p>
  <p>For ${escapeHtml(source.audience.primary)}.</p>

  <h2>Problem</h2>
  <p class="answer"><strong>${escapeHtml(source.problem.headline)}</strong></p>

${source.evidence.length ? `  <h2>Evidence and limits</h2>\n  ${evidence}\n` : ""}

  <h2>${escapeHtml(source.solution.headline)}</h2>
  <p><span class="badge" data-status="${source.solution.status}">${statusLabels[source.solution.status]}</span></p>
  <p>${escapeHtml(source.solution.description)}</p>

  <h2>${escapeHtml(source.how_it_works.headline)}</h2>
  <p><span class="badge" data-status="${source.solution.status}">${statusLabels[source.solution.status]}</span></p>
${homeSteps}

  <h2>${escapeHtml(source.data_principles.headline)}</h2>
  <p>${escapeHtml(source.data_principles.introduction)}</p>
  <p>${escapeHtml(source.data_principles.model_training)}</p>

  <h2>How it works and status</h2>
  <p>${escapeHtml(source.how_it_works.introduction)}</p>
${howFeatures}
  <p>${statusGuidance}</p>
${capabilities}

  <h2>${escapeHtml(source.phone.name)}</h2>
  <p><span class="badge" data-status="${source.phone.status}">${statusLabels[source.phone.status]}</span></p>
  <p>${escapeHtml(source.phone.description)}</p>
  <p><a href="${escapeHtml(source.phone.url)}">${escapeHtml(source.phone.name)}</a></p>

  <h2>Direct questions and answers</h2>
${answers}

  <h2>Founders</h2>
  <dl>${founderList}
  </dl>

  <h2>${escapeHtml(source.early_access.label)}</h2>
  <p>${escapeHtml(source.early_access.note)}</p>
  <p><a href="${escapeHtml(source.resources.human_page)}#waitlist">${escapeHtml(source.early_access.label)}</a></p>

  <h2>Primary machine resources</h2>
  <ul>
    <li><a href="${escapeHtml(source.resources.structured_data)}">Structured fact source (JSON)</a></li>
    <li><a href="${escapeHtml(source.resources.llm_index)}">LLM index (text)</a></li>
    <li><a href="${escapeHtml(source.resources.human_page)}">Canonical Human page</a></li>
  </ul>
  <p class="meta">Generated from agent/content.json | content version ${escapeHtml(source.content_version)} | updated ${escapeHtml(source.last_updated)}</p>
</article>`;
}

async function renderLlms(source) {
  const { text: sitemap } = await readText(path.join(root, "sitemap.xml"));
  const pageUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert(pageUrls.length > 0 && new Set(pageUrls).size === pageUrls.length,
    "Sitemap needs unique canonical page URLs.");
  const origin = new URL(source.canonical_url).origin;
  const pageLinks = await Promise.all(pageUrls.map(async (url) => {
    const pageUrl = new URL(url);
    assert(pageUrl.origin === origin && pageUrl.pathname.endsWith("/") && !pageUrl.search && !pageUrl.hash,
      `Sitemap needs a local canonical page URL: ${url}`);
    const { text: document } = await readText(path.join(root, ...pageUrl.pathname.split("/"), "index.html"));
    const title = document.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = document.match(/<meta name="description" content="([^"]+)">/)?.[1];
    assert(title && description, `Sitemap page needs its title and meta description: ${url}`);
    return `- [${title}](${url}): ${description}`;
  }));

  const answerLinks = source.direct_answers.map((item) =>
    `- [${item.question}](${source.resources.agent_page}#${item.id}): ${item.answer}`
  ).join("\n");

  const evidenceLinks = source.evidence.map((item) => {
    if (item.source_url) return `- [${item.source_title}](${item.source_url}): ${item.finding} Scope: ${item.scope}`;
    return `- [Structured evidence record](${source.resources.structured_data}): ${item.finding} Scope: ${item.scope}. ${item.caveat}`;
  }).join("\n");

  const homeSteps = source.how_it_works.steps.map((step) =>
    `- ${step.name}: ${step.description}`
  ).join("\n");
  const howFeatures = source.how_it_works.features.map(feature =>
    `- ${feature.name}: ${feature.description}`
  ).join("\n");

  const capabilities = source.capabilities.map((capability) =>
    `- ${capability.name} (${statusLabels[capability.status]})${capability.description ? `: ${capability.description}` : ""}${capability.note ? ` ${capability.note}.` : ""}`
  ).join("\n");

  return decodeHtmlReferences(`# ${source.product.name}

> ${source.product.description}

Status: ${statusLabels[source.product.status]}. Last updated: ${source.last_updated}.
${source.product.availability}

${statusGuidance} The Human pages listed under Pages are canonical; the English home page at ${source.canonical_url} is the primary product page. Agent-facing formats are derivatives generated from the structured JSON fact source.

For ${source.audience.primary}.

Made by ${source.identity.legal_name}, ${source.identity.address.locality}, ${source.identity.address.region}, Japan. Corporate number ${source.identity.corporate_number}. The same company makes [${source.phone.name}](${source.phone.url}) (${statusLabels[source.phone.status]}): ${source.phone.description}

## AI harness

${source.product.harness_definition}

## Primary resources

- [Canonical Human page](${source.resources.human_page}): What Jin AI's agents do, what your team does, common questions and waitlist signup, with an optional demo request.
- [Agent reference](${source.resources.agent_page}): Status-aware HTML with direct answers, capabilities, data principles and founders.
- [Structured fact source](${source.resources.structured_data}): Public JSON used to generate agent-facing derivatives.
- [Sitemap](${source.resources.sitemap}): Canonical indexable URLs.

## Pages

${pageLinks.join("\n")}

## Direct answers

${answerLinks}

## Problem

${source.problem.headline}

## Solution (${statusLabels[source.solution.status]})

${source.solution.headline}

${source.solution.description}

## ${source.how_it_works.headline} (${statusLabels[source.solution.status]})

${homeSteps}

## How it works and status

${source.how_it_works.introduction}

${howFeatures}

${capabilities}

## ${source.data_principles.headline}

${source.data_principles.introduction}

${source.data_principles.model_training}

${source.evidence.length ? `## Evidence and sources\n\n${evidenceLinks}\n\n` : ""}## Founders

${source.founders.map((founder) => `- [${founder.name}](${founder.profile_url}): ${founder.role}. ${founder.bio}`).join("\n")}

## ${source.early_access.label}

[${source.early_access.label}](${source.resources.human_page}#waitlist). ${source.early_access.note}

## Community

[${source.early_access.community.label}](${source.early_access.community.url})
`);
}

// Windows checkouts (core.autocrlf) use CRLF; compare as LF and write back the file's own line endings.
async function readText(filePath) {
  const raw = await readFile(filePath, "utf8");
  return { text: raw.replace(/\r\n/g, "\n"), eol: raw.includes("\r\n") ? "\r\n" : "\n" };
}

async function writeText(filePath, text, eol) {
  await writeFile(filePath, text.replace(/\n/g, eol), "utf8");
}

async function updateGeneratedFile(filePath, transforms, title, script = false) {
  const { text: current, eol } = await readText(filePath);
  const updated = transforms.reduce((document, [name, generated]) =>
    replaceBlock(document, name, typeof generated === "function" ? generated(document) : generated, script), current);
  const expected = title ? updated.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`) : updated;

  if (checkOnly) {
    assert(current === expected, `${path.relative(root, filePath)} is out of date. Run node scripts/generate-aeo.mjs.`);
    return;
  }

  if (current !== expected) await writeText(filePath, expected, eol);
}

validate(data);
const expectedLlms = await renderLlms(data);

await updateGeneratedFile(path.join(root, "scripts", "waitlist-mailer.gs"), [
  ["DEMO_BOOKING", `var DEMO_BOOKING_URL = ${JSON.stringify(data.early_access.form.demo_booking.url)};`]
], null, true);

await updateGeneratedFile(path.join(root, "index.html"), [
  ["JSON_LD", renderJsonLd(data)],
  ["CTA_HERO", renderCta(data, { centred: false })],
  ["CTA_FINAL", renderCta(data, { centred: true })]
]);

await updateGeneratedFile(path.join(root, "ja", "index.html"), [
  ["JSON_LD", document => renderPageJsonLd(data, document, "ja", "company")],
  ["CTA_HERO", renderCta(data, { centred: false, language: "ja" })],
  ["CTA_FINAL", renderCta(data, { centred: true, language: "ja" })]
]);

for (const route of ["how-it-works", "security", "company", "privacy", "accessibility"]) {
  await updateGeneratedFile(path.join(root, route, "index.html"), [
    ["JSON_LD", document => renderPageJsonLd(data, document, "en", route === "company" ? "company" : undefined)]
  ]);
}

for (const route of ["how-it-works", "security", "company", "privacy", "accessibility"]) {
  await updateGeneratedFile(path.join(root, "ja", route, "index.html"), [
    ["JSON_LD", document => renderPageJsonLd(data, document, "ja", route === "company" ? "company" : undefined)]
  ]);
}

// Both Phone pages describe the same service, separate from the Jin AI software entity.
for (const [route, language] of [["ja/phone", "ja"], ["phone", "en"]]) {
  await updateGeneratedFile(path.join(root, route, "index.html"), [
    ["JSON_LD", document => renderPageJsonLd(data, document, language, "phone")]
  ]);
}

await updateGeneratedFile(path.join(root, "agent", "index.html"), [
  ["JSON_LD", renderFaqJsonLd(data)],
  ["AGENT_CONTENT", renderAgent(data)]
], "Jin AI for agents | Product facts and status");

const llmsPath = path.join(root, "llms.txt");
const { text: currentLlms, eol: llmsEol } = await readText(llmsPath);
if (checkOnly) {
  assert(currentLlms === expectedLlms, "llms.txt is out of date. Run node scripts/generate-aeo.mjs.");
} else if (currentLlms !== expectedLlms) {
  await writeText(llmsPath, expectedLlms, llmsEol);
}

console.log(checkOnly ? "AEO derivatives are current." : "Generated AEO derivatives.");
