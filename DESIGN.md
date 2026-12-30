# RAFTER — Design System & Anti-AI-Slop Rules (`DESIGN.md`)

> **Status:** Canonical design contract for `frontendv1` (and future `admin` / shared UI).  
> **Supersedes:** Earlier `Clash Display` draft rules in [`rafter-ui-design-specification.md`](./rafter-ui-design-specification.md).  
> **Enforcement:** Every new screen, component, and PR **must** obey this document. Treat every rule under **Strict Rules** as a build blocker, not a suggestion.

---

## 1. Core Design Philosophy

RAFTER is a calm, sharp, career-and-learning workspace — **not** a template SaaS dashboard, **not** a crypto landing page, and **not** a rounded-bubble AI demo.

The interface should feel **authored by a senior product designer**:
- Quiet neutral canvas with crisp hairline structure.
- Deliberate typographic hierarchy achieved through **size and spacing**, never shouting with bold weights or glowing colors.
- High signal-to-noise ratio — data, writing, and work lead; chrome disappears.
- Sharp, consistent geometry — no puffy cards, no floating boxes inside boxes, no decorative motion.

### The Golden Test
Before shipping any screen, ask: *"Could this screenshot be mistaken for a generic AI-generated template?"*  
If **yes**, check the radius, shadows, opacity hacks, card nesting, micro-labels, hover animations, and lime overuse immediately.

---

## 2. Color Palette (Locked — Exact Current Tokens)

Do **not** invent new hex codes. Every color on screen must come from this exact table (taken directly from `frontendv1/src/app/globals.css` and active platform tokens).

### Brand & Accent
| Token | Hex | CSS Variable | Allowed Usage |
|---|---|---|---|
| Brand Lime | `#B7F34A` | `--color-brand` | **One** primary CTA per view/section, active nav indicator, selection highlight (`::selection`), key focus accents. |
| Lime Hover | `#A5E83A` | `--color-brand-hover` | Hover/pressed state of `#B7F34A` buttons only. |
| Lime Soft | `#F0FBD9` | `--color-brand-soft` | Subtle active row fill, quiet positive/beta/tag surface (paired with `#171A18` text only). |
| Lime Border | `#DCEFB4` | *(utility)* | Hairline border for `#F0FBD9` surfaces when separation is needed. |
| Electric Lime | `#AAFF00` | `--color-brand-electric` | Brand artwork / logo highlights only. **Never** use as UI fill or button background. |
| Art Lime | `#7CD21A` | *(art only)* | Illustrations/brand graphics only. **Never** use for text or controls. |

### Neutrals (85–90% of Every Screen)
| Token | Hex | CSS Variable | Allowed Usage |
|---|---|---|---|
| App Background | `#F7F8F7` | `--color-background` | Main page canvas behind content. |
| Surface | `#FFFFFF` | `--color-surface` | Primary working surface (feed stream, sidebar, modals, panels). |
| Surface Muted | `#EEF1EF` | `--color-surface-muted` | Hover fill, quiet input background, inactive control background. |
| Border | `#E5E9E6` | `--color-border` | Primary `1px` hairline divider and container border. |
| Border Strong | `#DCE2DE` | *(utility)* | Hover border on interactive surfaces, table header rule, input default edge. |
| Border Control | `#C5CEC8` | *(utility)* | Checkboxes, radio rings, disabled borders. |
| Text Muted | `#747C76` | `--color-text-muted` | Timestamps, counts, helper copy, placeholders. *(Min contrast only for metadata; verify readability at `>=12px`.)* |
| Text Secondary | `#58605A` | *(utility)* | Post body copy, inactive nav labels, secondary descriptions. |
| Ink | `#171A18` | `--color-ink` | Primary headings, user names, active nav fill, dark secondary buttons. |
| Deep Ink | `#141715` | *(utility)* | Intentional dark feature banner / splash surface only. |
| Charcoal | `#252A27` | `--color-charcoal` | Secondary dark surface (stepped panel inside dark views). |
| Dark Elevations | `#1E2320` / `#202522` / `#262B28` | *(dark only)* | Borders and stepped surfaces inside dark views — **never** white alpha overlays. |

### Supporting & Semantic Accents (Strict Functional Only)
| Role | Solid Hex | Soft Tint | Allowed Usage |
|---|---|---|---|
| Purple (Learn) | `#8B7CF6` | `#EFEFFA` | Learning/course category icon or art only. |
| Blue (Jobs/Info) | `#6D9BEF` | `#EEF3FA` | Jobs/info category icon or art only. |
| Success | `#279A54` | `#F0FBD9` | Confirmations, saved/verified state, positive status. |
| Warning | `#E9B93F` | `#FFF5E5` | Caution, pending review, deadlines. |
| Error / Destructive | `#D95757` | `#FFEFE8` | Validation errors, destructive buttons, unread alerts requiring action. |

### Hard Color Bans
- **No** arbitrary Tailwind opacity modifiers for text or surfaces: **banned** patterns include `text-[#171A18]/70`, `text-white/75`, `bg-white/85`, `bg-[#171A18]/10`, `bg-[#B7F34A]/25`. Pick a **solid** neutral/tint token from the table above instead. *(See Section 6.)*
- **No** gradients on UI cards, sidebars, page backgrounds, buttons, or headers (e.g., `bg-gradient-to-b from-[#B7F34A]...`). Solid flat color planes only.
- **No** lime text on white or `#F7F8F7`. `#B7F34A` is a fill color paired with `#171A18` ink.
- **No** rainbow quick-tile grids where every card has a different pastel box color.
- **No** colored glow shadows or blurred ambient background circles (`blur-xl`, `blur-2xl`, `blur-3xl`).

---

## 3. Typography (Locked — `Manrope` Only)

Loaded via `next/font/google` in `frontendv1/src/lib/fonts.ts` as `--font-manrope`.

```ts
// Allowed weights: 300, 400, 500, 600
// Active UI contract: 400 regular everywhere, 600 ONLY for user names, headlines, and post titles.
```

### Weight Discipline (Anti-Bold-Soup)
`globals.css` intentionally clamps `medium` → `400` and `bold` / `extrabold` / `black` → `600`. **Do not fight this.**

| Weight | Value | Strictly Allowed For |
|---|---|---|
| Regular | `400` (`font-normal`) | **All** body text, buttons, nav links, inputs, tabs, chips, labels, metadata, badges, table cells, stat numbers, card subtitles. |
| Medium | `500` (`<strong>`/`<b>` only) | Rare inline emphasis inside long-form prose. Do **not** use for general UI labels. |
| SemiBold | `600` (`font-semibold`) | **Only three things:** (1) **User names / author names**, (2) **Page & section headlines**, (3) **Original post / listing / card titles**. |
| Bold+ | `700` / `800` / `900` | **BANNED.** Never introduce `font-bold`, `font-extrabold`, or `font-black` anywhere. |

> **Why this kills AI slop:** AI-generated UIs slap `font-semibold` and `font-bold` on every button, badge, pill, tab, and counter until nothing stands out. In RAFTER, buttons, tags, and nav items stay quiet at `400` so **real names, headlines, and post titles (`600`) carry instant authority**.

### Type Scale (Strict — No Arbitrary Pixel Inflation)
Only use these steps. Do **not** invent `text-[11px]`, `text-[19px]`, `text-[26px]`, `text-[30px]`, `text-[32px]` ad hoc.

| Role | Size | Line Height | Tracking | Weight | Color |
|---|---|---|---|---|---|
| Display (Auth / Onboarding only) | `28px` (`1.75rem`) | `1.15` | `-0.025em` | `600` | `#171A18` |
| Page Title (`h1` inside app) | `22px` (`1.375rem`) | `1.25` | `-0.02em` | `600` | `#171A18` |
| Section Heading (`h2`) | `17px` (`1.0625rem`) | `1.3` | `-0.015em` | `600` | `#171A18` |
| Post / Item Title (`h3`) | `16px` (`1rem`) | `1.35` | `-0.01em` | `600` | `#171A18` |
| Author / User Name | `14px` (`0.875rem`) | `1.3` | `0` | `600` | `#171A18` |
| Body / Feed Copy | `14px` (`0.875rem`) | `1.55` | `0` | `400` | `#58605A` (or `#171A18` for short UI) |
| Control / Button / Nav Label | `13.5px`–`14px` | `1.2` | `0` | `400` | `#171A18` / `#58605A` |
| Metadata / Timestamp / Count | `12px` (`0.75rem`) | `1.4` | `0` | `400` | `#747C76` |

### Additional Typography Rules
- **Minimum font size is `12px`.** **Ban** `text-[9px]`, `text-[10px]`, and `text-[11px]`. If it matters enough to show, make it `12px`; if it doesn't, remove it.
- **No `uppercase tracking-widest` eyebrow spam** above every section title. Use plain sentence case.
- **Use `tabular-nums`** (`font-variant-numeric: tabular-nums`) on all counters, likes, comments, salaries, prices, step numbers (`01 / 03`), and timestamps in lists/tables.
- **Max reading measure:** constrain long-form text and post bodies to `60ch–72ch` (`max-w-[68ch]`).
- **Max 3 distinct font sizes inside any single card or list row.**
- **Differentiate hierarchy with size + spacing + neutral tone before weight.** If a card title is `16px`, the author line `14px`, body `14px`, and timestamp `12px`, don't also make tags bold and bright.

---

## 4. Corner Radius (Strict Anti-Puffy-Bubble System)

Bloated corner radii (`rounded-[26px]`, `rounded-[28px]`, `rounded-[34px]`, `rounded-3xl` on every container) are the **#1 visual signature of AI-generated UI slop**. RAFTER uses **tight, architectural radii** so surfaces feel crisp, calm, and serious.

### Allowed Radius Scale (Do Not Exceed)
| Element | Radius | Tailwind | Notes |
|---|---|---|---|
| Inline badges, keyboard hints, small checkboxes | `4px` | `rounded-[4px]` | Crisp utility edges. |
| Inputs, selects, textareas, compact buttons, dropdown items | `6px`–`8px` | `rounded-md` / `rounded-lg` | **Default for interactive controls.** |
| Primary & secondary buttons | `8px` | `rounded-lg` | **Do NOT use `rounded-full` pills on main action buttons.** *(Exceptions listed below.)* |
| Panels, modals, drawers, feed items, media frames | `10px`–`12px` | `rounded-[10px]` / `rounded-xl` | **Maximum container radius inside the platform.** |
| Large outer auth frame (desktop only) | `14px` | `rounded-[14px]` | Absolute ceiling across the entire product. |
| Avatars & status indicator dots | `9999px` | `rounded-full` | Circular portraits and `6px–8px` status dots only. |

### Concentric Radius Rule (Mandatory for Nested Elements)
When an element with a border/fill sits inside a padded container:
```text
inner-radius = max(4px, outer-radius - container-padding)
```
Example: If a modal has `rounded-xl` (`12px`) and `16px` padding, inner cards use `rounded-lg` (`8px`) or `rounded-md` (`6px`) — **never** `rounded-xl` inside `rounded-xl` and never `rounded-2xl` inside `rounded-3xl`.

### Hard Radius Bans
- **BANNED inside the app:** `rounded-[22px]`, `rounded-[24px]`, `rounded-[26px]`, `rounded-[28px]`, `rounded-[34px]`, `rounded-3xl`, `rounded-2xl`.
- **Stop pill-washing everything:** `rounded-full` is **banned** on rectangular cards, search bars spanning wide layouts, nav rows, and large form submit buttons. Use `rounded-full` only for **avatars**, **status dots**, and small **1-word count badges**.
- **Prefer zero-radius hairline rows over boxed cards** in feeds, job lists, notifications, and message threads (a white surface with `1px solid #E5E9E6` bottom dividers looks sharper and far more human than 12 separate floating rounded boxes).

---

## 5. Elevation, Borders & Surface Depth

AI slop fakes depth by putting `border` **and** `shadow-[0_8px_28px_...]` on every single card.

### Strict Depth Rules
1. **Default resting surface = FLAT (`shadow-none`).** Separate elements with whitespace first, then a single `1px solid #E5E9E6` hairline divider.
2. **Never combine heavy border + soft shadow** on the same resting container.
3. **Zero colored or ambient shadows.** Delete all `blur-xl`, `blur-2xl`, `blur-3xl` floating blobs and glowing accents.
4. **Max 1 nested bordered box.** If a page section is already inside a bordered white container, items inside it must be separated by `border-b border-[#E5E9E6]` hairlines or background shift (`#F7F8F7` / `#EEF1EF`) — **not** another bordered box.
5. **Shadows allowed only on floating layers** (things that literally sit *above* the page and block content):
   - Dropdowns / Popovers / Menus: `0 4px 16px rgba(23, 26, 24, 0.08)` + `1px solid #E5E9E6`.
   - Modals / Command Palette / Dialogs: `0 12px 32px rgba(23, 26, 24, 0.14)` + `1px solid #E5E9E6`.
   - Sticky bars: flat `#FFFFFF` + `1px solid #E5E9E6` bottom edge (no blurry drop shadow).

---

## 6. Opacity & Transparency Rules

Arbitrary opacity (`bg-black/10`, `text-black/60`, `bg-white/80`, `border-black/10`) is an AI shortcut that destroys deterministic contrast and makes surfaces look muddy.

### Hard Opacity Rules
- **Resting text:** **Always `opacity: 1`.** Never use `text-white/75`, `text-[#171A18]/70`, or `opacity-70` on readable text.
  - Primary text on light → `#171A18`
  - Secondary text on light → `#58605A`
  - Muted metadata on light → `#747C76`
  - Primary text on dark (`#141715` / `#171A18`) → `#FFFFFF`
  - Muted text on dark → `#C5CEC8` *(never `white/60`)*
- **Resting borders:** **Always solid hex** (`#E5E9E6`, `#DCE2DE`, `#C5CEC8`, or `#262B28` on dark). Never `border-black/10` or `border-white/10`.
- **Resting surfaces:** **Always solid hex** (`#FFFFFF`, `#F7F8F7`, `#EEF1EF`, `#F0FBD9`, `#252A27`). Never `bg-white/85`, `bg-white/10`, or `backdrop-blur-xl` frosted-glass card soup.
- **Only 3 places opacity < 1 is permitted:**
  1. Disabled controls: `opacity-50 cursor-not-allowed`.
  2. Modal/drawer backdrop scrim: `rgba(20, 23, 21, 0.45)` (flat tint, avoid heavy blur).
  3. Smooth enter/exit fade transitions (transient only, ending at `1`).

---

## 7. Motion, Actions & Transitions (No Bouncy AI Theater)

Generic AI UIs put `hover:-translate-y-0.5`, `hover:scale-[1.02]`, `transition-all duration-300`, `animate-bounce`, and floating idle animations on everything. Real professional tools feel **instant, grounded, and crisp**.

### Allowed Motion Tokens
```css
--ease-crisp: cubic-bezier(0.2, 0, 0, 1);   /* standard UI enter/move */
--ease-exit: cubic-bezier(0.4, 0, 1, 1);    /* quick dismiss */
--dur-fast: 100ms;                          /* button press, hover color */
--dur-base: 150ms;                          /* tab indicator, dropdown, focus */
--dur-panel: 200ms;                         /* modal, drawer, slide transition */
```

### Strict Motion Rules
- **NEVER use `transition-all`.** Always name exact properties: `transition-[background-color,border-color,color]` or `transition-[opacity,transform]`.
- **NO card levitation on hover.** Ban `hover:-translate-y-0.5`, `hover:-translate-y-1`, and `hover:scale-*` on cards, tiles, and list items. Hover feedback = crisp `border-color` step (`#E5E9E6` → `#C5CEC8`) or subtle background step (`#FFFFFF` → `#F7F8F7`).
- **NO idle / looping decorative animations.** Ban `animate-rafter-float`, `animate-bounce`, `animate-ping` on static badges, and pulsing dots (except an actual live connection/loading skeleton).
- **NO scroll-triggered fade-in-up reveals** on core app screens — authenticated pages render immediately at full readability.
- **Tactile active state (subtle):** Primary/secondary buttons may nudge `active:scale-[0.99]` or step fill color down (`#B7F34A` → `#A5E83A`) within `100ms`. Never rubbery spring bounce.
- **Slide/Carousel motion (Auth only):** Manual controls must pause auto-advance on hover/focus, transition cleanly within `400ms` (not `700ms` sluggish drift), and respect `prefers-reduced-motion`.
- **Loading states:** Use quiet flat `#EEF1EF` skeleton blocks or crisp inline spinner text (`Saving…`) — never rainbow shimmer waves.
- **Always honor `@media (prefers-reduced-motion: reduce)`** by collapsing durations to `0ms` and disabling transforms.

---

## 8. Spacing, Layout & Anti-"Card Soup" Rules

### 4px Structural Grid
Use only multiples of `4px`: `4`, `8`, `12`, `16`, `20`, `24`, `32`, `40`, `48`, `64`.  
Avoid arbitrary odd pixel gaps (`mt-[13px]`, `gap-[17px]`).

### Layout Architecture
- **Canvas:** `#F7F8F7`, desktop shell max width `1400px`, sidebar `240px–256px` fixed left with `1px solid #E5E9E6` right edge.
- **Primary content column:** readable width (`680px–780px` for feeds/posts; `960px–1120px` for grids/catalogs like Jobs & Learn). Never stretch a paragraph across `1400px`.
- **Right rail (optional):** `300px–320px`, quiet flat lists separated by hairlines.
- **Mobile bottom bar:** `5` icons max (`Home`, `Explore`, `Create`, `Notifications`, `Profile`), solid `#FFFFFF` with `1px solid #E5E9E6` top rule.

### Anti-Card-Soup Discipline
- **Do NOT wrap every piece of data in its own white rounded box.**
- For feeds, jobs, messages, notifications, and connections: use **one** clean white container (or open canvas) with **`1px solid #E5E9E6` row dividers**.
- Use individual bordered cards only when items are **genuinely discrete visual objects** (e.g., a course thumbnail card, a project showcase tile, a modal dialog).
- **Whitespace > borders.** If removing a border makes a section look cleaner and still grouped, remove the border.
- **Keep density honest:** Authenticated tools should feel productive at `1280×720` and `1440×900` — users should see real content above the fold, not a giant padded greeting box occupying 40% of the viewport.

---

## 9. Component Standards & Required States

Every interactive component must implement **all** relevant states:
`Rest` · `Hover` · `Focus-Visible` · `Active` · `Disabled` · `Loading` · `Error` · `Empty`

### Buttons
- Height: `36px` (compact `32px`, prominent auth submit `40px`).
- Radius: **`rounded-lg` (`8px`)** — crisp, not giant pill capsules.
- Weight: **`400` (`font-normal`)**.
- Focus ring: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171A18]`.
- Variants:
  - **Primary:** `bg-[#B7F34A] text-[#171A18] hover:bg-[#A5E83A]` — **max 1 per visible section**.
  - **Secondary:** `bg-white text-[#171A18] border border-[#DCE2DE] hover:bg-[#EEF1EF]`.
  - **Dark:** `bg-[#171A18] text-white hover:bg-[#252A27]` (sparingly).
  - **Ghost:** `text-[#58605A] hover:bg-[#EEF1EF] hover:text-[#171A18]`.
  - **Destructive:** `bg-white text-[#D95757] border border-[#D95757] hover:bg-[#FFEFE8]` (solid `#D95757` fill with white text only inside final confirmation dialog).

### Inputs & Forms
- **Always** render a visible `<label>` above the input (`13px`–`14px`, `400`, `#171A18`). Placeholders are hints, **never** labels.
- Height: `38px–40px`, radius `rounded-md` (`6px`) or `rounded-lg` (`8px`).
- Surface: `#FFFFFF`, border `1px solid #DCE2DE`, hover `#C5CEC8`, focus `border-[#171A18]` + crisp `1px` ring (never a fuzzy neon lime halo).
- Inline error text: `12px`, `#D95757`, directly under the field with `aria-invalid` + `aria-describedby`.

### Tags / Chips / Filters
- Compact height `26px–28px`, radius `rounded-[6px]` (filter tabs may use `rounded-md` with a crisp `#171A18` underline or solid `#171A18` / `#F0FBD9` state).
- Weight: **`400`**, size **`12px`**.
- **Max 2 tags visible per list item / post.** More tags = visual clutter.

### Navigation Active State
- Keep sidebar clean: `rounded-md` (`6px`) nav rows, `36px` height, `400` weight.
- Active state: solid `#EEF1EF` fill + `#171A18` text (or a crisp `2px` `#171A18` left bar / `#B7F34A` dot) — calmer and sharper than loud black capsules repeated everywhere.

### Brand Logo (`BrandLogo`)
- Always use `src/components/ui/brand-logo.tsx`.
- Keep **exact aspect ratio** (`shrink-0 object-contain`, `w-auto`). **Never stretch width or height.**
- Wordmark standard height: `h-9 w-auto` (or smaller `h-7 w-auto` in compact headers; never distorted).
- Do not place the logo inside a glowing badge or tilted square.

### Icons & Avatars
- Use **one** icon family with a consistent `1.5px` stroke width (`16px` inline/nav, `18px–20px` section controls). Never mix filled emoji and thin line icons.
- **No emoji as UI icons** in nav, headings, quick-access tiles, or buttons.
- Avatars: `rounded-full`, consistent scale (`24px`, `32px`, `40px`, `56px`, `80px`), `object-cover`, flat solid tonal background for initials (`#EEF1EF` / `#171A18` / `#EEF3FA` / `#EFEFFA`), zero thick gradient rings.

### Copy & Microcopy (Anti-AI-Voice)
- **Write like a direct, helpful human — zero marketing fluff.**
- **Banned AI filler phrases:** *"Supercharge"*, *"Unlock your potential"*, *"Seamless"*, *"Empower"*, *"Next-gen"*, *"Elevate"*, *"Dive in"*, *"What would you like to explore today?"*, *"Magic"*.
- Prefer concrete, specific labels:
  - Bad: *"Good morning, Alex! What would you like to explore today?"*
  - Good: *"Feed"* or *"Welcome back, Alex"* with actual posts/items immediately below.
  - Bad: *"Unlock Premium Opportunities!"*
  - Good: *"RAFTER Pro — priority applications and recruiter insights."*
- Empty states state **what is missing + 1 clear next action** (no giant sad illustrations for routine empty lists).

---

## 10. Quick "AI Slop → RAFTER" Replacement Cheat Sheet

| AI Slop Pattern (BANNED) | RAFTER Standard (USE THIS) |
|---|---|
| `rounded-[26px]` / `rounded-[28px]` / `rounded-3xl` cards | `rounded-xl` (`12px`) max, or flat hairline rows |
| `rounded-full` on main buttons & wide search inputs | `rounded-lg` (`8px`) |
| `font-bold` / `font-semibold` on buttons, badges, tabs | `font-normal` (`400`) on controls; `600` ONLY on names, headlines, post titles |
| `text-[10px]` / `text-[11px]` micro-labels | `text-[12px]` minimum |
| `text-white/75`, `text-[#171A18]/70`, `bg-white/85` | Solid tokens: `#C5CEC8`, `#58605A`, `#FFFFFF` |
| `bg-gradient-to-b from-[#B7F34A] via-...` on panels | Solid `#B7F34A`, `#F0FBD9`, `#FFFFFF`, or `#141715` |
| `blur-3xl` ambient glowing circles | None — delete completely |
| `shadow-[0_24px_72px_rgba(...)]` on page panels | `border border-[#E5E9E6] shadow-none` |
| `hover:-translate-y-0.5 hover:shadow-lg transition-all` | `transition-[border-color,background-color] duration-150 hover:border-[#C5CEC8]` |
| `animate-rafter-float` / `animate-bounce` / `animate-pulse` | Static at rest; skeleton `#EEF1EF` only while loading |
| Separate bordered white card for every row | Single surface + `border-b border-[#E5E9E6]` dividers |
| 4 rainbow quick-access pastel boxes | Compact horizontal strip of clean monochrome icon links |
| Multiple lime CTA buttons in one view | Exactly **1** `#B7F34A` primary action per visible section |
| Greeting card consuming top 35% of screen | Compact `1`-line header bar; real content above the fold |

---

## 11. Pre-Merge UI Review Checklist

Before merging any UI change in `frontendv1`, verify every box:

- [ ] Only hex values from **Section 2** are used (no ad-hoc colors or neon gradients).
- [ ] **Manrope** is the only font; zero `font-bold` / `font-extrabold` / `font-black`; `600` is used **only** on user names, headlines, and post titles.
- [ ] No text smaller than **`12px`**; `tabular-nums` applied to numbers/counts/prices/dates.
- [ ] No container radius larger than **`12px`** inside the app (`14px` outer auth shell max); nested radii satisfy `inner <= outer - padding`.
- [ ] Zero arbitrary opacity hacks on text, borders, or resting surfaces.
- [ ] Zero `shadow-*` on resting inline cards; zero `blur-*` ambient glow elements.
- [ ] Zero `transition-all`, zero card hover lift (`-translate-y`), zero idle floating/bouncing animations; `prefers-reduced-motion` works.
- [ ] Max **1** `#B7F34A` primary button per visible section; buttons stay `400` weight and `rounded-lg`.
- [ ] No card-soup nesting; feeds/lists use hairline dividers (`border-b border-[#E5E9E6]`).
- [ ] `BrandLogo` preserves exact aspect ratio (`shrink-0 object-contain`, `w-auto`).
- [ ] All interactive controls handle hover, focus-visible, active, disabled, loading, error, and empty states.
- [ ] Copy is concise, natural, and free of AI hype words.
- [ ] Contrast verified (`#171A18` / `#58605A` on light; `#FFFFFF` / `#C5CEC8` on dark; `#171A18` on `#B7F34A` / `#F0FBD9`).
- [ ] Responsive checked at `390px` (mobile), `768px` (tablet), and `1280px–1440px` (desktop).
