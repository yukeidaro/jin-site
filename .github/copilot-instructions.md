# Instructions for coding agents working on jinai.md

This repo is the public site for Jin AI. Read `README.md` and the supersession notice in `REPOSITION-PLAN.md` before changing copy or layout. The old plan below that notice is historical, not current copy guidance.

## Positioning (GTM agent home copy, 2026-12-16, awaiting Yu's review in the PR)

Jin AI is an AI GTM agent for B2B marketing teams ("Devin for Marketers" internally; never print another company's product name on the site). The agent helps people earn trust; it does not replace the human part of outreach (Yu, 2026-12-16): **Every business earns trust in its own way.** Jin finds the right company, department and person, reads what they care about, finds a timely reason to reach out (a new role, funding, hiring, an event), drafts short outreach (email, letters, gift and event ideas) and learns from results. A person approves every message, and the team does the talking and meeting. Never present Jin as running GTM on its own or as mass AI outreach. Facts come from the Jin app README (`Jin-AI-md/jin-mvp`); never claim more than it does. Write for marketing and GTM leaders and CEOs in plain, natural English. Do not add numbers, customer names or prices.

Headline: **AI GTM Agent for Earning Trust** / **信頼を築くGTMを、AIで支える**. Japanese page and social titles use `Jin AI | 信頼を築くGTMを、AIで支える`. Keep every approved English final period.

Hero: H1, then line **Jin finds the customers you want to connect with, learns what they care about and works out when to reach out. Agents then help your team decide how to approach each one, so your team can earn their trust.** / **つながりたいお客様を見つけ、その人の関心と、連絡するべきタイミングを調べます。あなたのチームが見込み客との信頼を築けるよう、どのようにコンタクトするべきかをエージェントがサポートします。**. No announcement pill, note or badges (Yu, 2026-12-22). Preserve the reveal and CTAs. The product demo video (`/assets/demo/video/jin-gtm-demo.*`, the 2026-12-10 clickable-mock recording, English UI, shared by both languages) sits directly below the hero, before Problem. Pause it offscreen and in hidden tabs, and show only the poster without playback under reduced motion. Without JavaScript, browser-native muted autoplay is allowed. The former inbox videos are retired from the build but their files are kept.

Home sections, in order after the hero and demo (light redesign, 2026-12-22, awaiting Yu's review in the PR): Problem (**AI can send more emails. It can't earn trust.**), Solution (**Every business earns trust in its own way.**), How it works (`#how`: **Example agents**, four rows named Research, Letter, Gift and Event agent), Questions (`#faq`: four native disclosures), then the waitlist (**Let's find the right people together.**). The exact bilingual copy is pinned in `scripts/validate-site.mjs` and the facts live in `agent/content.json`.

Problem contains only its heading (**AI can send more emails. It can't earn trust.** / **AIでメールは増やせる。でも、信頼はつくれない**) and, in a split card, one question (**Can't I do this with Claude or Codex?**) with a direct two-paragraph answer, without lists or drawings. Claude and Codex are named there at Yu's request (2026-12-22); do not claim more about them. Solution has only its heading and one paragraph. Yu removed the example requests, Trust and control and the referral line on 2026-12-22; do not restore them. English answers in Questions must equal the matching `direct_answers` in `agent/content.json`. Do not restore Today/With Jin, Why Jin, Team learning, the four trust promises or hero badges. Do not deploy anything in `assets/figures/`; retain the source files, including Yu's How it works drawings.

The approval, sending-limit and model-training facts (`data_principles`) appear in the home questions, Security and the Agent reference. Jin reads connected information, including message bodies and attachments (Yu, 2026-10-26); never claim otherwise. The four GTM agent steps (`how_it_works.headline` and `steps`) now appear only in the Agent reference and `llms.txt`; its existing `introduction` and `features` still describe the unchanged companion page.

How it works and Security were rewritten for the GTM agent on 2026-12-16 (see `README.md`); their exact copy is pinned in `scripts/validate-site.mjs`. Company carries only company facts and the founder bio.

The old consumer and visual-workspace positioning is retired. Do not reintroduce it.

## Page scope

The home page (`index.html`) contains only the hero, the demo video, problem, solution, how it works, questions and the waitlist. Do not show pricing or founders on the home page. Founders belong in the Agent reference.

R13e approved CTA flow (Yu, 2026-10-21): **Join the waitlist** / **ウェイトリストに登録**, then optional **Request a demo** / **デモを申し込む**. Waitlist note: **We'll email you when access is ready. You can request a demo after joining.** / **ご案内の準備ができしだい、メールでお知らせします。登録後、デモもお申し込みいただけます。** Direct `#request-demo` and the optional demo show **We'll email you to find a time.** / **日程の調整のため、こちらからメールでご連絡します。** Keep the existing fields, endpoint and each step's consent version. No post-request survey.

## Facts and status

- `agent/content.json` is the single fact source. Change facts there, then run `node scripts/generate-aeo.mjs`. Never edit inside `GENERATED:*` markers by hand.
- Names (2026-12-24): other companies and people are called Jin AI or Jin, so `identity` (registered name, corporate number, address) and `phone` in `agent/content.json` tell search engines and AI assistants which one this is. The pages about the company and Jin Phone define those entities in JSON-LD, their meta descriptions start with the name, and Company shows the corporate number and both products. Japanese registered names live in `scripts/generate-aeo.mjs`. Never name the other companies. Each deploy reports the sitemap URLs to IndexNow (`scripts/indexnow.mjs`).
- AEO: Generate `llms.txt`, JSON-LD and `/agent/` from `agent/content.json` with `node scripts/generate-aeo.mjs`; never edit these derivatives by hand.
- Human pages (`/`, `/how-it-works/` and their Japanese twins) do not show status labels (Yu, 2026-10-19). `/agent/` and `llms.txt` keep the Live/Building/Next facts from `agent/content.json`. Never claim a Building or Next item is available today in any copy.
- No prices anywhere on the site, including machine-readable formats, with one exception (Yu, 2026-12-22): the waitlist form says **After the free trial, Jin AI starts at $2,000 per month or more.** and asks whether that fits the budget. Its source is `early_access.form.waitlist.budget`.
- Availability: **The workspace beta is live. Company features are being built, starting with Claude Code.** Do not add a pilot requirement.
- Do not publish currency amounts, Pro, Team or free-version offers, Cloud Sync, Google Drive or Notion connections, PC and phone sync, Baby Voice Recorder, TikTok, market size, competitor names, pilot candidate counts, Nov 13, know-how or DelightX. These are exclusions, not product facts.
- E7 exception (Yu, 2026-10-20): the approved Discord invite is `https://discord.gg/C5m4jGgKXD`, recorded in `early_access.community`. Show it only in footer Connect columns (Japanese: つながる), Company Contact lines and machine-readable community facts. Never add it to headers, heroes or menus.
- Display `hello@jinai.md` as selectable plain text with the shared Copy button (Japanese: コピー), never as a mailto link. Hide inactive buttons without JavaScript.
- Every number needs a source line directly under it. Do not invent metrics, testimonials, logos, ratings or user counts.

## Writing

- Plain, specific English, or the approved Japanese copy on `/ja/`, `/ja/how-it-works/`, `/ja/privacy/` and `/ja/accessibility/` (Yu, 2026-10-20). Short sentences. Concrete scenes over abstractions.
- English headings and heading-like titles have no final period, including each line separated by a `br`, except the exact Yu-reviewed home sentence headings dated 2026-10-27 (also in generated Agent content). Keep their final periods, sentence punctuation in running descriptions, question and exclamation marks, and Japanese heading punctuation.
- Do not display draft tags or `data-draft` attributes. Track unapproved copy in `.copilot-runs/notes/e6c-unapproved-copy.md` instead; removing a tag does not approve the copy.
- CJK is required on the Japanese pages and forbidden in all other deployed files except the Japanese footer language-link text on English pages and exact Japanese page titles and descriptions in the generated `llms.txt` Pages index. Shared JavaScript keeps Japanese messages as Unicode escapes. No em dashes, en dashes or curly quotes in either language.
- Keep each English/Japanese page pair structurally aligned, self-canonical, with reciprocal `en`, `ja` and `x-default` hreflang links and header/footer language switches. Generate both home-page CTA blocks from the same form facts; Japanese labels, surname-first order and country ordering must not change payload values or consent.
- Banned words: supercharge, unlock, seamless, effortless, revolutionize, game-changer, empower, leverage, cutting-edge, next-level.
- Do not repeat "No more X" headlines.
- Do not claim nobody else does this. Say where Jin AI sits.

## Design

- Jin AI pages (home, How it works, Security, Company, Privacy, Accessibility, both languages) are light (Yu, 2026-12-22, after polarbrowser.com): white background, `#171717` text and pill buttons, hairline borders, one soft card shadow and large rounded painted backdrops. `theme-light.css` loads after the shared themes and holds these overrides. Jin Phone pages share `base.css`, `theme-en.css` and `theme-ja.css` and stay dark, so do not put light values in those files. Inter headings, body and sentence-case labels (not monospace). Monospace is reserved for code and file names.
- Japanese pages use `"Yu Gothic", "YuGothic", "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif` for Japanese and Latin text, with body weight 500 and existing heading weights. Keep the Noto Sans JP web-font fallback and English fonts unchanged. Protect heading phrases with nonbreaking spans and progressively enhance with `word-break: auto-phrase`.
- One accent color only: `#a84a1c`, for small labels and links on the light pages. Do not add new colors, glows, blurs, shadows beyond the theme's two, or emoji. Gradients are allowed only as the dark scrim that keeps white text readable on a backdrop.
- Backdrops (`assets/art/dawn.webp`, `dusk.webp`) are original, painted by `assets/art/src/paint.py`. Do not replace them with another site's artwork or a photo we have no license for.
- Product demo video (2026-12-15): the recording keeps its original styling and has no captions or slogans. Do not publish recording HTML/scripts or PNG posters. The former `.inbox-demo` CSS and controller are retired.
- Home motion uses only local CSS/JS: one-time 20px/650ms reveals, and agent stages that stay in view with CSS `position: sticky` above 960px. No scroll handlers. Agent clips play through the shared `workflow.js`. Reduced motion disables all transitions/animations; JS must also pause/reset the video and remove autoplay. An `.art-stage` must always be positioned, because its clip window is absolute.
- No rows of identical icon cards, numbered circles, 2x2 positioning charts or letter-spaced all-caps labels. Prefer prose, lists, tables and real product screenshots.
- Vary weight: one dominant visual per section.
- Must work at 375px wide with no horizontal scroll.

## Security and personal data

- This repository is public, and every file listed in `scripts/build-pages.mjs` is served to anyone. Never commit keys, sign-up data or customer names.
- The forms collect names, emails, phone numbers and other details. Jin AI's waitlist and demo forms go to Apps Script; the Jin Phone form goes to Supabase (`phone/config.js`). Send the details nowhere else, and never put them in a log or an analytics event. The one URL that carries them is the Cal.com booking link, which opens with the visitor's name and email filled in.
- Show success only after the server confirms that the request was saved. Show an email as sent only after the server confirms it.
- Keys and sheet IDs for the Apps Script files in `scripts/` live in Script Properties, not in the code.
- Do not add a new outside script, tracker or form backend without Yu's OK, and update both privacy pages when what we collect changes.
- Ask Yu before sending email. Once the change is verified, pull requests, merging and publishing need no separate OK (Yu, 2026-12-24).

## Parallel work

Several agent sessions (Claude Code, Copilot CLI) work on this repo at the same time. Never switch branches in a checkout another session may be using, and never commit another session's changes.

- Start each task in its own worktree from the latest `main`:

  ```
  git fetch origin
  git worktree add .claude/worktrees/<task> -b <branch> origin/main
  ```

- Work, test, commit and push from that folder only. Stage files by path (`git add <paths>`), not `git add -A`.
- After the PR merges, remove it: `git worktree remove .claude/worktrees/<task>`.
- Do not use bare `git stash`; the stash is shared by every worktree.

## Jin Phone pages (Yu, 2026-12-06)

`/ja/phone/`, its application, welcome and privacy pages follow
`.copilot-runs/jin-phone/BRIEF.md`. The English landing page `/phone/` and its
application and welcome pages follow `.copilot-runs/jin-phone/en-brief.md`
(Yu, 2026-12-08), superseding the former Japanese-only and redirect rules.
Only these product pages
override the no-pricing, B2B-audience, bilingual-pair and fixed black/orange
rules: Jin Phone is for individuals. No stock photos
anywhere; the hero supports real screen recordings only, with the existing HTML
chat mock while recordings are unavailable.
Round 10 (`.copilot-runs/jin-phone/review-r10.md`) and its final
"Implementation decisions from the session lead" supersede Round 9 where they
differ; preserve the core sections, application/quiz funnel and Round 8 motion.
Round 12 (`.copilot-runs/jin-phone/review-r12.md`) supersedes the brand,
alignment and image-panel rules below where they differ from earlier reviews.
Round 14 (`.copilot-runs/jin-phone/review-r14.md`) supersedes earlier hero rules.
Keep the current two headline lines (rotating name / に、電話番号を。), the fixed
second line and one 2.4s controller for the name and three example chat scenarios.
Use ONE portrait slanted card, 300x540px on desktop, horizontally centred in the
right column and vertically centred against the left copy; 240x432px on mobile,
centred below the CTA block. Keep 28px corners, skewY(-6deg) / inner skewY(6deg)
and one full-color orange slab 14px below. No second card or example number plate.
Remove the two stock photos, CREDITS.txt, preload and photo slideshow.
`heroRecordings: []` in `config.js` is the recording source. Entry shape:
`{ name: "Grok Bot", src: "/ja/phone/img/rec-grok-bot.mp4", poster: "/ja/phone/img/rec-grok-bot.webp", width: 720, height: 1296, label: "Grok Bot の実際の画面" }`.
Only same-origin /ja/phone/img/ mp4/webm and local image posters are allowed.
Both languages ship three clips, each in its page's own language: `rec-*-mock` (JA) and
`rec-*-mock-en` (EN, from `shots/phone-clips-en-src.html`). Never leave one language on the chat mock.
Build derives its recording allowlist from config; validation must fail on drift,
invalid paths or extra/missing deployed files. Render muted, playsinline,
autoplay video with preload="metadata", poster, no controls, upright cover fit.
Cross-fade to the next entry on ended and loop. Pause in hidden tabs and offscreen
using IntersectionObserver; reduced motion creates only the first poster, no
video/autoplay. Loading failure logs an error and restores the synchronized mock.
With recordings, show the current label and "実際の画面の録画です。" below the card;
otherwise retain the exact existing image/support caveat and HTML chat.
The decorative region stays aria-hidden, with one static hidden description.
Mobile mock retains its header and two bubbles. Preserve the dark illustrations
and their motion layers, the owner's heroAiNames and campaign.enabled: false.
Use gothic sans headings, buttons and large numbers at weight 800. Base black
`#0A0A0B` for every section, raised surfaces and inputs `#161618`,
hairlines `#2C2C30`, text `#F4F2EE`, muted `#A9A49C`. One orange accent:
filled CTAs `#E0703F` with bold `#111` text, hover `#C95F31`; orange is only for
filled buttons, the rotating name, key tile/three-step numerals, the active tab
underline, link hover and focus rings, plus the hero card slab, status dot and
confirmation-chip outline. Selected radio chips use an orange border
but white text. All h2 text is white; eyebrows, speaker labels, FAQ marks and the
application timeline's 14px numbers/"current" labels are muted. No alternating
bands, yellow, full orange fields,
white-on-orange blocks, light section backgrounds or white shadowed cards.
Scope variables and styles to `.phone-page` in `ja/phone/phone.css`.
Header and footer brand use `/brand/jin-mark-white.svg` + **Jin Phone** only,
linked to the current language's Phone landing page, without a Jin AI wordmark, divider or duplicate product
label. Decorative page/social brand names use Jin Phone. Body/UI do not use
Jin AI, except the plain footer product-list link and preserved legal/operator
information in the privacy main text, which must not be reworded. Keep the
Company link and selectable contact email. Footer, dialogs, sticky bar,
apply, welcome and privacy share the dark system. Form fields are dark with
light text, readable placeholders and orange focus rings. Measure/report AA
body contrast and 3:1 large-bold contrast for every text/background pair.
Separate sections by spacing and necessary hairlines, with 80 to 96px
desktop and 56 to 64px mobile padding on an 8px spacing scale. Use the same
container/left edge for section headings, text, list/table outer boxes and
buttons, including the comparison CTA and quiz introduction; only the final
CTA closing block is centred. Paragraph width is about 36em. Hero/scenes use
equal columns with a 48px gap, text left and visual right, vertically
centred against each other; section h2 is above both. At 1280px, container edges
are 112..1168 and scene panels fill 664..1168 (504px); at 375px scene panels fill
20..355 (335px). The single hero card is centred within that column. Preserve
intentional internal columns/table cells, conversation bubbles and the horizontal
campaign button. Hero actions and its caveat belong
to the left text block. Timeline numbers and the current marker share one line
so all five labels have the same baseline.
Each viewport has one focal point and aims for at most two button-like shapes.
No card shadows, double borders, repeated pill labels or Q/A circles. Plain
muted section labels, white headings, underlined text tabs, three plain
number tiles (a clean two-column grid or single-column list on mobile),
three numbered step items, hairline tables/FAQ and two-column
safety and decision lists. Conversation bubbles appear only in the call example
and the decorative hero chat.
Keep pill CTAs and arrows; only hero/final are large, middle CTAs medium.
No Mincho, vertical text, CSS gradients, glows, emoji or external fonts/assets.
Keep the three original `scene-*.webp` illustrations (960x717), and
`steps.webp` (1800x764) once as a wide strip
above three equal step columns on desktop (its objects align with those columns),
and above three stacked steps on mobile. Show the whole artwork with intrinsic
dimensions, width 100%, height auto and `object-fit: contain`, inside the page
width. Scene panels are fixed 4:3; steps retains 1800:764. These panels have 20px
radius, hidden overflow, only a 1px inner rgba(255,255,255,.06) border, no shadow
or brightness filter. Use the actual sampled top-left file pixel as the scoped
background: steps/chat `#FDF2EA`, all scenes `#F8F3E9`. Do not assume all textured
corner pixels are identical. All three scene panels share size/position and
hidden scenes do not affect layout. Final CTA, quiz and exit dialogs have no image.
Use descriptive alt text in the page language; lazy-load and async-decode the illustrations.
Publish the four illustrations and only the video/poster files in heroRecordings.
Remove unused `hero.webp` / `hero-800.webp` and their allowlist entries.
Keep the
single-column transcript with request above, result below and a compact failure
example. Hero contains only the plain advance-application label, rotating
two-line headline, one supporting sentence, primary CTA, short payment/
verification line, text quiz link and single recording-ready card. Keep the
prelaunch caveat in the left copy and the single image/support caveat below the
card. No badges or offer boxes. The chat mock and real screen recordings retain
their original colors; stock photos and number plates are not light windows.
Use exactly four in-page primary application CTAs: hero, the single campaign
band under the hero, after the comparison table (retain `from=how`), and final.
Keep `data-cta`/`from` attribution; context lines only when informative. The
campaign remains disabled in config. When enabled it is a slim dark raised band,
one short white text line including "free", one medium button, no ribbons.
Remove the second band and the pricing-section CTA.
Remove the floating quiz card entirely, including its automatic timer/scroll
logic and tests. Preserve the click-only two-question quiz with exactly two
entries: the hero text link alongside its note, and the "still deciding" section.
Desktop exit dialogs show at most once per seven days and not after quiz exposure.
At 960px and above, show the header CTA and no bottom sticky bar. Below 960px,
hide the header CTA and show the one-row sticky after the hero until the footer,
except while an in-page application CTA is visible or a dialog is open.
FAQ starts with all seven answers closed. The final CTA is centered, has no
image, and is at most 400px wide. Application is one screen with
four required fields, radio choice chips, consent and submit. Preserve field
names, validation, honeypot, requestId idempotency, API, mock switches and done view.
Preserve privacy content. No external assets or web fonts.
Use at most one footnote per section, with "Jin Phone の仕様です" once on the page
in application information; tiles and comparison reference it with aria-describedby.
Keep hero, scene and conversation example notes. Ordinals need no source.
Do not alter existing pages
or add links from them without Yu's review.

Jin Phone is before launch; advance applications are open. Identity verification
and number issuance are guided in order after launch, never immediately.
Keep `pricingConfirmed: false` and display no amounts until Yu confirms prices.
This also forbids campaign "0 yen" amounts; emphasize the existing free
advance application fact with words instead. Do not add reviewer items marked
要Yu判断 unless review-r7.md explicitly approves the style change.
Local pricing previews and mock APIs must work only on localhost or 127.0.0.1.
Keep application and welcome pages noindex and out of the sitemap. CJK remains
restricted to `/ja/` (apart from English footer language links and the existing
verified LLM Pages index exception).
Retain the number-source, accessibility, writing and selectable-email rules.
Record checks and copy awaiting review in `.copilot-runs/jin-phone/build-report.md`.

English Phone pages reuse `/ja/phone/phone.css`, `phone.js`, `apply.js` and
the illustrations. `/phone/config.js` holds English strings and the same
configuration shape; it loads before `/ja/phone/config.js`, whose shared
bootstrap retains the supplied English configuration. Keep API field names,
choice values, consent version, attribution and idempotency identical.
Privacy is not translated: link to `/ja/phone/privacy/` as **Privacy (Japanese)**.
Landing, application and welcome pairs are self-canonical with reciprocal
`ja`, `en`, and `x-default=ja` alternates and matching footer language links.
The only Japanese text allowed on English Phone pages is that **日本語** link.
Keep the Japanese visible copy and DOM unchanged apart from the footer link.
English has no `.ja-phrase` spans. Its headline is **Give [name]** followed by
the fixed **a phone number.**, with accessible name
**Give your AI a phone number.** Map the owner's initial AI name to "your AI"
for English display without changing the owner-edited names. Keep the
width-follows-word slot and stable second line at 375px.
State Japan residency and a My Number card near the top and in the FAQ;
do not invent a call-language promise. Campaigns stay off, pricing stays
unconfirmed, and the service stays explicitly before launch in both languages.
For the English brief task, do not commit, push or use `gh`, and do not kill processes.

Hero names are edited only in
`heroAiNames` in `config.js`, starting with AI; they do not promise launch support.
Keep the static title/h1 and accessible name with AI. The name is alone in a
fixed-height 1.3em line, left-aligned; the suffix is its own block, with an identical
bounding box for every name. Both lines use one size (48px desktop, 32px phones);
do not resize per name. Pause all hero rotation in hidden tabs and reset to
AI / first conversation, and the first recording's poster if configured, under
reduced motion. Limit each viewport to seven type sizes, none below 12px. The supporting
line stays static. Names after AI are free-form; preserve the owner's list and
fit its longest name at 375px without overflow or changing the h1/other content's
height. Use only local opacity/
transform motion, progressive one-time reveals, stable counters and no libraries.
Keep entrance, count-up, tab cross-fade, conversation reveal and name rotation;
remove pulsing/nudging CTA and floating illustration loops. Reduced motion shows everything
immediately; unsupported observers and no JS must not hide reading content.

## Before you finish

Run and report the result of:

```
node scripts/generate-aeo.mjs --check
node --test scripts/waitlist.test.mjs
node --test scripts/daily-report.test.mjs
node scripts/build-pages.mjs
node scripts/validate-site.mjs
```

Do not push to `main`; it deploys to production. Work on a branch and open a PR.
