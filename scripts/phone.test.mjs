import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import vm from "node:vm";
import { phoneRecordingFiles } from "./build-pages.mjs";

const root = new URL("../", import.meta.url);
const [configSource, applySource, phoneSource, applyHtml, phoneHtml, welcomeHtml, phoneStyles, privacyHtml] = await Promise.all(
  ["ja/phone/config.js", "ja/phone/apply.js", "ja/phone/phone.js", "ja/phone/apply/index.html",
    "ja/phone/index.html", "ja/phone/welcome/index.html", "ja/phone/phone.css",
    "ja/phone/privacy/index.html"].map(file => readFile(new URL(file, root), "utf8"))
);
const [englishConfigSource, englishApplyHtml, englishPhoneHtml, englishWelcomeHtml] = await Promise.all(
  ["phone/config.js", "phone/apply/index.html", "phone/index.html", "phone/welcome/index.html"]
    .map(file => readFile(new URL(file, root), "utf8"))
);

// A small DOM fixture runs the shipped controllers against their actual HTML.
// It does not measure browser layout or replace a visual browser check.
function documentFixture(html) {
  let document;
  class Element {
    constructor(tag, attributes = {}) {
      this.tagName = tag.toUpperCase();
      this.attributes = { ...attributes };
      this.children = [];
      this.listeners = new Map();
      this.style = { setProperty(name, value) { this[name] = value; } };
      this.hidden = Object.hasOwn(attributes, "hidden");
      this.disabled = Object.hasOwn(attributes, "disabled");
      this.checked = Object.hasOwn(attributes, "checked");
      this.value = attributes.value || "";
      if (tag === "img") { this.complete = true; this.naturalWidth = Number(attributes.width); }
      if (tag === "video" || tag === "audio") { this.paused = true; this.playCalls = 0; this.ended = false; }
      this.ownText = "";
      this.rect = { top: 10, bottom: 100, left: 10, right: 500 };
    }
    get id() { return this.attributes.id; }
    get className() { return this.attributes.class || ""; }
    set className(value) { this.attributes.class = value; }
    get classList() {
      return {
        add: name => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), name])].join(" "); },
        remove: name => { this.className = this.className.split(/\s+/).filter(value => value !== name).join(" "); },
        contains: name => this.className.split(/\s+/).includes(name),
        toggle: (name, force) => {
          const present = this.className.split(/\s+/).includes(name);
          const add = force ?? !present;
          if (add) this.classList.add(name);
          else this.classList.remove(name);
          return add;
        }
      };
    }
    get dataset() {
      const attribute = name => `data-${name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
      return new Proxy({}, {
        get: (_, name) => this.attributes[attribute(name)],
        set: (_, name, value) => { this.attributes[attribute(name)] = String(value); return true; }
      });
    }
    get textContent() { return this.ownText + this.children.map(child => child.textContent).join(""); }
    set textContent(value) { this.ownText = String(value); this.children = []; }
    get isConnected() { return true; }
    get parentElement() { return this.parent; }
    get firstChild() {
      if (!this.ownText) return this.children[0];
      const parent = this;
      return {
        nodeType: 3, textContent: this.ownText,
        replaceWith(element) {
          parent.ownText = "";
          element.parent = parent;
          parent.children.unshift(element);
        }
      };
    }
    get elements() { return { namedItem: name => this.querySelector(`[name="${name}"]`) }; }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return this.attributes[name] ?? null; }
    removeAttribute(name) { delete this.attributes[name]; }
    append(...children) {
      children.forEach(child => {
        if (this.tagName === "SELECT" && !this.children.length) this.value = child.value;
        child.parent = this;
        this.children.push(child);
      });
    }
    replaceChildren(...children) { this.children = []; this.ownText = ""; this.append(...children); }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this); }
    before(element) {
      element.parent = this.parent;
      this.parent.children.splice(this.parent.children.indexOf(this), 0, element);
    }
    closest(selector) {
      for (let element = this; element; element = element.parent) if (element.matches(selector)) return element;
      return null;
    }
    matches(selector) {
      if (selector.includes(" > ")) {
        const position = selector.lastIndexOf(" > ");
        return this.matches(selector.slice(position + 3)) && this.parent?.matches(selector.slice(0, position));
      }
      if (selector.includes(" ")) {
        const position = selector.lastIndexOf(" ");
        if (!this.matches(selector.slice(position + 1))) return false;
        for (let parent = this.parent; parent; parent = parent.parent) {
          if (parent.matches(selector.slice(0, position))) return true;
        }
        return false;
      }
      if (selector.includes(":not(:disabled)") && this.disabled) return false;
      selector = selector.replace(":not(:disabled)", "");
      if (selector.includes(":checked") && !this.checked) return false;
      selector = selector.replace(":checked", "");
      const tag = selector.match(/^[a-z][a-z0-9]*/i)?.[0];
      if (tag && this.tagName !== tag.toUpperCase()) return false;
      const id = selector.match(/#([\w-]+)/)?.[1];
      if (id && this.id !== id) return false;
      const className = selector.match(/\.([\w-]+)/)?.[1];
      if (className && !(this.attributes.class || "").split(/\s+/).includes(className)) return false;
      return [...selector.matchAll(/\[([\w-]+)(?:=["']?([^"'\]]+)["']?)?\]/g)]
        .every(([, name, value]) => Object.hasOwn(this.attributes, name) &&
          (value === undefined || this.attributes[name] === value));
    }
    querySelectorAll(selector) {
      const selectors = selector.split(",").map(part => part.trim());
      const result = [];
      const walk = element => element.children.forEach(child => {
        if (selectors.some(part => child.matches(part))) result.push(child);
        walk(child);
      });
      walk(this);
      return result;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    addEventListener(name, listener) {
      const listeners = this.listeners.get(name) || [];
      listeners.push(listener);
      this.listeners.set(name, listeners);
    }
    async dispatch(name, values = {}) {
      const event = { target: this, preventDefault() { this.prevented = true; }, ...values };
      for (const listener of this.listeners.get(name) || []) await listener(event);
      return event;
    }
    focus() { document.activeElement = this; }
    scrollIntoView(options) { this.scrolledIntoView = options; }
    reset() {
      this.querySelectorAll("input, select").forEach(input => {
        input.checked = Object.hasOwn(input.attributes, "checked");
        input.value = input.attributes.value || "";
      });
    }
    reportValidity() { this.validityReported = true; }
    getClientRects() {
      for (let element = this; element; element = element.parent) if (element.hidden) return [];
      return [this.rect];
    }
    getBoundingClientRect() {
      const headline = this.closest("#hero-heading");
      const size = parseFloat(headline?.style.fontSize || headline?.baseFontSize || 48);
      const width = this.className === "phone-ai-slot" ? parseFloat(this.style.width || this.textContent.length * size * 22 / 48) :
        this.className === "phone-ai-measure" ? this.textContent.length * size * 22 / 48 :
          this.className === "phone-hero-suffix" ? size * 6 :
          this.className === "phone-counter" ? this.textContent.length * 26 : (this.rect.right - this.rect.left);
      return { ...this.rect, width };
    }
    showModal() { this.open = true; }
    close() { this.open = false; return this.dispatch("close"); }
    play() { this.paused = false; this.ended = false; this.playCalls++; return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  document = new Element("document");
  const stack = [document];
  const voidTags = new Set(["meta", "link", "img", "input", "br", "hr", "source"]);
  const clean = html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/g, "");
  for (const match of clean.matchAll(/<\/?([a-z][\w-]*)\b([^>]*?)>|([^<]+)/gi)) {
    if (match[3]) { stack.at(-1).ownText += match[3]; continue; }
    const name = match[1].toLowerCase();
    if (match[0].startsWith("</")) {
      const index = stack.findLastIndex(element => element.tagName === name.toUpperCase());
      if (index > 0) stack.length = index;
      continue;
    }
    const attributes = Object.fromEntries([...match[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)]
      .map(([, key, value]) => [key, value ?? ""]));
    const element = new Element(name, attributes);
    stack.at(-1).append(element);
    if (!voidTags.has(name)) stack.push(element);
  }
  document.documentElement = document.querySelector("html");
  document.body = document.querySelector("body");
  document.activeElement = document.body;
  document.getElementById = id => document.querySelectorAll("[id]").find(element => element.id === id) || null;
  document.createElement = tag => new Element(tag);
  document.createTextNode = text => {
    const element = new Element("#text");
    element.textContent = text;
    return element;
  };
  document.documentElement.scrollHeight = 4000;
  return document;
}

function fixture({ html = applyHtml, query = "", host = "localhost", fetch: fetchImpl, confirmed = false, desktop = false, width = 1440, reducedMotion = false, observers = false, recordings, callAudio } = {}) {
  const document = documentFixture(html);
  const english = html.includes('<html lang="en">');
  const landing = [phoneHtml, englishPhoneHtml].includes(html);
  const welcome = [welcomeHtml, englishWelcomeHtml].includes(html);
  if (landing) {
    document.getElementById("hero-heading").baseFontSize = width < 600 ? 32 : 48;
    // Fixtures must distinguish offscreen section links from the hero action.
    document.getElementById("main").querySelectorAll("a[data-cta]").forEach(link => {
      link.rect = { top: 5000, bottom: 5100 };
    });
    document.getElementById("hero-apply").rect = { top: 10, bottom: 100 };
    document.querySelector(".phone-header").rect = { top: 0, bottom: 68 };
    document.getElementById("faq").rect = { top: 5000, bottom: 6000 };
    document.getElementById("pricing").rect = { top: 5000, bottom: 6000 };
    document.getElementById("final-cta").rect = { top: 5000, bottom: 6000 };
    document.querySelector("footer").rect = { top: 7000, bottom: 8000 };
  }
  const route = `${english ? "" : "ja/"}phone/${landing ? "" : welcome ? "welcome/" : "apply/"}`;
  const location = new URL(`http://${host}/${route}${query}`);
  const destinations = [];
  location.assign = url => destinations.push(url);
  const timers = new Map();
  const logs = [];
  const requests = [];
  const media = { matches: reducedMotion, addEventListener: (...args) => document.addEventListener(...args) };
  const observed = [];
  const frames = new Map();
  let sequence = 0;
  const window = documentFixture("<html><body></body></html>");
  Object.assign(window, {
    innerHeight: 800, innerWidth: width, scrollY: 0, document, location,
    localStorage: new Map(), sessionStorage: new Map()
  });
  window.scrollTo = options => { window.scrollY = options.top; };
  for (const name of ["localStorage", "sessionStorage"]) {
    window[name].getItem = key => window[name].get(key) ?? null;
    window[name].setItem = (key, value) => window[name].set(key, value);
  }
  const context = vm.createContext({
    window, document, location, URL, URLSearchParams, AbortController,
    getComputedStyle: element => ({ fontSize: element.style.fontSize || `${element.baseFontSize || 48}px` }),
    crypto: { randomUUID: () => `00000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}` },
    console: { warn: (...args) => logs.push(args), error: (...args) => logs.push(args) },
    setTimeout: (work, delay) => { const id = ++sequence; timers.set(id, { work, delay }); return id; },
    clearTimeout: id => timers.delete(id),
    requestAnimationFrame: work => {
      if (!observers) return work();
      const id = ++sequence;
      frames.set(id, work);
      return id;
    },
    cancelAnimationFrame: id => frames.delete(id),
    ...(observers ? { IntersectionObserver: class {
      constructor(callback) { this.callback = callback; this.targets = new Set(); observed.push(this); }
      observe(target) { this.targets.add(target); }
      unobserve(target) { this.targets.delete(target); }
      disconnect() { this.targets.clear(); }
    } } : {}),
    matchMedia: query => query.includes("prefers-reduced-motion") ? media : ({
      matches: width >= Number(query.match(/min-width:\s*(\d+)px/)?.[1] || 0) &&
        width <= Number(query.match(/max-width:\s*(\d+)px/)?.[1] || Infinity) &&
        (!query.includes("hover: hover") || desktop)
    }),
    FormData: class {
      constructor(form) {
        this.values = new Map(form.querySelectorAll("[name]").filter(element =>
          element.attributes.type !== "radio" || element.checked).map(element => [element.attributes.name, element.value]));
      }
      get(name) { return this.values.get(name); }
    },
    fetch: async (url, options) => {
      requests.push({ url, options, payload: JSON.parse(options.body) });
      if (!fetchImpl) throw new Error("Unexpected network request in mock test.");
      return fetchImpl(url, options);
    }
  });
  if (english) vm.runInContext(confirmed ?
    englishConfigSource.replace('"pricingConfirmed": false', '"pricingConfirmed": true') : englishConfigSource, context);
  vm.runInContext(confirmed ? configSource.replace("pricingConfirmed: false", "pricingConfirmed: true") : configSource, context);
  if (recordings) window.JIN_PHONE.heroRecordings = recordings;
  if (callAudio) window.JIN_PHONE.callAudio = callAudio;
  const run = source => vm.runInContext(source, context);
  const get = id => document.getElementById(id);
  return { document, window, location, context, get, run, timers, logs, requests, destinations, media, observed, frames };
}
function fill(f, changes = {}) {
  for (const [id, value] of Object.entries({
    useCase: "reserve", aiTool: "claude", name: "テスト 利用者",
    email: "phone+test@example.com", note: "", ...changes
  })) setField(f, id, value);
  f.get("consent").checked = true;
}
function setField(f, name, value) {
  const radios = f.document.querySelectorAll(`input[name="${name}"][type="radio"]`);
  if (radios.length) radios.forEach(input => { input.checked = input.value === value; });
  else f.get(name).value = value;
}
function fieldValue(f, name) {
  return f.document.querySelector(`input[name="${name}"]:checked`)?.value || "";
}
function passHero(f) {
  f.document.querySelector(".phone-hero").rect = { top: -900, bottom: -10 };
  f.get("hero-apply").rect = { top: -500, bottom: -400 };
}
const quizTrigger = f => f.document.querySelector(".phone-hero-meta").querySelector("[data-quiz-open]");
const response = (status, data) => ({ status, json: async () => data });
const application = { ok: true, applicationId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", paymentsEnabled: false };

test("hero name list starts with AI; static title, heading and accessible name stay unchanged", () => {
  const f = fixture({ html: phoneHtml });
  const names = Array.from(f.window.JIN_PHONE.heroAiNames);
  assert.equal(names[0], "AI");
  assert.ok(names.length > 1 && names.every(name => typeof name === "string" && name.trim()));
  assert.match(configSource, /heroAiNames/);
  const staticHeading = phoneHtml.match(/<h1\b[^>]*id="hero-heading"[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.equal(staticHeading.replace(/<[^>]*>/g, ""), "AIに、電話番号を。");
  assert.equal(f.get("hero-heading").getAttribute("aria-label"), "AI に、電話番号を。");
  assert.match(phoneHtml, /<title>Jin Phone \| AI に、電話番号を。<\/title>/);
  assert.match(phoneHtml, /対応する AI アシスタントは提供開始前にご案内します。/);
  f.run(phoneSource);
  assert.equal(f.document.querySelector(".phone-ai-slot").getAttribute("aria-hidden"), "true");
  assert.equal(f.document.querySelector("[data-hero-ai-static]").textContent, "AI");
  assert.equal(f.get("hero-heading").querySelector("[aria-live]"), null);
});

test("hero rotation cycles every configured name, pauses in hidden tabs and stops under reduced motion", async () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  const word = f.document.querySelector("[data-hero-ai-name]");
  const visual = f.document.querySelector("[data-hero-visual]");
  const conversations = visual.querySelectorAll("[data-hero-chat]");
  const fullCycleTicks = f.window.JIN_PHONE.heroAiNames.length * 2;
  const assertSynchronized = index => {
    assert.equal(word.textContent, f.window.JIN_PHONE.heroAiNames[index % f.window.JIN_PHONE.heroAiNames.length]);
    assert.equal(f.document.querySelector("[data-hero-chat-name]").textContent, word.textContent);
    assert.equal(visual.dataset.nameIndex, String(index % f.window.JIN_PHONE.heroAiNames.length));
    const activeChat = conversations.filter(chat => chat.dataset.active === "true");
    assert.equal(activeChat.length, 1);
    assert.equal(visual.dataset.conversationIndex, String(index % conversations.length));
    assert.equal(activeChat[0], conversations[index % conversations.length]);
  };
  assertSynchronized(0);
  const fire = delay => {
    const timer = [...f.timers].find(([, timer]) => timer.delay === delay);
    assert.ok(timer, `scheduled ${delay}ms timer`);
    f.timers.delete(timer[0]);
    timer[1].work();
  };
  for (let tick = 1; tick <= fullCycleTicks; tick++) {
    fire(2220);
    assert.equal(word.dataset.phase, "out");
    fire(180);
    assert.equal(word.dataset.phase, "in");
    assertSynchronized(tick);
  }
  fire(2220);
  f.document.hidden = true;
  await f.document.dispatch("visibilitychange");
  assert.equal(word.textContent, "AI");
  assertSynchronized(fullCycleTicks);
  assert.ok(![...f.timers.values()].some(timer => [2220, 180].includes(timer.delay)));
  f.document.hidden = false;
  await f.document.dispatch("visibilitychange");
  fire(2220);
  fire(180);
  assert.equal(word.textContent, f.window.JIN_PHONE.heroAiNames[1]);
  assertSynchronized(fullCycleTicks + 1);
  f.media.matches = true;
  await f.document.dispatch("change");
  assert.equal(word.textContent, "AI");
  assertSynchronized(0);
  assert.ok(![...f.timers.values()].some(timer => [2220, 180].includes(timer.delay)));
  const reduced = fixture({ html: phoneHtml, reducedMotion: true, observers: true });
  reduced.run(phoneSource);
  assert.equal(reduced.document.querySelector("[data-hero-ai-name]").textContent, "AI");
  assert.equal(reduced.document.querySelector("[data-hero-chat-name]").textContent, "AI");
  assert.equal(reduced.document.querySelector("[data-hero-visual]").dataset.conversationIndex, "0");
  assert.ok(![...reduced.timers.values()].some(timer => [2220, 180].includes(timer.delay)));
  assert.equal(reduced.document.documentElement.classList.contains("phone-motion-ready"), false);
  assert.equal(reduced.document.querySelectorAll('[data-phone-reveal="pending"]').length, 0);
});

test("the fixed second headline line stays outside the rotating line at one common type size", () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  const word = f.document.querySelector("[data-hero-ai-name]");
  const line = f.document.querySelector(".phone-hero-keyword");
  const suffix = f.document.querySelector(".phone-hero-suffix");
  assert.equal(suffix.parentElement, f.get("hero-heading"));
  assert.equal(suffix.textContent, "電話番号を。");
  assert.equal(line.querySelector(".phone-hero-suffix"), null);
  const size = f.get("hero-heading").style.fontSize;
  for (const name of [...f.window.JIN_PHONE.heroAiNames.slice(1), "AI"]) {
    for (const delay of [2220, 180]) {
      const timer = [...f.timers].find(([, timer]) => timer.delay === delay);
      assert.ok(timer);
      f.timers.delete(timer[0]);
      timer[1].work();
    }
    assert.equal(word.textContent, name);
    assert.equal(f.get("hero-heading").style.fontSize, size);
    assert.equal(suffix.textContent, "電話番号を。");
    assert.equal(word.style["--phone-ai-scale"], undefined);
  }
  assert.match(phoneStyles, /\.phone-ai-slot\s*\{[^}]*justify-content: flex-start;/);
  assert.match(phoneStyles, /\.phone-hero-keyword\s*\{[^}]*display: block;[^}]*height: 1\.3em;/);
  assert.match(phoneStyles, /\.phone-hero-suffix\s*\{[^}]*display: block;[^}]*white-space: nowrap;/);
  assert.doesNotMatch(phoneSource, /headline\.style\.fontSize|phone-name-wrap/);
  assert.doesNotMatch(phoneStyles, /transition:\s*width/);
});

test("one decorative slanted card has a static accessible description, with the mock and support caveat", () => {
  const f = fixture({ html: phoneHtml });
  const visual = f.document.querySelector(".phone-call-visual");
  const stage = visual.querySelector("[data-hero-visual]");
  assert.equal(stage.getAttribute("aria-hidden"), "true");
  assert.equal(stage.querySelectorAll(".phone-hero-card").length, 1);
  assert.equal(stage.querySelectorAll("[aria-live]").length, 0);
  assert.equal(visual.querySelector(".phone-visually-hidden").textContent,
    "AI アシスタントに電話を頼み、Jin Phone が電話をかける様子の例");
  assert.equal(visual.querySelector("figcaption").textContent,
    "画面はイメージです。対応する AI アシスタントは提供開始前にご案内します。");
  assert.equal((visual.textContent.match(/対応する AI アシスタントは提供開始前にご案内します。/g) || []).length, 1);
  assert.match(phoneStyles, /\.phone-hero-card\s*\{[^}]*border-radius: 28px;[^}]*transform: skewY\(-6deg\);/);
  assert.match(phoneStyles, /\.phone-hero-card-content\s*\{[^}]*transform: skewY\(6deg\);/);
  // A screen clip is shown straight: the slant is removed while the recordings are on screen.
  assert.match(phoneStyles, /\.phone-hero-card:has\(\.phone-hero-recordings:not\(\[hidden\]\)\)\s*\{\s*transform: none;/);
});

const heroRecordings = [
  { name: "Grok Bot", src: "/ja/phone/img/rec-grok-bot.mp4", poster: "/ja/phone/img/rec-grok-bot.webp",
    width: 720, height: 1296, label: "Grok Bot の実際の画面" },
  { name: "Muse", src: "/ja/phone/img/rec-muse.webm", poster: "/ja/phone/img/rec-muse.webp",
    width: 720, height: 1296, label: "Muse の実際の画面" }
];
const activeRecording = f => f.document.querySelector('.phone-hero-recording[data-active="true"]');

test("an empty recording list preserves the HTML mock without creating media or recording captions", () => {
  const f = fixture({ html: phoneHtml, recordings: [] });
  f.run(phoneSource);
  assert.deepEqual(Array.from(f.window.JIN_PHONE.heroRecordings), []);
  assert.equal(f.document.querySelector("[data-hero-mock]").hidden, false);
  assert.equal(f.document.querySelector("[data-hero-recordings]").children.length, 0);
  assert.equal(f.document.querySelector("[data-hero-recording-label]").hidden, true);
  assert.match(f.document.querySelector("[data-hero-caption]").textContent, /画面はイメージです/);
});

test("the shipped hero clips are screen images shown on their own: no label, no caption, never the real-recording caption", async () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  const shipped = Array.from(f.window.JIN_PHONE.heroRecordings);
  assert.deepEqual(shipped.map(entry => entry.name), ["Assistant 1", "Assistant 2", "Assistant 3"]);
  for (const entry of shipped) {
    assert.match(entry.src, /^\/ja\/phone\/img\/rec-[a-z-]+-mock\.mp4$/);
    assert.equal(entry.notes, false);
    assert.doesNotMatch(entry.label, /実際/);
    assert.doesNotMatch(entry.name + entry.label, /Muse|Grok|Dot|Claude|ChatGPT|Gemini|OpenClaw/);
  }
  const first = f.document.querySelector("video");
  await first.dispatch("loadeddata");
  assert.equal(f.document.querySelector("[data-hero-recording-label]").hidden, true);
  const caption = f.document.querySelector("[data-hero-caption]");
  assert.equal(caption.hidden, true);
  assert.doesNotMatch(caption.textContent, /実際の画面の録画/);
});

const callAudio = {
  src: "/ja/phone/img/call-example.m4a", duration: 48, heading: "実際の通話の録音と文字起こし", play: "音声を聞く", pause: "止める",
  aiLabel: "AI", otherLabel: "お店", result: "20時、2名で予約できました。", note: "※ 録音です。",
  lines: [{ who: "ai", text: "AI アシスタントです。", at: 0 }, { who: "other", text: "はい。", at: 6 }, { who: "ai", text: "お願いします。", at: 9 }]
};

test("without a call recording the written call example stays and no player is created", () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  assert.equal(f.window.JIN_PHONE.callAudio, null);
  const section = f.document.getElementById("call-example");
  assert.equal(section.querySelector("audio"), null);
  assert.equal(section.querySelector(".phone-transcript").children.length, 6);
});

test("a configured call recording replaces the example with its transcript and follows playback", async () => {
  const f = fixture({ html: phoneHtml, callAudio });
  f.run(phoneSource);
  const section = f.document.getElementById("call-example");
  const audio = section.querySelector("audio");
  assert.equal(audio.getAttribute("src"), callAudio.src);
  assert.equal(audio.getAttribute("preload"), "none");
  assert.equal(section.querySelector(".phone-script").querySelector("h3").textContent, callAudio.heading);
  assert.equal(section.querySelector(".phone-source").textContent, callAudio.note);
  assert.equal(section.querySelector(".phone-failure-example").hidden, true);
  const rows = Array.from(section.querySelector(".phone-transcript").children);
  assert.deepEqual(rows.map(row => row.querySelector("dt").textContent), ["AI", "お店", "AI"]);
  assert.deepEqual(rows.map(row => row.querySelector("button").textContent), callAudio.lines.map(line => line.text));
  const toggle = section.querySelector(".phone-call-play");
  assert.equal(toggle.textContent, "音声を聞く");
  assert.equal(section.querySelector(".phone-call-time").textContent, "0:00 / 0:48");
  assert.ok(rows.every(row => row.dataset.active === undefined));

  await toggle.dispatch("click");
  assert.equal(audio.playCalls, 1);
  await audio.dispatch("play");
  audio.currentTime = 7;
  await audio.dispatch("timeupdate");
  assert.equal(toggle.textContent, "止める");
  assert.equal(toggle.getAttribute("aria-pressed"), "true");
  assert.equal(section.querySelector(".phone-call-time").textContent, "0:07 / 0:48");
  assert.deepEqual(rows.map(row => row.dataset.active), [undefined, "true", undefined]);

  await rows[2].querySelector("button").dispatch("click");
  assert.equal(audio.currentTime, 9);
  await audio.dispatch("ended");
  assert.equal(audio.currentTime, 0);
  assert.equal(toggle.textContent, "音声を聞く");
  assert.ok(rows.every(row => row.dataset.active === undefined));
});

test("configured recordings cross-fade on ended, retain the previous frame until ready and loop", async () => {
  const f = fixture({ html: phoneHtml, recordings: heroRecordings });
  f.run(phoneSource);
  const first = f.document.querySelector("video");
  assert.equal(first.getAttribute("src"), heroRecordings[0].src);
  assert.equal(first.getAttribute("poster"), heroRecordings[0].poster);
  for (const attribute of ["muted", "playsinline", "autoplay"]) assert.notEqual(first.getAttribute(attribute), null);
  assert.equal(first.muted, true);
  assert.equal(first.getAttribute("preload"), "metadata");
  assert.equal(first.getAttribute("controls"), null);
  assert.equal(first.getAttribute("width"), "720");
  assert.equal(first.getAttribute("height"), "1296");
  assert.equal(f.document.querySelector("[data-hero-mock]").hidden, false);
  await first.dispatch("loadeddata");
  assert.equal(activeRecording(f), first);
  assert.equal(f.document.querySelector("[data-hero-mock]").hidden, true);
  assert.equal(f.document.querySelector("[data-hero-recording-label]").textContent, heroRecordings[0].label);
  assert.equal(f.document.querySelector("[data-hero-caption]").textContent, "実際の画面の録画です。");
  await first.dispatch("ended");
  const second = f.document.querySelectorAll("video")[1];
  assert.equal(second.getAttribute("src"), heroRecordings[1].src);
  assert.equal(activeRecording(f), first);
  assert.equal(first.paused, true);
  await second.dispatch("loadeddata");
  assert.equal(activeRecording(f), second);
  assert.equal(f.document.querySelector("[data-hero-recording-label]").textContent, heroRecordings[1].label);
  await second.dispatch("ended");
  const loop = f.document.querySelectorAll("video")[2];
  assert.equal(loop.getAttribute("src"), heroRecordings[0].src);
  await loop.dispatch("loadeddata");
  assert.equal(activeRecording(f), loop);
  assert.equal(f.document.querySelectorAll("video").length, 2);
  const fade = [...f.timers].find(([, timer]) => timer.delay === 300);
  fade[1].work();
  assert.equal(f.document.querySelectorAll("video").length, 1);
  await first.dispatch("error");
  assert.equal(activeRecording(f), loop);
});

test("reduced motion creates only the first poster and resets running recordings to that poster", async () => {
  for (const initiallyReduced of [true, false]) {
    const f = fixture({ html: phoneHtml, recordings: heroRecordings, reducedMotion: initiallyReduced });
    f.run(phoneSource);
    if (!initiallyReduced) {
      const video = f.document.querySelector("video");
      await video.dispatch("loadeddata");
      f.media.matches = true;
      await f.document.dispatch("change");
      assert.equal(video.paused, true);
      assert.equal(video.getAttribute("autoplay"), null);
    }
    assert.equal(f.document.querySelectorAll("video").length, 0);
    const poster = f.document.querySelector("[data-hero-recordings]").querySelector("img");
    assert.equal(poster.getAttribute("src"), heroRecordings[0].poster);
    assert.equal(poster.getAttribute("alt"), heroRecordings[0].label);
    await poster.dispatch("load");
    assert.equal(activeRecording(f), poster);
    assert.equal(f.document.querySelector("[data-hero-visual]").dataset.mode, "poster");
    assert.equal(f.document.querySelector("[data-hero-ai-name]").textContent, "AI");
    assert.equal(f.document.querySelector("[data-hero-caption]").textContent, "実際の画面の録画です。");
  }
});

test("recordings pause offscreen and in hidden tabs; only the current recording resumes", async () => {
  const f = fixture({ html: phoneHtml, recordings: heroRecordings, observers: true });
  f.run(phoneSource);
  const video = f.document.querySelector("video");
  await video.dispatch("loadeddata");
  assert.equal(video.paused, true);
  assert.equal(video.getAttribute("autoplay"), null);
  const visual = f.document.querySelector("[data-hero-visual]");
  const observer = f.observed.find(observer => observer.targets.has(visual));
  observer.callback([{ target: visual, isIntersecting: true }]);
  assert.equal(video.paused, false);
  observer.callback([{ target: visual, isIntersecting: false }]);
  assert.equal(video.paused, true);
  observer.callback([{ target: visual, isIntersecting: true }]);
  f.document.hidden = true;
  await f.document.dispatch("visibilitychange");
  assert.equal(video.paused, true);
  f.document.hidden = false;
  await f.document.dispatch("visibilitychange");
  assert.equal(video.paused, false);
});

test("video and poster failures log an error and restore the synchronized mock and its caveat", async () => {
  for (const reducedMotion of [false, true]) {
    const f = fixture({ html: phoneHtml, recordings: heroRecordings, reducedMotion });
    f.run(phoneSource);
    const media = f.document.querySelector("[data-hero-recordings]").children[0];
    await media.dispatch(reducedMotion ? "load" : "loadeddata");
    await media.dispatch("error");
    assert.equal(f.document.querySelector("[data-hero-recordings]").hidden, true);
    assert.equal(f.document.querySelector("[data-hero-mock]").hidden, false);
    assert.equal(f.document.querySelector("[data-hero-recording-label]").hidden, true);
    assert.match(f.document.querySelector("[data-hero-caption]").textContent, /画面はイメージです/);
    assert.match(f.logs[0][0], /recording could not be loaded/);
    if (!reducedMotion) {
      for (const delay of [2220, 180]) {
        const [id, timer] = [...f.timers].find(([, timer]) => timer.delay === delay);
        f.timers.delete(id);
        timer.work();
      }
      assert.equal(f.document.querySelector("[data-hero-chat-name]").textContent, "Muse");
      assert.equal(f.document.querySelector("[data-hero-ai-name]").textContent, "Muse");
    }
  }
});

test("recording allowlists derive exactly from config and reject nonlocal or invalid media", () => {
  const shippedList = /heroRecordings: \[[\s\S]*?\n  \],/;
  assert.match(configSource, shippedList);
  const source = entries => configSource.replace(shippedList, `heroRecordings: ${JSON.stringify(entries)},`);
  assert.deepEqual(phoneRecordingFiles(source([])), []);
  assert.deepEqual(phoneRecordingFiles(configSource), ["dots", "grok-bot", "muse"].flatMap(slug =>
    [`ja/phone/img/rec-${slug}-mock.mp4`, `ja/phone/img/rec-${slug}-mock.webp`]));
  assert.deepEqual(phoneRecordingFiles(source(heroRecordings)),
    heroRecordings.flatMap(entry => [entry.src.slice(1), entry.poster.slice(1)]).sort());
  for (const invalid of [
    { src: "https://example.com/recording.mp4" }, { src: "//example.com/recording.mp4" },
    { src: "/ja/phone/img/../private.mp4" }, { src: "/ja/phone/img/clip.mp4?track=1" },
    { src: "/assets/clip.mp4" }, { src: "/ja/phone/img/clip.gif" },
    { poster: "https://example.com/poster.webp" }, { poster: "/ja/phone/img/../poster.webp" },
    { poster: "/ja/phone/img/poster.svg" }, { width: 0 }, { label: "" }
  ]) assert.throws(() => phoneRecordingFiles(source([{ ...heroRecordings[0], ...invalid }])), /heroRecordings/);
  assert.throws(() => phoneRecordingFiles(source(null)), /heroRecordings must be a list/);
});

test("reveals run once and settle when motion is reduced", async () => {
  const f = fixture({ html: phoneHtml, observers: true });
  f.run(phoneSource);
  const observer = f.observed.find(observer => [...observer.targets].some(target => target.dataset.phoneReveal === "pending"));
  assert.ok(observer);
  assert.equal(f.document.querySelector(".phone-number-tiles"), null);
  const transcript = f.document.querySelector(".phone-transcript");
  const lines = transcript.querySelectorAll("div");
  observer.callback(lines.map(target => ({ target, isIntersecting: true })));
  assert.deepEqual(lines.map(line => line.style["--phone-reveal-delay"]), ["0ms", "70ms", "140ms", "210ms", "280ms", "350ms"]);
  assert.ok(lines.every(line => line.dataset.phoneReveal === "shown" && !observer.targets.has(line)));
  f.media.matches = true;
  await f.document.dispatch("change");
  assert.equal(observer.targets.size, 0);
  assert.equal(f.document.querySelectorAll('[data-phone-reveal="pending"]').length, 0);
});

test("unsupported observers leave all reading content visible", () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  assert.equal(f.document.querySelectorAll("[data-phone-reveal]").length, 0);
  assert.match(phoneStyles, /@media \(prefers-reduced-motion: no-preference\)/);
  assert.match(phoneStyles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important; transition: none !important/);
});

test("production ignores previews and mock APIs; only exact loopback hosts enable them", () => {
  for (const host of ["jinai.md", "localhost.jinai.md", "127.0.0.2"]) {
    const f = fixture({ host, query: "?pricing=preview&api=mock&mock=ok" });
    assert.equal(f.window.JIN_PHONE.pricingConfirmed, false);
    assert.equal(f.window.JIN_PHONE.mock, false);
    assert.equal(f.window.JIN_PHONE.applyUrl("hero"), "/ja/phone/apply/?from=hero");
  }
  for (const host of ["localhost", "127.0.0.1"]) {
    const f = fixture({ host, query: "?pricing=preview&api=mock&mock=nopay" });
    assert.equal(f.window.JIN_PHONE.plans[0].monthlyYenTaxIncluded, 980);
    assert.equal(f.window.JIN_PHONE.mockState, "nopay");
    const url = new URL(f.window.JIN_PHONE.applyUrl("quiz", { use: "reserve", ai: "gemini" }), f.location);
    assert.deepEqual([...url.searchParams.keys()], ["from", "use", "ai", "pricing", "api", "mock"]);
  }
});

test("quiz choices prefill the form; unknown values and personal URL fields are ignored", () => {
  const f = fixture({ query: "?use=callback&ai=none&from=quiz&email=private@example.com" });
  f.run(applySource);
  assert.equal(fieldValue(f, "useCase"), "callback");
  assert.equal(fieldValue(f, "aiTool"), "none");
  assert.equal(f.get("email").value, "");
  assert.equal(f.get("plan-field").hidden, true);
  assert.equal(f.get("phone-prefill").hidden, false);
  assert.doesNotMatch(f.get("phone-pricing").textContent, /[円¥]/);
  const invalid = fixture({ query: "?use=bad&ai=bad&from=private" });
  invalid.run(applySource);
  assert.equal(fieldValue(invalid, "useCase"), "");
  assert.equal(fieldValue(invalid, "aiTool"), "");
  assert.equal(invalid.get("phone-prefill").hidden, true);
});

test("all mock application states retain data and never call the API", async () => {
  for (const state of ["ok", "nopay", "error"]) {
    const f = fixture({ query: `?api=mock&mock=${state}` });
    f.run(applySource);
    fill(f);
    await f.get("phone-form").dispatch("submit");
    assert.equal(f.requests.length, 0);
    assert.equal(f.get("phone-complete").hidden, state === "error");
    assert.equal(f.get("phone-pay").hidden, true);
    assert.equal(f.get("email").value, "phone+test@example.com");
    if (state === "error") {
      assert.match(f.get("phone-status").textContent, /もう一度「先行申込を送信する」/);
      assert.equal(f.get("phone-status").dataset.state, "error");
      assert.equal(f.document.activeElement, f.get("phone-status"));
      assert.equal(f.get("phone-status").scrolledIntoView.block, "center");
      assert.ok(f.get("phone-status").getClientRects().length);
    } else {
      assert.equal(f.get("complete-email").textContent, "phone+test@example.com");
      assert.equal(f.get("application-intro").hidden, true);
      assert.equal(f.get("application-notice").hidden, true);
      assert.equal(f.get("complete-heading").tagName, "H1");
      assert.ok(f.get("complete-heading").getClientRects().length);
      assert.equal(f.get("complete-heading").textContent, "先行申込を受け付けました");
      assert.equal(f.document.title, "先行申込を受け付けました | Jin Phone");
      assert.equal(f.document.querySelector(".phone-form-layout").dataset.state, "complete");
      assert.equal(f.get("payment-status").textContent, "");
      assert.match(f.get("complete-payment-note").textContent, /いま、お支払いは必要ありません/);
      assert.equal(f.get("phone-complete").querySelector(".phone-application-flow").querySelectorAll("li").length, 5);
    }
  }
});

test("validation identifies the field and honeypot blocks sending", async () => {
  const f = fixture({ query: "?api=mock" });
  f.run(applySource);
  fill(f, { email: "invalid" });
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.get("email").getAttribute("aria-invalid"), "true");
  assert.equal(f.document.activeElement, f.get("email"));
  assert.equal(f.get("phone-complete").hidden, true);
  fill(f, { note: "あ".repeat(501) });
  await f.get("phone-form").dispatch("submit");
  assert.match(f.get("note-error").textContent, /500/);
  fill(f);
  f.get("consent").checked = false;
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.document.activeElement, f.get("consent"));
  f.get("website").value = "bot";
  await f.get("phone-form").dispatch("submit");
  assert.match(f.get("phone-status").textContent, /送信できません/);
  assert.equal(f.requests.length, 0);
});

test("failed submissions reuse the request ID; changed inputs get a new ID and exact API payload", async () => {
  const f = fixture({ query: "?from=sticky", fetch: () => response(500, { ok: false, error: "storage_error" }) });
  f.run(applySource);
  fill(f);
  await f.get("phone-form").dispatch("submit");
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.requests[0].payload.requestId, f.requests[1].payload.requestId);
  f.get("note").value = "変更";
  await f.get("phone-form").dispatch("submit");
  assert.notEqual(f.requests[1].payload.requestId, f.requests[2].payload.requestId);
  assert.deepEqual(Object.keys(f.requests[0].payload).sort(),
    ["requestId", "name", "email", "useCase", "aiTool", "plan", "note", "consentVersion", "from", "website"].sort());
  assert.equal(f.requests[0].payload.plan, null);
  assert.equal(f.requests[0].payload.from, "sticky");
  assert.equal(f.requests[0].options.headers["Content-Type"], "application/json");
  assert.equal(f.requests[0].payload.consentVersion, "phone-preorder-v1");
});

test("sending is locked and timeout preserves fields and enables retry", async () => {
  const f = fixture({ fetch: (_, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener("abort", () => reject(Object.assign(new Error("Timeout"), { name: "AbortError" })));
  }) });
  f.run(applySource);
  fill(f);
  const arrow = f.get("phone-submit").querySelector('[aria-hidden="true"]');
  assert.ok(arrow);
  const pending = f.get("phone-form").dispatch("submit");
  assert.equal(f.get("phone-submit").querySelector('[aria-hidden="true"]'), arrow);
  assert.match(f.get("phone-submit-label").textContent, /送信しています/);
  assert.equal(f.get("phone-form").querySelectorAll("input, select, textarea, button").every(control => control.disabled), true);
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.requests.length, 1);
  [...f.timers.values()].find(timer => timer.delay === 20000).work();
  await pending;
  assert.match(f.get("phone-status").textContent, /通信に時間がかかりすぎました/);
  assert.equal(f.get("phone-form").querySelectorAll("input, select, textarea, button").some(control => control.disabled), false);
  assert.equal(f.get("email").value, "phone+test@example.com");
  assert.equal(f.get("phone-submit").querySelector('[aria-hidden="true"]'), arrow);
  assert.equal(f.get("phone-submit-label").textContent, "先行申込を送信する");
});

test("server field errors, rate limiting and malformed success are explicit and retryable", async () => {
  for (const [status, data, expected] of [
    [400, { ok: false, error: "invalid_email" }, /入力内容/],
    [400, { ok: false, error: "invalid_request" }, /送信内容/],
    [429, { ok: false, error: "busy" }, /混み合って/],
    [200, { ok: true, applicationId: "bad", paymentsEnabled: false }, /通信できません/]
  ]) {
    const f = fixture({ fetch: () => response(status, data) });
    f.run(applySource);
    fill(f);
    await f.get("phone-form").dispatch("submit");
    assert.match(f.get("phone-status").textContent, expected);
    assert.equal(f.get("phone-complete").hidden, true);
    if (data.error === "invalid_email") assert.equal(f.document.activeElement, f.get("email"));
  }
});

test("preview pricing and payments both gate checkout; local success opens the mock welcome page", async () => {
  const f = fixture({ query: "?pricing=preview&api=mock&mock=ok" });
  f.run(applySource);
  fill(f);
  assert.match(f.get("phone-pricing").textContent, /980\s*円/);
  assert.equal(f.get("plan-field").hidden, false);
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.get("phone-pay").hidden, false);
  assert.match(f.get("payment-plan").textContent, /スタンダード 月額980円/);
  assert.equal(f.get("payment-notice").hidden, false);
  assert.equal(f.get("payment-source").hidden, false);
  assert.match(f.get("payment-source").textContent, /仮料金/);
  await f.get("phone-pay").dispatch("click");
  assert.match(f.destinations[0], /\/ja\/phone\/welcome\/\?api=mock/);
  assert.equal(f.requests.length, 0);
  const nopay = fixture({ query: "?pricing=preview&api=mock&mock=nopay" });
  nopay.run(applySource);
  fill(nopay);
  await nopay.get("phone-form").dispatch("submit");
  assert.equal(nopay.get("phone-pay").hidden, true);
});

test("Stripe checkout uses saved IDs; unconfigured payments and untrusted redirects retain the saved application", async () => {
  for (const checkout of [
    response(200, { ok: true, url: "https://checkout.stripe.com/c/pay/example" }),
    response(503, { ok: false, error: "payments_not_configured" }),
    response(200, { ok: true, url: "https://checkout.stripe.com.evil.example/pay" }),
    response(200, { ok: true, url: "http://checkout.stripe.com/pay" })
  ]) {
    const f = fixture({ confirmed: true, fetch: url => url.endsWith("/phone-apply") ?
      response(200, { ...application, paymentsEnabled: true }) : checkout });
    f.run(applySource);
    fill(f);
    await f.get("phone-form").dispatch("submit");
    await f.get("phone-pay").dispatch("click");
    assert.equal(f.requests[1].payload.applicationId, application.applicationId);
    assert.equal(f.requests[1].payload.requestId, f.requests[0].payload.requestId);
    assert.equal(f.requests[1].payload.plan, "standard");
    if (checkout.status === 200 && (await checkout.json()).url === "https://checkout.stripe.com/c/pay/example") {
      assert.equal(f.destinations.length, 1);
    } else {
      assert.equal(f.destinations.length, 0);
      assert.match(f.get("payment-status").textContent, /先行申込は受け付けました/);
    }
  }
});

test("bilingual MCP connection guides follow how, use placeholders only and remain readable without JavaScript", () => {
  for (const [html, placeholder, labels] of [
    [phoneHtml, "https://（提供開始時にご案内）/mcp", ["Claude", "ChatGPT", "MCP 対応の AI", "Claude Code"]],
    [englishPhoneHtml, "https://(shared at launch)/mcp", ["Claude", "ChatGPT", "Any MCP client", "Claude Code"]]
  ]) {
    const document = documentFixture(html);
    const sectionIds = document.querySelectorAll("section[id]").map(section => section.id);
    assert.deepEqual(sectionIds.slice(sectionIds.indexOf("how"), sectionIds.indexOf("how") + 3),
      ["how", "connect", "safety"]);
    const section = document.getElementById("connect");
    assert.ok(document.querySelector(".phone-header").querySelectorAll("a")
      .some(link => link.getAttribute("href") === "#connect"));
    const tabs = section.querySelector(".phone-connect-tabs").querySelectorAll("a");
    const panels = section.querySelectorAll(".phone-connect-panel");
    assert.deepEqual(tabs.map(tab => tab.textContent), labels);
    assert.equal(panels.length, 4);
    assert.ok(panels.every(panel => !panel.hidden));
    assert.ok(section.querySelectorAll("[data-code-copy]").every(button => button.hidden));
    assert.equal(section.querySelector(".phone-connect-steps").querySelectorAll("li").length, 3);
    assert.deepEqual(section.querySelectorAll(".phone-connect-tools code").map(code => code.textContent),
      ["get_my_number", "place_call", "list_calls", "get_call"]);
    const code = panels.map(panel => panel.querySelector("code").textContent);
    assert.equal(code[0], placeholder);
    assert.equal(code[1], placeholder);
    assert.deepEqual(JSON.parse(code[2]), { mcpServers: { jinphone: { type: "http", url: placeholder } } });
    assert.equal(code[3], `claude mcp add --transport http jinphone ${placeholder} --header "Authorization: Bearer $JINPHONE_API_KEY"`);
    const source = html.match(/<section\b[^>]*id="connect"[\s\S]*?<\/section>/)[0];
    assert.equal(source.split(placeholder).length - 1, 4);
    assert.doesNotMatch(source.replaceAll(placeholder, ""), /https?:\/\/|(?:[a-z0-9-]+\.)+[a-z]{2,}\b/i);
    assert.doesNotMatch(source, /fly\.dev/i);
    assert.equal(section.querySelectorAll(".phone-source").length, 1);
  }
});

test("connection tabs switch independently with accessible roles, roving focus and wrapping arrow keys", async () => {
  for (const html of [phoneHtml, englishPhoneHtml]) {
    const f = fixture({ html });
    f.run(phoneSource);
    const tabList = f.get("connect-tabs");
    const tabs = tabList.querySelectorAll("a");
    const panels = f.get("connect").querySelectorAll(".phone-connect-panel");
    assert.equal(tabList.getAttribute("role"), "tablist");
    const checkSelection = selected => {
      tabs.forEach((tab, index) => {
        assert.equal(tab.getAttribute("role"), "tab");
        assert.equal(tab.getAttribute("aria-controls"), panels[index].id);
        assert.equal(tab.getAttribute("aria-selected"), String(index === selected));
        assert.equal(tab.tabIndex, index === selected ? 0 : -1);
        assert.equal(panels[index].getAttribute("role"), "tabpanel");
        assert.equal(panels[index].getAttribute("aria-labelledby"), tab.id);
        assert.equal(panels[index].hidden, index !== selected);
      });
    };
    checkSelection(0);
    for (const index of [1, 2, 0]) {
      const event = await tabs[index].dispatch("click");
      assert.equal(event.prevented, true);
      checkSelection(index);
    }
    let selected = 0;
    for (const [key, next] of [
      ["ArrowRight", 1], ["ArrowRight", 2], ["ArrowRight", 3], ["ArrowRight", 0], ["ArrowLeft", 3],
      ["Home", 0], ["ArrowUp", 3], ["End", 3], ["ArrowDown", 0]
    ]) {
      const event = await tabs[selected].dispatch("keydown", { key });
      selected = next;
      assert.equal(event.prevented, true);
      assert.equal(f.document.activeElement, tabs[selected]);
      checkSelection(selected);
    }
    assert.equal((await tabs[0].dispatch("keydown", { key: "Tab" })).prevented, undefined);
    checkSelection(0);
    assert.equal(f.get("scene-reserve").hidden, false);
    assert.equal(f.get("tab-reserve").getAttribute("aria-selected"), "true");
    assert.equal(f.window.scrollY, 0);
    assert.equal(f.location.hash, "");
  }
});

test("connection deep links select their panel with reduced motion and without observers", async () => {
  for (const html of [phoneHtml, englishPhoneHtml]) {
    const f = fixture({ html, query: "#connect-code", reducedMotion: true });
    f.run(phoneSource);
    assert.equal(f.get("connect-code").hidden, false);
    assert.equal(f.get("connect-claude").hidden, true);
    assert.equal(f.get("connect-tab-code").getAttribute("aria-selected"), "true");
    await f.get("connect-tab-code").dispatch("keydown", { key: "ArrowRight" });
    assert.equal(f.get("connect-claude").hidden, false);
    assert.equal(f.document.activeElement, f.get("connect-tab-claude"));
  }
});

test("every connection copy control writes its panel text and restores its localized label after two seconds", async () => {
  for (const [html, label, copied] of [
    [phoneHtml, "コピー", "コピーしました"], [englishPhoneHtml, "Copy", "Copied"]
  ]) {
    const f = fixture({ html });
    const writes = [];
    f.context.navigator = { clipboard: { writeText: async value => { writes.push(value); } } };
    f.run(phoneSource);
    const tabs = f.get("connect-tabs").querySelectorAll("a");
    const panels = f.get("connect").querySelectorAll(".phone-connect-panel");
    for (const [index, panel] of panels.entries()) {
      await tabs[index].dispatch("click");
      const button = panel.querySelector("[data-code-copy]");
      assert.equal(button.hidden, false);
      assert.equal(button.textContent, label);
      await button.dispatch("click");
      assert.equal(writes.at(-1), panel.querySelector("code").textContent);
      assert.equal(button.textContent, copied);
      const firstReset = [...f.timers].find(([, timer]) => timer.delay === 2000)[0];
      await button.dispatch("click");
      assert.equal(f.timers.has(firstReset), false);
      const resets = [...f.timers].filter(([, timer]) => timer.delay === 2000);
      assert.equal(resets.length, 1);
      const [id, timer] = resets[0];
      f.timers.delete(id);
      timer.work();
      assert.equal(button.textContent, label);
    }
    assert.equal(writes.length, 8);
  }
});

test("unavailable clipboard controls stay hidden and rejected copies never show success", async () => {
  for (const navigator of [undefined, {}, { clipboard: {} }]) {
    const f = fixture({ html: phoneHtml });
    if (navigator) f.context.navigator = navigator;
    f.run(phoneSource);
    assert.ok(f.get("connect").querySelectorAll("[data-code-copy]").every(button => button.hidden));
  }
  for (const html of [phoneHtml, englishPhoneHtml]) {
    const f = fixture({ html });
    f.context.navigator = { clipboard: { writeText: async () => { throw new Error("Permission denied"); } } };
    f.run(phoneSource);
    const button = f.get("connect-claude").querySelector("[data-code-copy]");
    await button.dispatch("click");
    assert.equal(button.textContent, button.dataset.copyLabel);
    assert.equal([...f.timers.values()].some(timer => timer.delay === 2000), false);
    assert.ok(f.logs.some(entry => entry[0] === "Jin Phone connection code could not be copied."));
  }
});

test("tabs, mobile sticky, click-only quiz, focus trap and focus restoration", async () => {
  const f = fixture({ html: phoneHtml, width: 375 });
  passHero(f);
  f.get("final-cta").rect = { top: 5000, bottom: 6000 };
  f.run(phoneSource);
  assert.equal(f.get("phone-sticky").hidden, false);
  await f.get("tab-reserve").dispatch("keydown", { key: "ArrowRight" });
  assert.equal(f.get("scene-reserve").hidden, true);
  assert.equal(f.get("scene-callback").hidden, false);
  f.document.body.focus();
  f.window.scrollY = 1200;
  await f.window.dispatch("scroll");
  assert.notEqual(f.get("phone-quiz").open, true);
  const trigger = quizTrigger(f);
  trigger.focus();
  await trigger.dispatch("click");
  assert.equal(f.get("phone-quiz").open, true);
  assert.equal(f.document.documentElement.style.overflow, undefined);
  assert.equal(f.document.body.style.position, "fixed");
  assert.equal(f.document.body.style.top, "-1200px");
  assert.equal(f.document.body.classList.contains("phone-modal-open"), true);
  assert.equal(f.get("phone-sticky").hidden, true);
  const close = f.get("phone-quiz").querySelector("[data-close]");
  close.focus();
  await f.get("phone-quiz").dispatch("keydown", { key: "Tab", shiftKey: true });
  assert.notEqual(f.document.activeElement, close);
  await f.get("phone-quiz").dispatch("cancel");
  assert.equal(f.get("phone-quiz").open, false);
  assert.equal(f.document.body.classList.contains("phone-modal-open"), false);
  assert.equal(f.document.body.style.position, undefined);
  assert.equal(f.window.scrollY, 1200);
  assert.equal(f.document.activeElement, trigger);
  assert.equal(f.window.sessionStorage.getItem("jin-phone-quiz-seen"), "1");
  f.get("final-cta").rect = { top: 500, bottom: 1000 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, false);
  f.document.querySelector("footer").rect = { top: 600, bottom: 1200 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, true);
});

test("no automatic quiz card or timer; exit intent is desktop-only and suppressed after quiz exposure", async () => {
  const timed = fixture({ html: phoneHtml });
  passHero(timed);
  timed.get("final-cta").rect = { top: 5000, bottom: 6000 };
  timed.run(phoneSource);
  assert.equal([...timed.timers.values()].some(timer => timer.delay === 25000), false);
  assert.notEqual(timed.get("phone-quiz").open, true);
  assert.equal(timed.document.querySelectorAll("[data-quiz-open]").length, 2);
  await quizTrigger(timed).dispatch("click");
  await timed.get("phone-quiz").dispatch("cancel");
  for (const desktop of [true, false]) {
    const f = fixture({ html: phoneHtml, desktop });
    f.run(phoneSource);
    await f.document.dispatch("mouseout", { relatedTarget: null, clientY: 0 });
    assert.equal(f.get("phone-exit").open === true, desktop);
  }
  await timed.document.dispatch("mouseout", { relatedTarget: null, clientY: 0 });
  assert.notEqual(timed.get("phone-exit").open, true);
});

test("quiz result includes both choices and forwards only permitted selections", async () => {
  const f = fixture({ html: phoneHtml });
  f.get("final-cta").rect = { top: 5000, bottom: 6000 };
  f.run(phoneSource);
  await quizTrigger(f).dispatch("click");
  await f.get("quiz-start").dispatch("click");
  const quiz = f.get("quiz-form");
  quiz.querySelector('input[name="use"][value="callback"]').checked = true;
  await f.get("quiz-next").dispatch("click");
  assert.equal(f.get("quiz-progress").textContent, "2 / 2");
  quiz.querySelector('input[name="ai"][value="gemini"]').checked = true;
  await quiz.dispatch("submit");
  assert.match(f.get("quiz-suggestion").textContent, /折り返し/);
  assert.match(f.get("quiz-suggestion").textContent, /お使いの AI で使えるかどうか/);
  assert.doesNotMatch(f.get("quiz-suggestion").textContent, /Gemini|対応予定/);
  assert.equal(f.get("quiz-progress").textContent, "結果");
  assert.match(f.get("quiz-result-title").textContent, /折り返し/);
  assert.equal(f.get("quiz-result-title").querySelectorAll(".ja-phrase").length, 2);
  assert.equal(f.get("quiz-result-copy").querySelector("img"), null);
  const url = new URL(f.get("quiz-apply").href, f.location);
  assert.deepEqual([...url.searchParams], [["from", "quiz"], ["use", "callback"], ["ai", "gemini"]]);
});

test("quiz can restart from its result and preserves none as a distinct application choice", async () => {
  const f = fixture({ html: phoneHtml, width: 375 });
  f.run(phoneSource);
  await quizTrigger(f).dispatch("click");
  await f.get("quiz-start").dispatch("click");
  const form = f.get("quiz-form");
  const choose = async () => {
    form.querySelector('input[name="use"][value="undecided"]').checked = true;
    await f.get("quiz-next").dispatch("click");
    form.querySelector('input[name="ai"][value="none"]').checked = true;
    await form.dispatch("submit");
  };
  await choose();
  assert.match(f.get("quiz-apply").href, /ai=none/);
  assert.match(f.get("quiz-result-title").textContent, /電話を任せる場面を探す/);
  const applicationFixture = fixture({ query: new URL(f.get("quiz-apply").href, f.location).search });
  applicationFixture.run(applySource);
  assert.equal(fieldValue(applicationFixture, "aiTool"), "none");
  assert.equal(applicationFixture.get("phone-prefill").hidden, false);
  await f.get("quiz-restart").dispatch("click");
  assert.equal(f.get("quiz-result").hidden, true);
  assert.equal(f.get("quiz-use").hidden, false);
  assert.equal(form.querySelector('input[name="ai"]:checked'), null);
  await choose();
  await f.get("phone-quiz").dispatch("cancel");
  await quizTrigger(f).dispatch("click");
  assert.equal(f.get("quiz-result").hidden, true);
  assert.equal(f.get("quiz-intro").hidden, true);
  assert.equal(f.get("quiz-use").hidden, false);
  assert.equal(form.querySelector('input[name="use"]:checked'), null);
});

test("scrolling alongside application actions never opens a quiz modal", async () => {
  for (const target of ["how", "final", "campaign"]) {
    const f = fixture({ html: phoneHtml });
    passHero(f);
    const blocker = f.get("main").querySelector(`a[data-cta="${target}"]`);
    blocker.rect = { top: 400, bottom: 600 };
    f.run(phoneSource);
    assert.notEqual(f.get("phone-quiz").open, true, target);
    assert.equal(f.window.sessionStorage.getItem("jin-phone-quiz-seen"), null);
    blocker.rect = { top: 5000, bottom: 6000 };
    f.window.scrollY = 1200;
    await f.window.dispatch("scroll");
    assert.notEqual(f.get("phone-quiz").open, true);
  }
});

test("mobile signup hides the header CTA and avoids inline CTAs; desktop has no bottom bar", async () => {
  const f = fixture({ html: phoneHtml, width: 375 });
  f.run(phoneSource);
  const headerLink = f.document.querySelector(".phone-header").querySelector('a[data-cta="header"]');
  assert.equal(headerLink.hidden, true);
  passHero(f);
  await f.window.dispatch("scroll");
  assert.equal(headerLink.hidden, true);
  assert.equal(f.get("phone-sticky").hidden, false);
  const sectionLink = f.get("main").querySelector('a[data-cta="how"]');
  assert.equal(sectionLink.href, "/ja/phone/apply/?from=how");
  sectionLink.rect = { top: 500, bottom: 560 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, true);
  sectionLink.rect = { top: -100, bottom: 20 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, false);
  const desktop = fixture({ html: phoneHtml, width: 1024 });
  passHero(desktop);
  desktop.run(phoneSource);
  assert.equal(desktop.document.querySelector(".phone-header").querySelector('a[data-cta="header"]').hidden, false);
  assert.equal(desktop.get("phone-sticky").hidden, true);
});

test("canceled checkout is neutral, retains the saved application and returns to the LP", () => {
  const f = fixture({ html: welcomeHtml, query: "?canceled=1" });
  f.run(phoneSource);
  assert.match(f.get("welcome-heading").textContent, /完了していません/);
  assert.match(f.get("welcome-message").textContent, /先行申込は受け付けました/);
  assert.doesNotMatch(f.get("welcome-message").textContent, /完了していません/);
  assert.equal(f.get("welcome-link").getAttribute("href"), "/ja/phone/");
  assert.match(f.document.title, /お支払いは完了していません/);
  assert.equal(f.get("welcome-apply").hidden, false);
});

test("one-screen application preserves entered text and succeeds on a safe retry", async () => {
  let attempts = 0;
  const f = fixture({ fetch: () => ++attempts === 1 ?
    response(500, { ok: false, error: "storage_error" }) : response(200, application) });
  f.run(applySource);
  fill(f, { name: "<img src=x onerror=alert(1)>", note: "任意のメモ" });
  assert.equal(f.get("phone-form").querySelectorAll("[data-step], [data-next], [data-back]").length, 0);
  assert.ok(f.get("phone-form").querySelectorAll("fieldset").every(group => !group.hidden));
  assert.equal(f.get("phone-form").querySelector("img"), null);
  assert.equal(f.get("note").value, "任意のメモ");
  await f.get("phone-form").dispatch("submit");
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.requests[0].payload.name, "<img src=x onerror=alert(1)>");
  assert.equal(f.requests[0].payload.requestId, f.requests[1].payload.requestId);
  assert.equal(f.get("phone-complete").hidden, false);
});

test("backdrop clicks restore the deliberate quiz trigger without setting exit suppression", async () => {
  const f = fixture({ html: phoneHtml });
  passHero(f);
  f.get("final-cta").rect = { top: 5000, bottom: 6000 };
  f.run(phoneSource);
  const trigger = quizTrigger(f);
  trigger.focus();
  await trigger.dispatch("click");
  await f.get("phone-quiz").dispatch("click", { clientX: 0, clientY: 0 });
  assert.equal(f.get("phone-quiz").open, false);
  assert.equal(f.document.activeElement, trigger);
  assert.equal(f.window.localStorage.getItem("jin-phone-exit-seen"), null);
});

test("responsive signup switches exactly at 960px without automatic prompts or focus changes", async () => {
  for (const width of [375, 768, 959, 960, 1024, 1280, 1920]) {
    const f = fixture({ html: phoneHtml, width });
    f.get("final-cta").rect = { top: 6000, bottom: 7000 };
    f.run(phoneSource);
    passHero(f);
    await f.window.dispatch("scroll");
    assert.equal(f.document.activeElement, f.document.body);
    assert.equal(f.get("phone-sticky").hidden, width >= 960);
    assert.equal(f.document.querySelector('a[data-cta="header"]').hidden, width < 960);
    assert.equal([...f.timers.values()].some(timer => timer.delay === 25000), false);
    f.document.querySelector("footer").rect = { top: 700, bottom: 1600 };
    await f.window.dispatch("scroll");
    assert.equal(f.get("phone-sticky").hidden, true);
  }
});

test("mobile sticky yields to section CTAs, while both deliberate quiz entries remain usable", async () => {
  const f = fixture({ html: phoneHtml, width: 768 });
  passHero(f);
  f.get("final-cta").rect = { top: 6000, bottom: 7000 };
  f.run(phoneSource);
  const pricingLink = f.get("main").querySelector('a[data-cta="how"]');
  pricingLink.rect = { top: 650, bottom: 714 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, true);
  pricingLink.rect = { top: 5000, bottom: 5064 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, false);
  const trigger = f.get("consider").querySelector("[data-quiz-open]");
  trigger.focus();
  await trigger.dispatch("click");
  await f.get("phone-quiz").dispatch("cancel");
  assert.equal(f.document.activeElement, trigger);
  await trigger.dispatch("click");
  assert.equal(f.get("phone-quiz").open, true);
  const returnLink = f.get("quiz-result").querySelector("[data-close]");
  await returnLink.dispatch("click");
  assert.equal(f.get("phone-quiz").open, false);
  f.get("final-cta").rect = { top: 600, bottom: 1200 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, false);
  f.get("final-cta").rect = { top: -600, bottom: 60 };
  await f.window.dispatch("scroll");
  assert.equal(f.get("phone-sticky").hidden, false);
});

test("quiz begins with an explicit start or return, then preserves the two-question funnel and dismissal", async () => {
  const f = fixture({ html: phoneHtml, width: 375 });
  f.run(phoneSource);
  await quizTrigger(f).dispatch("click");
  assert.equal(f.get("quiz-intro").hidden, false);
  assert.equal(f.get("quiz-form").hidden, true);
  await f.get("quiz-intro").querySelector("[data-close]").dispatch("click");
  assert.equal(f.get("phone-quiz").open, false);
  await quizTrigger(f).dispatch("click");
  await f.get("quiz-start").dispatch("click");
  assert.equal(f.get("quiz-intro").hidden, true);
  assert.equal(f.get("quiz-form").hidden, false);
  assert.equal(f.get("quiz-use").hidden, false);
  assert.equal(f.get("quiz-ai").hidden, true);
  assert.equal(f.get("quiz-progress").textContent, "1 / 2");
  assert.equal(f.document.activeElement, f.get("quiz-use").querySelector("legend"));
});

test("one advance-application band keeps factual copy, no unset offers or dates, and attribution", async () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  const banners = f.document.querySelectorAll("[data-phone-campaign]");
  assert.equal(banners.length, 1);
  for (const banner of banners) {
    assert.match(banner.textContent, /申し込んだ順に、メールでご案内します。/);
    assert.match(banner.textContent, /無料/);
    assert.equal(banner.querySelector("[data-campaign-extraBenefit]").hidden, true);
    assert.equal(banner.querySelector("[data-campaign-period]").hidden, true);
    assert.doesNotMatch(banner.textContent, /優先|いちばん|キャンペーン|割引|[円¥]/);
    const link = banner.querySelector("a[data-cta]");
    assert.equal(link.href, `/ja/phone/apply/?from=${link.dataset.cta}`);
  }
  f.window.JIN_PHONE_CONFIG.campaign.enabled = false;
  banners.forEach(f.window.JIN_PHONE.renderCampaign);
  assert.ok(banners.every(banner => banner.hidden));
  const applicationFixture = fixture({ query: "?from=campaign", fetch: () => response(200, application) });
  applicationFixture.run(applySource);
  fill(applicationFixture);
  await applicationFixture.get("phone-form").dispatch("submit");
  assert.equal(applicationFixture.requests[0].payload.from, "campaign");
});

test("numeric specifications reference the factual list; example and preview footnotes remain local", () => {
  const f = fixture({ html: phoneHtml, query: "?pricing=preview" });
  f.run(phoneSource);
  for (const id of ["how", "connect", "features", "safety", "pricing", "faq"]) {
    const section = f.get(id);
    const sources = section.querySelectorAll("p").filter(p => p.getAttribute("class") === "phone-source" || p.className === "phone-source");
    assert.equal(sources.length, ["connect", "pricing", "faq"].includes(id) ? 1 : 0, `${id} has no repeated specification footnote`);
    if (sources.length && id !== "connect") assert.match(sources[0].textContent, /仮料金/);
  }
  assert.equal(f.document.querySelector(".phone-connection").querySelectorAll(".phone-source").length, 0);
  assert.equal(f.document.querySelector(".phone-comparison").getAttribute("aria-describedby"), "phone-pricing-source");
  assert.equal(f.get("phone-pricing-source").tagName, "UL");
  assert.match(f.get("phone-pricing-source").textContent, /050 番号ひとつ.*発信は1分に3回・1日30回まで.*文字起こしは30日保存/);
  const number = f.get("phone-pricing").querySelector("strong");
  assert.equal(number.textContent, "980");
  const live = fixture({ html: phoneHtml, host: "jinai.md", query: "?pricing=preview" });
  live.run(phoneSource);
  assert.equal(live.get("phone-pricing").querySelector("table"), null);
  assert.doesNotMatch(live.get("phone-pricing").textContent, /[円¥]/);
});

test("local illustrations preserve the example, steps and radio choices without stock photos", () => {
  for (const html of [phoneHtml, applyHtml, welcomeHtml, privacyHtml]) {
    const { document } = fixture({ html });
    assert.ok(document.querySelectorAll("img").every(image =>
      /^\/brand\/jin-mark(?:-white)?\.svg$/.test(image.getAttribute("src")) ||
      /^\/ja\/phone\/img\/(?:scene-(?:reserve|callback|inquiry)|steps)\.webp$/.test(image.getAttribute("src"))));
    assert.doesNotMatch(html, /\/img\/hero(?:-800)?\.webp/);
    assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/);
    assert.equal(document.querySelector(".phone-header").querySelector("img").getAttribute("src"), "/brand/jin-mark-white.svg");
    for (const landmark of ["header", "footer"]) {
      const brand = document.querySelector(landmark).querySelector(".brand");
      assert.equal(brand.textContent, "Jin Phone");
      assert.equal(brand.getAttribute("href"), "/ja/phone/");
    }
    assert.equal(document.querySelector(".phone-product"), null);
    assert.ok(document.querySelector("footer").querySelector('a[href="/ja/company/"]'));
    assert.equal(document.querySelector("footer").querySelector('a[href="/ja/"]'), null);
  }
  const f = fixture({ html: phoneHtml });
  const visual = f.document.querySelector(".phone-call-visual");
  assert.match(visual.querySelector("figcaption").textContent, /画面はイメージです/);
  // The Japanese hero has no "現在は提供開始前です" line; "提供開始後" in the action note still says it is not live yet.
  assert.doesNotMatch(f.document.querySelector(".phone-hero").textContent, /現在は提供開始前です/);
  assert.match(f.document.querySelector(".phone-hero").textContent, /お支払い・本人確認は提供開始後/);
  assert.equal(visual.querySelector(".phone-number-card"), null);
  const script = f.get("call-example").querySelector(".phone-transcript");
  assert.equal(script.querySelectorAll("div").length, 6);
  assert.match(script.textContent, /AI アシスタントです/);
  assert.match(f.get("call-example").textContent, /満席/);
  assert.equal(f.document.querySelector(".phone-hero-facts"), null);
  assert.equal(f.document.querySelector(".phone-hero-offer"), null);
  assert.equal(f.document.querySelector(".phone-bubble"), null);
  const steps = f.document.querySelector(".phone-connection");
  assert.equal(steps.querySelectorAll("li").length, 3);
  assert.equal(steps.querySelectorAll(".phone-source").length, 0);
  assert.equal(steps.querySelectorAll("img").length, 0);
  assert.deepEqual(steps.querySelectorAll(".phone-step-label").map(label => label.textContent), ["01", "02", "03"]);
  assert.equal(f.get("how").querySelectorAll("img").length, 1);
  assert.equal(f.get("how").querySelector("img").getAttribute("src"), "/ja/phone/img/steps.webp");
  assert.equal(f.document.querySelectorAll("img").filter(image =>
    image.getAttribute("src") === "/ja/phone/img/steps.webp").length, 1);
  assert.doesNotMatch(phoneHtml, /Jin Phone の仕様(?:です|によるものです)/);
  for (const id of ["final-cta", "quiz-intro"]) assert.equal(f.get(id).querySelectorAll("img").length, 0);
  for (const id of ["quiz-result", "phone-exit"]) assert.equal(f.get(id).querySelectorAll("img").length, 0);
  const choices = f.document.querySelectorAll(".phone-quiz-choices");
  assert.ok(choices.every(group => group.querySelectorAll("svg").length === 0));
  assert.ok(choices.every(group => group.querySelectorAll("label").every(label =>
    label.querySelector('input[type="radio"]') && label.querySelector("span"))));
});

test("illustrations retain dimensions and Japanese alternatives; the single hero card has no photo preload", () => {
  const f = fixture({ html: phoneHtml });
  const illustrations = new Map([
    ["scene-reserve", [1200, 896, /書類.*スマートフォン.*点線.*お店/]],
    ["scene-callback", [1200, 896, /電車.*つり革.*スマートフォン.*着信.*文字起こし/]],
    ["scene-inquiry", [1200, 896, /スマートフォン.*電話.*窓口.*点線/]],
    ["steps", [1800, 764, /左から.*本人確認.*カード.*番号.*スマートフォン.*受話器/]]
  ]);
  const images = f.document.querySelectorAll(".phone-illustration");
  assert.equal(images.length, 4);
  for (const image of images) {
    const name = image.getAttribute("src").match(/\/([a-z0-9-]+)\.webp$/)?.[1];
    assert.ok(illustrations.has(name), `unapproved illustration: ${image.getAttribute("src")}`);
    const [width, height, description] = illustrations.get(name);
    assert.equal(image.getAttribute("width"), String(width));
    assert.equal(image.getAttribute("height"), String(height));
    assert.match(image.getAttribute("alt"), description);
    assert.equal(image.getAttribute("decoding"), "async");
    assert.equal(image.getAttribute("loading"), "lazy");
    assert.equal(image.getAttribute("fetchpriority"), null);
  }
  assert.equal(f.document.querySelector('.phone-call-visual').querySelectorAll("img").length, 0);
  assert.equal(f.document.querySelector('link[rel="preload"]'), null);
  assert.ok(images.every(image => image.parent.classList.contains("phone-art-panel")));
  assert.match(phoneStyles, /\.phone-illustration\s*\{[^}]*width: 100%;[^}]*height: auto;[^}]*object-fit: contain;[^}]*border: 0;/);
  assert.match(phoneStyles, /\.phone-art-panel\s*\{[^}]*aspect-ratio: 4 \/ 3;[^}]*overflow: hidden;[^}]*border-radius: 20px;[^}]*background: var\(--phone-art\);/);
  assert.match(phoneStyles, /\.phone-steps-art\s*\{[^}]*aspect-ratio: 1800 \/ 764;/);
  assert.match(phoneStyles, /\.phone-hero-recording\s*\{[^}]*object-fit: cover;/);
  assert.doesNotMatch(phoneStyles, /brightness\(/);
  assert.doesNotMatch(phoneStyles, /\.phone-hero-grid\s*\{[^}]*max-width: none;|\.phone-call-visual\s*\{[^}]*margin-inline: -/);
});

test("each selected scene retains its own single matching illustration", async () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  for (const name of ["reserve", "callback", "inquiry"]) {
    await f.get(`tab-${name}`).dispatch("click");
    const scene = f.get(`scene-${name}`);
    assert.equal(scene.hidden, false);
    assert.equal(scene.querySelectorAll("img").length, 1);
    assert.equal(scene.querySelector("img").getAttribute("src"), `/ja/phone/img/scene-${name}.webp`);
    for (const other of ["reserve", "callback", "inquiry"].filter(value => value !== name)) {
      assert.equal(f.get(`scene-${other}`).hidden, true);
    }
  }
});

test("correcting a field clears only its own error without moving focus", async () => {
  for (const [id, invalid, valid, event] of [
    ["useCase", "", "callback", "change"], ["aiTool", "", "none", "change"],
    ["name", " ", "テスト", "input"], ["email", "invalid", "valid@example.com", "input"],
    ["note", "あ".repeat(501), "メモ", "input"], ["consent", false, true, "change"]
  ]) {
    const f = fixture({ query: "?api=mock" });
    f.run(applySource);
    fill(f);
    if (id === "consent") f.get(id).checked = invalid;
    else setField(f, id, invalid);
    await f.get("phone-form").dispatch("submit");
    assert.equal(f.get(id).getAttribute("aria-invalid"), "true");
    assert.equal(f.get(`${id}-error`).textContent, {
      useCase: "任せたい電話を選んでください。",
      aiTool: "使っている AI を選んでください。",
      name: "お名前を100字以内で入力してください。",
      email: "メールアドレスを正しく入力してください。",
      note: "ひとことは500字以内で入力してください。",
      consent: "個人情報の取り扱いと案内メールの受信に同意してください。"
    }[id]);
    f.document.body.focus();
    if (id === "consent") f.get(id).checked = valid;
    else setField(f, id, valid);
    const control = f.document.querySelector(`input[name="${id}"]:checked`) || f.get(id);
    await control.dispatch(event);
    assert.equal(f.get(id).getAttribute("aria-invalid"), null);
    assert.equal(f.get(`${id}-error`).textContent, "");
    assert.equal(f.document.activeElement, f.document.body);
  }
  const f = fixture();
  f.run(applySource);
  await f.get("phone-form").dispatch("submit");
  setField(f, "useCase", "reserve");
  await f.get("useCase").dispatch("change");
  assert.equal(f.get("useCase-error").textContent, "");
  assert.equal(f.get("aiTool").getAttribute("aria-invalid"), "true");
});

test("quiz errors are associated with each radio group and clear when corrected", async () => {
  const f = fixture({ html: phoneHtml });
  f.run(phoneSource);
  await quizTrigger(f).dispatch("click");
  await f.get("quiz-start").dispatch("click");
  await f.get("quiz-next").dispatch("click");
  assert.equal(f.get("quiz-use").getAttribute("aria-describedby"), "quiz-error");
  assert.equal(f.get("quiz-use").getAttribute("aria-invalid"), "true");
  const use = f.get("quiz-use").querySelector('input[value="reserve"]');
  use.checked = true;
  await use.dispatch("change");
  assert.equal(f.get("quiz-use").getAttribute("aria-invalid"), null);
  assert.equal(f.get("quiz-error").textContent, "");
  await f.get("quiz-next").dispatch("click");
  await f.get("quiz-form").dispatch("submit");
  assert.equal(f.get("quiz-ai").getAttribute("aria-invalid"), "true");
  assert.equal(f.get("quiz-ai").getAttribute("aria-describedby"), "quiz-ai-error");
  const ai = f.get("quiz-ai").querySelector('input[value="claude"]');
  ai.checked = true;
  await ai.dispatch("change");
  assert.equal(f.get("quiz-ai").getAttribute("aria-invalid"), null);
  assert.equal(f.get("quiz-ai-error").textContent, "");
  await f.get("quiz-form").dispatch("submit");
  assert.match(f.get("quiz-suggestion").textContent, /Claude とつなぐ手順/);
});

test("scroll preserves keyboard focus and reduced motion while manual diagnosis remains available", async () => {
  for (const mode of ["focused", "keyboard", "reduced"]) {
    const f = fixture({ html: phoneHtml, width: 375, reducedMotion: mode === "reduced" });
    f.document.querySelector(".phone-hero").rect = { top: -900, bottom: -10 };
    f.get("hero-apply").rect = { top: -500, bottom: -400 };
    f.run(phoneSource);
    if (mode === "focused") f.get("tab-reserve").focus();
    if (mode === "keyboard") await f.document.dispatch("keydown", { key: "Tab" });
    const before = f.document.activeElement;
    f.window.scrollY = 1200;
    await f.window.dispatch("scroll");
    assert.notEqual(f.get("phone-quiz").open, true, mode);
    assert.equal(f.document.activeElement, before);
    assert.equal(f.window.sessionStorage.getItem("jin-phone-quiz-seen"), null);
    await quizTrigger(f).dispatch("click");
    assert.equal(f.get("phone-quiz").open, true);
  }
  const exit = fixture({ html: phoneHtml, desktop: true });
  exit.run(phoneSource);
  exit.get("tab-reserve").focus();
  await exit.document.dispatch("mouseout", { relatedTarget: null, clientY: 0 });
  assert.notEqual(exit.get("phone-exit").open, true);
  assert.equal(exit.document.activeElement, exit.get("tab-reserve"));
});

test("pricing keeps the two decision lists and adds plans only in confirmed or local preview mode", () => {
  const f = fixture({ html: phoneHtml, query: "?pricing=preview" });
  f.run(phoneSource);
  assert.equal(f.get("pricing-heading").textContent, "先行申込について");
  assert.equal(f.get("pricing-pending-note"), null);
  assert.match(f.get("main").querySelector('a[data-cta="how"]').textContent, /無料/);
  const live = fixture({ html: phoneHtml, host: "jinai.md" });
  live.run(phoneSource);
  assert.equal(live.get("pricing-heading").textContent, "先行申込について");
  const facts = live.get("pricing").querySelector(".phone-facts-list");
  assert.equal(facts.querySelector("#facts-known").tagName, "H3");
  assert.equal(facts.querySelector("#facts-pending"), null);
  assert.equal(facts.querySelectorAll("ul").length, 1);
  assert.equal(live.get("phone-pricing").textContent, "");
});

test("quiz results keep application controls outside scrollable copy and reset that copy", async () => {
  for (const use of ["reserve", "callback", "inquiry", "undecided"]) {
    const f = fixture({ html: phoneHtml, width: 375 });
    f.run(phoneSource);
    await quizTrigger(f).dispatch("click");
    await f.get("quiz-start").dispatch("click");
    const form = f.get("quiz-form");
    form.querySelector(`input[name="use"][value="${use}"]`).checked = true;
    await f.get("quiz-next").dispatch("click");
    form.querySelector('input[name="ai"][value="claude"]').checked = true;
    const copy = f.get("quiz-result-copy");
    copy.scrollTop = 200;
    await form.dispatch("submit");
    assert.equal(copy.scrollTop, 0);
    assert.equal(copy.querySelector("#quiz-apply"), null);
    const footer = f.get("quiz-result").querySelector(".phone-result-footer");
    assert.equal(footer.querySelector("#quiz-apply"), f.get("quiz-apply"));
    assert.equal(footer.querySelector("#quiz-restart"), f.get("quiz-restart"));
    assert.ok(f.get("quiz-apply").getClientRects().length);
    assert.equal(new URL(f.get("quiz-apply").href, f.location).searchParams.get("use"), use);
    await f.get("quiz-restart").dispatch("click");
    assert.equal(f.get("quiz-result").hidden, true);
    assert.equal(f.get("quiz-use").hidden, false);
  }
});

test("four primary CTAs and two click-only quiz entries preserve attribution", async () => {
  const f = fixture({ html: phoneHtml, width: 375 });
  passHero(f);
  f.run(phoneSource);
  assert.equal(f.get("main").querySelectorAll("[data-quiz-open]").length, 2);
  assert.equal(f.get("main").querySelectorAll("a[data-cta]").length, 4);
  for (const source of ["hero", "campaign", "how", "final"]) {
    const link = f.get("main").querySelector(`a[data-cta="${source}"]`);
    assert.equal(link.href, `/ja/phone/apply/?from=${source}`);
    assert.equal(link.classList.contains("btn-p"), true);
    assert.match(link.textContent, /無料で先行申込に進む/);
    assert.equal(link.classList.contains("btn-xl"), ["hero", "final"].includes(source));
  }
  assert.match(f.document.querySelector(".phone-hero-actions").textContent, /お支払い・本人確認は提供開始後/);
  assert.equal(f.get("phone-sticky").querySelectorAll("a").length, 1);
  assert.equal(f.get("phone-sticky").querySelector("[data-quiz-open]"), null);
  await f.get("consider").querySelector("[data-quiz-open]").dispatch("click");
  assert.equal(f.get("phone-quiz").open, true);
});

test("exit dialog is suppressed across visits for seven days from display, not only dismissal", async () => {
  const first = fixture({ html: phoneHtml, desktop: true });
  first.run(phoneSource);
  await first.document.dispatch("mouseout", { relatedTarget: null, clientY: 0 });
  assert.equal(first.get("phone-exit").open, true);
  const until = first.window.localStorage.getItem("jin-phone-exit-seen");
  assert.ok(Number(until) - Date.now() > 6.9 * 24 * 60 * 60 * 1000);
  for (const expired of [false, true]) {
    const next = fixture({ html: phoneHtml, desktop: true });
    next.window.localStorage.setItem("jin-phone-exit-seen", expired ? String(Date.now() - 1) : until);
    next.run(phoneSource);
    await next.document.dispatch("mouseout", { relatedTarget: null, clientY: 0 });
    assert.equal(next.get("phone-exit").open === true, expired);
  }
});

test("one-screen chip form preserves all choices, field names, errors and minimal navigation", () => {
  const f = fixture();
  f.run(applySource);
  assert.equal(f.document.querySelector(".phone-header").querySelector("nav"), null);
  assert.equal(f.get("phone-form").querySelectorAll("[data-step], [data-next], [data-back]").length, 0);
  for (const [name, choices] of [["useCase", f.window.JIN_PHONE.useCases], ["aiTool", f.window.JIN_PHONE.aiTools]]) {
    const radios = f.get("phone-form").querySelectorAll(`input[type="radio"][name="${name}"]`);
    assert.deepEqual(radios.map(input => input.value), Object.keys(choices));
    assert.ok(radios.every(input => input.getAttribute("aria-describedby").includes(`${name}-error`)));
    assert.ok(radios.some(input => input.getAttribute("required") !== null));
  }
  assert.equal(f.get("phone-submit").hidden, false);
});

test("welcome never asserts payment without a session, including local mock and no-JavaScript markup", async () => {
  assert.doesNotMatch(welcomeHtml, /お支払いを確認しました|お支払い後のご案内/);
  for (const query of ["", "?api=mock&mock=ok", "?session_id=%20"]) {
    const f = fixture({ html: welcomeHtml, query });
    f.run(phoneSource);
    assert.doesNotMatch(f.get("welcome-heading").textContent, /確認しました/);
    assert.match(f.get("welcome-message").textContent, /お支払いの手続きをした方へのご案内です/);
    assert.equal(f.get("welcome-apply").hidden, false);
    assert.equal(f.requests.length, 0);
  }
  const canceled = fixture({ html: welcomeHtml, query: "?canceled=1&session_id=cs_test" });
  canceled.run(phoneSource);
  assert.equal(canceled.requests.length, 0);
  assert.equal(canceled.get("welcome-apply").hidden, false);
});

test("welcome verifies payment via the status API and handles unpaid, invalid, malformed and failed responses", async () => {
  for (const [status, data, state] of [
    [200, { ok: true, paid: true }, "paid"], [200, { ok: true, paid: false }, "pending"],
    [400, { ok: false, error: "invalid_request" }, "unavailable"],
    [404, { ok: false, error: "invalid_request" }, "unavailable"],
    [200, { ok: true, paid: "true" }, "error"],
    [500, { ok: false, error: "storage_error" }, "error"]
  ]) {
    const f = fixture({ html: welcomeHtml, host: "jinai.md",
      query: "?session_id=cs_test&api=mock&mock=ok", fetch: () => response(status, data) });
    f.run(phoneSource);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(f.requests.length, 1);
    assert.match(f.requests[0].url, /\/phone-checkout-status$/);
    assert.deepEqual(f.requests[0].payload, { sessionId: "cs_test" });
    assert.equal(f.requests[0].options.headers["Content-Type"], "application/json");
    assert.equal(f.get("welcome-message").dataset.state, state);
    assert.equal(f.get("welcome-message").getAttribute("aria-busy"), "false");
    assert.equal(f.get("welcome-heading").textContent.includes("確認しました"), state === "paid");
    assert.equal(f.document.title.includes("確認しました"), state === "paid");
    assert.equal(f.get("welcome-apply").hidden, state === "paid");
    if (state === "pending") assert.match(f.get("welcome-message").textContent, /確認が取れしだい、メール/);
    if (state === "error") assert.match(f.get("welcome-message").textContent, /お支払いが完了している場合は、メールであらためてご案内します/);
  }
});

test("welcome mock states and status timeout never misreport a completed payment", async () => {
  for (const state of ["ok", "nopay", "error"]) {
    const f = fixture({ html: welcomeHtml, query: `?session_id=mock_session&api=mock&mock=${state}` });
    f.run(phoneSource);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(f.requests.length, 0);
    assert.equal(f.get("welcome-heading").textContent.includes("確認しました"), state === "ok");
    assert.equal(f.get("welcome-message").dataset.state, { ok: "paid", nopay: "pending", error: "error" }[state]);
    assert.equal(f.get("welcome-apply").hidden, state === "ok");
  }
  const timeout = fixture({ html: welcomeHtml, query: "?session_id=cs_test",
    fetch: (_, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(Object.assign(new Error("Timeout"), { name: "AbortError" })));
    }) });
  timeout.run(phoneSource);
  [...timeout.timers.values()].find(timer => timer.delay === 20000).work();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(timeout.get("welcome-message").dataset.state, "error");
  assert.match(timeout.get("welcome-message").textContent, /完了している場合は、メールであらためて/);
});

test("English Phone pages are language-linked twins using shared assets and Japanese privacy", () => {
  for (const [japanese, english, route] of [
    [phoneHtml, englishPhoneHtml, ""], [applyHtml, englishApplyHtml, "apply/"],
    [welcomeHtml, englishWelcomeHtml, "welcome/"]
  ]) {
    const ja = documentFixture(japanese);
    const en = documentFixture(english);
    assert.deepEqual(en.querySelectorAll("section[id]").map(section => section.id),
      ja.querySelectorAll("section[id]").map(section => section.id));
    assert.deepEqual(en.querySelectorAll("img").map(image => image.getAttribute("src")),
      ja.querySelectorAll("img").map(image => image.getAttribute("src")));
    assert.deepEqual(en.querySelectorAll("[name]").map(field => [field.getAttribute("name"), field.getAttribute("value")]),
      ja.querySelectorAll("[name]").map(field => [field.getAttribute("name"), field.getAttribute("value")]));
    for (const document of [ja, en]) {
      for (const [language, prefix] of [["ja", "/ja/phone/"], ["en", "/phone/"], ["x-default", "/ja/phone/"]]) {
        assert.equal(document.querySelector(`link[hreflang="${language}"]`).getAttribute("href"),
          `https://jinai.md${prefix}${route}`);
      }
    }
    assert.equal(en.querySelector('link[rel="canonical"]').getAttribute("href"), `https://jinai.md/phone/${route}`);
    assert.ok(ja.querySelector("footer").querySelector(`a[href="/phone/${route}"][lang="en"]`));
    const languageLink = `<a href="/ja/phone/${route}" lang="ja" hreflang="ja">日本語</a>`;
    assert.ok(english.includes(languageLink));
    assert.doesNotMatch(english.replace(languageLink, ""), /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
    assert.doesNotMatch(english, /ja-phrase|http-equiv="refresh"|location\.replace/);
    assert.match(english, /href="\/ja\/phone\/phone\.css"/);
    assert.match(english, /src="\/phone\/config\.js"[^>]*><\/script>\s*<script src="\/ja\/phone\/config\.js"/);
    assert.equal(en.querySelector('a[href="/ja/phone/privacy/"]').textContent.startsWith("Privacy (Japanese)"), true);
  }
});

test("English hero translates only the initial name and retains synchronized rotation and reduced motion", async () => {
  const f = fixture({ html: englishPhoneHtml });
  f.run(phoneSource);
  const word = f.document.querySelector("[data-hero-ai-name]");
  assert.equal(word.textContent, "your AI");
  assert.equal(f.get("hero-heading").getAttribute("aria-label"), "Give your AI a phone number.");
  assert.equal(f.document.querySelector("[data-hero-ai-static]").textContent, "your AI");
  const japanese = fixture();
  assert.deepEqual(Array.from(f.window.JIN_PHONE.heroAiNames), Array.from(japanese.window.JIN_PHONE.heroAiNames));
  for (let tick = 1; tick <= f.window.JIN_PHONE.heroAiNames.length; tick++) {
    for (const delay of [2220, 180]) {
      const [id, timer] = [...f.timers].find(([, timer]) => timer.delay === delay);
      f.timers.delete(id);
      timer.work();
    }
    const expected = f.window.JIN_PHONE.heroAiNames[tick % f.window.JIN_PHONE.heroAiNames.length];
    assert.equal(word.textContent, expected === "AI" ? "your AI" : expected);
    assert.equal(f.document.querySelector("[data-hero-chat-name]").textContent, word.textContent);
    assert.equal(Number(f.document.querySelector("[data-hero-visual]").dataset.conversationIndex), tick % 3);
    assert.equal(f.document.querySelector(".phone-hero-suffix").textContent, "a phone number.");
  }
  f.media.matches = true;
  await f.document.dispatch("change");
  assert.equal(word.textContent, "your AI");
  assert.equal([...f.timers.values()].some(timer => [2220, 180].includes(timer.delay)), false);
});

test("English quiz validates both steps and forwards every choice to the English application", async () => {
  for (const [use, ai] of [["reserve", "claude"], ["callback", "chatgpt"], ["inquiry", "gemini"],
    ["undecided", "other"], ["undecided", "none"]]) {
    const f = fixture({ html: englishPhoneHtml, width: 375 });
    f.run(phoneSource);
    quizTrigger(f).focus();
    await quizTrigger(f).dispatch("click");
    await f.get("quiz-start").dispatch("click");
    await f.get("quiz-next").dispatch("click");
    assert.equal(f.get("quiz-error").textContent, "Choose the kind of call you want help with.");
    const form = f.get("quiz-form");
    form.querySelector(`input[name="use"][value="${use}"]`).checked = true;
    await f.get("quiz-next").dispatch("click");
    await form.dispatch("submit");
    assert.equal(f.get("quiz-ai-error").textContent, "Choose the AI you use.");
    form.querySelector(`input[name="ai"][value="${ai}"]`).checked = true;
    await form.dispatch("submit");
    assert.equal(f.get("quiz-result").hidden, false);
    assert.equal(f.get("quiz-progress").textContent, "Result");
    assert.equal(f.get("quiz-result-title").querySelectorAll(".ja-phrase").length, 0);
    assert.doesNotMatch(f.get("quiz-result").textContent, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|undefined/u);
    assert.match(f.get("quiz-suggestion").textContent, /before launch/);
    const url = new URL(f.get("quiz-apply").href, f.location);
    assert.equal(url.pathname, "/phone/apply/");
    assert.deepEqual([...url.searchParams], [["from", "quiz"], ["use", use], ["ai", ai]]);
    const application = fixture({ html: englishApplyHtml, query: url.search });
    application.run(applySource);
    assert.equal(fieldValue(application, "useCase"), use);
    assert.equal(fieldValue(application, "aiTool"), ai);
    assert.equal(application.get("phone-prefill").hidden, false);
    await f.get("phone-quiz").dispatch("cancel");
    assert.equal(f.document.activeElement, quizTrigger(f));
    await f.document.dispatch("mouseout", { relatedTarget: null, clientY: 0 });
    assert.notEqual(f.get("phone-exit").open, true);
  }
});

test("English application validates in English and retains the exact payload and retry identifiers", async () => {
  let success = false;
  const f = fixture({ html: englishApplyHtml, query: "?from=how",
    fetch: () => response(success ? 200 : 500, success ? application : { ok: false, error: "storage_error" }) });
  f.run(applySource);
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.get("name-error").textContent, "Enter your name using no more than 100 characters.");
  fill(f, { name: "Test Applicant", note: "A question" });
  await f.get("phone-form").dispatch("submit");
  const requestId = f.requests[0].payload.requestId;
  assert.equal(f.get("phone-status").textContent, f.window.JIN_PHONE.ui.submitError);
  assert.equal(f.get("phone-submit-label").textContent, "Submit pre-order");
  await f.get("phone-form").dispatch("submit");
  assert.equal(f.requests[1].payload.requestId, requestId);
  f.get("note").value = "Another question";
  success = true;
  await f.get("phone-form").dispatch("submit");
  assert.notEqual(f.requests[2].payload.requestId, requestId);
  assert.deepEqual(f.requests[0].payload, {
    requestId, name: "Test Applicant", email: "phone+test@example.com", useCase: "reserve",
    aiTool: "claude", plan: null, note: "A question", consentVersion: "phone-preorder-v1", from: "how", website: ""
  });
  assert.match(f.requests[0].url, /\/phone-apply$/);
  assert.equal(f.get("phone-complete").hidden, false);
  assert.equal(f.get("complete-heading").textContent, "Pre-order received");
  assert.equal(f.document.title, "Pre-order received | Jin Phone");
  assert.equal(f.get("phone-pay").hidden, true);
  assert.equal(f.get("complete-email").textContent, "phone+test@example.com");
  assert.equal(f.document.activeElement, f.get("complete-heading"));
});

test("English validation, server rejection, honeypot and timeouts never fall back to Japanese", async () => {
  for (const [field, value, message] of [
    ["email", "invalid", "emailRequired"], ["note", "x".repeat(501), "noteTooLong"],
    ["useCase", "", "useRequired"], ["aiTool", "", "aiRequired"], ["consent", false, "consentRequired"]
  ]) {
    const f = fixture({ html: englishApplyHtml, query: "?api=mock" });
    f.run(applySource);
    fill(f, { name: "Test Applicant", ...(field === "consent" ? {} : { [field]: value }) });
    if (field === "consent") f.get("consent").checked = false;
    await f.get("phone-form").dispatch("submit");
    assert.equal(f.get(`${field}-error`).textContent, f.window.JIN_PHONE.ui[message]);
    assert.doesNotMatch(f.get(`${field}-error`).textContent, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
  }
  for (const [status, error, message] of [
    [400, "invalid_name", "nameInvalid"], [400, "invalid_email", "emailRequired"],
    [400, "invalid_use_case", "useInvalid"], [400, "invalid_ai_tool", "aiInvalid"],
    [400, "invalid_consent", "consentInvalid"], [429, "busy", "rateLimited"]
  ]) {
    const f = fixture({ html: englishApplyHtml, fetch: () => response(status, { ok: false, error }) });
    f.run(applySource);
    fill(f, { name: "Test Applicant" });
    await f.get("phone-form").dispatch("submit");
    const visibleError = error === "busy" ? f.get("phone-status") :
      f.get(`${{ invalid_name: "name", invalid_email: "email", invalid_use_case: "useCase",
        invalid_ai_tool: "aiTool", invalid_consent: "consent" }[error]}-error`);
    assert.equal(visibleError.textContent, f.window.JIN_PHONE.ui[message]);
  }
  const bot = fixture({ html: englishApplyHtml });
  bot.run(applySource);
  bot.get("website").value = "bot";
  await bot.get("phone-form").dispatch("submit");
  assert.equal(bot.get("phone-status").textContent, bot.window.JIN_PHONE.ui.honeypotError);
  assert.equal(bot.requests.length, 0);
  const timed = fixture({ html: englishApplyHtml,
    fetch: (_, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(Object.assign(new Error("Timeout"), { name: "AbortError" })));
    }) });
  timed.run(applySource);
  fill(timed, { name: "Test Applicant" });
  const pending = timed.get("phone-form").dispatch("submit");
  assert.equal(timed.get("phone-submit-label").textContent, "Sending...");
  [...timed.timers.values()].find(timer => timer.delay === 20000).work();
  await pending;
  assert.equal(timed.get("phone-status").textContent, timed.window.JIN_PHONE.ui.timeoutError);
  assert.equal(timed.get("email").value, "phone+test@example.com");
  assert.equal(timed.get("phone-submit").disabled, false);
});

test("English local pricing and mock checkout stay localized and cannot run on production", async () => {
  for (const host of ["localhost", "127.0.0.1", "jinai.md", "localhost.example.com"]) {
    const f = fixture({ html: englishApplyHtml, host, query: "?pricing=preview&api=mock&mock=ok" });
    f.run(applySource);
    const local = ["localhost", "127.0.0.1"].includes(host);
    assert.equal(f.window.JIN_PHONE.preview, local);
    assert.equal(f.window.JIN_PHONE.mock, local);
    assert.equal(f.get("plan-field").hidden, !local);
    if (!local) {
      assert.equal(f.get("phone-pricing").textContent, "");
      assert.equal(f.window.JIN_PHONE.applyUrl("hero"), "/phone/apply/?from=hero");
      continue;
    }
    assert.match(f.get("phone-pricing").textContent, /Pricing preview \(local testing only\)/);
    assert.doesNotMatch(f.get("phone-pricing").textContent, /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u);
    fill(f, { name: "Test Applicant" });
    await f.get("phone-form").dispatch("submit");
    assert.equal(f.get("phone-pay").hidden, false);
    assert.match(f.get("payment-plan").textContent, /Standard 980 JPY per month, tax included/);
    await f.get("phone-pay").dispatch("click");
    assert.equal(new URL(f.destinations[0]).pathname, "/phone/welcome/");
    assert.equal(f.requests.length, 0);
  }
});

test("English welcome localizes every payment state without changing the status API request", async () => {
  const canceled = fixture({ html: englishWelcomeHtml, query: "?canceled=1&session_id=cs_test" });
  canceled.run(phoneSource);
  assert.equal(canceled.get("welcome-heading").textContent, "Payment not completed");
  assert.equal(canceled.requests.length, 0);
  for (const [status, data, state] of [
    [200, { ok: true, paid: true }, "paid"], [200, { ok: true, paid: false }, "pending"],
    [404, { ok: false }, "unavailable"], [200, { ok: true, paid: "true" }, "error"], [500, { ok: false }, "error"]
  ]) {
    const f = fixture({ html: englishWelcomeHtml, host: "jinai.md",
      query: "?session_id=cs_test&api=mock&mock=ok", fetch: () => response(status, data) });
    f.run(phoneSource);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(f.get("welcome-message").dataset.state, state);
    assert.deepEqual(f.requests[0].payload, { sessionId: "cs_test" });
    assert.match(f.requests[0].url, /\/phone-checkout-status$/);
    assert.doesNotMatch(f.get("welcome-heading").textContent + f.get("welcome-message").textContent,
      /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|undefined/u);
    assert.equal(f.get("welcome-apply").hidden, state === "paid");
  }
});

test("English recordings localize the caption and restore the English mock on failure", async () => {
  const f = fixture({ html: englishPhoneHtml, recordings: heroRecordings.map(entry => ({ ...entry, label: `${entry.name} recording` })) });
  f.run(phoneSource);
  const first = f.document.querySelector("video");
  await first.dispatch("loadeddata");
  assert.equal(f.document.querySelector("[data-hero-caption]").textContent, "Recorded from the actual screen.");
  await first.dispatch("error");
  assert.equal(f.document.querySelector("[data-hero-mock]").hidden, false);
  assert.match(f.document.querySelector("[data-hero-caption]").textContent, /Illustrative screen/);
  assert.ok(f.logs.some(entry => String(entry[0]).includes("could not be loaded")));
});
