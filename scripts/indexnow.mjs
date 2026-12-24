// Tells IndexNow search engines (Bing and others) that the pages in sitemap.xml may have changed.
// Google does not use IndexNow. Runs after a deploy; `--dry-run` prints the request instead of sending it.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const host = "jinai.md";
const key = "6252d6a938298e86f40672b512227d4b"; // Public by design: the same value is served at /<key>.txt.
const sitemap = await readFile(path.join(root, "sitemap.xml"), "utf8");
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
if (!urlList.length || urlList.some(url => new URL(url).host !== host)) throw new Error("Sitemap has no usable URLs.");
const body = { host, key, keyLocation: `https://${host}/${key}.txt`, urlList };

if (process.argv.includes("--dry-run")) {
  console.log(JSON.stringify(body, null, 2));
} else {
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000)
  });
  if (!response.ok) throw new Error(`IndexNow answered ${response.status}: ${await response.text()}`);
  console.log(`IndexNow accepted ${urlList.length} URLs (${response.status}).`);
}
