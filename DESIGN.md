# LUMEN IELTS AI Tutor — DESIGN.md

## 1. Objective
Deliver a bright, energetic study interface for four-skill IELTS preparation (Reading, Listening, Writing, Speaking). The canvas is clean and light, the brand color is teal, coral marks streaks and closing calls to action, and each skill keeps its own color. Cards are rounded. Motion uses a light bounce. The product should feel like a modern study studio, not a generic SaaS template.

## 2. Product Context
- **Audience**: Vietnamese IELTS learners targeting Band 6.0–8.5 across sustained study sessions on desktop and mobile.
- **Core jobs**: Diagnose baseline skill level, pick the weakest skill via Én's daily teacher desk, drill academic vocabulary by topic, inspect truthful progress, and enter distraction-free virtual exam rooms.
- **Truthfulness boundary**: Every AI-produced band is labeled as an estimate (`Band ước lượng`); empty progress never invents bands; virtual exam rooms remain isolated under `[data-exam-mode='true']`.

## 3. Visual Foundations
### Palette (Canonical Semantic Tokens)
- **Light Theme**
  - `--bg-page` / `--background`: `#f6faf9`
  - `--bg-section` / `--surface-alt`: `#eaf3f1`
  - `--surface-1` / `--surface`: `#ffffff`
  - `--surface-elevated`: `#ffffff`
  - `--text-primary`: `#102a2e`
  - `--text-secondary`: `#34504f`
  - `--text-muted`: `#4f6867`
  - `--brand`: `#0b6b60` (teal, WCAG AA ≥ 4.5:1 on the light canvas)
  - `--coral`: `#b83d28` (accessible coral for streaks, milestones, and closing CTAs)
  - `--border-subtle`: `rgba(16, 42, 46, 0.14)`
- **Dark Theme**
  - `--bg-page` / `--background`: `#0d1518`
  - `--bg-section` / `--surface-alt`: `#1a272c`
  - `--surface-1` / `--surface`: `#141e22`
  - `--surface-elevated`: `#1f2e33`
  - `--text-primary`: `#e7f1f0`
  - `--text-secondary`: `#c5d6d4`
  - `--text-muted`: `#93a7a5`
  - `--brand`: `#3fd0bb`
  - `--coral`: `#ff9a7a`
  - `--border-subtle`: `rgba(63, 208, 187, 0.18)`
- **Skill colors**
  - Light: Reading `#1d4ed8`, Listening `#047857`, Writing `#9a4d05`, Speaking `#be185d`
  - Dark: Reading `#7fb1ff`, Listening `#4fd1a1`, Writing `#f5b95a`, Speaking `#f58fb4`
- **Accent presets** keep the ids `gold`, `sapphire`, `emerald`, `burgundy`, `violet`, and `slate`. The displayed `gold` color is fresh amber (`#9a4d05` light / `#f5b95a` dark). The `champagne` cursor id stays unchanged.

### Typography
- **Display, UI, and Body**: `'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif` — full Vietnamese diacritics for headings, navigation, body copy (`16px / 1.65`), forms, buttons, and metadata.
- **Tabular Data**: `font-variant-numeric: tabular-nums` for band scales, word counters, and accuracy figures.
- **Scale**: `0.75rem` (eyebrow/meta) / `0.875rem` (UI) / `1rem` (body) / `1.5rem` (card heading) / `clamp(1.9rem, 3.2vw, 2.75rem)` (section H2) / `clamp(2.1rem, 4.8vw, 4.15rem)` (hero H1).

### Geometry, Elevation, and Motion
- **Radius**: `12px` for inputs and buttons, `20px` for cards, pill radius only for filter chips.
- **Elevation**: Soft shadows tinted with the ink color, plus a light surface lift. Hairline borders still separate dense study regions.
- **Motion**: bounce easing `cubic-bezier(0.34, 1.4, 0.64, 1)` with durations `160ms` / `240ms` / `420ms`.

## 4. Accessibility
- Body contrast ≥ 4.5:1 and display/control contrast ≥ 3:1 across both light and dark themes and all 6 accent presets.
- Visible `2px` `--focus` outline with `3px` offset on all interactive controls; never `outline: none`.
- Keyboard Escape and outside-click dismissal on menus/popovers; tap targets ≥ 44px on mobile (`375px–390px`), zero horizontal overflow.
- All transitions/transforms degrade cleanly under `@media (prefers-reduced-motion: reduce)` and `:root[data-reduced-motion='true']`.
- Do not use emoji as UI icons.

## 5. Voice & Tone
- Direct Vietnamese academic register, active verbs (`Làm bài chẩn đoán`, `Lật thẻ`, `Mở phân tích`), sentence case for controls and headings.
- Honest empty/error states that point directly to the next action without vague marketing filler.

## 6. Implementation Practices
- All new presentation overrides live in `frontend/src/styles/atelier-redesign.css`, scoped with `:root:not([data-exam-mode='true'])` so virtual exam rooms (`exam-mode.css`, `workspace.css`) remain isolated.
- Components consume semantic CSS variables from `PreferenceProvider.jsx` rather than hardcoding hex colors per component.
- Tailwind screens read the same tokens through the `@theme` entry in `globals.css`.
- Preserve existing accessibility roles, test contracts, and route structures.

## 7. Anti-Patterns (Refusal List)
- **No mixed radius systems**: keep controls at 12px and cards at 20px; reserve pills for filter chips.
- **No pill-soup navigation**: keep a short top-level header with one organized menu.
- **No primary-button flooding**: limit filled primary buttons to the main thesis CTA and closing CTA.
- **No emojis as UI icons** and no decorative filler that fights a 60-minute study session.

## 8. Decision-Making
- Readability for a long study session wins over decorative spectacle.
- Teal is the brand action color. Coral is reserved for streaks, milestones, and the closing CTA. Skill colors identify Reading, Listening, Writing, and Speaking.

## 9. Workflow
1. Audit live rendered states in both Light and Dark themes plus 390px mobile width.
2. Implement against semantic tokens without adding dependencies unless a later step explicitly requires them.
3. Run Vitest regression suite + `vite build` + browser screenshot verification before handoff.
