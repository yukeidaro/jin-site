import { readFile, readdir, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { CONSENT_VERSION, isAppsScriptEndpoint } from "../waitlist.mjs";
import { phoneRecordingFiles } from "./build-pages.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "_site");
const errors = [];
const approvedCompanySolution = "Context, instructions, tools, and workflows stay with the company, not with one person. Even when someone leaves, the setup keeps working and the next person can continue from there.";
const approvedHomeSentenceHeadings = new Set([
  "AI GTM Agent for Earning Trust",
  "AI can send more emails. It can't earn trust.",
  "Agents do the groundwork. People build trust with potential customers.",
  "From the right person to a real conversation.",
  "What would you ask Jin first?",
  "Nothing goes out until you approve it.",
  "Let's find the right people together."
]);

function check(condition, message) {
  if (!condition) errors.push(message);
}

async function text(relativePath) {
  // Windows checkouts (core.autocrlf) use CRLF; CI uses LF. Check the same text either way.
  return (await readFile(path.join(site, relativePath), "utf8")).replace(/\r\n/g, "\n");
}

async function listFiles(directory, base = directory) {
  const entries = await readdir(directory);
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry);
    if ((await stat(fullPath)).isDirectory()) files.push(...await listFiles(fullPath, base));
    else files.push(path.relative(base, fullPath).replaceAll("\\", "/"));
  }
  return files.sort();
}

function count(source, expression) {
  return source.match(expression)?.length ?? 0;
}

function decodeHtmlReferences(value) {
  const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
  return value.replace(/&([a-z][a-z0-9]*|#(?:[xX][0-9a-fA-F]+|[0-9]+));/g, (reference, entity) => {
    if (!entity.startsWith("#")) {
      if (!Object.hasOwn(named, entity)) throw new Error(`Unsupported HTML character reference: ${reference}`);
      return named[entity];
    }
    const codePoint = /^[xX]/.test(entity[1]) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    if (codePoint <= 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
      throw new Error(`Invalid HTML character reference: ${reference}`);
    }
    return String.fromCodePoint(codePoint);
  });
}

const communityUrl = "https://discord.gg/C5m4jGgKXD";
const communityLink = `<a href="${communityUrl}" target="_blank" rel="noopener">Discord</a>`;
function emailComponent(japanese = false) {
  return `<span class="email-contact"><span class="email-address">hello@jinai.md</span> <button type="button" class="copy-email" data-copy="hello@jinai.md">${japanese ? "コピー" : "Copy"}</button></span>`;
}

function withoutJapanesePhrases(source) {
  return source.replace(/<span class="ja-phrase">([^<]*)<\/span>/g, "$1");
}

function headingLines(source) {
  return source.split(/<br\s*\/?>/i).map(line => line.replace(/<[^>]*>/g, "")
    .replace(/&#(?:46|x2e);|&period;/gi, ".").replace(/&nbsp;|&#160;/gi, " ").trim());
}

const phoneMediaFiles = [...new Set((await Promise.all(
  ["ja/phone/config.js", "phone/config.js"].map(async filename => {
    const files = phoneRecordingFiles(await text(filename));
    check(JSON.stringify(files) === JSON.stringify(
      phoneRecordingFiles(await readFile(path.join(root, filename), "utf8"))),
      `${filename} deployed hero recording allowlist must match the source configuration.`);
    return files;
  })
)).flat())];
const expectedFiles = [
  ".nojekyll",
  "6252d6a938298e86f40672b512227d4b.txt",
  "CNAME",
  "accessibility/index.html",
  "agent/content.json",
  "agent/index.html",
  "assets/demo/app.html",
  "assets/demo/app/jin-logo.webp",
  "assets/demo/app/cursor.webp",
  "assets/demo/app/muse-code.webp",
  "assets/art/dawn.webp",
  "assets/art/dusk.webp",
  "assets/demo/how/how-leads.webm",
  "assets/demo/how/how-leads.mp4",
  "assets/demo/how/how-leads.webp",
  "assets/demo/how/how-letter.webm",
  "assets/demo/how/how-letter.mp4",
  "assets/demo/how/how-letter.webp",
  "assets/demo/how/how-gift.webm",
  "assets/demo/how/how-gift.mp4",
  "assets/demo/how/how-gift.webp",
  "assets/demo/how/how-event.webm",
  "assets/demo/how/how-event.mp4",
  "assets/demo/how/how-event.webp",
  "assets/demo/video/jin-gtm-demo.webm",
  "assets/demo/video/jin-gtm-demo.mp4",
  "assets/demo/video/jin-gtm-demo-poster.webp",
  "base.css",
  "brand/jin-mark.svg",
  "brand/jin-mark-white.svg",
  "brand/jin-mark-email.png",
  "company/index.html",
  "copy.js",
  "en/index.html",
  "favicon.ico",
  "favicon.svg",
  "googled8075da2e5b1406b.html",
  "human/index.html",
  "index.html",
  "scroll-motion.js",
  "ja/index.html",
  "ja/how-it-works/index.html",
  "ja/privacy/index.html",
  "ja/accessibility/index.html",
  "ja/security/index.html",
  "ja/company/index.html",
  "ja/phone/index.html",
  "ja/phone/apply/index.html",
  "ja/phone/welcome/index.html",
  "ja/phone/privacy/index.html",
  "ja/phone/phone.css",
  "ja/phone/phone.js",
  "ja/phone/apply.js",
  "ja/phone/config.js",
  ...phoneMediaFiles,
  "ja/phone/img/scene-reserve.webp",
  "ja/phone/img/scene-callback.webp",
  "ja/phone/img/scene-inquiry.webp",
  "ja/phone/img/steps.webp",
  "phone/index.html",
  "phone/apply/index.html",
  "phone/welcome/index.html",
  "phone/config.js",
  "ja/resources/ai-harness/index.html",
  "language.js",
  "how-it-works/index.html",
  "llms.txt",
  "nav.js",
  "privacy/index.html",
  "problem.js",
  "resources/ai-harness/index.html",
  "robots.txt",
  "security/index.html",
  "shots/og-b2b.png",
  "site.css",
  "site-page.css",
  "theme-en.css",
  "theme-ja.css",
  "theme-light.css",
  "sitemap.xml",
  "waitlist.mjs",
  "workflow.js"
].sort();

const deployedFiles = await listFiles(site);
check(JSON.stringify(deployedFiles) === JSON.stringify(expectedFiles), `Unexpected Pages artifact: ${deployedFiles.join(", ")}`);

const emailLogo = await readFile(path.join(site, "brand", "jin-mark-email.png"));
check(emailLogo.length < 20 * 1024 &&
  emailLogo.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
  emailLogo.toString("ascii", 12, 16) === "IHDR" &&
  emailLogo.readUInt32BE(16) === 272 && emailLogo.readUInt32BE(20) === 80,
  "The email logo must be a 272 x 80 PNG (2x its 136 x 40 email size) below 20 KB.");

const favicon = await readFile(path.join(site, "favicon.ico"));
check(favicon.length >= 62 &&
  favicon.readUInt16LE(0) === 0 && favicon.readUInt16LE(2) === 1 && favicon.readUInt16LE(4) === 1 &&
  favicon[6] === 48 && favicon[7] === 48 &&
  favicon.readUInt16LE(10) === 1 && favicon.readUInt16LE(12) === 32 &&
  favicon.readUInt32LE(14) === favicon.length - 22 && favicon.readUInt32LE(18) === 22 &&
  favicon.subarray(22, 30).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
  favicon.toString("ascii", 34, 38) === "IHDR" &&
  favicon.readUInt32BE(38) === 48 && favicon.readUInt32BE(42) === 48,
  "The favicon must be a valid ICO container with a 48 x 48, 32-bit PNG image.");

const [home, japanese, howPage, japaneseHow, agent, humanAlias, englishAlias, robots, sitemap, llms, contentJson, privacy, accessibility, japanesePrivacy, japaneseAccessibility, security, company, harness, japaneseSecurity, japaneseCompany, japaneseHarness] = await Promise.all([
  text("index.html"),
  text("ja/index.html"),
  text("how-it-works/index.html"),
  text("ja/how-it-works/index.html"),
  text("agent/index.html"),
  text("human/index.html"),
  text("en/index.html"),
  text("robots.txt"),
  text("sitemap.xml"),
  text("llms.txt"),
  text("agent/content.json"),
  text("privacy/index.html"),
  text("accessibility/index.html"),
  text("ja/privacy/index.html"),
  text("ja/accessibility/index.html"),
  text("security/index.html"),
  text("company/index.html"),
  text("resources/ai-harness/index.html"),
  text("ja/security/index.html"),
  text("ja/company/index.html"),
  text("ja/resources/ai-harness/index.html")
]);

const bingVerificationTag = '<meta name="msvalidate.01" content="7BF9C14D3232C5E464C8A6578E107EC5">';
check(home.split(bingVerificationTag).length === 2 &&
  home.match(/<head>([\s\S]*?)<\/head>/)?.[1].includes(bingVerificationTag),
  "index.html must contain the exact Bing Webmaster Tools verification meta tag once, inside <head>.");

const englishPages = [
  ["", home], ["how-it-works/", howPage], ["security/", security],
  ["privacy/", privacy], ["accessibility/", accessibility],
  ["company/", company]
];

for (const [route, source] of [...englishPages, ["agent/", agent]]) {
  for (const [, tag, , inner] of source.matchAll(/<([a-z][\w-]*)\b([^>]*\bclass="[^"]*\b(?:nav-item-title|mobile-group-label|figure-title|card-title|step-title|article-title|form-title)\b[^"]*"[^>]*)>([\s\S]*?)<\/\1>/g)) {
    check(headingLines(inner).every(line => !line.endsWith(".")),
      `/${route} ${tag} title must not end a line with a period: ${headingLines(inner).join(" / ")}`);
  }
  for (const [, tag, inner] of source.matchAll(/<(h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    check(headingLines(inner).every(line => !line.endsWith(".") ||
      (["", "agent/"].includes(route) && ["h1", "h2"].includes(tag) && approvedHomeSentenceHeadings.has(line))),
      `/${route} ${tag} must not end a line with a period: ${headingLines(inner).join(" / ")}`);
  }
}
for (const filename of deployedFiles.filter(file => file.endsWith(".html"))) {
  const source = await text(filename);
  check(!/\b(?:data-draft|draft-tag)\b|Draft copy|文案（承認待ち）/.test(source),
    `${filename} must not contain draft attributes, classes or approval tags.`);
}
const demoClient = await text("waitlist.mjs");
check([...demoClient.matchAll(/\bheading:\s*(?:[^?\n]+\?\s*)?"([^"]+)"/g)]
  .every(([, heading]) => !heading.endsWith(".")) &&
  !demoClient.includes('"Your request is not confirmed."'),
  "Demo success and error headings must not end with periods.");

const pagePairs = [
  ["", home, japanese, "信頼を築くGTMを、AIで支える", "Jin AI | 信頼を築くGTMを、AIで支える",
    "届けるべき相手と、その人の関心、連絡するタイミングを調べます。見込み客との信頼を築くのは、あなたのチームです。"],
  ["how-it-works/", howPage, japaneseHow, "仕組み", "仕組み | Jin AI",
    "Jin AI のエージェントが届けるべき相手を調べて一つひとつの連絡を準備し、見込み客との信頼づくりをチームが担う仕組みです。"],
  ["security/", security, japaneseSecurity, "送るものは、あなたが決める。", "セキュリティ | Jin AI",
    "会社ごとにデータを分けて保管し、送るものはすべて人が承認します。Jin AI がしないことも説明します。"],
  ["company/", company, japaneseCompany, "会社概要", "会社情報 | Jin AI",
    "株式会社Jin AI の会社概要と代表プロフィール。"],
  ["privacy/", privacy, japanesePrivacy, "プライバシーポリシー", "プライバシーポリシー | Jin AI",
    "jinai.md でお預かりする情報と、その使い方について。"],
  ["accessibility/", accessibility, japaneseAccessibility, "アクセシビリティ", "アクセシビリティ | Jin AI",
    "jinai.md のアクセシビリティの目標と、問題を見つけたときのご連絡先。"]
];
for (const [route, english, japanesePage, heading, title, description] of pagePairs) {
  check(japanesePage.includes("<html lang=\"ja\">") &&
    count(japanesePage, /<h1\b/g) === 1 &&
    japanesePage.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g, "") === heading &&
    /<main\b[^>]*>[\s\S]*<\/main>/.test(japanesePage),
  `/ja/${route} must have Japanese language, the approved H1 and a main landmark.`);
  check(japanesePage.includes(`<title>${title}</title>`), `/ja/${route} must have its approved title.`);
  for (const [attribute, name, value] of [
    ["property", "og:title", title], ["name", "twitter:title", title],
    ["name", "description", description], ["property", "og:description", description],
    ["name", "twitter:description", description]
  ]) {
    check(japanesePage.includes(`<meta ${attribute}="${name}" content="${value}">`),
      `/ja/${route} must have the approved ${name}.`);
  }
  for (const [language, source] of [["en", english], ["ja", japanesePage]]) {
    const url = `https://jinai.md/${language === "ja" ? "ja/" : ""}${route}`;
    check(count(source, /<link\b[^>]*\brel="canonical"/g) === 1 &&
      source.includes(`<link rel="canonical" href="${url}">`) &&
      source.includes(`<meta property="og:url" content="${url}">`) &&
      !/<meta\b[^>]*(?:http-equiv="refresh"|\bcontent="[^"]*\bnoindex\b)/i.test(source) &&
      !source.replace(/<script id="jin-language-choice">[\s\S]*?<\/script>/, "").includes("location.replace("),
    `${url} must be indexable and self-canonical, with only the home language-choice redirect allowed.`);
    const head = source.match(/<head>([\s\S]*?)<\/head>/)?.[1] || "";
    check(count(head, /\bhreflang=/g) === 3, `${url} needs exactly three hreflang alternates.`);
    for (const alternate of ["en", "ja", "x-default"]) {
      check(head.includes(`<link rel="alternate" hreflang="${alternate}" href="https://jinai.md/${alternate === "ja" ? "ja/" : ""}${route}">`),
        `${url} must have a reciprocal ${alternate} alternate.`);
    }
    for (const landmark of ["header", "footer"]) {
      const area = source.match(new RegExp(`<${landmark}\\b[^>]*>([\\s\\S]*?)<\\/${landmark}>`))?.[1] || "";
      if (landmark === "header") {
        check(!/language-switch|\bhreflang=|>EN<|>JA</.test(area),
          `${url} must not have a header language switch.`);
        continue;
      }
      if (language === "en") continue;
      const navigation = area.match(/<nav class="language-switch" aria-label="言語">([\s\S]*?)<\/nav>/)?.[1] || "";
      check(count(navigation, /<a\b/g) === 2 && count(navigation, /aria-current="page"/g) === 1,
        `${url} needs two language links and one current language in the ${landmark}.`);
      for (const target of ["en", "ja"]) {
        const label = target === "en" ? "English" : "日本語";
        check(navigation.includes(`<a href="/${target === "ja" ? "ja/" : ""}${route}" lang="${target}" hreflang="${target}"${target === language ? ' aria-current="page"' : ""} data-jin-lang="${target}">${label}</a>`),
          `${url} must link to its ${target} twin in the ${landmark}.`);
      }
    }
  }
  const footer = japanesePage.match(/<footer>([\s\S]*?)<\/footer>/)?.[1] || "";
  check(footer.includes("アクセスは Cloudflare Web Analytics で数えています。Cookie は使っていません。"),
    `/ja/${route} needs the approved analytics notice.`);
  for (const [target, label] of [["how-it-works/", "仕組み"], ["privacy/", "プライバシーポリシー"], ["accessibility/", "アクセシビリティ"]]) {
    check([...footer.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].some((match) =>
      match[2] === label && new URL(match[1], `https://jinai.md/ja/${route}`).href === `https://jinai.md/ja/${target}`),
    `/ja/${route} footer must link to Japanese ${target}.`);
  }
}

const legalPages = [
  ["privacy", privacy, "Privacy Policy", "How Jin AI collects and uses the information you give us on jinai.md."],
  ["accessibility", accessibility, "Accessibility", "Our accessibility goal for jinai.md and how to report a problem."]
];
for (const [route, source, heading, description] of legalPages) {
  const title = `${heading} | Jin AI`;
  check(count(source, /<link\b[^>]*\brel="canonical"/g) === 1 &&
    source.includes(`<link rel="canonical" href="https://jinai.md/${route}/">`),
    `${heading} must have one self-canonical.`);
  check(count(source, /<h1\b/g) === 1 && source.includes(`<h1>${heading}</h1>`) &&
    /<main\b[^>]*>[\s\S]*<\/main>/.test(source),
    `${heading} must have its approved H1 and main landmark.`);
  check(source.includes(`<title>${title}</title>`), `${heading} must have its approved title.`);
  for (const [attribute, name] of [["property", "og:title"], ["name", "twitter:title"]]) {
    check(source.includes(`<meta ${attribute}="${name}" content="${title}">`),
      `${heading} must use the approved ${name}.`);
  }
  for (const [attribute, name] of [["name", "description"], ["property", "og:description"], ["name", "twitter:description"]]) {
    check(source.includes(`<meta ${attribute}="${name}" content="${description}">`),
      `${heading} must use the approved ${name}.`);
  }
  check(source.includes(`<meta property="og:url" content="https://jinai.md/${route}/">`) &&
    !/<meta\b[^>]*\bcontent="[^"]*\bnoindex\b/i.test(source),
    `${heading} must advertise its public URL and remain indexable.`);
}
for (const [relativePath, source] of [
  ["index.html", home], ["how-it-works/index.html", howPage], ["agent/index.html", agent],
  ["privacy/index.html", privacy], ["accessibility/index.html", accessibility], ["security/index.html", security],
  ["company/index.html", company]
]) {
  const footer = source.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] || "";
  const baseUrl = new URL(relativePath, "https://jinai.md/");
  for (const [route, label] of [["privacy", "Privacy"], ["accessibility", "Accessibility"]]) {
    check([...footer.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([^<]+)<\/a>/g)].some((match) =>
      match[2] === label && new URL(match[1], baseUrl).href === `https://jinai.md/${route}/`),
      `${relativePath} footer must link to ${label}.`);
  }
  if (relativePath !== "agent/index.html") {
    check(footer.includes("Visits are counted with Cloudflare Web Analytics. No cookies."),
      `${relativePath} footer must retain its analytics notice.`);
  }
}

check(count(home, /<link rel="canonical" href="https:\/\/jinai\.md\/">/g) === 1, "Root must have one self-canonical.");
check(count(howPage, /<link rel="canonical" href="https:\/\/jinai\.md\/how-it-works\/">/g) === 1,
  "How it works must have one self-canonical.");
for (const [page, source] of pagePairs.flatMap(([route, english, japanesePage]) =>
  [[`/${route}`, english], [`/ja/${route}`, japanesePage]])) {
  for (const [attribute, name] of [["property", "og:image"], ["name", "twitter:image"]]) {
    check(source.includes(`<meta ${attribute}="${name}" content="https://jinai.md/shots/og-b2b.png">`),
      `${page} must use the B2B ${name}.`);
  }
  for (const dimension of ["width", "height"]) {
    check(source.includes(`<meta property="og:image:${dimension}" content="${dimension === "width" ? 1200 : 630}">`),
      `${page} must declare the share image ${dimension}.`);
  }
  for (const [attribute, name] of [["property", "og:image:alt"], ["name", "twitter:image:alt"]]) {
    const imageAlt = "Jin AI";
    check(source.includes(`<meta ${attribute}="${name}" content="${imageAlt}">`),
      `${page} must use the approved ${name}.`);
  }
}
const shareImage = await readFile(path.join(site, "shots", "og-b2b.png"));
check(shareImage.length >= 24 && shareImage.length < 60000 &&
  shareImage.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) &&
  shareImage.toString("ascii", 12, 16) === "IHDR" &&
  shareImage.readUInt32BE(16) === 1200 && shareImage.readUInt32BE(20) === 630,
  "The logo share image must be a 1200 x 630 PNG below 60 KB.");
check(home.includes("<main>") && home.includes("</main>"), "Root must have a main landmark.");
const homeSections = [...home.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/g)];
const homeSectionOrder = "problem,solution,how,plays,data,faq,demo";
check(homeSections.length === 8 && homeSections[0]?.[1].includes('class="hero"') &&
  homeSections.slice(1).map((match) => match[1].match(/\bid="([^"]+)"/)?.[1]).join() === homeSectionOrder,
  "Root must contain only hero, problem, solution, how, plays, data, faq and demo sections, in order.");
check(count(home, /<h1\b/g) === 1 &&
  home.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g, "") === "AI GTM Agent for Earning Trust",
  "Root must use the approved H1 once.");
const homeTitle = "Jin AI | AI GTM Agent for Earning Trust";
check(home.includes(`<title>${homeTitle}</title>`), "Root must use the approved title.");
for (const [attribute, name] of [["property", "og:title"], ["name", "twitter:title"]]) {
  check(home.includes(`<meta ${attribute}="${name}" content="${homeTitle}">`), `Root must use the approved ${name}.`);
}
const homeDescription = "Jin finds who to reach, what they care about and when, so your team can build trust with potential customers.";
for (const [attribute, name] of [["name", "description"], ["property", "og:description"], ["name", "twitter:description"]]) {
  check(home.includes(`<meta ${attribute}="${name}" content="${homeDescription}">`), `Root must use the approved ${name}.`);
}
const hero = homeSections[0]?.[2] || "";
check(count(hero, /<p\b/g) === 2 && hero.includes('<p class="hero-intro">') &&
  hero.includes('<p class="hero-note">Starts from your website. Nothing is sent until you approve it.</p>') &&
  !/<img\b|<ul\b|class="(?:eyebrow|lede|waitnote|hero-badges)"/.test(hero),
  "The hero must contain only the intro and tools note, without a status tag, badges or product image.");
check(hero.includes('href="#how">See how it works &rarr;</a>'), "The hero must link to the How it works section.");
check(home.includes('<link rel="stylesheet" href="base.css">') &&
  home.includes('<link rel="stylesheet" href="theme-en.css">') &&
  !home.includes('href="site.css"'), "Root must use the shared base and English theme, not the legacy stylesheet.");
check(home.includes('family=Inter:wght@400..600&family=JetBrains+Mono:wght@400&display=swap') &&
  !/Source\+Serif|Caveat|Berkeley|Tiempos/.test(home), "Root must load only variable Inter 400..600 and JetBrains Mono.");
for (const match of home.matchAll(/<(?:script|link)\b[^>]*(?:src|href)="(https?:\/\/[^"]+)"[^>]*>/g)) {
  if (/^<link\b/.test(match[0]) && !/\brel="(?:stylesheet|preconnect)"/.test(match[0])) continue;
  check(["fonts.googleapis.com", "fonts.gstatic.com", "static.cloudflareinsights.com"].includes(new URL(match[1]).hostname),
    `Root loads an unapproved external resource: ${match[1]}.`);
}
const motionClient = await text("scroll-motion.js");
const homeFigureCss = await text("site-page.css");
for (const [language, page, locale, label] of [
  ["English", home, "en", "Demo: Jin finds leads, then its agents prepare a letter, a gift and an event plan for a person to approve"],
  ["Japanese", japanese, "ja", "デモ: Jinがリードを探し、エージェントが手紙、ギフト、イベントの案を用意して、人が承認します"]
]) {
  const demo = page.match(/<div class="product-viewport">\s*(<figure class="demo-video">[\s\S]*?<\/figure>)\s*<\/div>/)?.[1] || "";
  const videoTag = demo.match(/<video\b[^>]*>/)?.[0] || "";
  check(/<\/section>\s*<div class="product-viewport">\s*<figure class="demo-video">[\s\S]*?<\/figure>\s*<\/div>\s*<section class="section" id="problem">/.test(page) &&
    count(page, /<video\b/g) === 5 && count(page, /<video class="screen-clip"/g) === 4 && !/inbox-demo\.js|class="inbox-demo"|brief-stage|jin-hero-demo|class="demo-stage"/.test(page),
    `${language} must show one local demo video directly after the hero and before Problem, plus the four agent clips, without the retired inbox UI.`);
  check(["muted", "autoplay", "loop", "playsinline"].every(attribute =>
    new RegExp(`\\s${attribute}(?:\\s|>)`).test(videoTag)) &&
    !/\scontrols(?:\s|=|>)/.test(videoTag) && videoTag.includes('tabindex="0"') &&
    videoTag.includes('preload="metadata"') && videoTag.includes('width="1600" height="900"') &&
    videoTag.includes(`poster="/assets/demo/video/jin-gtm-demo-poster.webp"`) &&
    videoTag.includes(`aria-label="${label}"`) &&
    demo.match(/<source\b[^>]*>/g)?.join("\n") ===
      `<source src="/assets/demo/video/jin-gtm-demo.webm" type="video/webm">\n<source src="/assets/demo/video/jin-gtm-demo.mp4" type="video/mp4">`,
    `${language} video needs its exact localized WebM/MP4 order, poster, accessible name, dimensions and playback attributes, with keyboard focus and no native controls.`);
  check(count(page, /<script type="module" src="\/workflow\.js"><\/script>/g) === 1,
    `${language} must load the shared clip player once, so agent clips play only on screen.`);
  check(page.includes('<link rel="stylesheet" href="/site-page.css">') &&
    count(page, /<script src="\/scroll-motion\.js" defer><\/script>/g) === 1 && !/Geist/i.test(page),
    `${language} must load the shared local motion controller once, without new fonts.`);
  for (const [element, tag, url] of page.matchAll(/<(script|link)\b[^>]*(?:src|href)="(https?:\/\/[^"]+)"[^>]*>/g)) {
    if (tag === "link" && !/\brel="(?:stylesheet|preconnect)"/.test(element)) continue;
    check(["fonts.googleapis.com", "fonts.gstatic.com", "static.cloudflareinsights.com"].includes(new URL(url).hostname),
      `${language} must not add an external resource host: ${url}`);
  }
  for (const [, url] of page.matchAll(/<(?:video|source|img)\b[^>]*(?:src|srcset|poster)="([^"]+)"/g)) {
    check(url.startsWith("/") && !url.startsWith("//"), `${language} media must use local assets: ${url}`);
  }
}
check(motionClient.includes("new IntersectionObserver") &&
  motionClient.includes('matchMedia("(prefers-reduced-motion: reduce)")') &&
  motionClient.includes("!visible || document.hidden || reduced.matches") &&
  motionClient.includes("video.pause()") && motionClient.includes('video.removeAttribute("autoplay")') &&
  motionClient.includes('element.removeAttribute("src")') &&
  motionClient.includes("video.load()") && motionClient.includes('document.addEventListener("visibilitychange", syncVideo)') &&
  motionClient.includes('reduced.addEventListener("change", updateMotion)') &&
  !motionClient.includes('addEventListener("scroll"') && motionClient.includes("revealObserver.unobserve(entry.target)") &&
  !/\b(?:fetch|XMLHttpRequest|WebSocket|import)\s*\(|https?:\/\//.test(motionClient),
  "Home motion must guard viewport and reduced motion, reset the poster, and reveal once, without scroll handlers or network calls.");
check(motionClient.includes('video.addEventListener("click", toggleVideo)') &&
  motionClient.includes('video.addEventListener("keydown", event =>') &&
  motionClient.includes('event.key !== " " && event.key !== "Enter"') &&
  motionClient.includes("event.preventDefault()") && motionClient.includes("!event.repeat") &&
  motionClient.includes("manuallyPaused = !video.paused") &&
  motionClient.includes("!visible || document.hidden || reduced.matches || manuallyPaused") &&
  motionClient.includes("video.controls = false") && !motionClient.includes("video.controls = true"),
  "Home video must toggle on click, Space and Enter without key repeats or scrolling, retain manual pause and keep native controls hidden.");
check(motionClient.includes('home.querySelector(".play-tabs").hidden = false') &&
  motionClient.includes('panel.setAttribute("role", "tabpanel")') &&
  ["ArrowRight", "ArrowLeft", "Home", "End"].every(key => motionClient.includes(key)) &&
  motionClient.includes('item.setAttribute("aria-selected", String(selected))') &&
  motionClient.includes("item.tabIndex = selected ? 0 : -1"),
  "Example request tabs must be a scripted enhancement with arrow, Home and End keys and one tab stop.");
const reducedHomeCss = cssBlock(homeFigureCss, "@media (prefers-reduced-motion: reduce)");
check(homeFigureCss.includes("position: sticky") && homeFigureCss.includes("transform: translateY(20px)") &&
  reducedHomeCss.includes("animation: none !important; transition: none !important") &&
  reducedHomeCss.includes("opacity: 1; transform: none") &&
  // The clip window is absolutely placed inside the stage, so the stage must stay its containing block.
  reducedHomeCss.includes(".art-stage { position: relative; top: auto; }") &&
  cssBlock(homeFigureCss, "@media (max-width: 960px)").includes(".art-stage { position: relative; top: auto;") &&
  !/\.art-stage \{[^}]*position: static/.test(homeFigureCss) &&
  [...homeFigureCss.matchAll(/url\("([^"]+)"\)/g)].every(([, url]) => ["/assets/art/dawn.webp", "/assets/art/dusk.webp"].includes(url)) &&
  !/@import|Geist/.test(homeFigureCss),
  "Home needs sticky agent stages that fall back to positioned normal flow, visible reduced-motion states and only the two local backdrops.");
const lightCss = await text("theme-light.css");
check(lightCss.includes("color-scheme: light") && lightCss.includes("--bg: #FFFFFF") && lightCss.includes("--accent: #171717") &&
  lightCss.includes("--accent-light: #A84A1C") && !/@import|https?:|text-transform/.test(lightCss) &&
  cssBlock(lightCss, "@media (max-width: 959px)").includes("body { overflow: visible !important; }"),
  "The light theme must keep white pages, near-black buttons, one vermilion accent and a header that survives the phone menu's scroll lock.");
for (const name of ["dawn", "dusk"]) {
  const bytes = await readFile(path.join(site, "assets", "art", `${name}.webp`));
  check(bytes.toString("ascii", 0, 4) === "RIFF" && bytes.length < 160 * 1024, `${name} backdrop must be a WebP below 160 KB.`);
}
const lightPages = [
  ["index.html", home], ["how-it-works/index.html", howPage], ["security/index.html", security],
  ["company/index.html", company], ["privacy/index.html", privacy], ["accessibility/index.html", accessibility]
];
for (const [filename, source] of lightPages) {
  check(count(source, /<link rel="stylesheet" href="\/theme-light\.css">/g) === 1 &&
    source.indexOf("theme-light.css") > source.indexOf("theme-en.css") &&
    source.includes("/brand/jin-mark.svg") && !source.includes("jin-mark-white.svg"),
    `${filename} must load the light theme after the shared theme and use the dark mark.`);
}
for (const [, selectors] of homeFigureCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  check(selectors.split(/,(?![^(]*\))/).every(selector =>
    /^\s*\.home-page\b/.test(selector) || selector.trim() === "html:has(> .home-page)"),
    `Home-only styles must remain scoped: ${selectors.trim()}`);
}
for (const [, transition] of homeFigureCss.matchAll(/\btransition:\s*([^;}]+)/g)) {
  check(transition.split(",").every(value => /^(?:opacity|transform|none)\b/.test(value.trim())),
    `New home transitions may animate only transform and opacity: ${transition}`);
}
const demoApp = await text("assets/demo/app.html");
check(demoApp.includes('new URLSearchParams(location.search).get("embed") === "hero"') &&
  demoApp.includes(".hero-embed .controls,.hero-embed .progress,.hero-embed .stats{display:none!important}") &&
  demoApp.includes(".hero-embed .cursor{display:block!important;overflow:visible;filter:none;left:0;top:0;transition:transform .65s ease}") &&
  !/[^{}]*hero-embed[^{}]*\.cursor[^{}]*\{[^}]*display:\s*none/.test(demoApp) &&
  demoApp.includes(".hero-embed .tool-option:not(.chosen) .tool-ready{visibility:hidden}") &&
  demoApp.includes("document.body.inert = true"),
  "Demo copy must show the hero cursor while hiding controls/progress/stats, retaining chosen-only Ready labels and disabled interaction.");
const heroPhases = demoApp.match(/const phases = \[([\s\S]*?)\];/)?.[1] || "";
check(JSON.stringify([...heroPhases.matchAll(/scene: (\d+)/g)].map(match => Number(match[1]))) === "[0,0,0,1]" &&
  !/By role|What can move|go\([23]\)/.test(heroPhases) &&
  demoApp.includes("Math.min(heroEmbed?1:3,n)") &&
  demoApp.includes("const views=heroEmbed?[connectView,categoryView]:[connectView,categoryView,roleView,policyView]") &&
  demoApp.includes('const stepNames=heroEmbed?[\'Connect\',\'Categories\']') &&
  demoApp.includes('event.source !== parent || event.origin !== location.origin') &&
  demoApp.includes('event.data.action !== "pause" && event.data.action !== "play"') &&
  demoApp.includes("clearTimeout(timeout)") && demoApp.includes("animation.pause()"),
  "Hero demo must loop Connect then Categories only, prevent admin navigation, and authenticate pause/play for timers and animations.");
const heroTargets = [...heroPhases.matchAll(/target: '([^']+)'/g)].map(match => match[1]);
const heroDuration = [...heroPhases.matchAll(/duration: (\d+)/g)].reduce((sum, match) => sum + Number(match[1]), 0);
const heroSchedule = demoApp.match(/function schedule\(\) \{([\s\S]*?)\n  function updatePlayback/)?.[1] || "";
check(JSON.stringify(heroTargets) === JSON.stringify([
  '[data-step="0"]', '[data-connect-tool="ChatGPT"]', '[data-connect-tool="Claude Code"]', '[data-step="1"]'
]) && heroDuration >= 9200 && heroDuration <= 11200 &&
  demoApp.includes("const travel = 650;") &&
  heroSchedule.includes("move(phases[phase].target)") && heroSchedule.includes("click(phases[phase].target)") &&
  heroSchedule.includes("if (approaching)") && heroSchedule.includes("remaining = phases[phase].duration - travel") &&
  demoApp.includes("if(heroEmbed)el.onclick();else el.click()") &&
  demoApp.includes("s.height/$('stage').offsetHeight") &&
  demoApp.includes("if(!heroEmbed)el.scrollIntoView({block:'nearest'})") &&
  demoApp.includes("if(heroEmbed)$('cursor').style.transform=`translate(${x}px,${y}px)`") &&
  demoApp.includes('.hero-embed .cursor.click circle{animation:embed-click .35s ease-out}') &&
  demoApp.includes('addEventListener("animationend", () => $(\'cursor\').classList.remove("click"))') &&
  demoApp.includes('<circle cx="2" cy="2" r="14" style="opacity:0"/>'),
  "Hero must move then click every target without scrolling the parent or shifting cursor layout, show a pausable ring, use the actual stage height and keep its loop within one second of 10.2s.");
check(demoApp.includes('content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src \'self\' data:; base-uri \'none\'; form-action \'none\'"') &&
  !/<(?:script|img|link)\b[^>]*(?:src|href)=["']https?:\/\//i.test(demoApp),
  "Demo must prohibit off-site resources and network connections.");
check(count(home, /<img\b[^>]*src="assets\/demo\//g) === 0 &&
  !/demo-[134]-|admin console|screen-by-role|screen-what-can-move/.test(home),
  "Root must not show admin screens or any still beyond the Categories fallback.");
check(!home.includes("Turn the AI you already use into an assistant that actually knows you") &&
  !home.includes("plugin-screen.png") && !home.includes("privacy-tabs.mjs") &&
  !/<section\b[^>]*\bid="(?:what|benefits|privacy|waitlist)"/.test(home),
  "Root must not publish the old headline, product image, privacy tabs or retired sections.");
check(!/[\u2013\u2014\u2018\u2019\u201c\u201d]/u.test(home),
  "Root must not contain em dashes, en dashes or curly quotes.");
check(!/(?:\$|\bPro\b|Cloud Sync|Baby Voice|TikTok|\bsetup\b)/i.test(home.replaceAll(approvedCompanySolution, "")),
  "Root contains retired offers, products or terminology.");
check(agent.includes('id="what-is-jin-ai"'), "Agent page must carry the generated direct answers.");
check(!/<img(?![^>]*\bsrc=)[^>]*>/i.test(home), "Every root image must have a static src.");
check(!/<img(?![^>]*\balt=)[^>]*>/i.test(home), "Every root image must have alt text.");
check(!/<img(?![^>]*\bwidth=)[^>]*>/i.test(home), "Every root image must have intrinsic width.");
check(!/<img(?![^>]*\bheight=)[^>]*>/i.test(home), "Every root image must have intrinsic height.");
check(!home.includes("FAQPage"), "FAQPage schema must not be published.");

const jsonLdMatches = [...home.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)];
check(jsonLdMatches.length === 1, "Root must contain one generated JSON-LD graph.");
if (jsonLdMatches.length === 1) JSON.parse(jsonLdMatches[0][1]);

for (const [name, alias, target] of [
  ["human", humanAlias, "/"], ["English", englishAlias, "/"]
]) {
  check(alias.includes(`content="0;url=${target}"`), `${name} alias must redirect to ${target}.`);
  check(alias.includes(`location.replace('${target}')`), `${name} alias must use a JavaScript redirect to ${target}.`);
  check(alias.includes('content="noindex,follow"'), `${name} alias must be noindex,follow.`);
  check(count(alias, /<link rel="canonical"/g) === 1 &&
    alias.includes(`<link rel="canonical" href="https://jinai.md${target}">`),
    `${name} alias must canonicalize to ${target}.`);
  check(alias.includes("<title>Jin AI | Redirecting</title>"), `${name} alias must use the redirect title.`);
  check(alias.includes('<html lang="en">') &&
    new RegExp(`<a href="${target}">[^<]*\\S[^<]*</a>`).test(alias),
    `${name} alias must have a visible English fallback link.`);
  check(!/<form\b|\bhreflang=/.test(alias), `${name} alias must not contain forms or hreflang alternates.`);
}

check(agent.includes("<title>Jin AI for agents | Product facts and status</title>"),
  "Agent page must use the approved title.");
check(count(agent, /<link rel="canonical" href="https:\/\/jinai\.md\/">/g) === 1, "Agent page must have one root canonical.");
check(count(agent, /<link rel="alternate" type="application\/json" href="https:\/\/jinai\.md\/agent\/content\.json">/g) === 1, "Agent page must advertise structured JSON once.");
check(count(agent, /<meta name="robots" content="index,follow,max-snippet:-1">/g) === 1, "Agent page must remain crawlable.");
check(agent.includes('data-content-version="2.0"'), "Agent page is not generated from content version 2.0.");

check(robots.replaceAll("\r\n", "\n") === `User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: Bingbot
Allow: /

User-agent: *
Allow: /

Sitemap: https://jinai.md/sitemap.xml
`, "robots.txt policy has drifted.");

const sitemapPageUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const sitemapUrls = [...sitemapPageUrls].sort();
check(JSON.stringify(sitemapUrls) === JSON.stringify(
  [...pagePairs.flatMap(([route]) => [`https://jinai.md/${route}`, `https://jinai.md/ja/${route}`]),
    "https://jinai.md/ja/phone/", "https://jinai.md/phone/"].sort()),
  "Sitemap must contain the twelve paired content URLs and both Jin Phone landing pages, without redirects or private application routes.");
const sitemapMaxLastmod = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
for (const [, entry] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const url = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
  const lastmods = [...entry.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)];
  const lastmod = lastmods[0]?.[1] ?? "";
  const timestamp = Date.parse(`${lastmod}T00:00:00Z`);
  check(lastmods.length === 1 && /^\d{4}-\d{2}-\d{2}$/.test(lastmod) &&
    Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === lastmod &&
    lastmod <= sitemapMaxLastmod,
    `${url} sitemap lastmod must be a valid YYYY-MM-DD date, at most one day after today's UTC date.`);
}
check(!llms.includes(".md)"), "llms.txt must not link to Markdown mirrors.");
check(llms.startsWith("# Jin AI\n\n> "), "llms.txt must begin with an H1 and blockquote summary.");
check(!/&(?:[a-z][a-z0-9]*|#(?:[xX][0-9a-fA-F]+|[0-9]+));/i.test(llms),
  "llms.txt must contain decoded text, without HTML character references.");
const expectedLlmsPages = `## Pages\n\n${(await Promise.all(sitemapPageUrls.map(async (url) => {
  const page = await text(path.join(...new URL(url).pathname.split("/"), "index.html"));
  const title = page.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = page.match(/<meta name="description" content="([^"]+)">/)?.[1];
  check(title && description, `${url} needs its title and meta description for the LLM page index.`);
  return decodeHtmlReferences(`- [${title}](${url}): ${description}`);
}))).join("\n")}`;
const llmsPages = llms.match(/(?:^|\n\n)(## Pages\n\n[\s\S]*?)(?=\n\n## |$)/)?.[1];
const exactLlmsPages = llmsPages === expectedLlmsPages && count(llms, /^## Pages$/gm) === 1;
check(exactLlmsPages, "llms.txt Pages must list every sitemap URL once, in order, with its exact decoded HTML title and meta description.");
check(!llms.includes("sole canonical product page") && !llms.includes("Canonical indexable URL."),
  "llms.txt must describe the canonical Human pages in the plural.");

const content = JSON.parse(contentJson);
check(content.product.name === "Jin AI", "Structured data product name is invalid.");
check(content.product.status === "building", "Structured data must state the Building status.");
function exactElement(source, tag, value) {
  return [...withoutJapanesePhrases(source).matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "g"))]
    .filter(([, inner]) => inner === value).length === 1;
}
const homeSection = (source, id) =>
  source.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>([\\s\\S]*?)</section>`))?.[1] || "";
const homeSteps = [
  ["Find the right person", "Jin reads your company, then finds the companies, departments and people your offer fits. Every fact keeps its source."],
  ["Learn what they care about", "Jin reads what each company says in public about its goals and plans, and what the person has said in interviews and talks."],
  ["Find a reason to reach out now", "A new role, funding, hiring or an upcoming event. Jin holds a lead until there is a timely reason, then drafts a short email or letter, or suggests a gift or an event, for you to approve."],
  ["Learn from results", "You record replies and meetings. Jin keeps what worked, stops what didn't, and turns the next meeting or call into a task for you."]
];
const homeCopy = [
  ["English", home, [
    ["problem", "h2", "AI can send more emails. It can't earn trust."],
    ["problem", "li", "Research, lead lists, CRM and email sit in different tools, and someone has to tie them together."],
    ["problem", "li", "Finding the right person, and a good reason to write to them, still eats up the week."],
    ["problem", "li", "Asking AI to write more emails is easy. Knowing who to write to, and why now, is not."],
    ["solution", "h2", "Agents do the groundwork. People build trust with potential customers."],
    ["solution", "p", "Jin works out who to contact, when, and what they care about, then drafts outreach that cites its sources. Your team meets potential customers and builds the relationship."],
    ["how", "h3", "Find the right person"],
    ["how", "p", "Tell Jin who you want to reach. It finds the companies and people your offer fits."],
    ["how", "li", "The right company, department and person"],
    ["how", "li", "A timely reason to reach out"],
    ["how", "li", "A source for every lead"],
    ["how", "h3", "Write to each person"],
    ["how", "p", "The letter agent reads what the person has said in public and writes about what they care about."],
    ["how", "li", "Checks the address and the recipient"],
    ["how", "li", "Cites the sources it read"],
    ["how", "li", "Printed and mailed only after you approve"],
    ["how", "h3", "Follow up with a gift"],
    ["how", "p", "For people you have met, the gift agent suggests a thank-you gift that fits what they talk about at work."],
    ["how", "li", "Uses only public, professional sources"],
    ["how", "li", "Stays within your gift rules"],
    ["how", "li", "You place the order yourself"],
    ["how", "h3", "Meet them at the right event"],
    ["how", "p", "The event agent finds events where your buyers will be, so your team can meet them in person."],
    ["how", "li", "Finds events that fit your target"],
    ["how", "li", "Ranks who to talk to there"],
    ["how", "li", "Your team does the talking"],
    ["how", "a", "See how it works"],
    ["plays", "h2", "What would you ask Jin first?"],
    ["plays", "p", "Example requests, grouped by the reason to reach out."],
    ["plays", "button", "New role"],
    ["plays", "button", "Funding"],
    ["plays", "button", "Hiring"],
    ["plays", "button", "Event"],
    ["plays", "h3", "Someone just took the job"],
    ["plays", "p", "New leaders review how things are done. Reach them while they are still deciding."],
    ["plays", "strong", "Find leads"],
    ["plays", "span", "Find heads of marketing who recently joined a B2B SaaS company."],
    ["plays", "strong", "Read up"],
    ["plays", "span", "Summarize what this person has said in interviews about their plans, with sources."],
    ["plays", "strong", "Write"],
    ["plays", "span", "Write a one-page letter that congratulates them and speaks to what they care about."],
    ["plays", "h3", "A company just raised money"],
    ["plays", "p", "The announcement often says where the money will go. Start from there."],
    ["plays", "strong", "Find leads"],
    ["plays", "span", "Find B2B companies that recently announced a funding round."],
    ["plays", "strong", "Read up"],
    ["plays", "span", "Find what they said they will invest in, and link the announcement."],
    ["plays", "strong", "Write"],
    ["plays", "span", "Draft a short email that starts from that plan."],
    ["plays", "h3", "A team is growing"],
    ["plays", "p", "Job posts show what a team is trying to fix right now."],
    ["plays", "strong", "Find leads"],
    ["plays", "span", "Find companies hiring for inside sales."],
    ["plays", "strong", "Read up"],
    ["plays", "span", "Read the job post and list the problems it points to."],
    ["plays", "strong", "Write"],
    ["plays", "span", "Draft an email about the reason they are hiring."],
    ["plays", "h3", "You will be in the same room"],
    ["plays", "p", "A conversation in person is where trust starts. Go in knowing who to meet."],
    ["plays", "strong", "Find events"],
    ["plays", "span", "Find upcoming events where heads of marketing will be."],
    ["plays", "strong", "Pick people"],
    ["plays", "span", "Rank the speakers we should talk to, and say why."],
    ["plays", "strong", "Follow up"],
    ["plays", "span", "Suggest a thank-you gift for the person I met, within our budget."],
    ["data", "h2", "Nothing goes out until you approve it."],
    ["data", "p", "Jin uses only the sources and tools your company connects. Every email is approved by a person before it is sent, with a daily sending limit and an opt-out line in every message."],
    ["data", "p", "It is never used to train AI models."],
    ["data", "a", "Security and data &rarr;"],
    ["faq", "h2", "A few things people ask first"],
    ["faq", "summary", "Does Jin send anything on its own?"],
    ["faq", "p", "No. Every email is approved by a person before it is sent. Sending has a daily limit, and every message has an opt-out line."],
    ["faq", "summary", "What does Jin connect to?"],
    ["faq", "p", "Your work email for sending approved messages, your calendar and contacts, documents you share, and your CRM. Jin does not sign in to LinkedIn or post on social networks."],
    ["faq", "summary", "Where do leads come from?"],
    ["faq", "p", "Public company pages, job posts, news, event speaker lists and people you already know. Every lead keeps the source for each fact."],
    ["faq", "summary", "Where does the data live?"],
    ["faq", "p", "Jin AI keeps each company's data separate. What Jin reads is used only to do that company's work and is never used to train AI models."],
    ["faq", "summary", "Is Jin AI available now?"],
    ["faq", "p", "Jin AI is in private beta. We are working through the waitlist."]
  ]],
  ["Japanese", japanese, [
    ["problem", "h2", "AIでメールは増やせる。でも、信頼はつくれない"],
    ["problem", "li", "調査、リスト作り、CRM、メールがばらばらのツールにあり、つなぐのは人の手作業"],
    ["problem", "li", "正しい相手と、連絡する理由を探すだけで、毎週の時間が消えていく"],
    ["problem", "li", "AIに文面を書かせるのは簡単。でも、誰に、なぜ今送るのかは分からない"],
    ["solution", "h2", "調べるのはJin。見込み客との信頼を築くのは、人。"],
    ["solution", "p", "誰に、いつ、何を伝えるべきかをJinが調べ、出典つきで文面を用意します。見込み客と会って話し、関係を築くのは、あなたのチームです。"],
    ["how", "h3", "届けるべき相手を見つける"],
    ["how", "p", "届けたい相手を伝えると、提案が合う会社と担当者をJinが探します。"],
    ["how", "li", "会社、部署、担当者まで特定"],
    ["how", "li", "いま連絡する理由つき"],
    ["how", "li", "すべてのリードに出典"],
    ["how", "h3", "一人ひとりに手紙を書く"],
    ["how", "p", "手紙のエージェントが、本人が公開の場で話したことを読み、その人の関心に沿った手紙を書きます。"],
    ["how", "li", "宛先と担当者を確認"],
    ["how", "li", "読んだ情報の出典つき"],
    ["how", "li", "印刷と郵送は、承認してから"],
    ["how", "h3", "ギフトでフォローする"],
    ["how", "p", "会ったことのある相手に、仕事での関心に合ったお礼の品を提案します。"],
    ["how", "li", "公開された仕事上の情報だけを使用"],
    ["how", "li", "ギフトのルールの範囲で提案"],
    ["how", "li", "注文するのは、あなた自身"],
    ["how", "h3", "イベントで会う"],
    ["how", "p", "イベントのエージェントが、ターゲットが集まる場を見つけます。会いに行くのは、チームの人です。"],
    ["how", "li", "ターゲットに合うイベントを調査"],
    ["how", "li", "話すべき相手に優先順位"],
    ["how", "li", "会って話すのは、チームの人"],
    ["how", "a", "仕組みを見る"],
    ["plays", "h2", "最初に、何を頼みますか？"],
    ["plays", "p", "連絡するきっかけごとの、頼み方の例です。"],
    ["plays", "button", "新しい役職"],
    ["plays", "button", "資金調達"],
    ["plays", "button", "採用"],
    ["plays", "button", "イベント"],
    ["plays", "h3", "着任したばかりの責任者へ"],
    ["plays", "p", "新しい責任者は、やり方を見直しているところです。決まる前に、最初の連絡を届けます。"],
    ["plays", "strong", "リードを探す"],
    ["plays", "span", "最近着任した、B2B SaaS企業のマーケティング責任者を探して。"],
    ["plays", "strong", "下調べをする"],
    ["plays", "span", "この人がインタビューで話した計画を、出典つきでまとめて。"],
    ["plays", "strong", "手紙を書く"],
    ["plays", "span", "着任のお祝いと、関心に沿った話を1枚の手紙にして。"],
    ["plays", "h3", "資金調達を発表した会社へ"],
    ["plays", "p", "発表文には、これから何に投資するかが書かれていることがあります。そこから話を始めます。"],
    ["plays", "strong", "リードを探す"],
    ["plays", "span", "最近、資金調達を発表したB2B企業を探して。"],
    ["plays", "strong", "下調べをする"],
    ["plays", "span", "何に投資すると言っているか、発表文のリンクつきで調べて。"],
    ["plays", "strong", "メールを書く"],
    ["plays", "span", "その計画から始まる、短いメールを下書きして。"],
    ["plays", "h3", "人を増やしている会社へ"],
    ["plays", "p", "求人票を読むと、そのチームがいま何を解決したいのかが見えてきます。"],
    ["plays", "strong", "リードを探す"],
    ["plays", "span", "インサイドセールスを募集している会社を探して。"],
    ["plays", "strong", "下調べをする"],
    ["plays", "span", "求人票から、いま困っていそうなことを書き出して。"],
    ["plays", "strong", "メールを書く"],
    ["plays", "span", "募集の背景に触れたメールを下書きして。"],
    ["plays", "h3", "同じ会場にいる人へ"],
    ["plays", "p", "信頼は、会って話すところから始まります。誰に会うかを決めてから行けます。"],
    ["plays", "strong", "イベントを探す"],
    ["plays", "span", "マーケティング責任者が集まる、近日開催のイベントを探して。"],
    ["plays", "strong", "相手を選ぶ"],
    ["plays", "span", "登壇者の中から話すべき人に順位をつけて、理由も教えて。"],
    ["plays", "strong", "お礼をする"],
    ["plays", "span", "会った人へのお礼の品を、予算内で提案して。"],
    ["data", "h2", "承認するまで、何も送られません"],
    ["data", "p", "Jinが使うのは、会社が接続した情報源とツールだけです。メールは人が承認してから送信され、1日の送信数には上限があり、すべてのメッセージに配信停止の案内がつきます。"],
    ["data", "p", "お客様のデータをAIモデルの学習に使うことはありません。"],
    ["data", "a", "セキュリティを見る &rarr;"],
    ["faq", "h2", "はじめによく聞かれること"],
    ["faq", "summary", "Jinが勝手に送ることはありますか？"],
    ["faq", "p", "ありません。メールは、人が承認してから送信されます。1日の送信数には上限があり、すべてのメッセージに配信停止の案内がつきます。"],
    ["faq", "summary", "何とつながりますか？"],
    ["faq", "p", "承認したメールを送るための会社のメール、カレンダーと連絡先、共有した文書、CRMです。LinkedInへのログインや、SNSへの投稿はしません。"],
    ["faq", "summary", "リードはどこから見つけますか？"],
    ["faq", "p", "会社の公開ページ、求人、ニュース、イベントの登壇者一覧、すでに知っている人です。どのリードにも、事実ごとの出典が残ります。"],
    ["faq", "summary", "データはどう扱われますか？"],
    ["faq", "p", "会社ごとに分けて保管します。Jinが読んだ情報は、その会社の仕事のためだけに使い、AIモデルの学習には使いません。"],
    ["faq", "summary", "いま使えますか？"],
    ["faq", "p", "プライベートベータとして提供しています。ウェイトリストの方から順にご案内しています。"]
  ]]
];
for (const [language, source, entries] of homeCopy) {
  for (const [id, tag, value] of entries) {
    const wanted = entries.filter(entry => entry[0] === id && entry[1] === tag && entry[2] === value).length;
    const found = [...withoutJapanesePhrases(homeSection(source, id)).matchAll(new RegExp(`<${tag}\\b[^>]*>([^<]*)</${tag}>`, "g"))]
      .filter(([, inner]) => inner === value).length;
    check(found === wanted, `${language} home ${id} must use the approved ${tag} exactly ${wanted} time(s): ${value}`);
  }
  for (const id of ["problem", "solution", "how", "plays", "data", "faq"]) {
    const section = homeSection(source, id);
    const plain = withoutJapanesePhrases(section).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const expected = entries.filter(entry => entry[0] === id).map(entry => entry[2]);
    if (id === "how") {
      // The agent numbers are decorative and hidden from assistive technology.
      check(section.match(/<span class="agent-number" aria-hidden="true">0[1-4]<\/span>/g)?.length === 4, `${language} agents must be numbered 01 to 04.`);
    }
    if (id === "faq") expected.unshift(language === "English" ? "Questions" : "よくある質問");
    check(plain.replace(id === "how" ? /\b0[1-4] /g : /$^/, "") === expected.join(" "),
      `${language} ${id} must contain only the complete approved text, in order, without extra paragraphs or labels.`);
  }
  check(count(homeSection(source, "how"), /<li class="agent-row"/g) === 4 && count(homeSection(source, "how"), /<li>/g) === 12 &&
    ["problem", "solution", "data", "how"].every(id => !/<(?:svg|button|iframe)\b/.test(homeSection(source, id))) &&
    !/problem\.js|data-problem|data-solution/.test(source),
    `${language} home sections must retain four agents with three points each and no retired interactive figures or controller.`);
  check(!source.includes("control.webp") &&
    !/<(?:img|picture|figure)\b|\bclass="[^"]*\bsection-figure\b/.test(homeSection(source, "data")),
    `${language} home must not contain control.webp or an illustration frame in Trust and control.`);
  check(!/\bid="(?:why|team)"|\b(?:compare|compare-before|compare-after|trust-list|hero-badges)\b|assets\/figures\/(?:today|with-jin|why-jin|team-learning)\.webp/.test(source) &&
    !/<(?:ul|ol|li|h3|img|picture|figure)\b/.test(homeSection(source, "solution")) &&
    !/<(?:p|ol|h3|img|figure)\b/.test(homeSection(source, "problem")) &&
    count(homeSection(source, "problem"), /<li\b/g) === 3 &&
    !/<(?:ul|ol|li)\b/.test(homeSection(source, "data")),
    `${language} home must not restore comparisons, Why Jin, Team learning, four trust promises, badges or retired images.`);
  const heroSection = source.match(/<section class="hero">([\s\S]*?)<\/section>/)?.[1] || "";
  check(!/Secure|Company-owned|Shared|Up to date|>安全<|>会社のもの<|>共有<|>いつも最新</.test(heroSection),
    `${language} hero must not restore the four retired badges or substitutes.`);
}
for (const [language, page] of [["English", home], ["Japanese", japanese]]) {
  const how = homeSection(page, "how");
  check([...how.matchAll(/<li class="agent-row" data-demo-scene="([^"]+)">/g)].map(([, name]) => name).join() === "leads,letter,gift,event" &&
    ["leads", "letter", "gift", "event"].every(name => how.includes(`poster="/assets/demo/how/how-${name}.webp" aria-hidden="true"`) &&
      how.includes(`src="/assets/demo/how/how-${name}.webm"`) && how.includes(`src="/assets/demo/how/how-${name}.mp4"`)) &&
    count(how, /class="art-window" role="img" aria-label="[^"]+"/g) === 4,
    `${language} agents must keep leads, letter, gift, event order, each with its own named local clip.`);
  const plays = homeSection(page, "plays");
  const names = ["role", "funding", "hiring", "event"];
  check(/<div class="play-tabs" role="tablist" aria-label="[^"]+" hidden>/.test(plays) &&
    [...plays.matchAll(/id="play-tab-(\w+)" aria-controls="play-(\w+)"/g)].map(([, tab, panel]) => tab === panel && tab).join() === names.join() &&
    [...plays.matchAll(/<div class="play-panel" id="play-(\w+)" aria-labelledby="play-tab-(\w+)">/g)].map(([, panel, tab]) => tab === panel && tab).join() === names.join(),
    `${language} example requests need four paired tabs and panels, with every panel readable without JavaScript.`);
  check(count(homeSection(page, "faq"), /<details>\s*<summary>[^<]+<\/summary>\s*<p>[^<]+<\/p>\s*<\/details>/g) === 5,
    `${language} home must keep five native question disclosures, all closed at first.`);
  check(!/assets\/figures\//.test(page), `${language} home must not load the retired drawings.`);
}
for (const id of ["does-jin-send-without-approval", "what-does-jin-connect-to", "where-do-leads-come-from", "where-does-the-data-live", "is-jin-ai-available"]) {
  const { question, answer } = content.direct_answers.find(item => item.id === id);
  check(exactElement(homeSection(home, "faq"), "summary", question) && exactElement(homeSection(home, "faq"), "p", answer),
    `Home question ${id} must match the published direct answer.`);
}
check(JSON.stringify(content.problem) === JSON.stringify({ headline: homeCopy[0][2][0][2] }) &&
  JSON.stringify(content.solution) === JSON.stringify({
    status: "building",
    headline: homeCopy[0][2].find(([id, tag]) => id === "solution" && tag === "h2")[2],
    description: homeCopy[0][2].find(([id, tag]) => id === "solution" && tag === "p")[2]
  }) && content.how_it_works.headline === "From the right person to a real conversation." &&
  JSON.stringify(content.how_it_works.steps) === JSON.stringify(homeSteps.map(([name, description]) => ({ name, description }))) &&
  JSON.stringify(content.data_principles) === JSON.stringify({
    headline: "Nothing goes out until you approve it.",
    introduction: "Jin uses only the sources and tools your company connects. Every email is approved by a person before it is sent, with a daily sending limit and an opt-out line in every message.",
    model_training: "It is never used to train AI models."
  }),
  "Home facts must match every approved sentence and four steps without retired fields.");
const featureCopy = [
  [
    "leads",
    0,
    "Find the right person",
    "届けるべき相手を見つける",
    "Tell Jin who you want to reach. It finds the right company and person, notes a timely reason to reach out, such as a new role or a talk they gave, and keeps a source for every lead.",
    "届けたい相手を伝えると、合う会社と担当者を探し、新しい役職や登壇など、いま連絡する理由を添えます。どのリードにも出典が残ります。",
    "Jin finds the right people and a reason to reach out now",
    "Jinが届けるべき相手と、いま連絡する理由を探す画面"
  ],
  [
    "letter",
    0,
    "Write to each person",
    "一人ひとりに手紙を書く",
    "The letter agent finds the address and the right person, reads what they said in public, and writes about what they care about. The letter is printed and mailed only after you approve it.",
    "手紙のエージェントが、宛先と担当者を調べ、本人が公開の場で話したことを読み、その人の関心に沿った手紙を書きます。印刷と郵送は、あなたが承認してからです。",
    "A letter waiting for approval",
    "承認を待つ手紙の画面"
  ],
  [
    "gift",
    0,
    "Follow up with a gift",
    "ギフトでフォローする",
    "For people you have met, the gift agent suggests a thank-you gift based on what they said in public and within your gift rules. You place the order yourself.",
    "会ったことのある相手に、公開された仕事上の発言をもとに、ギフトのルールに沿ったお礼の品を提案します。注文はあなた自身が行います。",
    "Gift ideas for a person you met",
    "会った相手へのギフト案の画面"
  ],
  [
    "event",
    1,
    "Meet them at the right event",
    "イベントで会う",
    "The event agent finds events where your buyers will be and ranks who to talk to there. A person on your team goes, listens and builds the relationship.",
    "イベントのエージェントが、ターゲットが集まるイベントを見つけ、話すべき相手に優先順位をつけます。会って話し、関係を築くのは、チームの人です。",
    "Who to talk to at an event",
    "イベントで話す相手の画面"
  ]
];
check(JSON.stringify(content.how_it_works?.features) === JSON.stringify(featureCopy.map(f => ({ name: f[2], description: f[4] }))),
  "How it works facts must list the four GTM agent rows.");
for (const [ja, page] of [[false, howPage], [true, japaneseHow]]) {
  const heading = ja ? "仕組み" : "How it works";
  const introduction = ja ? "相手の調査と、一人ひとりへの連絡の準備はJinのエージェントが進め、見込み客との信頼づくりはチームが担います。" : "Jin's agents research the right people and prepare each touch. Your team builds trust with potential customers.";
  const top = page.match(/<section class="hero how-hero">([\s\S]*?)<\/section>/)?.[1] || "";
  check(exactElement(top, "h1", heading) && exactElement(top, "p", introduction) &&
    count(top, /<p\b/g) === 1 && !top.includes("mono-label"),
    "How it works must show its heading once, followed by its exact introduction.");
  if (!ja) check(content.how_it_works?.introduction === introduction, "How it works facts must match the approved introduction.");
}
const closingCopy = "Spend your time with people, not research";
const japaneseClosingCopy = "調べる時間を、人と会う時間に。";
const homeClosingCopy = "Let's find the right people together.";
const japaneseHomeClosingCopy = "届けるべき相手を、一緒に見つけましょう。";
// Company page: H1 then the company overview table, no mission lead (Yu, 2026-12-11).
for (const [ja, page] of [[false, company], [true, japaneseCompany]]) {
  const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || "";
  check(exactElement(main, "h1", ja ? "会社概要" : "Company overview") && !main.includes('class="mono-label"') &&
    !main.includes('class="article-lead"') &&
    /<h1>[^<]+<\/h1>\s*<dl class="company-facts">/.test(main),
    "Company must show one H1 directly followed by the company overview table, without a repeated label.");
}
for (const [page, date, sections] of [
  [privacy, "Last updated: October 21, 2026", [
    ["What we collect", "When you join the waitlist, we collect your first and last name, work email, job title and company. If you also request a demo, we collect your phone number, industry, company size and country. We use your phone number only to arrange your demo. We also record when each request was made and whether its confirmation email was sent."],
    ["How we use it", "We use waitlist details to send confirmation and access updates. If you request a demo, we use your details to reply, arrange a time and follow up about that request. We do not sell your information, share it for advertising or use it to train AI models."],
    ["Who processes it for us", "We use Google (Google Apps Script, Google Sheets and Gmail) to store waitlist signups and demo requests and send confirmations, GitHub to host the site, and Cloudflare to count visits. We use Cal.com for demo booking. Opening the booking link sends Cal.com your prefilled name and email; when you book, it also receives your chosen time. These providers may process information outside your country."],
    ["Cookies and Do Not Track", "jinai.md does not use cookies. The separate booking page on cal.com may use cookies. We do not track you across other websites, so we do not respond differently to Do Not Track signals."],
    ["How long we keep it", "We keep waitlist details while we send access updates, and demo request details for as long as needed to reply and follow up. You can ask us to delete them sooner."]
  ]],
  [japanesePrivacy, "最終更新日: 2026 年 10 月 21 日", [
    ["お預かりする情報", "ウェイトリストに登録するとき、姓名、会社のメールアドレス、役職、会社名をお預かりします。デモもお申し込みいただく場合は、電話番号、業種、従業員数、国もお預かりします。電話番号は、デモの日程調整のためだけに使います。あわせて、それぞれのお申し込みの日時と、確認メールを送れたかどうかを記録します。"],
    ["利用目的", "ウェイトリストの情報は、登録確認とご案内のために使います。デモをお申し込みいただいた場合は、返信、日程調整、そのお申し込みについてのご連絡に使います。情報を販売したり、広告のために提供したり、AI モデルの学習に使ったりすることはありません。"],
    ["取り扱いを委託している事業者", "ウェイトリスト登録とデモのお申し込みの保存、確認メールの送信には Google（Google Apps Script、Google スプレッドシート、Gmail）を、サイトの公開には GitHub を、閲覧数の集計には Cloudflare を使っています。デモの予約には Cal.com を使っています。予約リンクを開くと、入力済みの姓名とメールアドレスが Cal.com に送られ、予約すると、選んだ日時も送られます。これらの事業者は、お客様のお住まいの国の外で情報を取り扱うことがあります。"],
    ["Cookie と Do Not Track", "jinai.md は Cookie を使っていません。別のサイトである cal.com の予約ページでは、Cookie が使われることがあります。ほかのサイトをまたいでお客様を追跡しないため、Do Not Track の信号によって動きを変えることはありません。"],
    ["保存する期間", "ウェイトリストの情報はご案内に必要な間、デモのお申し込みの情報は返信とその後のご連絡に必要な間だけ保存します。ご依頼があれば、それより前に削除します。"]
  ]]
]) {
  check(exactElement(page, "p", date), "Privacy must use the R13e approval date.");
  for (const [heading, paragraph] of sections) {
    check(withoutJapanesePhrases(page).includes(`<h2>${heading}</h2>\n<p>${paragraph}</p>`),
      `Privacy must put the exact waitlist/demo and booking disclosure under ${heading}.`);
  }
}
for (const [page, heading] of [[home, homeClosingCopy], [japanese, japaneseHomeClosingCopy],
  [howPage, closingCopy], [japaneseHow, japaneseClosingCopy]]) {
  const closing = page.match(/<section class="(?:demo|closing-cta)"[^>]*>([\s\S]*?)<\/section>/)?.[1] || "";
  check(exactElement(closing, "h2", heading),
    "Home and companion closing headings must match their approved copy exactly once.");
}
const removedScreenCaptionClass = ["screen", "caption"].join("-");
for (const [ja, source] of [[false, howPage], [true, japaneseHow]]) {
  const label = ja ? "Japanese" : "English";
  check(!source.includes(removedScreenCaptionClass) && !/<figcaption\b/i.test(source),
    `${label} How it works must not contain screen captions or figcaption elements.`);
  const groupHeadings = ja ? [["groundwork","エージェントが下準備"],["people","信頼は人がつくる"]] : [["groundwork","Agents do the groundwork"],["people","People build the trust"]];
  const blocks = [...source.matchAll(/<section class="section workflow" id="(groundwork|people)" aria-labelledby="([^"]+)">([\s\S]*?)<\/section>/g)];
  check(blocks.length === 2 && blocks.map(b => b[1]).join() === "groundwork,people" &&
    blocks.every((b, index) => b[3].includes(`<h2 class="how-audience" id="${b[1]}-heading">${groupHeadings[index][1]}</h2>`) &&
      count(b[3], /class="feature-row"/g) === [3, 1][index]) &&
    !/harness-steps|section-head split|<ol\b|>0[1-4]<|harness-note|workflow-cursor|screen-camera/.test(source),
    `${label} How it works needs three agent rows then one team row, without the retired harness note or screen camera.`);
  const rows = [...source.matchAll(/<li class="feature-row" data-demo-scene="([^"]+)">([\s\S]*?)<\/li>/g)];
  check(rows.length === 4 && count(source, /<figure class="demo-stage">/g) === 4 && !/<figure class="demo-stage" hidden>/.test(source),
    `${label} How it works needs four visible clip stages.`);
  featureCopy.forEach((f, index) => {
    const body = rows[index]?.[2] || "";
    const [scene] = f;
    check(rows[index]?.[1] === scene &&
      body.includes(`<div class="feature-copy"><h3>${f[ja ? 3 : 2]}</h3><p>${f[ja ? 5 : 4]}</p></div>`) &&
      body.includes(`<div class="screen" role="img" aria-label="${f[ja ? 7 : 6]}">`) &&
      body.includes('<div class="demo-window">') && count(body, /<figure\b/g) === 1 &&
      body.includes(`<video class="screen-clip" muted loop playsinline preload="none" width="1280" height="720" poster="/assets/demo/how/how-${scene}.webp" aria-hidden="true">`) &&
      body.includes(`<source src="/assets/demo/how/how-${scene}.webm" type="video/webm">\n                <source src="/assets/demo/how/how-${scene}.mp4" type="video/mp4">`) &&
      !/\sautoplay|\scontrols|<img\b|<iframe\b|<svg\b/.test(body),
      `${label} ${scene} needs its exact title, description, label and one muted local clip with poster, without autoplay or controls.`);
  });
  check(count(source, /<script type="module" src="\/workflow.js"><\/script>/g) === 1,
    `${label} How it works must load the shared clip controller once.`);
}
for (const [source, target] of [[harness, "/how-it-works/"], [japaneseHarness, "/ja/how-it-works/"]]) {
  check(source.includes(`<meta http-equiv="refresh" content="0; url=${target}">`) &&
    source.includes(`<link rel="canonical" href="https://jinai.md${target}">`) &&
    source.includes('<meta name="robots" content="noindex,follow">') &&
    source.includes(`<a href="${target}">`) && !/<(?:main|header|footer|script)\b|\bhreflang=/.test(source) &&
    source.length < 700,
    "Retired harness routes must be tiny noindex compatibility redirects to How it works.");
}
for (const [file, source] of [...englishPages, ...pagePairs.map(([route, , source]) => ["ja/" + route, source]), ["agent/", agent]]) {
  check(!source.includes("resources/ai-harness/"),
    `${file} must not link or advertise hreflang to a retired harness article.`);
}
for (const [page, source] of [["Root", home], ["How it works", howPage], ["Security", security]]) {
  const visibleCopy = source.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]*>/g, " ").replaceAll("Next week works well.", "");
  check(!/\bclass="[^"]*\b(?:st|harness-status)\b/.test(source) &&
    !/\b(?:Live|Building|Next|Beta)\b|Claude Code first/.test(visibleCopy),
    `${page} must not show status labels or the retired Claude Code first sentence.`);
  check(!/demo-employee-categories\.webp|demo-admin-by-role\.webp/.test(source),
    `${page} must not reference the retired demo screens.`);
}
const howTitle = "How it works | Jin AI";
const howDescription = "How Jin AI's agents research the right people and prepare each touch, while your team builds trust with potential customers.";
check(howPage.includes(`<title>${howTitle}</title>`) &&
  count(howPage, /<h1>/g) === 1 && howPage.includes("<h1>How it works</h1>") &&
  howPage.includes("<main>") && howPage.includes("</main>"),
  "The companion page must have its approved title, H1 and main landmark.");
for (const [attribute, name] of [["property", "og:title"], ["name", "twitter:title"]]) {
  check(howPage.includes(`<meta ${attribute}="${name}" content="${howTitle}">`),
    `The companion page must use the approved ${name}.`);
}
for (const [attribute, name] of [["name", "description"], ["property", "og:description"], ["name", "twitter:description"]]) {
  check(howPage.includes(`<meta ${attribute}="${name}" content="${howDescription}">`),
    `The companion page must use the approved ${name}.`);
}
// How it works and Security keep their own data promises until they are rewritten for the proactive pitch.
const companionDataPrinciples = {
  headline: "Nothing goes out until you approve it",
  items: ["Every email, letter and gift waits for a person's approval.","Jin does not sign in to LinkedIn or post on social networks.","Jin AI itself never trains on your data."]
};
check(howPage.includes(`<h2 class="h2">${companionDataPrinciples.headline}</h2>`) &&
  companionDataPrinciples.items.every((item) => howPage.includes(`<li>${item}</li>`)) &&
  howPage.includes('<a class="btn btn-p" href="../#demo">Join the waitlist</a>'),
  "The companion page must include all data promises and the demo CTA.");
check(!/plugin-screen\.png|personal MCP|your own memory|#waitlist|Join &rarr;/.test(howPage),
  "The companion page must not publish the retired consumer copy or CTA.");
const closingBand = howPage.match(/<section class="closing-cta" aria-labelledby="closing-heading">([\s\S]*?)<\/section>/)?.[1] || "";
check(closingBand.includes('<div class="wrap">') &&
  closingBand.includes(`<h2 id="closing-heading">${closingCopy}</h2>`) &&
  count(closingBand, /<(?:a|button)\b/g) === 1 &&
  closingBand.includes('<a class="btn btn-p" href="../#demo">Join the waitlist</a>') &&
  count(howPage, /class="closing-cta"/g) === 1 &&
  howPage.indexOf('class="closing-cta"') > howPage.indexOf('id="data"'),
  "How it works must end with the closing band and exactly one primary demo button.");
check(howPage.includes('<a class="text-link read-more" href="../security/">Security &amp; data &rarr;</a>'),
  "The companion promise band must link to Security & data.");

const securityTitle = "Security &amp; data | Jin AI";
const securityDescription = "How Jin AI keeps each company's data separate, what waits for your approval, and what Jin does not do.";
check(security.includes('<html lang="en">') &&
  security.includes(`<title>${securityTitle}</title>`) &&
  count(security, /<h1\b/g) === 1 &&
  security.includes("<h1>You decide what goes out</h1>") &&
  security.includes('<p class="mono-label">Security</p>') &&
  security.includes('<main>'),
  "Security must have its approved title, English language, H1, label and main.");
check(count(security, /<link\b[^>]*\brel="canonical"/g) === 1 &&
  security.includes('<link rel="canonical" href="https://jinai.md/security/">') &&
  security.includes('<meta property="og:url" content="https://jinai.md/security/">') &&
  security.includes('<meta name="robots" content="index,follow,max-image-preview:large">'),
  "Security must be indexable and self-canonical.");
for (const [attribute, name, value] of [
  ["property", "og:type", "website"], ["property", "og:site_name", "Jin AI"],
  ["property", "og:title", securityTitle], ["name", "twitter:title", securityTitle],
  ["name", "description", securityDescription], ["property", "og:description", securityDescription],
  ["name", "twitter:description", securityDescription], ["name", "twitter:card", "summary_large_image"],
  ["property", "og:image", "https://jinai.md/shots/og-b2b.png"],
  ["name", "twitter:image", "https://jinai.md/shots/og-b2b.png"],
  ["property", "og:image:width", "1200"], ["property", "og:image:height", "630"],
  ["property", "og:image:alt", "Jin AI"],
  ["name", "twitter:image:alt", "Jin AI"]
]) {
  check(security.includes(`<meta ${attribute}="${name}" content="${value}">`),
    `Security must have the approved ${name}.`);
}
const securityHead = security.match(/<head>([\s\S]*?)<\/head>/)?.[1] || "";
check(count(securityHead, /\bhreflang=/g) === 3, "Security needs exactly three hreflang alternates.");
for (const alternate of ["en", "ja", "x-default"]) {
  check(securityHead.includes(`<link rel="alternate" hreflang="${alternate}" href="https://jinai.md/${alternate === "ja" ? "ja/" : ""}security/">`),
    `Security must have the ${alternate} alternate.`);
}
const securitySections = [...security.matchAll(/<section class="section security-section" aria-labelledby="([^"]+)">([\s\S]*?)<\/section>/g)];
const securityCopy = [
  [
    "separation-heading",
    "Data separation",
    [
      "Each company's data is kept separate.",
      "Connection keys are encrypted for each workspace and never shown again.",
      "Only workspace owners manage connections."
    ]
  ],
  [
    "approval-heading",
    "Approval before anything goes out",
    [
      "Every email is approved by a person before it is sent, one at a time or as a batch reviewed on one screen.",
      "Email sending starts paused, with a daily limit and set sending hours.",
      "Every email has an opt-out line, and people who opt out are not contacted again.",
      "Letters are mailed only after you approve them, and you place gift orders yourself."
    ]
  ],
  [
    "limits-heading",
    "What Jin AI does not do",
    [
      "Jin AI does not sign in to LinkedIn or post, follow or message there.",
      "Jin AI never records your screen.",
      "Jin AI itself never trains on your data."
    ]
  ]
];
check(securitySections.length === 3 && securityCopy.every(([id, heading, items], index) =>
  securitySections[index]?.[1] === id &&
  securitySections[index]?.[2].includes(`<h2 id="${id}">${heading}</h2>`) &&
  securitySections[index]?.[2].includes('class="wrap security-split"') &&
  securitySections[index]?.[2].includes('class="security-items"') &&
  JSON.stringify([...securitySections[index][2].matchAll(/<li>([^<]+)<\/li>/g)].map((match) => match[1])) === JSON.stringify(items)),
  "Security must show the three summary/item sections with only the approved copy.");
check(!/Parts marked confidential|tools you approve|Decide what can move|\b04\b|\bSOC\b|\bISO\b|certif|enterprise.grade/i.test(security.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || ""),
  "Security must not claim step 04 approval behavior or certifications.");
const securityContact = security.match(/<div class="security-contact">([\s\S]*?)<\/main>/)?.[1] || "";
check(securityContact.includes(`<p>Questions about security? Email ${emailComponent()}. You can also join the waitlist and then request a demo.</p>`) &&
  securityContact.includes('<a class="btn btn-p" href="../#demo">Join the waitlist</a>') &&
  count(securityContact, /class="btn /g) === 1 && !/closing-cta/.test(security),
  "Security must use its separate wide contact band, not the How it works closing band.");
const japaneseSecurityContact = japaneseSecurity.match(/<div class="security-contact">([\s\S]*?)<\/main>/)?.[1] || "";
check(japaneseSecurityContact.includes(`<p>セキュリティについてのご質問は、${emailComponent(true)} までご連絡ください。ウェイトリストに登録後、デモもお申し込みいただけます。</p>`) &&
  japaneseSecurityContact.includes('<a class="btn btn-p" href="/ja/#demo">ウェイトリストに登録</a>'),
  "Japanese Security must show the exact R13e contact band and waitlist action.");
for (const [ja, page] of [[false, company], [true, japaneseCompany]]) {
  const facts = page.match(/<dl class="company-facts">([\s\S]*?)<\/dl>/)?.[1] || "";
  check(facts.includes(`<dt>${ja ? "連絡先" : "Contact"}</dt><dd>${emailComponent(ja)}</dd>`),
    "Company overview must list the contact email with its copy button.");
}

function normalizedLandmark(source, landmark, baseUrl) {
  return (source.match(new RegExp(`<${landmark}>([\\s\\S]*?)<\\/${landmark}>`))?.[1] || "")
    .replace(/<nav class="language-switch" aria-label="(?:Language|言語)">[\s\S]*?<\/nav>/g, "LANGUAGE_SWITCH")
    .replace(/ aria-current="page"| data-pending-page="D2"/g, "")
    .replace(/\b(href|src)="([^"]+)"/g, (_, attribute, url) => `${attribute}="${new URL(url, baseUrl).href}"`)
    .replace(/\s+/g, " ").trim();
}
for (const [route, source] of [
  ["how-it-works", howPage], ["security", security], ["privacy", privacy], ["accessibility", accessibility],
  ["company", company]
]) {
  const baseUrl = `https://jinai.md/${route}/`;
  const stylesheets = [...source.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)]
    .map((match) => new URL(match[1], baseUrl).href);
  check(stylesheets.includes("https://jinai.md/base.css") &&
    stylesheets.includes("https://jinai.md/theme-en.css") &&
    !source.includes('href="../site.css"') &&
    source.includes('family=Inter:wght@400..600&family=JetBrains+Mono:wght@400&display=swap') &&
    !/Source\+Serif|Caveat|Berkeley|Tiempos/.test(source),
    `${route} must use the shared base and English fonts/theme, not legacy styling.`);
  for (const landmark of ["header", "footer"]) {
    check(normalizedLandmark(source, landmark, `https://jinai.md/${route}/`) ===
      normalizedLandmark(home, landmark, "https://jinai.md/"),
    `${route} ${landmark} must match the home component, with route-specific links and current-page states.`);
  }
  check(source.includes('<a class="btn btn-p" href="/#demo">Join the waitlist</a>'),
    `${route} must link its header demo button to the home form.`);
  check(source.includes('<script type="module" src="/nav.js"></script>'),
    `${route} must use the shared accessible navigation script.`);
}

const productLinks = [
  ["Overview", "/", "What Jin AI does for your company."],
  ["How it works", "/how-it-works/", "Agents do the groundwork. People build the trust."],
  ["Agents", "/how-it-works/#groundwork", "Leads, letters, gifts and events."],
  ["Your team", "/how-it-works/#people", "Approve what goes out and meet people."]
];
const navProductLinks = [
  ["Jin AI", "/", "An AI GTM agent for earning trust."],
  ["Jin Phone", "/phone/", "Give your AI a phone number."]
];
const resourceLinks = [
  ["Privacy", "/privacy/", "What we collect and why."],
  ["Accessibility", "/accessibility/", "Our goal and how to report a problem."]
];
for (const [route, source] of englishPages) {
  const header = source.match(/<header>([\s\S]*?)<\/header>/)?.[1] || "";
  const footer = source.match(/<footer>([\s\S]*?)<\/footer>/)?.[1] || "";
  const cleanHeader = header.replace(/ aria-current="page"/g, "");
  check(!/language-switch|\bhreflang=|>EN<|>JA</.test(header),
    `/${route} must not have a header language switch.`);
  check(header.includes('aria-label="Main navigation"') &&
    header.includes('aria-label="Menu" aria-controls="primary-menu" aria-expanded="false"') &&
    header.includes('id="primary-menu"') &&
    header.includes(`<a class="btn btn-p" href="${route ? "/#demo" : "#demo"}">Join the waitlist</a>`),
    `/${route} needs the main navigation, accessible mobile button and primary demo link.`);
  let topLevel = cleanHeader;
  for (const [label, id, items] of [
    ["Product", "product-panel", navProductLinks]
  ]) {
    const panel = cleanHeader.match(new RegExp(`<ul class="nav-panel" id="${id}">([\\s\\S]*?)<\\/ul>`))?.[1] || "";
    check(cleanHeader.includes(`<button class="nav-trigger" type="button" aria-expanded="false" aria-controls="${id}">${label}</button>`) &&
      cleanHeader.includes(`<span class="mobile-group-label">${label}</span>`) &&
      count(panel, /<li>/g) === items.length &&
      items.every(([title, href, description]) =>
        panel.includes(`<li><a href="${href}"><span class="nav-item-title">${title}</span><span class="nav-description">${description}</span></a></li>`)),
      `/${route} needs the complete ${label} panel with exact links and descriptions.`);
    topLevel = topLevel.replace(new RegExp(`<ul class="nav-panel" id="${id}">[\\s\\S]*?<\\/ul>`), "");
  }
  const nav = topLevel.match(/<ul class="navlinks">([\s\S]*?)<\/ul>/)?.[1] || "";
  check(JSON.stringify([...nav.matchAll(/<(?:button|a)\b[^>]*>([^<]+)<\/(?:button|a)>/g)].map(match => match[1])) ===
    JSON.stringify(["Product", "Security", "Contact"]) &&
    [["Security", "/security/"], ["Contact", "/#demo"]].every(([label, href]) =>
      nav.includes(`<a href="${href}">${label}</a>`)),
    `/${route} needs Product, Security and Contact in that order (Company is footer-only since 2026-12-11), with no Resources menu.`);
  check(!/\brole="(?:menu|menuitem)"/.test(header) && !header.includes("Draft copy"),
    `/${route} panels must be plain link lists without draft tags or ARIA menu roles.`);
  const columns = [...footer.matchAll(/<div class="footer-column"><h2>([^<]+)<\/h2>([\s\S]*?)<\/div>/g)];
  const expectedColumns = [
    ["Product", productLinks], ["Legal", resourceLinks],
    ["Company", [["Company", "/company/"], ["Contact", "/#demo"]]],
    ["Connect", [["Discord", communityUrl]]]
  ];
  check(columns.length === 4 && expectedColumns.every(([label, links], index) =>
    columns[index]?.[1] === label &&
    JSON.stringify([...columns[index][2].matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map(match => [match[2], match[1]])) ===
      JSON.stringify(links.map(([title, href]) => [title, href]))),
    `/${route} needs the complete Product, Legal, Company and Connect footer columns.`);
  check(footer.includes("Visits are counted with Cloudflare Web Analytics. No cookies.") &&
    footer.includes("&copy; 2026 Jin AI") &&
    footer.includes('<nav class="language-switch" aria-label="Language"><a href="/" lang="en" hreflang="en" aria-current="page" data-jin-lang="en">English</a> / <a href="/ja/" lang="ja" hreflang="ja" data-jin-lang="ja">日本語</a></nav>'),
    `/${route} needs the analytics, copyright and root English/Japanese footer links.`);
  check(source.includes('<script type="module" src="/nav.js"></script>'),
    `/${route} must load the shared navigation script.`);
}

const homeHead = home.match(/<head>([\s\S]*?)<\/head>/)?.[1] || "";
const languageScriptTag = '<script id="jin-language-choice">';
check(count(home, /<script id="jin-language-choice">/g) === 1 &&
  homeHead.includes(languageScriptTag) &&
  homeHead.indexOf(languageScriptTag) < homeHead.search(/<link\b[^>]*rel="stylesheet"/) &&
  homeHead.includes('if (location.pathname !== "/") return;') &&
  homeHead.includes('localStorage.getItem("jin-lang")') &&
  homeHead.includes('navigator.languages?.[0] || navigator.language') &&
  homeHead.includes('location.replace("/ja/" + location.search + location.hash)') &&
  homeHead.includes("google-inspectiontool|headless") &&
  homeHead.includes('sessionStorage.getItem("jin-lang")') &&
  homeHead.includes('query.has("jin-lang")'),
  "Only the English home must choose a first-visit language before styles, with bot and storage-failure guards.");
const languageClient = await text("language.js");
check(languageClient.includes('footer .language-switch a[data-jin-lang]') &&
  languageClient.includes('localStorage.setItem("jin-lang", language)') &&
  languageClient.includes('sessionStorage.setItem("jin-lang", language)') &&
  languageClient.includes('target.searchParams.set("jin-lang", language)'),
  "The shared footer handler must remember choices with local, session and query fallback.");
for (const [relativePath, source] of [
  ...englishPages.map(([route, source]) => [`${route}index.html`, source]),
  ...pagePairs.map(([route, , source]) => [`ja/${route}index.html`, source]),
  ["agent/index.html", agent], ["en/index.html", englishAlias], ["human/index.html", humanAlias]
]) {
  check(count(source, /<script src="\/language\.js" defer><\/script>/g) === 1,
    `${relativePath} must include the shared footer-language handler once.`);
  check(count(source, /<script src="\/copy\.js" defer><\/script>/g) === 1,
    `${relativePath} must include the shared copy-email handler once.`);
  if (relativePath !== "index.html") {
    check(!source.includes(languageScriptTag),
      `${relativePath} must not auto-select or redirect the visitor's language.`);
  }
  const footer = source.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] || "";
  const links = [...footer.matchAll(/<a\b[^>]*\bhreflang="(en|ja)"[^>]*>/g)];
  check(links.every(([tag, language]) => tag.includes(`data-jin-lang="${language}"`)),
    `${relativePath} footer language links must carry the shared choice handler.`);
}

const draftPages = [
  ["company/", company, "Company", "Company overview",
    "Company overview and founder profile of Jin AI, Inc.",
    "Company overview Company nameJin AI, Inc. RepresentativeYu Asano, Representative Director BusinessDevelopment and provision of AI agents AddressEX Ebisu-Nishi Building 5F, 2-8-4 Ebisu-Nishi, Shibuya-ku, Tokyo 150-0021, Japan CapitalJPY 990,000 Contacthello@jinai.md Websitehttps://jinai.md/ Founder Yu AsanoRepresentative Director After graduating from Keio University in economics, joined Microsoft. Led marketing for Microsoft products including Teams Rooms, and go-to-market for Azure. Most recently automated marketing work with AI agents, then founded Jin AI, Inc. LinkedIn"]
];
for (const [route, source, title, heading, description, expectedCopy] of draftPages) {
  const main = source.match(/<main\b([^>]*)>([\s\S]*?)<\/main>/);
  const visible = (main?.[2] || "").replace(/<button type="button" class="copy-email"[^>]*>[^<]*<\/button>/g, "")
    .replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  check(source.includes('<html lang="en">') && source.includes(`<title>${title} | Jin AI</title>`) &&
    count(source, /<h1\b/g) === 1 && source.includes(`<h1>${heading}</h1>`) &&
    main?.[1].includes("draft-article") &&
    !(main?.[2] || "").includes('class="mono-label"'),
    `/${route} needs its English title, exact H1 and article layout.`);
  // Company overview and founder profile approved by Yu, 2026-12-11.
  check(visible === expectedCopy && !/\b(?:investor|team photos)\b/i.test(visible) &&
    !/<img\b/.test(main?.[2] || ""),
    `/${route} must contain only the supplied copy (Yu-approved company overview and founder), with no photos.`);
  check(count(source, /<link\b[^>]*rel="canonical"/g) === 1 &&
    source.includes(`<link rel="canonical" href="https://jinai.md/${route}">`),
    `/${route} must have one self-canonical.`);
  const head = source.match(/<head>([\s\S]*?)<\/head>/)?.[1] || "";
  check(count(head, /\bhreflang=/g) === 3 && ["en", "ja", "x-default"].every(language =>
    head.includes(`<link rel="alternate" hreflang="${language}" href="https://jinai.md/${language === "ja" ? "ja/" : ""}${route}">`)),
    `/${route} needs en, ja and x-default alternates.`);
  for (const [attribute, name, value] of [
    ["property", "og:type", "website"], ["property", "og:site_name", "Jin AI"],
    ["property", "og:title", `${title} | Jin AI`], ["name", "twitter:title", `${title} | Jin AI`],
    ["name", "description", description], ["property", "og:description", description],
    ["name", "twitter:description", description], ["property", "og:url", `https://jinai.md/${route}`],
    ["property", "og:image", "https://jinai.md/shots/og-b2b.png"],
    ["name", "twitter:image", "https://jinai.md/shots/og-b2b.png"],
    ["property", "og:image:width", "1200"], ["property", "og:image:height", "630"],
    ["property", "og:image:alt", "Jin AI"],
    ["name", "twitter:image:alt", "Jin AI"],
    ["name", "twitter:card", "summary_large_image"]
  ]) {
    check(source.includes(`<meta ${attribute}="${name}" content="${value}">`),
      `/${route} must have the approved ${name}.`);
  }
  check(source.includes('<meta name="robots" content="index,follow,max-image-preview:large">'),
    `/${route} must remain indexable.`);
}
check(company.includes(emailComponent()) &&
  company.includes('<a class="btn btn-p" href="/#demo">Join the waitlist</a>'),
  "Company must show its copyable email and link to the home demo.");

const baseCss = await text("base.css");
const englishCss = await text("theme-en.css");
const paperCss = await text("site.css");
const copyClient = await text("copy.js");
check(copyClient.includes("navigator.clipboard.writeText(button.dataset.copy)") &&
  copyClient.includes('status.setAttribute("aria-live", "polite")') &&
  copyClient.includes('status.setAttribute("aria-atomic", "true")') &&
  copyClient.includes("clearTimeout(timer)") && copyClient.includes("currentAttempt !== attempt") &&
  copyClient.includes("1500") && copyClient.includes("range.selectNodeContents(address)") &&
  copyClient.includes("selection.addRange(range)") && copyClient.includes("Press Ctrl+C to copy") &&
  copyClient.includes('document.documentElement.classList.add("copy-ready")'),
  "Email copying must announce results, safely reset repeated-click feedback and select the address on clipboard failure.");
check(englishCss.includes(".copy-email { visibility: hidden;") &&
  englishCss.includes(".copy-ready .copy-email { visibility: visible; }") &&
  englishCss.includes(".email-address { white-space: nowrap; user-select: text; }") &&
  englishCss.includes(".copy-email:focus-visible { outline: 2px solid var(--accent-light);") &&
  englishCss.includes("min-height: 24px") && englishCss.includes(".copy-email { min-height: 44px; }") &&
  englishCss.includes(".copy-status { position: absolute;") &&
  englishCss.includes(".how-audience { font: 550 24px/1.3 var(--font-sans); letter-spacing: 0; color: var(--text-1);"),
  "Copy controls must be hidden without JS, selectable, focusable, touch-sized and layout-stable; audience labels must be 24px/550.");
const workflowClient = await text("workflow.js");
check(workflowClient.includes('matchMedia("(prefers-reduced-motion: reduce)")') &&
  workflowClient.includes("slot.visible && !document.hidden && !reduced.matches") &&
  workflowClient.includes("video.pause()") && workflowClient.includes("video.currentTime = 0") &&
  workflowClient.includes('document.addEventListener("visibilitychange"') &&
  workflowClient.includes('reduced.addEventListener("change"') &&
  workflowClient.includes("new IntersectionObserver") &&
  workflowClient.includes('console.error("A How it works clip could not play. Showing its poster."') &&
  !/\b(?:fetch|XMLHttpRequest|WebSocket|import)\s*\(|https?:\/\/|iframe/.test(workflowClient),
"How it works clips must play only on screen in a visible tab, stay paused on their poster under reduced motion and report playback errors.");
function cssBlock(source, header) {
  const start = source.indexOf(header);
  if (start < 0) return "";
  const opening = source.indexOf("{", start);
  let depth = 1;
  let end = opening + 1;
  while (depth && end < source.length) {
    if (source[end] === "{") depth++;
    if (source[end] === "}") depth--;
    end++;
  }
  return depth === 0 ? source.slice(opening + 1, end - 1) : "";
}
const stageCss = cssBlock(englishCss, ".demo-stage");
const windowCss = cssBlock(englishCss, ".demo-window");
check(cssBlock(englishCss, "html {").includes("scrollbar-gutter: stable"),
  "Reserve the scrollbar gutter before first paint so the Keep introduction cannot gain a line as the remaining page parses.");
check(cssBlock(englishCss, ".feature-row {").includes("grid-template-columns: minmax(0, 1fr) minmax(0, 2fr)") &&
  cssBlock(englishCss, ".feature-row:has(> .demo-stage[hidden])").includes("grid-template-columns: 1fr") &&
  cssBlock(englishCss, "@media (max-width: 1023px)").includes(".feature-row { grid-template-columns: 1fr;") &&
  cssBlock(englishCss, ".feature-row .demo-stage").includes("width: 100%") &&
  !englishCss.includes(`.${removedScreenCaptionClass}`) &&
  cssBlock(englishCss, ".email-contact").includes("justify-content: flex-start") &&
  cssBlock(englishCss, ".footer-column .copy-email").includes("justify-content: flex-start") &&
  !englishCss.includes("screen-crossfade") &&
  cssBlock(englishCss, "@media (prefers-reduced-motion: reduce)").includes(".moving-frame .screen img { animation: none; transform: none;"),
  "R3 rows need responsive text-first layout without screen captions, left-aligned email wrapping and independent reduced-motion stills.");
check(cssBlock(englishCss, ".screen-camera {").includes("animation-duration: 9s") &&
  cssBlock(englishCss, ".screen-camera {").includes("animation-play-state: paused") &&
  cssBlock(englishCss, ".screen-running .screen-camera").includes("animation-play-state: running") &&
  cssBlock(englishCss, ".workflow-cursor {").includes("display: none") &&
  cssBlock(englishCss, ".workflow-cursor {").includes("left: var(--cursor-x); top: var(--cursor-y)") &&
  cssBlock(englishCss, ".workflow-cursor {").includes("workflow-pointer 9s ease-in-out infinite paused") &&
  cssBlock(englishCss, ".workflow-cursor circle").includes("workflow-click 9s linear infinite paused") &&
  cssBlock(englishCss, ".screen-running .workflow-cursor {").includes("animation-play-state: running") &&
  cssBlock(englishCss, ".screen-running .workflow-cursor circle").includes("animation-play-state: running") &&
  cssBlock(englishCss, ".workflow-demo-ready .workflow-cursor").includes("display: none") &&
  ["connect", "categories", "by-role", "what-can-move"].every(scene =>
    /--cursor-x: [\d.]+%; --cursor-y: [\d.]+%/.test(cssBlock(englishCss, `.screen-camera.screen-${scene}`))) &&
  cssBlock(englishCss, "@media (prefers-reduced-motion: reduce)").includes(
    ".moving-frame .screen-camera { animation: none; transform: none; will-change: auto; }") &&
  cssBlock(englishCss, "@media (prefers-reduced-motion: reduce)").includes(
    ".moving-frame .workflow-cursor { display: none; animation: none; }") &&
  ["workflow-pointer", "workflow-pointer-connect", "workflow-click", "workflow-click-connect"].every(name =>
    englishCss.includes(`@keyframes ${name} {`)),
  "Workflow cursors must share the nine-second camera lifecycle, use still-relative targets, yield to future frames and disappear under reduced motion.");
const reducedFigureCss = cssBlock(englishCss, "@media (prefers-reduced-motion: reduce)");
check(cssBlock(englishCss, ".shadow-boundary {").includes("stroke-dasharray: 4 5") &&
  cssBlock(englishCss, ".flat-document, .harness-icon").includes("stroke: var(--text-1)") &&
  cssBlock(englishCss, ".shadow-route, .shadow-ai, .shadow-warning").includes("stroke: var(--accent-light)") &&
  cssBlock(englishCss, ".flat-route {").includes("stroke-dasharray: 1; stroke-dashoffset: 1") &&
  cssBlock(englishCss, '[data-state="changed"] .flat-intro').includes("flat-in .3s") &&
  cssBlock(englishCss, '[data-state="changed"] .shadow-route').includes("problem-draw 1s linear .4s both") &&
  cssBlock(englishCss, '[data-state="changed"] .shadow-ai').includes("flat-in .3s ease 1.6s both") &&
  cssBlock(englishCss, '[data-state="changed"] .shadow-warning').includes("flat-finish 3s linear both") &&
  cssBlock(englishCss, '[data-problem="shadow"][data-state] .problem-art *').includes("animation-play-state: paused") &&
  cssBlock(englishCss, '[data-problem="shadow"][data-state].problem-flow-running .problem-art *').includes("animation-play-state: running") &&
  reducedFigureCss.includes('[data-problem="shadow"] .shadow-ai, [data-problem="shadow"] .shadow-warning { opacity: 1;') &&
  reducedFigureCss.includes(".problem-art .flat-route { stroke-dashoffset: 0;"),
  "Shadow AI needs a dashed frame, white document, growing vermilion line, bubble then warning, one three-second completion clock, hidden pause and reduced-motion end state.");
check(stageCss.includes("padding: var(--s-12)") && stageCss.includes("border: var(--border)") &&
  stageCss.includes("border-radius: 24px") && stageCss.includes("background: var(--surface-1)") &&
  windowCss.includes("overflow: hidden") && windowCss.includes("border-radius: var(--r-xl)") &&
  windowCss.includes("box-shadow: var(--shadow-float)") &&
  cssBlock(englishCss, "@media (max-width: 767px)").includes(
    ".demo-stage { width: calc(100% - 48px); padding: var(--s-4); }") &&
  !/product-frame|mask-image|--glow|\.demo-(?:stage|window)::(?:before|after)/.test(englishCss) &&
  cssBlock(englishCss, ".screen {").includes("aspect-ratio: 16 / 9"),
  "Demo stages must share responsive padding, outline, surface and floating windows without a fade, glow or extra chrome; screen ratios must remain.");
const paintScript = home.match(/<head>[\s\S]*?<script id="jin-page-paint">([\s\S]*?)<\/script>/)?.[1] || "";
check(paintScript.includes('document.documentElement.classList.add("js-nav")') &&
  /if\s*\(!matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches\)\s*document\.documentElement\.classList\.add\("js-reveal"\)/.test(paintScript),
  "Home reveal must opt in through a reduced-motion-guarded inline head script.");
const revealHeading = home.match(/<h1 class="hero-reveal">([\s\S]*?)<\/h1>/)?.[1] || "";
check(count(revealHeading, /<span style="--word:[0-5]">[^<]+<\/span>/g) === 6 &&
  !/aria-hidden|aria-label/.test(revealHeading) &&
  [...revealHeading.matchAll(/--word:(\d)/g)].map(match => match[1]).join("") === "012345" &&
  [...revealHeading.matchAll(/<span[^>]*>([^<]+)<\/span>/g)].map(match => match[1]).join(" ") === content.product.headline,
  "Home H1 must contain six ordered readable word spans with its exact accessible name.");
const revealCss = cssBlock(englishCss, "@media (prefers-reduced-motion: no-preference)");
check(cssBlock(englishCss, ".hero-intro {").includes("max-width: 720px"),
  "The hero body must use a font-independent line measure so font swapping cannot change its line count on tablets.");
check(cssBlock(englishCss, "@media (max-width: 400px)").includes(
  "html:lang(en) .hero-reveal + .hero-intro { min-height: 3lh; }"),
  "Reserve the English phone hero's existing three-line intro height during font loading without changing Japanese or larger layouts.");
check(revealCss.includes(".js-reveal .hero-reveal > span") &&
  revealCss.includes(".js-reveal .hero-badges, .js-reveal .hero-actions") &&
  cssBlock(revealCss, ".js-reveal .hero-intro {").includes("hero-actions-in .2s var(--ease) .72s both") &&
  cssBlock(revealCss, ".js-reveal .hero-badges, .js-reveal .hero-actions").includes("hero-actions-in .25s var(--ease) .92s both") &&
  /animation:\s*hero-word-in[^;]*var\(--ease\)/.test(revealCss) &&
  /animation:\s*hero-actions-in[^;]*var\(--ease\)/.test(revealCss) &&
  /opacity:\s*\.001/.test(revealCss) && /filter:\s*blur\(8px\)/.test(revealCss) &&
  /transform:\s*translateY\(\.3em\)/.test(revealCss) &&
  cssBlock(englishCss, "@media (prefers-reduced-motion: reduce)").includes(
    ".hero-reveal > span, .hero-intro, .hero-badges, .hero-actions { animation: none; opacity: 1; filter: none; transform: none; }"),
  "Hero reveal must be JS-class and motion-media guarded, with immediate reduced-motion final states.");
for (const animation of ["hero-word-in", "hero-actions-in"]) {
  const keyframes = cssBlock(revealCss, `@keyframes ${animation}`);
  const properties = [...keyframes.matchAll(/([\w-]+)\s*:/g)].map(match => match[1]);
  check(properties.length > 0 && properties.every(property => ["opacity", "filter", "transform"].includes(property)),
    `${animation} may animate only opacity, filter and transform.`);
}
check(baseCss.includes("--t-label: 500 13px/1.4 var(--font-sans)") &&
  englishCss.includes(".btn-p { background: var(--accent); color: var(--on-accent); }") &&
  englishCss.includes(".btn-p:hover, .btn-p:active { background: var(--accent-strong); }") &&
  baseCss.includes("outline: 2px solid var(--accent-light); outline-offset: 4px") &&
  baseCss.includes(".signup button:disabled { opacity: 1; background: var(--accent-strong); color: var(--on-accent);"),
  "Labels, primary buttons, focus and readable disabled states must use the approved tokens.");
for (const [route, source] of englishPages) {
  check(source.match(/<head>([\s\S]*?)<\/head>/)?.[1].includes('document.documentElement.classList.add("js-nav")') &&
    englishCss.includes(".js-nav .nav-panel, .has-menu .nav-panel { position: absolute;") &&
    englishCss.includes(".js-nav header:not(.has-menu) .header-menu { display: none; }"),
    `/${route} must establish enhanced header layout before first paint.`);
}
for (const [filename, css] of [
  ["base.css", baseCss], ["theme-en.css", englishCss], ["site.css", paperCss],
  ["agent/index.html", agent.match(/<style>([\s\S]*?)<\/style>/)?.[1] || ""]
]) {
  for (const [, selectors, declarations] of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/var\(--(?:font-mono|mono)\)/.test(declarations)) {
      check(selectors.split(",").every(selector => /^(?:\.workflow code|code|\.files b|\.md \.path|\.md pre)$/.test(selector.trim())),
        `${filename}: monospace is reserved for code and file names, not ${selectors.trim()}.`);
    }
    check(!/text-transform:\s*uppercase/.test(declarations),
      `${filename}: site labels must not be transformed to uppercase.`);
  }
}
for (const [route, source] of englishPages) {
  for (const [, label] of source.matchAll(/<(?:span|p|h[23])\b[^>]*class="(?:mono-label[^"]*|how-audience|mobile-group-label)"[^>]*>([^<]+)</g)) {
    check(!/[A-Z]{2}/.test(label) || (route === "" && label === "Jin AI"),
      `/${route}: label must use sentence case, except the hero product name: ${label}`);
  }
}
for (const [route, source] of [["privacy", privacy], ["accessibility", accessibility]]) {
  check(source.includes('<main class="legal-copy">'), `${route} must use the narrow article layout.`);
}
const dataSection = homeSections.find((match) => match[1].includes('id="data"'))?.[2] || "";
check(exactElement(dataSection, "h2", content.data_principles.headline) &&
  dataSection.includes(`<p class="trust-intro">${content.data_principles.introduction}</p>`) &&
  dataSection.includes('<a class="text-link" href="/security/">') &&
  count(dataSection, /<p\b/g) === 2 && !/<li\b/.test(dataSection) &&
  exactElement(dataSection, "p", content.data_principles.model_training),
  "Root must use only the approved control introduction and unchanged model-training promise.");
const demoSection = homeSections.find((match) => match[1].includes('id="demo"'))?.[2] || "";
check(exactElement(demoSection, "h2", homeClosingCopy) &&
  demoSection.includes('id="waitlistForm"'), "The demo section must contain the approved heading and form.");
const demoIntro = demoSection.match(/<div class="demo-intro">([\s\S]*?)<\/div>\s*<\/div>/)?.[1] || "";
const gettingStarted = demoIntro.match(/<div class="getting-started">([\s\S]*)/)?.[1] || "";
check(gettingStarted.includes("<h3>Getting started</h3>") &&
  count(gettingStarted, /<ul>/g) === 1 &&
  JSON.stringify([...gettingStarted.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(match => match[1])) === JSON.stringify([
    "We start with one target and one play, and measure together how many leads fit, how many people reply, how many meetings follow, and how much editing the drafts need.",
    "We're working through our waitlist, so thank you for your patience. Join below. After signing up, you can also request a demo for your company.",
    "The fastest way in is an introduction from someone already in the Jin AI private beta."
  ]),
  "The closing demo intro must contain the exact three-item Getting started list and H3.");
const japaneseGettingStarted = japanese.match(/<div class="getting-started">([\s\S]*?)<\/ul>/)?.[1] || "";
check(JSON.stringify([...japaneseGettingStarted.matchAll(/<li>([\s\S]*?)<\/li>/g)].slice(0, 2).map(match => match[1])) === JSON.stringify([
  "まず一つのターゲットと一つの施策から始め、条件に合うリードの数、返信の数、商談につながった数、下書きの直しの量を一緒に測ります。",
  "ウェイトリストの方から順にご案内しています。下のフォームからご登録ください。登録後、ご希望の方は会社向けのデモもお申し込みいただけます。"
]),
  "Japanese Getting started must open with the pilot measure, then the exact R13e waitlist copy.");
const retiredPilotTexts = [
  "How a pilot works", "We walk through Jin AI with your team's AI harnesses.",
  "Run a paid pilot", "One team uses Jin AI with Claude Code for a set period.",
  "Decide together", "We review what the team reused and what stayed confidential, and agree on next steps.",
  "導入の流れ", "デモのお申し込み。", "チームの AI ハーネスで、Jin AI をご覧いただきます。",
  "有償のパイロット。", "1 つのチームで、Claude Code とあわせて一定期間お使いいただきます。",
  "振り返りと導入のご判断。", "何を引き継げて、何が社内にとどまったかを一緒に振り返り、次の進め方を決めます。"
];
const retiredKeepTexts = [
  "Make every employee your best AI user", "全社員のAI力を最大限引き出す",
  "AI has spread across every team. Safety, handover and sharing have not kept up.",
  "AIの活用は一気に広がりました。でも、安全性、引き継ぎ、使い方の共有は、置いてけぼりのままです。",
  "AI spread fast. Has everything else kept up?", "AIの広がりに、守りと引き継ぎは追いついていますか？",
  "When someone leaves, do their agents keep working?", "Can a successor pick up where they left off?",
  "Does your best AI practice reach every team?", "Is company work flowing into personal AI?",
  "When the person who built them leaves, their agents lose the context they ran on.",
  "The output gets handed over. The context, rules and judgment behind it do not.",
  "One team finds a workflow that works. The other teams never see it.",
  "Your heaviest AI users already run personal AI, and work context ends up there.",
  "担当者が辞めても、エージェントは動き続けますか？", "作った人が辞めると、エージェントは動くための文脈を失います。",
  "後任者は、前任者の続きから始められますか？", "引き継がれるのは成果物だけ。その裏の文脈・ルール・判断は残りません。",
  "いいAIの使い方は、社内に広がっていますか？", "あるチームがうまくいく方法を見つけても、ほかのチームには届きません。",
  "会社の仕事が、個人のAIに流れていませんか？", "AIを使いこなす人ほど個人のAIを使っていて、仕事の文脈もそこに流れています。",
  "Employees keep their context safe", "The company reuses it safely",
  "Put your personal context in securely, and take it out safely. Also usable in your personal AI.",
  "Keep confidential data in, see how each role uses AI, and hand the best harnesses to colleagues and successors.",
  "個人のコンテクストは安全に預け、", "会社は安全に取り出して再利用する。",
  "個人のコンテクストを安全に預け、安全に取り出せる。個人の AI でも使える。",
  "機密は社内にとどめ、役割ごとの AI の使い方を見える化し、優れたハーネスを同僚や後任に引き継ぐ。",
  "See what is inside your company's AI harnesses", "See it on your team's AI harnesses",
  "社内の AI ハーネスの中身を、見てみませんか。", "チームの AI ハーネスで、確かめてみませんか。"
];
const retiredHeroTexts = [
  "We keep your agent harness up to date",
  "会社のAI活用に必要な設定を、いつも最新にキープします",
  "Jin AI keeps the instructions, skills, memory and tools your company's AI agents run on: safe, inside the company, shared across teams, and always current.",
  "AIエージェントが動くための指示・スキル・記憶・ツールを、安全に、会社の中に、チームをまたいで、いつも最新の状態で保ちます。"
];
const retiredReviewTexts = [
  "Jin AI keeps it", "Jin AIが、キープします。",
  "See Jin AI keep your team's agent harness", "御社のエージェントの設定で、Jin AIを試してみませんか。",
  "Our mission is to make every employee as good with AI as your best AI users, without confidential context leaving the company.",
  "私たちの使命は、機密のコンテクストを社外に出さずに、すべての社員が、社内で一番 AI を使いこなす人と同じように AI を使えるようにすることです。",
  "phone number if you choose to give it", "電話番号（ご入力いただいた場合）", ":)"
];
for (const filename of deployedFiles.filter(filename => /\.(?:html|json|txt|css|m?js)$/.test(filename))) {
  const source = await text(filename);
  const plainText = source.replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
  check(!/AI is everywhere now|Is it really set up to last|Work context flows into personal|Agents, context and workflows live with whoever|One team finds what works|AIは全社に広がった|でも、本当に使いこなせていますか|仕事の文脈が、会社の外にある|エージェント、文脈、ワークフローが、作った人の中にしかない|うまくいくやり方が、ひとつのチームから広がらない/.test(plainText),
    `${filename} must not contain superseded Problem headings or bodies.`);
  for (const retired of retiredReviewTexts) {
    check(!plainText.includes(retired) && !source.includes(retired),
      `${filename} must not contain replaced R8 copy: ${retired}`);
  }
  const withoutApprovedInboxPilot = source.replaceAll("Q4 pilot kickoff timing", "")
    .replaceAll("Could we move the pilot kickoff to next week?", "");
  check(!/\bpilot(?:-card|-head|-heading|-steps)?\b|accent-surface-(?:from|to)/.test(withoutApprovedInboxPilot),
    `${filename} must not contain retired pilot markup, facts, styles or gradient tokens.`);
  for (const retired of retiredHeroTexts) {
    check(!plainText.includes(retired) && !source.includes(retired),
      `${filename} must not contain retired hero copy: ${retired}`);
  }
  for (const retired of retiredPilotTexts) {
    check(!plainText.includes(retired), `${filename} must not contain retired pilot copy: ${retired}`);
  }
  // R6 explicitly retains the running description's tail after replacing its opening headline.
  const keepText = source.replaceAll(content.product.description, "")
    .replaceAll(content.product.description.replaceAll("'", "&#39;"), "")
    .replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
  for (const retired of retiredKeepTexts) {
    check(!keepText.includes(retired), `${filename} must not contain retired Keep copy: ${retired}`);
  }
}
const retiredR11Copy = /Confidential parts stay inside|Agents, context and workflows stay with the role|The best skills reach every team|As people improve their setups|Jin AIが、会社のAIを|(?:安全に|会社に|みんなで)キープ|機密は会社の中に残し|エージェント、文脈、ワークフローは、人ではなく|いちばんいいスキルが、同じ仕事|社員が使い方を磨くたびに|AIエージェント、スキル、ナレッジを、安全に|会社の機密情報が、会社の管理の外|エージェントとワークフローは、作った人|チームが役に立つAIのワークフロー/;
for (const filename of [...deployedFiles.filter(file => /\.(?:html|json|txt|css|m?js)$/.test(file)),
  "README.md", ".github/copilot-instructions.md"]) {
  const source = filename.endsWith(".md") ? await readFile(path.join(root, filename), "utf8") : await text(filename);
  check(!retiredR11Copy.test(withoutJapanesePhrases(source).replace(/<[^>]*>/g, "")),
    `${filename} must not contain superseded R11 Solution, Japanese Problem or hero copy.`);
  check(!/>\s*(?:シャドーAI|(?:エージェントの|スキルの)(?:属人化|共有不足))\s*</.test(withoutJapanesePhrases(source)),
    `${filename} must not contain a retired standalone Japanese Problem title.`);
}
for (const [language, source] of [["English", home], ["Japanese", japanese]]) {
  for (const id of ["problem", "solution"]) {
    const section = source.match(new RegExp(`<section\\b[^>]*id="${id}"[^>]*>([\\s\\S]*?)</section>`))?.[1] || "";
    check(!/\b(?:number-label|step-number|figure-number)\b/.test(section) &&
      !/>\s*\d+(?:[.)、．]|\s*<)/.test(section) &&
      [...section.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g)].every(([, heading]) =>
        !/^\s*\d+[.)、．]\s*/.test(heading.replace(/<[^>]*>/g, ""))),
    `${language} ${id} titles must not have number labels.`);
  }
}
check(!/class="(?:final|closing-cta|cta-band)"/.test(home) &&
  homeSections.at(-1)?.[1].includes('id="demo"'),
  "The form must close the home page, with no additional closing CTA band.");

const access = content.early_access;
check(access.form.provider === "apps_script", "The demo form must use Apps Script directly.");
check(isAppsScriptEndpoint(access.form.endpoint) ||
  (access.form.endpoint === null && access.status === "setup_pending"), "The Apps Script endpoint must be configured or explicitly pending.");
check(home.includes(`data-endpoint="${access.form.endpoint || ""}"`), "The demo form must use the declared endpoint.");
check(access.form.consent_version === CONSENT_VERSION && CONSENT_VERSION === "demo-request-v1",
  "Demo requests must use demo-request-v1 consent.");
const form = home.match(/<form\b[^>]*\bid="waitlistForm"[^>]*>[\s\S]*?<\/form>/)?.[0] || "";
const controls = [...form.matchAll(/<(input|select)\b[^>]*>/g)];
const fieldSpecs = [
  ["email", "Work email", "email", "email", 254],
  ["firstName", "First name", "text", "given-name", 80],
  ["lastName", "Last name", "text", "family-name", 80],
  ["jobTitle", "Job title", "text", "organization-title", 120],
  ["phone", "Phone", "tel", "tel", 40],
  ["company", "Company", "text", "organization", 160],
  ["industry", "Industry", "select"],
  ["companySize", "Company size", "select"],
  ["country", "Country", "select", "country-name"]
];
check(controls.map(([tag]) => tag.match(/\bname="([^"]+)"/)?.[1]).join() ===
  "firstName,lastName,email,jobTitle,company,phone,industry,companySize,country,website",
  "The demo controls and native tab order must match the approved visual field order.");
for (const [name, label, type, autocomplete, maxLength] of fieldSpecs) {
  const control = controls.find(([tag]) => tag.includes(`name="${name}"`))?.[0] || "";
  const id = control.match(/\bid="([^"]+)"/)?.[1];
  check(form.includes(`<label for="${id}">${label}</label>`), `${name} needs its matching label.`);
  check(type === "select" ? control.startsWith("<select ") : control.includes(`type="${type}"`),
    `${name} must use the approved native control type.`);
  check(!autocomplete || control.includes(`autocomplete="${autocomplete}"`),
    `${name} must use the approved autocomplete.`);
  check(!maxLength || control.includes(`maxlength="${maxLength}"`), `${name} has an incorrect length limit.`);
  check(/\srequired(?:\s|>)/.test(control) && control.includes('aria-required="true"') &&
    access.form.fields.find((field) => field.name === name)?.required === true,
    `${name} must be required in the facts, markup and accessibility attributes.`);
  check(control.includes(`aria-describedby="${id}-error"`) &&
    form.includes(`<p class="signup-error" id="${id}-error" hidden></p>`),
    `${name} needs a connected inline error message.`);
  check(!/\btabindex=/.test(control), `${name} must retain native tab order.`);
}
check(!/optional/i.test(form.match(/<label for="demo-phone">([^<]*)<\/label>/)?.[1] || ""),
  "The phone label must not say optional.");
const expectedOptions = {
  industry: ["Select an industry", "Technology", "Financial services", "Professional services",
    "Education", "Energy", "Government", "Healthcare", "Manufacturing", "Media", "Nonprofit",
    "Real estate", "Retail", "Telecommunications", "Transportation", "Other"],
  companySize: ["Select a range", "1-49", "50-199", "200-999", "1,000+"],
  country: ["Select a country", ...access.form.fields.find((field) => field.name === "country").options]
};
for (const [name, options] of Object.entries(expectedOptions)) {
  const select = form.match(new RegExp(`<select\\b[^>]*\\bname="${name}"[^>]*>([\\s\\S]*?)<\\/select>`))?.[1] || "";
  const actual = [...select.matchAll(/<option value="([^"]*)">([^<]+)<\/option>/g)];
  check(JSON.stringify(actual.map((match) => match[2])) === JSON.stringify(options) &&
    actual.every((match, index) => match[1] === (index === 0 ? "" : options[index])),
  `${name} must contain the approved placeholder and options in order.`);
}
const countries = expectedOptions.country.slice(1);
check(countries.length === 249 && new Set(countries).size === 249 &&
  countries[0] === "United States" && countries[1] === "Japan" &&
  JSON.stringify(countries.slice(2)) === JSON.stringify([...countries.slice(2)].sort()),
  "Country options must cover countries and territories, with the two priority choices then English alphabetical order.");
check(controls.length === 10 &&
  form.includes('<label for="wl-website">Leave this field empty</label>') &&
  /<input\b[^>]*\bname="website"[^>]*\btabindex="-1"/.test(form),
  "Keep the labeled honeypot outside the tab order.");
check(count(form, /<select\b/g) === 3, "The demo form must use three native selects.");
check(form.includes('novalidate') &&
  form.includes('We use these details for waitlist updates and, if you request one, to arrange your demo. See our <a href="privacy/">Privacy Policy</a>.'),
  "The demo form must show the approved privacy notice and use accessible inline validation.");
check(home.includes('src="waitlist.mjs"'), "The demo client must be loaded.");
check(!home.includes("waitlistSink") && !home.includes("formResponse"), "Google Forms and iframe-load confirmations must not be used.");
check(!home.includes("A welcome email is on its way"), "The page must not promise email before the server confirms a send.");
check(count(home, /<form\b/g) === 1 && Boolean(form), "There must be exactly one demo form.");
check(!access.survey && !/waitlistSurvey|signup-survey|type="radio"/.test(home),
  "The demo page must not contain the post-signup survey.");
check(form.includes('data-flow="waitlist"') &&
  form.includes('type="submit" disabled>Join the waitlist</button>'),
  "The waitlist button must remain disabled until the client is ready.");
const extraFields = form.match(/<fieldset class="signup-extra" id="demoFields" disabled hidden>([\s\S]*?)<\/fieldset>/)?.[1] || "";
check([...extraFields.matchAll(/<(?:input|select)\b[^>]*name="([^"]+)"/g)].map(match => match[1]).join() ===
  "phone,industry,companySize,country" &&
  access.form.waitlist.consent_version === "waitlist-product-updates-v1" &&
  access.form.waitlist.fields.join() === "firstName,lastName,email,jobTitle,company",
  "Only the four additional demo controls start hidden and disabled; step one retains the five waitlist fields and consent.");
check(home.includes('id="waitlist"') && home.includes('id="demoOffer" hidden') &&
  home.includes('<h3 id="demoQuestion">Want a demo too?</h3>') &&
  home.includes('id="openDemo" type="button" aria-controls="waitlistForm" aria-expanded="false">Request a demo</button>'),
  "Both form anchors and the initially hidden optional demo offer must remain available.");
check([home, japanese].every(page => page.includes('<div class="demo-form" id="request-demo">')),
  "Both home pages must retain the direct-demo anchor on the shared form wrapper.");
check(hero.includes(`<a class="btn btn-p" href="#demo">${access.hero_label}</a>`),
  "The hero CTA must jump to the demo form.");
const waitlistNote = "We'll email you when access is ready. You can request a demo after joining.";
check(access.note === waitlistNote && access.hero_note === waitlistNote &&
  access.form.privacy_note === "We use these details for waitlist updates and, if you request one, to arrange your demo." &&
  agent.includes(`<p>${waitlistNote}</p>`) &&
  llms.includes(`[Join the waitlist](https://jinai.md/#waitlist). ${waitlistNote}`) &&
  llms.includes("- [Canonical Human page](https://jinai.md/): Company and employee value, how it works, data and waitlist signup, with an optional demo request."),
  "The fact source, Agent reference and LLM index must use the exact R13e waitlist copy.");
for (const [page, initial, demo, fallback, ja] of [
  [home, waitlistNote, "Then you'll pick a time for your demo.",
    "Please enable JavaScript to join the waitlist here. You can also email ", false],
  [japanese, "ご案内の準備ができしだい、メールでお知らせします。登録後、デモもお申し込みいただけます。",
    "次に、デモの日時をお選びいただけます。",
    "ウェイトリストの登録には JavaScript を有効にしてください。メールでも受け付けています: ", true]
]) {
  check(page.includes(`<p class="waitnote" id="waitlistNote">${initial}</p>`) &&
    page.includes(`<p class="waitnote" id="demoNote" hidden>${demo}</p>`) &&
    page.includes(`<noscript><p class="waitalt">${fallback}${emailComponent(ja)}${ja ? "。" : "."}</p></noscript>`),
  "Both forms must generate the exact initial, demo-only and noscript notes in their proper states.");
}
check(demoClient.includes("waitlistNote.hidden = true;") && demoClient.includes("demoNote.hidden = false;"),
  "Both direct and post-waitlist demo entry must switch the generated notes.");
check(access.form.demo_note === "Then you'll pick a time for your demo." &&
  access.form.demo_booking.url === "https://cal.com/yu-jinai/jin-ai-demo" &&
  access.form.demo_booking.note === "Pick a 20-minute time that works for you. Times show in your time zone." &&
  access.form.demo_booking.label === "Pick a time",
  "The booking facts must match the demo-booking brief.");
for (const [page, note, label] of [
  [home, access.form.demo_booking.note, access.form.demo_booking.label],
  [japanese, "ご都合のよい時間を20分でお選びください。時間はお使いの地域の時刻で表示されます。", "日時を選ぶ"]
]) {
  const booking = page.match(/<div id="demoBooking" hidden>([\s\S]*?)<\/div>/)?.[1] || "";
  check(booking.includes(`<p>${note}</p>`) &&
    booking.includes(`<a class="btn btn-p" id="demoBookingLink" href="${access.form.demo_booking.url}" target="_blank" rel="noopener">${label}</a>`),
    "Both demo results need initially hidden booking instructions and a primary link that opens a new tab.");
  check(!/<(?:script|iframe)\b[^>]*(?:src|data-src)="https:\/\/(?:[^/]+\.)?cal\.com\b/.test(page),
    "Demo booking must not load a Cal.com script or iframe on jinai.md.");
}
check(!/<a[^>]*class="btn[^"]*"[^>]*href="#?"/.test(home), "No CTA may link to an empty or placeholder target.");
check(access.community?.url === communityUrl && access.community.name === "Discord" &&
  access.community.label === "Discord", "The community fact must use only the approved Discord name and invite.");
check(llms.includes(`[Discord](${communityUrl})`) && count(llms, /https:\/\/discord\.gg\//g) === 1,
  "The LLM index must publish the single approved community invite.");

const japaneseSections = [...japanese.matchAll(/<section\b([^>]*)>([\s\S]*?)<\/section>/g)];
check(japaneseSections.length === 8 && japaneseSections[0]?.[1].includes('class="hero"') &&
  japaneseSections.slice(1).map((match) => match[1].match(/\bid="([^"]+)"/)?.[1]).join() === homeSectionOrder,
  "Japanese home must keep the English home sections in order.");
for (const [language, source, introduction, note] of [
  ["English", home, content.product.description, "Starts from your website. Nothing is sent until you approve it."],
  ["Japanese", japanese, "届けるべき相手と、その人の関心、連絡するタイミングを調べます。見込み客との信頼を築くのは、あなたのチームです。",
    "まずは自社のWebサイトから。承認するまで、何も送られません。"]
]) {
  const section = source.match(/<section class="hero">([\s\S]*?)<\/section>/)?.[1] || "";
  const pill = language === "English" ? ["/phone/", "New", "Jin Phone: give your AI a phone number"] : ["/ja/phone/", "新着", "Jin Phone: AI に、電話番号を"];
  check(count(source, /class="hero-pill"/g) === 1 &&
    section.includes(`<a class="hero-pill" href="${pill[0]}"><span class="hero-pill-tag">${pill[1]}</span>${pill[2]}<span aria-hidden="true">&rarr;</span></a>`) &&
    section.indexOf('class="hero-pill"') < section.indexOf("<h1"),
    `${language} hero needs one Jin Phone announcement above the H1.`);
  check(count(source, /class="hero-intro"/g) === 1 &&
    section.match(/<h1 class="hero-reveal"[^>]*>[\s\S]*?<\/h1>\s*<p class="hero-intro">([^<]*)<\/p>\s*<div class="hero-actions">/)?.[1] === introduction &&
    section.match(/<div class="hero-actions">[\s\S]*?<\/div>\s*<p class="hero-note">([^<]*)<\/p>\s*<\/div>\s*$/)?.[1] === note &&
    !/hero-badges/.test(source),
    `${language} hero must use the exact approved introduction after the H1 and the tools note after the actions, without badges.`);
}
check(cssBlock(englishCss, ".hero-eyebrow {").includes("display: block") &&
  cssBlock(englishCss, ".hero-note {").includes("color: var(--text-3)"),
  "Hero label and muted tools note must use the shared theme.");
check(content.product.headline === "AI GTM Agent for Earning Trust" &&
  content.product.description === "Jin finds who to reach, what they care about and when, so your team can build trust with potential customers." &&
  content.direct_answers.find(answer => answer.id === "what-is-jin-ai")?.answer === content.product.description &&
  content.product.availability === "Jin AI is in private beta. We are working through the waitlist." &&
  content.direct_answers.find(answer => answer.id === "is-jin-ai-available")?.answer === content.product.availability,
  "Product facts must use the GTM agent headline, description and private-beta availability.");

const bodyStructure = (source, japaneseHome = false) => {
  const body = source.match(/<body\b[^>]*>([\s\S]*?)<\/body>/)?.[1] || "";
  const alignedBody = body;
  return [...withoutJapanesePhrases(alignedBody).replace(/<!-- GENERATED:CTA_FINAL:START -->[\s\S]*?<!-- GENERATED:CTA_FINAL:END -->/g, "")
    .replace(/<h1 class="hero-reveal"[^>]*>[\s\S]*?<\/h1>/g, '<h1 class="hero-reveal"></h1>')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, "")
    .matchAll(/<(?!\/)([a-z][\w-]*)\b([^>]*)>/g)].map(([, tag, attributes]) =>
    [tag, attributes.match(/\bclass="([^"]*)"/)?.[1] || "", attributes.match(/\bid="([^"]*)"/)?.[1] || ""]);
};
const japaneseNavigation = [
  ["つながる", "Connect"], ["コピー", "Copy"],
  ["製品", "Product"], ["概要", "Overview"], ["仕組み", "How it works"],
  ["エージェント", "Agents"], ["チームの役割", "Your team"],
  ["セキュリティ", "Security"], ["規約・方針", "Legal"], ["会社情報", "Company"],
  ["会社", "Company"], ["お問い合わせ", "Contact"], ["デモを申し込む", "Request a demo"],
  ["ウェイトリストに登録", "Join the waitlist"],
  ["AI ハーネスとは", "What is an AI harness"], ["プライバシーポリシー", "Privacy"],
  ["アクセシビリティ", "Accessibility"],
  ["Jin AI が会社にもたらすこと。", "What Jin AI does for your company."],
  ["信頼を築くGTMを、AIで支える。", "An AI GTM agent for earning trust."],
  ["AI に、電話番号を。", "Give your AI a phone number."],
  ["下準備はエージェント、信頼づくりは人。", "Agents do the groundwork. People build the trust."],
  ["リード、手紙、ギフト、イベント。", "Leads, letters, gifts and events."],
  ["送るものを承認し、人と会う。", "Approve what goes out and meet people."],
  ["AI エージェントを役割に合わせて働かせる部品。", "The parts that make an AI agent work for a role."],
  ["お預かりする情報と、その使い方。", "What we collect and why."],
  ["目標と、問題のご報告先。", "Our goal and how to report a problem."],
  ["アクセスは Cloudflare Web Analytics で数えています。Cookie は使っていません。", "Visits are counted with Cloudflare Web Analytics. No cookies."]
];
const scripts = (source, route) => [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
  .filter(([, attributes]) => !/id="jin-language-choice"|type="application\/ld\+json"/.test(attributes))
  .map(([, attributes, script]) => [
    attributes.replace(/\bsrc="([^"]+)"/g, (_, url) => `src="${new URL(url, `https://jinai.md/${route}`).href}"`), script
  ]);
for (const [route, english, translated] of pagePairs) {
  let expectedNavigation = english.replace('aria-label="Main navigation"', 'aria-label="メインナビゲーション"')
    .replace('aria-label="Menu"', 'aria-label="メニュー"');
  for (const [japaneseText, englishText] of japaneseNavigation) {
    if (japaneseText !== "会社") {
      expectedNavigation = expectedNavigation.replaceAll(`>${englishText}<`, `>${japaneseText}<`);
    }
  }
  expectedNavigation = expectedNavigation.replace('<div class="footer-column"><h2>会社情報</h2>',
    '<div class="footer-column"><h2>会社</h2>');
  for (const landmark of ["header", "footer"]) {
    check(normalizedLandmark(translated, landmark, `https://jinai.md/ja/${route}`)
      .replaceAll("https://jinai.md/ja/", "https://jinai.md/") ===
      normalizedLandmark(expectedNavigation, landmark, `https://jinai.md/${route}`),
      `/ja/${route} ${landmark} must have the complete translated navigation, descriptions, footer columns and matching links.`);
  }
  check(JSON.stringify(bodyStructure(english)) === JSON.stringify(bodyStructure(translated, route === "")),
    `/ja/${route} must match its English twin's complete element, section ID and component-class structure, except form order, H1 typesetting and the exact Japanese home Solution closing.`);
  check(JSON.stringify(scripts(english, route)) === JSON.stringify(scripts(translated, `ja/${route}`)),
    `/ja/${route} must retain all English scripts, except the English-only language choice and fact graph.`);
  const stylesheets = [...translated.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)]
    .map(([, url]) => new URL(url, `https://jinai.md/ja/${route}`).pathname);
  check(JSON.stringify(stylesheets) === JSON.stringify(["/base.css", "/theme-en.css", "/theme-ja.css", "/theme-light.css", ...(route === "" ? ["/site-page.css"] : [])]) &&
    translated.includes("family=Inter:wght@400..700") && translated.includes("family=Noto+Sans+JP:wght@400..700") &&
    !/Source\+Serif|Noto\+Serif|site\.css/.test(translated),
    `/ja/${route} must load the shared theme, Japanese typesetting and the light theme, with home-only figure/demo styles only on the home.`);
  check(translated.match(/<head>([\s\S]*?)<\/head>/)?.[1].includes('document.documentElement.classList.add("js-nav")'),
    `/ja/${route} must establish the same pre-paint navigation geometry.`);
  const markup = translated.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  for (const [, href, attributes] of markup.matchAll(/<a\b[^>]*href="([^"]+)"([^>]*)>/g)) {
    if (/^(?:https?:|mailto:|#)/.test(href) || attributes.includes('data-jin-lang="en"')) continue;
    check(new URL(href, `https://jinai.md/ja/${route}`).pathname.startsWith("/ja/"),
      `/ja/${route} must keep internal links in Japanese, except its explicit English language link.`);
  }
}
const japaneseReveal = japanese.match(/<h1 class="hero-reveal"[^>]*>([\s\S]*?)<\/h1>/)?.[1] || "";
check(count(japaneseReveal, /<span style="--word:[0-2]">[^<]+<\/span>/g) === 3 &&
  [...japaneseReveal.matchAll(/--word:(\d)/g)].map(match => match[1]).join("") === "012" &&
  japaneseReveal.replace(/<[^>]+>/g, "") === "信頼を築くGTMを、AIで支える" &&
  japanese.includes('aria-label="信頼を築くGTMを、AIで支える"') &&
  japanese.match(/<script id="jin-page-paint">([\s\S]*?)<\/script>/)?.[1] === paintScript,
  "Japanese hero must keep its three-phrase reveal, exact text, accessible name and motion opt-in.");
for (const [page, source, phrases] of [
  ["/ja/", japanese, ["AIでメールは", "増やせる。", "でも、信頼は", "つくれない", "調べるのはJin。", "見込み客との", "信頼を築くのは、", "人。", "最初に、", "何を頼みますか？", "承認するまで、", "何も送られません", "はじめに", "よく聞かれること", "届けるべき相手を、", "一緒に見つけましょう。"]],
  ["/ja/how-it-works/", japaneseHow, ["承認するまで、","何も送られません","調べる時間を、", "人と会う時間に。"]],
  ["/ja/security/", japaneseSecurity, ["送るものは、","あなたが決める。"]],
  ["/ja/privacy/", japanesePrivacy, ["プライバシー", "ポリシー", "取り扱いを", "委託している", "事業者"]]
]) {
  check(phrases.every(phrase => source.includes(`<span class="ja-phrase">${phrase}</span>`)),
    `${page} must protect the approved heading phrase boundaries from internal breaks.`);
}
const japaneseCss = await text("theme-ja.css");
const typesettingProperties = new Set([
  "--font-sans", "font-family", "font-size", "font-weight", "line-height", "line-break",
  "word-break", "overflow-wrap", "letter-spacing", "text-wrap", "text-autospace", "white-space"
]);
for (const [, selector, declarations] of japaneseCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  for (const [, property] of declarations.matchAll(/([\w-]+)\s*:[^;]+;/g)) {
    check(typesettingProperties.has(property) ||
      (property === "display" && selector.trim() === ".ja-phrase, .hero-reveal > span" &&
        declarations.includes("white-space: nowrap") && declarations.includes("display: inline-block")),
      `theme-ja.css must change only typesetting, not ${property}.`);
  }
}
check(japaneseCss.includes('--font-sans: "Yu Gothic", "YuGothic", "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif') &&
  japaneseCss.includes("body { font-weight: 500;") &&
  japaneseCss.includes("word-break: keep-all") && japaneseCss.includes("white-space: nowrap") &&
  japaneseCss.includes("@supports (word-break: auto-phrase)") && japaneseCss.includes("word-break: auto-phrase") &&
  japaneseCss.includes("line-break: strict") && japaneseCss.includes("word-break: normal") &&
  japaneseCss.includes("overflow-wrap: anywhere") && japaneseCss.includes("text-wrap: balance") &&
  japaneseCss.includes("@supports (text-autospace: normal)"),
  "Japanese typesetting must use Yu Gothic, medium body text, protected phrases, auto-phrase enhancement and progressive autospace.");
for (const [page, translated] of [["home", japanese], ["How it works", japaneseHow]]) {
  check(!/\bclass="[^"]*\b(?:st|harness-status)\b/.test(translated) &&
    !/\b(?:Building|Next)\b/.test(translated.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "")),
  `Japanese ${page} must not show delivery status labels.`);
}
check(count(japaneseHow, /<video class="screen-clip"/g) === 4 &&
  japaneseHow.includes('href="/ja/#demo">ウェイトリストに登録</a>') &&
  japaneseHow.includes('href="/ja/security/">データとセキュリティ &rarr;</a>'),
"Japanese How it works must retain its four clips, security link and demo CTA.");

const japaneseForm = japanese.match(/<form\b[^>]*\bid="waitlistForm"[^>]*>[\s\S]*?<\/form>/)?.[0] || "";
const japaneseControls = [...japaneseForm.matchAll(/<(input|select)\b[^>]*>/g)].map(([tag]) => tag);
const japaneseLabels = {
  email: "会社のメールアドレス", lastName: "姓", firstName: "名", jobTitle: "役職",
  phone: "電話番号", company: "会社名", industry: "業種", companySize: "従業員数", country: "国"
};
check(count(japanese, /<form\b/g) === 1 && japaneseControls.map((control) =>
  control.match(/\bname="([^"]+)"/)?.[1]).join() ===
  "lastName,firstName,email,jobTitle,company,phone,industry,companySize,country,website",
"Japanese form must retain all fields with surname before given name in native tab order.");
for (const [name, label] of Object.entries(japaneseLabels)) {
  const control = japaneseControls.find((tag) => tag.includes(`name="${name}"`));
  const englishControl = controls.find(([tag]) => tag.includes(`name="${name}"`))?.[0];
  check(control === englishControl && japaneseForm.includes(`<label for="demo-${name}">${label}</label>`) &&
    japaneseForm.includes(`<p class="signup-error" id="demo-${name}-error" hidden></p>`),
  `Japanese ${name} must retain English control attributes and a connected Japanese label and error.`);
}
for (const [name, placeholder, labels] of [
  ["industry", "業種を選んでください", ["テクノロジー", "金融", "専門サービス", "教育", "エネルギー", "官公庁", "医療", "製造", "メディア", "非営利", "不動産", "小売", "通信", "運輸", "その他"]],
  ["companySize", "範囲を選んでください", ["1〜49 人", "50〜199 人", "200〜999 人", "1,000 人以上"]],
  ["country", "国を選んでください", null]
]) {
  const select = japaneseForm.match(new RegExp(`<select\\b[^>]*\\bname="${name}"[^>]*>([\\s\\S]*?)<\\/select>`))?.[1] || "";
  const options = [...select.matchAll(/<option value="([^"]*)">([^<]+)<\/option>/g)];
  const values = [...access.form.fields.find((field) => field.name === name).options];
  if (name === "country") [values[0], values[1]] = [values[1], values[0]];
  check(options[0]?.[1] === "" && options[0]?.[2] === placeholder &&
    JSON.stringify(options.slice(1).map((option) => option[1])) === JSON.stringify(values),
  `Japanese ${name} must keep the approved placeholder, English values and Japanese priority order.`);
  if (labels) {
    check(JSON.stringify(options.slice(1).map((option) => option[2])) === JSON.stringify(labels),
      `Japanese ${name} must use the exact approved option labels.`);
  } else {
    check(options[1]?.[2] === "日本" && options[2]?.[2] === "アメリカ合衆国" &&
      options.slice(1).every((option) => /[\p{Script=Han}\p{Script=Katakana}]/u.test(option[2])),
    "All 249 Japanese country choices must have Japanese labels, Japan first and United States second.");
  }
}
check(japaneseForm.includes(`data-endpoint="${access.form.endpoint || ""}"`) &&
  japaneseForm.match(/<form\b[^>]*>/)?.[0] === form.match(/<form\b[^>]*>/)?.[0] &&
  japaneseForm.includes('type="submit" disabled>ウェイトリストに登録</button>') &&
  japaneseForm.includes('いただいた情報は、ウェイトリストのご案内と、ご希望の場合はデモの日程調整に使います。詳しくは<a href="privacy/">プライバシーポリシー</a>をご覧ください。') &&
  japanese.includes('src="/waitlist.mjs"') && !/waitlistSurvey|signup-survey|type="radio"/.test(japanese),
"Japanese form must retain the endpoint, submission attributes, consent flow, translated notices and shared client, without a survey.");
const formStructure = source => [...source.replace(/<select\b[^>]*>[\s\S]*?<\/select>/g,
  match => match.replace(/<option\b[^>]*>[\s\S]*?<\/option>/g, ""))
  .matchAll(/<(?!\/)([a-z][\w-]*)\b([^>]*)>/g)].map(([, tag, attributes]) =>
  [tag, attributes.replace(/demo-(?:firstName|lastName)/g, "demo-name")
    .replace(/name="(?:firstName|lastName)"/g, 'name="name"')
    .replace(/autocomplete="(?:given-name|family-name)"/g, 'autocomplete="name"')]);
check(JSON.stringify(formStructure(form)) === JSON.stringify(formStructure(japaneseForm)) &&
  japanese.includes('<h3 id="demoQuestion">デモも申し込みますか？</h3>') &&
  japanese.includes('id="openDemo" type="button" aria-controls="waitlistForm" aria-expanded="false">デモを申し込む</button>'),
  "The complete two-step forms must match structurally except labels, name order and country labels/order.");

const customerFacingTextFiles = deployedFiles.filter((file) => /\.(html|css|json|txt|xml|svg|m?js)$/.test(file));
const retiredR13Copy = [
  "We will email you to set up a demo.",
  "デモの日程を、メールでご相談します。",
  "We use these details only to reply about your demo.",
  "いただいた情報は、デモについてのご連絡にだけ使います。詳しくはプライバシーポリシーをご覧ください。",
  "Please enable JavaScript to request a demo here. You can also email hello@jinai.md.",
  "デモのお申し込みには JavaScript を有効にしてください。メールでも受け付けています: hello@jinai.md。",
  "When you request a demo, we collect the details you type into the form: your work email, first and last name, job title, phone number, company, industry, company size and country. We use your phone number only to arrange your demo. We also record the time of your request and whether our reply email was sent.",
  "デモをお申し込みいただくとき、フォームに入力された情報をお預かりします。会社のメールアドレス、姓名、役職、電話番号、会社名、業種、従業員数、国です。電話番号は、デモの日程調整のためだけに使います。あわせて、お申し込みの日時と、こちらからの返信メールを送れたかどうかを記録します。",
  "We use your demo request only to reply to you, set up a demo, and follow up about that request. We do not sell your information, share it for advertising, or use it to train AI models.",
  "デモのお申し込みの情報は、お申し込みへの返信、デモの日程の調整、そのお申し込みについてのご連絡にだけ使います。情報を販売したり、広告のために提供したり、AI モデルの学習に使ったりすることはありません。",
  "Google stores demo requests and sends our reply emails (Google Apps Script, Google Sheets and Gmail). GitHub hosts the website. Cloudflare provides visit counts. These providers may process data outside your country.",
  "デモのお申し込みの保存と返信メールの送信には Google（Google Apps Script、Google スプレッドシート、Gmail）を、サイトの公開には GitHub を、閲覧数の集計には Cloudflare を使っています。これらの事業者は、お客様のお住まいの国の外で情報を取り扱うことがあります。",
  "We keep a demo request for as long as we need it to respond and follow up, and we delete it sooner if you ask.",
  "デモのお申し込みの情報は、返信とその後のご連絡に必要な間だけ保存し、ご依頼があればそれより前に削除します。",
  "We're working through our waitlist, so thank you for your patience. If your company wants to try Jin AI, request a demo below.",
  "現在、ウェイトリストの方から順にご案内しています。お待たせしてすみません。会社で試したい方は、下のフォームからデモをお申し込みください。",
  "Questions about security? Email hello@jinai.md, or request a demo.",
  "Company and employee value, how it works, data and demo request."
];
function readableCopy(source) {
  return source.replace(/<button\b[^>]*class="copy-email"[^>]*>[\s\S]*?<\/button>/g, "")
    .replace(/<[^>]*>/g, "").replace(/hello@jinai\.md (?=[.,。])/g, "hello@jinai.md");
}
for (const filename of ["README.md", ".github/copilot-instructions.md", "scripts/generate-aeo.mjs",
  "index.html", "ja/index.html", "agent/index.html", "agent/content.json", "llms.txt"]) {
  const source = readableCopy(await readFile(path.join(root, filename), "utf8"));
  for (const retired of retiredR13Copy) {
    check(!source.includes(retired), `${filename} source contains retired R13 copy: ${retired}`);
  }
}
const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f]/u;
for (const relativePath of customerFacingTextFiles) {
  const source = await text(relativePath);
  const readable = readableCopy(source);
  for (const retired of retiredR13Copy) {
    check(!source.includes(retired) && !readable.includes(retired),
      `${relativePath} contains retired R13 copy: ${retired}`);
  }
  check(!/Please enable JavaScript to request a demo here\.|デモのお申し込みには JavaScript を有効にしてください。/.test(readable),
    `${relativePath} contains a retired demo-only noscript fallback.`);
  check(!source.includes("JinAI"), `${relativePath} contains the obsolete JinAI spelling.`);
  if (relativePath.startsWith("ja/") && !["ja/phone/phone.js", "ja/phone/apply.js"].includes(relativePath)) {
    check(cjk.test(source), `${relativePath} must contain Japanese text.`);
  } else {
    const englishRoute = englishPages.find(([route]) => relativePath === `${route}index.html`)?.[0];
    const allowedLink = relativePath.startsWith("phone/") && relativePath.endsWith("index.html") ?
      `<a href="/ja/${relativePath.replace(/index\.html$/, "")}" lang="ja" hreflang="ja">日本語</a>` :
      englishRoute === undefined ? "" :
        '<a href="/ja/" lang="ja" hreflang="ja" data-jin-lang="ja">日本語</a>';
    const withoutPageIndex = relativePath === "llms.txt" && exactLlmsPages ? source.replace(llmsPages, "") : source;
    const englishOnly = allowedLink ? withoutPageIndex.replace(allowedLink, "") : withoutPageIndex;
    check(!cjk.test(englishOnly), `${relativePath} contains CJK outside its Japanese footer language link or verified LLM page index.`);
  }
  const typographySource = relativePath === "ja/phone/index.html" ?
    source.replace('<tr><th scope="row">できないこと</th><td>\u2014</td><td>SMS と緊急通報</td></tr>', "") : source;
  check(!/[\u2013\u2014\u2018\u2019\u201c\u201d]/u.test(typographySource),
    `${relativePath} contains em dashes, en dashes or curly quotes.`);
  check(!/\bsetup\b/i.test(source.replaceAll(approvedCompanySolution, "")),
    `${relativePath} contains setup outside the exact R11-approved Solution body.`);
  if (!relativePath.endsWith(".html") && !["agent/content.json", "llms.txt"].includes(relativePath)) {
    check(!/\bDiscord\b|discord\.gg/i.test(source), `${relativePath} contains an out-of-scope community mention.`);
  }
  check(!/mailto:hello@jinai\.md/i.test(source), `${relativePath} must not link the contact email with mailto.`);
}

const htmlFiles = deployedFiles.filter((file) => file.endsWith(".html"));
const deployedFileSet = new Set(deployedFiles);
const htmlCache = new Map();
for (const relativePath of htmlFiles) htmlCache.set(relativePath, await text(relativePath));

function schemaNodes(value) {
  if (Array.isArray(value)) return value.flatMap(schemaNodes);
  if (!value || typeof value !== "object") return [];
  return [value, ...schemaNodes(value["@graph"])];
}

const jsonLdByFile = new Map();
let jsonLdBlockCount = 0;
let faviconPageCount = 0;
for (const [relativePath, source] of htmlCache) {
  const head = source.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];
  if (head !== undefined) {
    faviconPageCount++;
    check(head.includes('<link rel="icon" href="/favicon.svg" type="image/svg+xml">') &&
      head.includes('<link rel="icon" href="/favicon.ico" sizes="48x48">') &&
      count(head, /<link\b[^>]*\brel="icon"/g) === 2 &&
      !/<link\b[^>]*\brel="icon"[^>]*\bhref="data:/i.test(head),
      `${relativePath} must reference the crawlable SVG and ICO favicons, without an inline icon.`);
  } else {
    check(relativePath === "googled8075da2e5b1406b.html" &&
      source.trim() === "google-site-verification: googled8075da2e5b1406b.html",
      `${relativePath} must have a head unless it is the unchanged plain-text Google verification token.`);
  }
  const nodes = [];
  for (const [, json] of source.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    jsonLdBlockCount++;
    check(!json.includes("<"), `${relativePath} JSON-LD must escape less-than characters.`);
    try {
      nodes.push(...schemaNodes(JSON.parse(json)));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      check(false, `${relativePath} contains invalid JSON-LD: ${error.message}`);
    }
  }
  jsonLdByFile.set(relativePath, nodes);
}

const homeNodes = jsonLdByFile.get("index.html");
const homeWebsite = homeNodes.find(node => node["@type"] === "WebSite");
check(JSON.stringify(homeWebsite?.inLanguage) === JSON.stringify(["en", "ja"]),
  "The WebSite must declare both English and Japanese.");
const homeSoftware = homeNodes.find(node => node["@type"] === "SoftwareApplication");
check(homeSoftware && !Object.hasOwn(homeSoftware, "softwareVersion"),
  "The SoftwareApplication must not use a delivery status as a software version.");
const homeWebPage = homeNodes.find(node => node["@type"] === "WebPage");
check(homeWebPage?.inLanguage === "en", "The English home WebPage must retain its English language.");
const citedSources = content.evidence.filter(item => item.source_url).map(item => item.source_url);
check(homeWebPage && (citedSources.length ?
  JSON.stringify(homeWebPage.citation) === JSON.stringify(citedSources) : !Object.hasOwn(homeWebPage, "citation")),
  "The home WebPage must cite its evidence URLs only when they are non-empty.");

const faqPages = jsonLdByFile.get("agent/index.html").filter(node => node["@type"] === "FAQPage");
check(faqPages.length === 1, "Agent must contain exactly one generated FAQPage.");
const questions = faqPages[0]?.mainEntity;
check(Array.isArray(questions) && questions.length === content.direct_answers.length &&
  questions.every((question, index) => question["@type"] === "Question" &&
    question.name === content.direct_answers[index].question &&
    question.acceptedAnswer?.["@type"] === "Answer" &&
    question.acceptedAnswer.text === content.direct_answers[index].answer),
  "Agent FAQPage questions and answers must match every direct_answers entry exactly, in order.");
const japaneseSitemapUrls = sitemapUrls.filter(url => new URL(url).pathname.startsWith("/ja/"));
const englishWebPageUrls = ["how-it-works", "security", "company", "privacy", "accessibility", "phone"]
  .map(route => `https://jinai.md/${route}/`);
for (const url of [...japaneseSitemapUrls, ...englishWebPageUrls]) {
  const language = new URL(url).pathname.startsWith("/ja/") ? "ja" : "en";
  const filename = `${new URL(url).pathname.slice(1)}index.html`;
  const page = htmlCache.get(filename) || "";
  const title = page.match(/<title>([^<]+)<\/title>/)?.[1];
  const name = language === "en" ? title?.replaceAll("&amp;", "&") : title;
  const canonical = page.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
  const pages = (jsonLdByFile.get(filename) || []).filter(node => node["@type"] === "WebPage");
  check(canonical === url && name && pages.length === 1 &&
    pages[0]["@context"] === "https://schema.org" && pages[0]["@id"] === `${url}#webpage` &&
    pages[0].url === url && pages[0].name === name && pages[0].inLanguage === language &&
    pages[0].isPartOf?.["@id"] === "https://jinai.md/#website" &&
    pages[0].about?.["@id"] === (["ja/phone/index.html", "phone/index.html"].includes(filename) ?
      "https://jinai.md/ja/phone/#service" : "https://jinai.md/#software") &&
    (filename !== "ja/index.html" || pages[0].about?.["@id"] === homeWebPage?.about?.["@id"]) &&
    pages[0].publisher?.["@id"] === "https://jinai.md/#organization",
    `${filename} needs ${language} WebPage JSON-LD matching its canonical URL, title and shared entity IDs.`);
  const description = page.match(/<meta name="description" content="([^"]+)">/)?.[1];
  check(description && pages[0]?.description === description,
    `${filename} WebPage JSON-LD description must match its existing meta description.`);
  const head = page.match(/<head\b[^>]*>([\s\S]*?)<\/head>/)?.[1] || "";
  check(count(head, /<!-- GENERATED:JSON_LD:START -->/g) === 1 &&
    count(head, /<!-- GENERATED:JSON_LD:END -->/g) === 1 &&
    /<!-- GENERATED:JSON_LD:START -->\s*<script type="application\/ld\+json">[\s\S]*?<\/script>\s*<!-- GENERATED:JSON_LD:END -->/.test(head),
    `${filename} needs its generated WebPage JSON-LD block inside head.`);
}

for (const [relativePath, source] of htmlCache) {
  if (!["resources/ai-harness/index.html", "ja/resources/ai-harness/index.html"].includes(relativePath)) {
    check(!/resources\/ai-harness\//.test(source),
      `${relativePath} must not reference a retired AI harness article.`);
  }
  const japanesePage = relativePath.startsWith("ja/");
  const component = emailComponent(japanesePage);
  const markup = source.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "");
  const components = [...markup.matchAll(/<span class="email-contact">[\s\S]*?<\/button><\/span>/g)];
  check(components.every(([match]) => match === component) &&
    !markup.replaceAll(component, "").replace(/<[^>]*>/g, "").includes("hello@jinai.md") &&
    count(markup, /class="copy-email"/g) === components.length,
    `${relativePath} must pair every visible contact email with the exact selectable copy component and its language label.`);
  const footer = source.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] || "";
  const footerCommunityLink = /^(?:ja\/)?phone\//.test(relativePath) ?
    communityLink.replace("Discord</a>", `Discord<span class="phone-visually-hidden">${japanesePage ? "（新しいタブで開きます）" : " (opens in a new tab)"}</span></a>`) : communityLink;
  const communityHeading = relativePath.startsWith("ja/phone/") && relativePath !== "ja/phone/privacy/index.html" ?
    "コミュニティ" : japanesePage ? "つながる" : "Connect";
  const connect = `<div class="${relativePath === "agent/index.html" ? "shell " : ""}footer-column"><h2>${communityHeading}</h2>${footerCommunityLink}</div>`;
  if (footer && !relativePath.startsWith("assets/")) check(footer.includes(connect) && count(footer, /https:\/\/discord\.gg\//g) === 1,
    `${relativePath} footer must contain one Connect column with only the approved Discord link.`);
  let elsewhere = relativePath.startsWith("assets/") ? source : source.replace(footer, "");
  // Company pages carry Discord only in the footer since the overview rewrite (Yu, 2026-12-11).
  check(!/\bDiscord\b|discord\.gg/i.test(elsewhere),
    `${relativePath} must not show Discord outside its footer or Company Contact (including header, hero and menus).`);
}

for (const [relativePath, source] of htmlCache) {
  const publicPath = relativePath.replace(/index\.html$/, "");
  const baseUrl = new URL(publicPath, "https://jinai.md/");
  const markup = source.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, "$1</script>");
  const references = [...markup.matchAll(/\b(?:href|src)="([^"]+)"/g)];

  if (!relativePath.startsWith("assets/")) {
    check(!/\bproduct-frame\b/.test(markup), `${relativePath} must use demo-stage, not product-frame.`);
    const duplicateLabels = [...markup.matchAll(/<(?:span|p)\b[^>]*class="mono-label"[^>]*>([^<]+)<\/(?:span|p)>\s*<h2\b[^>]*>([^<]+)<\/h2>/g)];
    check(!duplicateLabels.some(match => match[1] === match[2]),
      `${relativePath} must not repeat an H2 verbatim in its section label.`);
    // Track nesting, including inert template contents, without adding a parser dependency.
    const stack = [];
    const stages = [];
    const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
    const hasClass = (node, name) => node?.classes.includes(name);
    const clean = markup.replace(/<!--[\s\S]*?-->|<style\b[^>]*>[\s\S]*?<\/style>/g, "");
    for (const [tag, name] of clean.matchAll(/<\/?([a-z][\w:-]*)\b[^>]*>/gi)) {
      const tagName = name.toLowerCase();
      if (tag.startsWith("</")) {
        const index = stack.findLastIndex(node => node.name === tagName);
        if (index >= 0) stack.length = index;
        continue;
      }
      const parent = stack.at(-1);
      const node = { name: tagName, classes: tag.match(/\bclass="([^"]*)"/)?.[1].split(/\s+/) || [], children: [] };
      parent?.children.push(node);
      if (hasClass(node, "demo-stage")) stages.push(node);
      if (["img", "iframe"].includes(tagName) && /\bsrc="[^"]*\bassets\/demo\//.test(tag)) {
        const screen = stack.findLastIndex(ancestor => hasClass(ancestor, "hero-screen") || hasClass(ancestor, "screen"));
        check(screen >= 2 && hasClass(stack[screen - 1], "demo-window") &&
          hasClass(stack[screen - 2], "demo-stage"),
          `${relativePath}: every demo image and iframe must be inside demo-stage > demo-window > screen.`);
      }
      if (!voidTags.has(tagName)) stack.push(node);
    }
    for (const stage of stages) {
      const caption = stage.children[0]?.name === "figcaption" ? stage.children[0] : null;
      const window = stage.children[caption ? 1 : 0];
      const screen = window?.children[0];
      check(stage.name === "figure" && stage.children.length === (caption ? 2 : 1) &&
        (!caption || (!["how-it-works/index.html", "ja/how-it-works/index.html"].includes(relativePath) &&
          hasClass(caption, removedScreenCaptionClass))) &&
        window?.name === "div" && hasClass(window, "demo-window") && window.children.length === 1 &&
        screen?.name === "div" && (hasClass(screen, "hero-screen") || hasClass(screen, "screen")) &&
        screen.children.length > 0 && screen.children.every(child =>
          child.name === "img" || child.name === "iframe" ||
          (child.name === "video" && hasClass(child, "screen-clip") &&
            ["how-it-works/index.html", "ja/how-it-works/index.html"].includes(relativePath)) ||
          (child.name === "div" && hasClass(child, "screen-camera") && child.children.length === 2 &&
            child.children[0].name === "img" && child.children[1].name === "svg" &&
            hasClass(child.children[1], "workflow-cursor")) ||
          (hasClass(screen, "screen-placeholder") && child.name === "span" && hasClass(child, "placeholder-mark")) ||
          (child.name === "template" && child.children.length === 1 && child.children[0].name === "iframe")),
        `${relativePath}: demo-stage must contain one demo-window/screen, with no caption on How it works and no added title bar.`);
    }
  }

  for (const match of references) {
    const reference = match[1];
    if (/^(?:data|mailto|javascript):/i.test(reference)) continue;
    const resolved = new URL(reference, baseUrl);
    if (resolved.origin !== "https://jinai.md") continue;

    let targetPath = decodeURIComponent(resolved.pathname).replace(/^\/+/, "");
    if (!targetPath || targetPath.endsWith("/")) targetPath += "index.html";
    check(deployedFileSet.has(targetPath), `${relativePath} references missing artifact ${targetPath}.`);

    if (resolved.hash && deployedFileSet.has(targetPath) && targetPath.endsWith(".html")) {
      const targetHtml = htmlCache.get(targetPath);
      const fragment = decodeURIComponent(resolved.hash.slice(1));
      check(
        targetHtml?.includes(`id="${fragment}"`) || targetHtml?.includes(`name="${fragment}"`),
        `${relativePath} references missing fragment #${fragment} in ${targetPath}.`
      );
    }
  }
}

const phoneHtml = await text("ja/phone/index.html");
const phoneApply = await text("ja/phone/apply/index.html");
const phoneWelcome = await text("ja/phone/welcome/index.html");
const phonePrivacy = await text("ja/phone/privacy/index.html");
const englishPhone = await text("phone/index.html");
const englishPhoneApply = await text("phone/apply/index.html");
const englishPhoneWelcome = await text("phone/welcome/index.html");
const phoneConfig = await text("ja/phone/config.js");
const phoneStyles = await text("ja/phone/phone.css");
const phoneClient = await text("ja/phone/phone.js");
const phoneFormClient = await text("ja/phone/apply.js");
const phoneHeroHeading = phoneHtml.match(/<h1\b[^>]*id="hero-heading"[^>]*>([\s\S]*?)<\/h1>/)?.[1] || "";
check(/heroAiNames:\s*\[\s*"AI"/.test(phoneConfig) &&
  phoneHeroHeading.replace(/<[^>]*>/g, "") === "AIに、電話番号を。" &&
  phoneHtml.includes('aria-label="AI に、電話番号を。"') &&
  phoneHeroHeading.includes("data-hero-ai-static") && !/aria-live/.test(phoneHeroHeading) &&
  phoneHtml.includes("対応する AI アシスタントは提供開始前にご案内します。") &&
  phoneClient.includes('matchMedia("(prefers-reduced-motion: reduce)")') &&
  phoneClient.includes("nameIndex = 0;") && phoneClient.includes("renderHero();") &&
  /phone-hero-keyword\s*\{[^}]*height: 1\.3em;/.test(phoneStyles) &&
  /<\/span><span class="phone-hero-suffix">電話番号を。<\/span>$/.test(phoneHeroHeading) &&
  phoneClient.includes("clearRotation();") &&
  phoneStyles.includes("@media (prefers-reduced-motion: no-preference)"),
  "Jin Phone must keep static and accessible AI hero copy, an editable AI-first name list, the support caveat and reduced-motion-safe rotation.");
const phoneIllustrations = new Map([
  ["scene-reserve.webp", [1200, 896]],
  ["scene-callback.webp", [1200, 896]],
  ["scene-inquiry.webp", [1200, 896]],
  ["steps.webp", [1800, 764]]
]);
for (const name of phoneIllustrations.keys()) {
  const bytes = await readFile(path.join(site, "ja/phone/img", name));
  check(bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
    `Jin Phone ${name} must be a local WebP image.`);
}
const phonePages = [
  ["ja/phone/index.html", phoneHtml, false],
  ["ja/phone/apply/index.html", phoneApply, true],
  ["ja/phone/welcome/index.html", phoneWelcome, true],
  ["ja/phone/privacy/index.html", phonePrivacy, true],
  ["phone/index.html", englishPhone, false],
  ["phone/apply/index.html", englishPhoneApply, true],
  ["phone/welcome/index.html", englishPhoneWelcome, true]
];
for (const [filename, source, noindex] of phonePages) {
  const url = `https://jinai.md/${filename.replace(/index\.html$/, "")}`;
  const japanese = filename.startsWith("ja/");
  const language = japanese ? "ja" : "en";
  check(source.includes(`<html lang="${language}">`) && count(source, /<h1\b/g) === 1 &&
    /<main\b/.test(source) && source.includes(`<link rel="canonical" href="${url}">`) &&
    count(source, /rel="canonical"/g) === 1,
    `${filename} must be a self-canonical product page with its correct language, one H1 and a main landmark.`);
  if (filename !== "ja/phone/privacy/index.html") {
    const route = filename.replace(/^ja\//, "").replace(/index\.html$/, "");
    for (const [lang, prefix] of [["ja", "ja/"], ["en", ""], ["x-default", "ja/"]]) {
      check(source.includes(`<link rel="alternate" hreflang="${lang}" href="https://jinai.md/${prefix}${route}">`),
        `${filename} needs reciprocal Phone alternates with x-default=ja.`);
    }
    check(count(source, /<link rel="alternate" hreflang=/g) === 3 &&
      source.match(/<footer\b[\s\S]*?<\/footer>/)?.[0].includes(
        `<a href="/${japanese ? "" : "ja/"}${route}" lang="${japanese ? "en" : "ja"}" hreflang="${japanese ? "en" : "ja"}">${japanese ? "English" : "日本語"}</a>`),
      `${filename} needs one matching footer language link and exactly three head alternates.`);
  } else check(!/\bhreflang=/.test(source), "Phone privacy must remain Japanese-only.");
  check(noindex ? source.includes('<meta name="robots" content="noindex,follow">') :
    source.includes('<meta name="robots" content="index,follow,max-image-preview:large">'),
    `${filename} has incorrect indexing directives.`);
  check(!/<(?:script|link)\b[^>]*(?:src|href)=["'](?:https?:)?\/\/[^>]*(?:>|$)/i.test(
    source.replace(/<link\b[^>]*rel="(?:canonical|alternate)"[^>]*>/g, "")),
    `${filename} must not load external scripts, stylesheets or fonts.`);
  for (const [, attributes] of source.matchAll(/<img\b([^>]*)>/g)) {
    const src = attributes.match(/\bsrc="([^"]+)"/)?.[1] || "";
    if (/^\/brand\/jin-mark(?:-white)?\.svg$/.test(src)) continue;
    const name = src.replace(/^\/ja\/phone\/img\//, "");
    const dimensions = phoneIllustrations.get(name);
    const alt = attributes.match(/\balt="([^"]+)"/)?.[1] || "";
    check(src === `/ja/phone/img/${name}` && dimensions &&
      attributes.includes(`width="${dimensions[0]}"`) && attributes.includes(`height="${dimensions[1]}"`) &&
      (japanese ? cjk.test(alt) : alt.trim() && !cjk.test(alt)),
      `${filename} must use approved local images with intrinsic dimensions and descriptive alt text in its language.`);
    check(attributes.includes('loading="lazy"') && attributes.includes('decoding="async"'),
      `${filename} must lazy-load and asynchronously decode the illustrations.`);
  }
  for (const stylesheet of ["base.css", "theme-en.css", ...(japanese ? ["theme-ja.css"] : []), "ja/phone/phone.css"]) {
    check(source.includes(`<link rel="stylesheet" href="/${stylesheet}">`),
      `${filename} must use the shared local styles and scoped Phone styles.`);
  }
  check(japanese ? /提供開始後/.test(source) : /after launch/i.test(source),
    `${filename} must not imply immediate availability or number issuance.`);
  if (/pricingConfirmed:\s*false/.test(phoneConfig)) {
    check(!/[円¥￥]/u.test(source),
      `${filename} must not contain a currency amount while Phone pricing is unconfirmed.`);
  }
  check(!/\b(?:supercharge|unlock|seamless|effortless|revolutionize|game-changer|empower|leverage|cutting-edge|next-level)\b/i.test(source),
    `${filename} must not use banned marketing words.`);
  for (const landmark of ["header", "footer"]) {
    const section = source.match(new RegExp(`<${landmark}\\b[\\s\\S]*?<\\/${landmark}>`))?.[0] || "";
    check(new RegExp(`<a class="brand" href="/${japanese ? "ja/" : ""}phone/"[^>]*><img src="/brand/jin-mark-white\\.svg"[^>]*>Jin Phone</a>`).test(section) &&
      !/class="phone-product"/.test(section),
      `${filename} ${landmark} must use only the Jin Phone brand, linked to its product page.`);
  }
}
check(!phonePages.some(([, source]) => /<video\b/.test(source)) &&
  !/url\s*\(|gradient\s*\(/i.test(phoneStyles),
  "Jin Phone must keep recordings config-driven, without static videos, external CSS assets or gradients.");
check(/heroRecordings:\s*\[/.test(phoneConfig) &&
  phoneClient.includes('document.createElement(posterOnly ? "img" : "video")') &&
  phoneClient.includes('media.setAttribute("preload", "metadata")') &&
  phoneClient.includes('media.setAttribute("muted", "")') &&
  phoneClient.includes('media.setAttribute("playsinline", "")') &&
  phoneClient.includes('media.addEventListener("ended"') &&
  phoneClient.includes("syncRecordingPlayback();") &&
  phoneClient.includes("recordingFallback(") &&
  phoneClient.includes("text.recordingCaption") && phoneConfig.includes("実際の画面の録画です。"),
  "Jin Phone must support local recordings, looping on ended, poster-only reduced motion, visibility pauses and a logged mock fallback.");
for (const name of ["reserve", "callback", "inquiry"]) {
  const scene = phoneHtml.match(new RegExp(`<div class="phone-scene" id="scene-${name}"[\\s\\S]*?<\\/figure>`))?.[0] || "";
  check(count(scene, /<img\b/g) === 1 && scene.includes(`src="/ja/phone/img/scene-${name}.webp"`),
    `The ${name} scene must contain its single matching original illustration.`);
}
for (const id of ["quiz-result", "phone-exit"]) {
  const section = phoneHtml.slice(phoneHtml.indexOf(`id="${id}"`)).split(/<\/(?:section|dialog)>/)[0];
  check(!/<img\b/.test(section),
    `Round 11 keeps Jin Phone ${id} focused on its text and actions, without illustrations.`);
}
check(!phonePages.some(([, source]) => /\/img\/hero(?:-800)?\.webp/.test(source)) &&
  count(phoneHtml, /class="phone-hero-card /g) === 1 &&
  !/data-hero-slide\b|phone-hero-call|phone-number-card|photo-(?:sofa|street)/.test(phoneHtml + phoneClient) &&
  /data-hero-visual\b[^>]*aria-hidden="true"/.test(phoneHtml) &&
  /data-hero-recordings hidden/.test(phoneHtml) &&
  /data-hero-mock/.test(phoneHtml) &&
  !/<section\b[^>]*id="final-cta"[\s\S]*?<img\b[\s\S]*?<\/section>/.test(phoneHtml),
  "Round 14 uses one decorative recording-ready card with the existing mock, no stock photos or number plate, and no final CTA artwork.");
const phonePalette = new Map([
  ["--phone-bg", "#0A0A0B"], ["--phone-section", "var(--phone-bg)"],
  ["--phone-surface", "#161618"], ["--phone-surface-high", "var(--phone-surface)"],
  ["--phone-line", "#2C2C30"], ["--phone-text", "#F4F2EE"],
  ["--phone-muted", "#A9A49C"], ["--phone-art", "#FDF2EA"],
  ["--phone-art-scene", "#F8F3E9"],
  ["--phone-ink", "#111"],
  ["--accent", "#E0703F"], ["--accent-strong", "#E8875B"], ["--phone-hover", "#C95F31"]
]);
const phonePageVariables = phoneStyles.match(/\.phone-page\s*\{([^}]+)\}/)?.[1] || "";
// Rotating hero AI names show in their own brand colour (Yu, 2026-12-13); only these rules may use other colours.
const phoneBrandColors = new Map([["claude", "#D97757"], ["chatgpt", "#10A37F"], ["gemini", "#4285F4"], ["openclaw", "#FF4D4D"], ["grokbot", "#FFFFFF"]]);
check([...phoneBrandColors].every(([brand, value]) =>
  phoneStyles.includes(`.phone-page .phone-ai-word[data-brand="${brand}"] { color: ${value}; }`)),
  "Jin Phone hero AI names must use their brand colours.");
const phoneStylesWithoutBrands = phoneStyles.replace(/^\.phone-page \.phone-ai-word\[data-brand="[a-z]+"\] \{ color: #[0-9A-F]{6}; \}$/gm, "");
check([...phonePalette].every(([name, value]) => phonePageVariables.includes(`${name}: ${value};`)) &&
  [...phoneStylesWithoutBrands.matchAll(/#[0-9a-f]{3,6}\b/gi)].every(([value]) => [...phonePalette.values()].includes(value)) &&
  !/phone-yellow|phone-pale|phone-paper|phone-float 6s|phone-arrow/.test(phoneStyles),
  "Jin Phone must use the scoped black/orange palette, cream illustration/chat panels, and no looping CTA/illustration motion.");
check(/\.phone-page \.phone-header\s*\{[^}]*background: var\(--phone-bg\);[^}]*color: var\(--phone-text\);/.test(phoneStyles) &&
  /\.phone-hero\s*\{[^}]*background: var\(--phone-bg\);/.test(phoneStyles) &&
  phonePages.every(([, source]) => /<header\b[\s\S]*?src="\/brand\/jin-mark-white\.svg"/.test(source)) &&
  /\.phone-illustration\s*\{[^}]*height: auto;[^}]*object-fit: contain;[^}]*border: 0;/.test(phoneStyles) &&
  /\.phone-art-panel\s*\{[^}]*aspect-ratio: 4 \/ 3;[^}]*overflow: hidden;[^}]*border-radius: 20px;[^}]*background: var\(--phone-art\);/.test(phoneStyles) &&
  /\.phone-art-panel::after\s*\{[^}]*border: 1px solid rgba\(255,255,255,\.06\);/.test(phoneStyles) &&
  /\.phone-steps-art\s*\{[^}]*aspect-ratio: 1800 \/ 764;/.test(phoneStyles) &&
  /\.phone-hero-recording\s*\{[^}]*object-fit: cover;/.test(phoneStyles) &&
  /\.phone-hero-card\s*\{[^}]*width: 300px;[^}]*height: 540px;/.test(phoneStyles) &&
  /\.phone-hero-card\s*\{[^}]*width: 240px;[^}]*height: 432px;/.test(phoneStyles) &&
  !/brightness\(|Mincho|writing-mode:/.test(phoneStyles) &&
  !/\.phone-hero-grid\s*\{[^}]*max-width: none;|\.phone-call-visual\s*\{[^}]*margin-inline: -/.test(phoneStyles),
  "Jin Phone must retain whole scene/steps illustrations and one portrait hero card, without dimming, Mincho or vertical copy.");
const phoneConnection = phoneHtml.match(/<ol class="phone-connection">([\s\S]*?)<\/ol>/)?.[1] || "";
const phoneHowSection = phoneHtml.match(/<section\b[^>]*id="how"[\s\S]*?<\/section>/)?.[0] || "";
// The call example section was removed (Yu, 2026-12-13).
check(!phoneHtml.includes('id="call-example"') &&
  count(phoneConnection, /<li>/g) === 3 && !/class="phone-source"/.test(phoneConnection) &&
  !/<img\b/.test(phoneConnection) &&
  count(phoneHtml, /src="\/ja\/phone\/img\/steps\.webp"/g) === 1 &&
  phoneHowSection.includes('src="/ja/phone/img/steps.webp"') &&
  ["01", "02", "03"].every(number => phoneConnection.includes(`>${number}</span>`)),
  "Jin Phone must have no call example section, with one wide illustration accompanying three numbered steps.");
for (const id of ["scenes", "how", "connect", "features", "safety", "pricing", "application-flow", "faq", "consider", "final-cta"]) {
  check(phoneHtml.includes(`id="${id}"`), `Jin Phone must retain its ${id} section.`);
}
for (const source of ["header", "hero", "sticky", "quiz", "exit", "final", "campaign", "how"]) {
  check(phoneHtml.includes(`data-cta="${source}"`), `Jin Phone needs its ${source} CTA attribution.`);
}
for (const [, attributes] of phoneHtml.matchAll(/<a\b([^>]*\bdata-cta="[^"]+"[^>]*)>/g)) {
  const source = attributes.match(/data-cta="([^"]+)"/)?.[1];
  const href = decodeHtmlReferences(attributes.match(/href="([^"]+)"/)?.[1] || "");
  const url = new URL(href, "https://jinai.md/");
  check(url.pathname === "/ja/phone/apply/" && url.searchParams.get("from") === source &&
    [...url.searchParams.keys()].every(key => key === "from"),
    `Jin Phone ${source} application link must include only its matching non-personal source.`);
}
check(!/data-step=|data-next|data-back|phone-progress/.test(phoneApply) &&
  ["name", "email", "useCase", "aiTool", "consent"].every(name =>
    new RegExp(`<(?:input|select)\\b[^>]*\\bname="${name}"[^>]*\\brequired\\b[^>]*aria-describedby="[^"]*${name}-error"`).test(phoneApply)) &&
  count(phoneApply, /type="radio" name="useCase"/g) === 4 &&
  count(phoneApply, /type="radio" name="aiTool"/g) === 5 &&
  phoneApply.includes('name="website" tabindex="-1" autocomplete="off"') &&
  phoneApply.includes('name="note" rows="4" maxlength="500"') &&
  !/<input\b[^>]*(?:type="(?:tel|date)"|name="(?:phone|address|birthday)")/.test(phoneApply),
  "Jin Phone application must have one screen, required radio-chip fields with connected errors, note limit and honeypot, without identity information.");
check(phoneApply.includes('href="/ja/phone/privacy/" target="_blank"') &&
  phoneHtml.includes('href="/ja/phone/privacy/"') &&
  !sitemap.includes("https://jinai.md/ja/phone/privacy/"),
  "Jin Phone consent and footer must link to its dedicated noindex privacy notice outside the sitemap.");
check(count(phoneHtml, /<details\b/g) === 7 && count(phoneHtml, /<details open>/g) === 0 &&
  count(phoneHtml, /<dialog\b[^>]*aria-modal="true"/g) === 2 &&
  phoneClient.includes('event.key !== "Tab"') && phoneClient.includes('addEventListener("cancel"') &&
  phoneClient.includes("dialog.showModal()") && phoneClient.includes('style.position = "fixed"') &&
  !phoneClient.includes('style.overflow = "hidden"') &&
  !phoneClient.includes("autoQuiz") && !phoneClient.includes("25000") &&
  phoneClient.includes("7 * 24 * 60 * 60 * 1000") &&
  phoneStyles.includes("@media (prefers-reduced-motion: reduce)") &&
  phoneStyles.includes("animation: none !important"),
  "Jin Phone must retain FAQ, accessible dismissible dialogs, seven-day suppression and reduced-motion behavior.");
const phoneMain = phoneHtml.match(/<main\b[\s\S]*?<\/main>/)?.[0] || "";
check(count(phoneMain, /<a\b[^>]*data-cta=/g) === 4 &&
  count(phoneMain, /data-phone-campaign\b/g) === 1 &&
  count(phoneMain, /data-quiz-open\b/g) === 2 &&
  phoneClient.includes("sectionApplications.some(visible)") &&
  !/phone-float|float-open|float-close/.test(phoneHtml + phoneClient + phoneStyles) &&
  !phoneClient.includes("openDialog(quiz);") &&
  phoneClient.includes('readStorage("localStorage", exitKey)') &&
  phoneHtml.includes('class="phone-safety-columns"') &&
  phoneHtml.includes('class="phone-facts-list"') &&
  !/phone-hero-offer|phone-hero-facts|phone-bubble|phone-campaign-compact/.test(phoneHtml),
  "Round 10 requires four primary application CTAs, one slim band, two click-only quiz entries, no float card, a mobile-only sticky bar that yields to inline CTAs, and seven-day desktop exit suppression.");
check(phoneFormClient.includes("crypto.randomUUID()") && phoneFormClient.includes("20000") &&
  phoneFormClient.includes('post("phone-apply"') && phoneFormClient.includes('post("phone-checkout"') &&
  phoneFormClient.includes('url.hostname === "checkout.stripe.com"') &&
  phoneConfig.includes('["localhost", "127.0.0.1"].includes(location.hostname)') &&
  phoneConfig.includes('local && params.get("pricing") === "preview"') &&
  phoneConfig.includes('local && params.get("api") === "mock"'),
  "Jin Phone must retain its API contract, idempotent identifiers, timeout, trusted checkout host and local-only overrides.");
const phoneSectionIds = source => [...source.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]);
for (const [source, placeholder] of [
  [phoneHtml, "https://（提供開始時にご案内）/mcp"],
  [englishPhone, "https://(shared at launch)/mcp"]
]) {
  const section = source.match(/<section\b[^>]*id="connect"[\s\S]*?<\/section>/)?.[0] || "";
  const ids = phoneSectionIds(source);
  check(ids[ids.indexOf("how") + 1] === "connect" && ids[ids.indexOf("connect") + 1] === "safety" &&
    count(section, /id="connect-tab-(?:claude|chatgpt|mcp|code)"/g) === 4 &&
    count(section, /data-code-copy\b/g) === 4 &&
    count(section, /class="phone-connect-panel"/g) === 4 &&
    section.split(placeholder).length - 1 === 4 &&
    !/https?:\/\/|(?:[a-z0-9-]+\.)+[a-z]{2,}\b/i.test(section.replaceAll(placeholder, "")) &&
    ["get_my_number", "place_call", "list_calls", "get_call"].every(name => section.includes(`<code>${name}</code>`)),
    "Jin Phone connection guides must follow how, precede safety and retain four code tabs, launch placeholders only and the four MCP tools in both languages.");
}
check(JSON.stringify(phoneSectionIds(englishPhone)) === JSON.stringify(phoneSectionIds(phoneHtml)) &&
  !/http-equiv="refresh"|location\.replace/.test(englishPhone) &&
  englishPhone.includes('aria-label="Give your AI a phone number."') &&
  englishPhone.includes('<span class="phone-hero-suffix">a phone number.</span>') &&
  englishPhone.includes("<title>Jin Phone | Give your AI a phone number.</title>") &&
  count(englishPhone.match(/<main\b[\s\S]*?<\/main>/)?.[0] || "", /<a\b[^>]*data-cta=/g) === 4 &&
  count(englishPhone, /data-quiz-open\b/g) === 2 &&
  count(englishPhone, /<details\b/g) === 7 && !/<details\b[^>]*\bopen/.test(englishPhone),
  "English Phone must be a real twin landing page with the same section order, fixed headline, four primary CTAs, click-only quiz and seven closed FAQs.");
for (const source of [englishPhone, englishPhoneApply, englishPhoneWelcome]) {
  check(!/ja-phrase/.test(source) &&
    source.includes('href="/ja/phone/privacy/"') && source.includes(">Privacy (Japanese)") &&
    source.includes('<script src="/phone/config.js" defer></script>\n<script src="/ja/phone/config.js" defer></script>') &&
    source.includes(`<script src="/ja/phone/${source === englishPhoneApply ? "apply" : "phone"}.js" defer></script>`),
    "English Phone must use English typography, Japanese privacy and the shared localized controllers.");
  for (const [, attributes] of source.matchAll(/<a\b([^>]*\bdata-cta="[^"]+"[^>]*)>/g)) {
    const from = attributes.match(/data-cta="([^"]+)"/)?.[1];
    check(attributes.includes(`href="/phone/apply/?from=${from}"`),
      `English Phone ${from} CTA must stay in English and retain attribution.`);
  }
}
check(["phone/apply/", "phone/welcome/"].every(route =>
  !sitemapPageUrls.some(url => new URL(url).pathname.endsWith(`/${route}`))) &&
  /residents of Japan with a My Number card/.test(englishPhone.match(/class="phone-lead">([^<]+)/)?.[1] || "") &&
  /residents of Japan with a My Number card/.test(englishPhone.match(/id="faq"[\s\S]*?<\/section>/)?.[0] || "") &&
  !englishPhone.includes('id="call-example"'),
  "English Phone must keep private routes out of the sitemap and explain eligibility.");

if (errors.length) {
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Crawl metadata: ${faviconPageCount} HTML documents with SVG/ICO favicons; ${jsonLdBlockCount} JSON-LD blocks parsed; ${questions.length}/${content.direct_answers.length} exact FAQ answers; ${japaneseSitemapUrls.length} Japanese WebPages.`);
  console.log("Pages artifact passed canonical, AEO, crawler and content checks.");
}
