# Instructions for coding agents working on jinai.md

This repo is the public site for Jin AI. Read `README.md` and the supersession notice in `REPOSITION-PLAN.md` before changing copy or layout. The old plan below that notice is historical, not current copy guidance.

## Positioning (Yu-reviewed home copy, 2026-10-27)

Jin AI is a B2B product. It spots repetitive work, prepares it before anyone asks, and learns from the team's approvals, edits and rejections. Write for company buyers (heads of IT, CIOs, CISOs and team leads) in plain, natural English. Do not add numbers, customer names or prices.

Headline: **Productive AI Teammate for Every Marketer** / **仕事を先回りするAI**. Japanese page and social titles use `Jin AI | 仕事を先回りするAI`. Keep every approved English final period.

Hero: small **Jin AI** eyebrow; line **Jin spots repetitive tasks, prepares the work, and learns from your team's feedback.** / **必要な作業を見つけ、下書きを作成。社員の修正を学び、改善します。**; tools note below the actions. No badges. Preserve the reveal and CTAs. The bilingual inbox video sits directly below the hero, before Problem. This is a trial, awaiting Yu's approval. Use the matching local WebM/MP4 and WebP poster, pause offscreen and in hidden tabs, and show only the poster without playback under reduced motion. Without JavaScript, browser-native muted autoplay is allowed.

Home sections, in order after the hero and inbox demo: Problem (**AI is there. Using it is still their job.**), Solution (**Don't ask AI. Jin AI prepares it before anyone asks, right when you need it.**), How it works (**Jin learns how your team works.**, four steps), Trust and control (**Single control plane for what can be accessed.**), then the waitlist (**Let's find one task your team never wants to do again.**). The exact bilingual copy is pinned in `scripts/validate-site.mjs` and the facts live in `agent/content.json`. The Japanese translations are recorded for Yu's review in `.copilot-runs/notes/site-copy-r1.md`.

Problem contains only its heading (**AI is there. Using it is still their job.** / **AIを導入しても残る手作業**) and the three approved image/caption pairs in tools, busy, how order. Keep empty image alt and the six exact English/Japanese captions pinned in `scripts/validate-site.mjs`, with shared typography. Reveal each image and caption together; stack pairs at 760px and below. No extra body paragraphs or labels. Solution has only its heading and **One person's improvement is reviewed, then applied to the relevant people.** Do not restore Today/With Jin, Why Jin, Team learning, the four trust promises or hero badges. Do not use or deploy `today.webp`, `with-jin.webp`, `why-jin.webp`, `team-learning.webp` or `control.webp`; retain their source files. Preserve Yu's four How it works drawings (individual WebP format conversions for scroll motion); retain the original wide/tall sources.

Trust and control has no illustration (Yu, 2026-10-27). It uses only the approved access/review paragraph and **It is never used to train AI models.** The four former trust promises are removed, not approved by this rewrite. Jin reads connected information, including message bodies and attachments (Yu, 2026-10-26); never claim otherwise. MCP servers, sandbox execution and organization skills are explicitly approved in the four home steps. `how_it_works.headline` and `steps` record those steps; its existing `introduction` and `features` still describe the unchanged companion page.

How it works, Security and Company still carry the earlier harness positioning until they are rewritten. Keep their pinned copy (see `README.md`) unchanged unless the task is that rewrite.

The old consumer and visual-workspace positioning is retired. Do not reintroduce it.

## Page scope

The home page (`index.html`) contains only the hero, the inbox demo, problem, solution, how it works, trust and control (retaining `#data` / `#privacy`), and the waitlist. Do not show pricing or founders on the home page. Founders and direct answers belong in the Agent reference.

R13e approved CTA flow (Yu, 2026-10-21): **Join the waitlist** / **ウェイトリストに登録**, then optional **Request a demo** / **デモを申し込む**. Waitlist note: **We'll email you when access is ready. You can request a demo after joining.** / **ご案内の準備ができしだい、メールでお知らせします。登録後、デモもお申し込みいただけます。** Direct `#request-demo` and the optional demo show **We'll email you to find a time.** / **日程の調整のため、こちらからメールでご連絡します。** Keep the existing fields, endpoint and each step's consent version. No post-request survey.

## Facts and status

- `agent/content.json` is the single fact source. Change facts there, then run `node scripts/generate-aeo.mjs`. Never edit inside `GENERATED:*` markers by hand.
- AEO: Generate `llms.txt`, JSON-LD and `/agent/` from `agent/content.json` with `node scripts/generate-aeo.mjs`; never edit these derivatives by hand.
- Human pages (`/`, `/how-it-works/` and their Japanese twins) do not show status labels (Yu, 2026-10-19). `/agent/` and `llms.txt` keep the Live/Building/Next facts from `agent/content.json`. Never claim a Building or Next item is available today in any copy.
- No prices anywhere on the site, including machine-readable formats.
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

- Keep the existing system: dark `#08090A` background, Inter headings, body and sentence-case labels (not monospace), primary buttons with white text on `#A84A1C`, existing radii and spacing. Monospace is reserved for code and file names.
- Japanese pages use `"Yu Gothic", "YuGothic", "Yu Gothic UI", "Hiragino Sans", "Noto Sans JP", sans-serif` for Japanese and Latin text, with body weight 500 and existing heading weights. Keep the Noto Sans JP web-font fallback and English fonts unchanged. Protect heading phrases with nonbreaking spans and progressively enhance with `word-break: auto-phrase`.
- One accent color only: `#a84a1c`. Do not add new colors, gradients, glows, blurs, shadows beyond what exists, or emoji.
- Inbox video trial (2026-10-27): Yu's supplied recording preserves its original styling, but the video is awaiting Yu's approval. Do not publish recording HTML/scripts or PNG posters. The former `.inbox-demo` CSS and controller are retired.
- Home illustration boxes are 260px high (180px at 760px and below), with equal Problem tracks and contained artwork. How drawings cap at 520px wide (360px on phones). Home motion uses only local CSS/JS, one-time 20px/650ms reveals, a scroll capsule header and desktop-only four-step sticky progression. Short windows, phones, reduced motion and no JavaScript retain readable normal-flow steps and drawings. Reduced motion disables all transitions/animations; JS must also pause/reset the video and remove autoplay.
- No rows of identical icon cards, numbered circles, 2x2 positioning charts or letter-spaced all-caps labels. Prefer prose, lists, tables and real product screenshots.
- Vary weight: one dominant visual per section.
- Must work at 375px wide with no horizontal scroll.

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

`/ja/phone/`, its application, welcome and privacy pages, and the English-only `/phone/`
redirect follow `.copilot-runs/jin-phone/BRIEF.md`. Only these product pages
override the no-pricing, B2B-audience, bilingual-pair and fixed black/orange
rules: Jin Phone is for individuals and is Japanese-only. Stock photos are
allowed only inside the hero's call card.
Round 10 (`.copilot-runs/jin-phone/review-r10.md`) and its final
"Implementation decisions from the session lead" supersede Round 9 where they
differ; preserve the core sections, application/quiz funnel and Round 8 motion.
Round 12 (`.copilot-runs/jin-phone/review-r12.md`) supersedes the brand,
alignment and image-panel rules below where they differ from earlier reviews.
Round 13 (`.copilot-runs/jin-phone/review-r13.md`) supersedes earlier hero rules:
three fixed headline lines (intro / rotating name / suffix), paired slanted cards
and one 2.4s controller for the name, example chat and photo slideshow.
The owner's photo update replaces the illustration crops with local
`photo-sofa.webp` (1200x800, object-position 45% 40%) and `photo-street.webp`
(800x1200, 50% 60%). Alternate photos on every tick, including the name-list wrap;
rotate the three chat scenarios independently on that same tick. Add future photos
as one `data-hero-slide` image entry with its dimensions, Japanese alt and position.
Preload/eager-load the first photo; decode the next before advancing any content.
Keep the example number upright inside card 2's bottom. The decorative region is
aria-hidden, with one static hidden description and the image/support caveat below.
Use 28px corners, skewY(-6deg) / inner skewY(6deg), full-color orange slabs 14px
below; desktop gap 24px, 420px height, second card 40px lower; mobile gap 12px,
290px height, second card 20px lower, chat header and two bubbles only.
Use gothic sans headings, buttons and large numbers at weight 800. Base black
`#0A0A0B` for every section, raised surfaces and inputs `#161618`,
hairlines `#2C2C30`, text `#F4F2EE`, muted `#A9A49C`. One orange accent:
filled CTAs `#E0703F` with bold `#111` text, hover `#C95F31`; orange is only for
filled buttons, the rotating name, key tile/three-step numerals, the active tab
underline, link hover and focus rings, plus Round 13's card slabs, status dot and
confirmation-chip outline. Selected radio chips use an orange border
but white text. All h2 text is white; eyebrows, speaker labels, FAQ marks and the
application timeline's 14px numbers/"current" labels are muted. No alternating
bands, yellow, full orange fields,
white-on-orange blocks, light section backgrounds or white shadowed cards.
Scope variables and styles to `.phone-page` in `ja/phone/phone.css`.
Header and footer brand use `/brand/jin-mark-white.svg` + **Jin Phone** only,
linked to `/ja/phone/`, without a Jin AI wordmark, divider or duplicate product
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
equal columns with a 48px gap, text left and full-column visual right, vertically
centred against each other; section h2 is above both. At 1280px, container edges
are 112..1168 and right panels fill 664..1168 (504px); at 375px all panels fill
20..355 (335px). Preserve intentional internal columns/table cells, conversation
bubbles and the horizontal campaign button. Hero actions and its caveat belong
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
Use descriptive Japanese alt text; lazy-load and async-decode the illustrations.
Publish the four illustrations and two hero photos, not `CREDITS.txt`.
Remove unused `hero.webp` / `hero-800.webp` and their allowlist entries.
Keep the
single-column transcript with request above, result below and a compact failure
example. Hero contains only the plain advance-application label, rotating
three-line headline, one supporting sentence, primary CTA, short payment/
verification line, text quiz link and paired cards/number plate. Keep the
prelaunch caveat in the left copy and the single image/support caveat below the
cards. No badges or offer boxes. Cream illustration/chat panels, the hero photo
card and the off-white `#F4F2EE` number plate are the only light windows.
Use exactly four in-page primary application CTAs: hero, the single campaign
band under the hero, after the comparison table (retain `from=how`), and final.
Keep `data-cta`/`from` attribution; context lines only when informative. The
campaign is a slim dark raised band, one short white text line including "free",
one medium button, no ribbons. Remove the second band and the pricing-section CTA.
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
restricted to `/ja/` (apart from the existing verified LLM Pages index exception).
Retain the number-source, accessibility, writing and selectable-email rules.
Record checks and copy awaiting review in `.copilot-runs/jin-phone/build-report.md`.

Hero names are edited only in
`heroAiNames` in `config.js`, starting with AI; they do not promise launch support.
Keep the static title/h1 and accessible name with AI. The name is alone in a
fixed-height 1.3em line, left-aligned; the suffix is its own block, with an identical
bounding box for every name. All three lines use one size (48px desktop, 32px phones);
do not resize per name. Pause all hero rotation in hidden tabs and reset to
AI / first photo / first conversation under reduced motion. Limit each viewport to seven type sizes, none
below 12px. The supporting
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
