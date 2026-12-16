import { cp, mkdir, readFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "_site");

export function phoneRecordingFiles(source) {
  const assignment = source.match(/^window\.JIN_PHONE_CONFIG = \{[\s\S]*?\n\};/)?.[0];
  if (!assignment) throw new Error("Missing Jin Phone configuration.");
  const context = { window: {} };
  runInNewContext(assignment, context, { timeout: 1000 });
  const entries = context.window.JIN_PHONE_CONFIG.heroRecordings;
  if (!Array.isArray(entries)) throw new Error("heroRecordings must be a list.");
  const localPath = /^\/ja\/phone\/img\/(?:[a-zA-Z0-9_-][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/;
  const files = new Set();
  for (const entry of entries) {
    if (!entry || !["name", "label"].every(key => typeof entry[key] === "string" && entry[key].trim()) ||
        !["width", "height"].every(key => Number.isSafeInteger(entry[key]) && entry[key] > 0) ||
        typeof entry.src !== "string" || !localPath.test(entry.src) || !/\.(?:mp4|webm)$/.test(entry.src) ||
        typeof entry.poster !== "string" || !localPath.test(entry.poster) || !/\.(?:webp|png|jpe?g|avif)$/.test(entry.poster)) {
      throw new Error("Each heroRecordings entry needs a name, label, dimensions and local /ja/phone/img/ video and poster paths.");
    }
    files.add(entry.src.slice(1));
    files.add(entry.poster.slice(1));
  }
  return [...files].sort();
}

const files = [
  ".nojekyll",
  "CNAME",
  "favicon.svg",
  "favicon.ico",
  "index.html",
  "site.css",
  "base.css",
  "theme-en.css",
  "theme-ja.css",
  "site-page.css",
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
  ...new Set([
    ...phoneRecordingFiles(await readFile(path.join(root, "ja/phone/config.js"), "utf8")),
    ...phoneRecordingFiles(await readFile(path.join(root, "phone/config.js"), "utf8"))
  ]),
  "ja/phone/img/scene-reserve.webp",
  "ja/phone/img/scene-callback.webp",
  "ja/phone/img/scene-inquiry.webp",
  "ja/phone/img/steps.webp",
  "phone/index.html",
  "phone/apply/index.html",
  "phone/welcome/index.html",
  "phone/config.js",
  "how-it-works/index.html",
  "security/index.html",
  "company/index.html",
  "privacy/index.html",
  "accessibility/index.html",
  "waitlist.mjs",
  "language.js",
  "copy.js",
  "nav.js",
  "problem.js",
  "workflow.js",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "googled8075da2e5b1406b.html",
  "6252d6a938298e86f40672b512227d4b.txt",
  "human/index.html",
  "en/index.html",
  // Compatibility redirects only; the retired articles are not public content pages.
  "resources/ai-harness/index.html",
  "ja/resources/ai-harness/index.html",
  "agent/index.html",
  "agent/content.json",
  "brand/jin-mark.svg",
  "brand/jin-mark-white.svg",
  "brand/jin-mark-email.png",
  "assets/demo/app.html",
  "assets/demo/app/jin-logo.webp",
  "assets/demo/app/cursor.webp",
  "assets/demo/app/muse-code.webp",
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
  "assets/figures/problem-tools.webp",
  "assets/figures/problem-busy.webp",
  "assets/figures/problem-how.webp",
  "assets/figures/how-connect.webp",
  "assets/figures/how-spot.webp",
  "assets/figures/how-prepare.webp",
  "assets/figures/how-share.webp",
  "shots/og-b2b.png"
];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });

  for (const relativePath of files) {
    const destination = path.join(output, relativePath);
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(path.join(root, relativePath), destination);
  }

  console.log(`Built ${files.length} allowlisted files in _site.`);
}
