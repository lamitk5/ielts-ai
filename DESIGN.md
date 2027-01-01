# LUMEN IELTS AI Tutor — DESIGN.md

## 1. Objective
Deliver a calm, high-trust academic web interface for four-skill IELTS preparation (Reading, Listening, Writing, Speaking) that feels like an Oxford/Cambridge examination press paired with a precise modern study instrument — never a generic rounded-card SaaS template.

## 2. Product Context
- **Audience**: Vietnamese IELTS learners targeting Band 6.0–8.5 across sustained study sessions on desktop and mobile.
- **Core jobs**: Diagnose baseline skill level, pick the weakest skill via Én's daily teacher desk, drill academic vocabulary by topic, inspect truthful progress, and enter distraction-free virtual exam rooms.
- **Truthfulness boundary**: Every AI-produced band is labeled as an estimate (`Band ước lượng`); empty progress never invents bands; virtual exam rooms remain isolated under `[data-exam-mode='true']`.

## 3. Visual Foundations
### Palette (Canonical Semantic Tokens)
- **Light Theme (Warm Examination Paper)**
  - `--bg-page` / `--background`: `#f3ecdf` (warm archival ivory)
  - `--bg-section` / `--surface-alt`: `#eee4d3` (aged linen band)
  - `--surface-1` / `--surface`: `#faf5ec` (vellum sheet)
  - `--surface-elevated`: `#fffaf1` (pressed index card)
  - `--text-primary`: `#10233f` (Oxford navy ink)
  - `--text-secondary`: `#364863` (slate ink)
  - `--text-muted`: `#52627a` (marginalia ink)
  - `--accent`: `#7a591f` (antique bronze, WCAG AA ≥ 4.5:1 on ivory)
  - `--border-subtle`: `rgba(122, 95, 57, 0.20)` (hairline ledger rule)
- **Dark Theme (Midnight Study Desk)**
  - `--bg-page` / `--background`: `#060b16` (deep ink midnight)
  - `--bg-section` / `--surface-alt`: `#101b30` (layered slate navy)
  - `--surface-1` / `--surface`: `#0c1424` (desk surface)
  - `--surface-elevated`: `#17253d` (lifted folio)
  - `--text-primary`: `#f5f7fa` (warm parchment ink)
  - `--text-secondary`: `#b7c0cf` (cool parchment)
  - `--text-muted`: `#929cad` (metadata ink)
  - `--accent`: `#e5c982` (champagne gold)
  - `--border-subtle`: `rgba(229, 201, 130, 0.16)` (champagne hairline)

### Typography
- **Display**: `'Playfair Display', Georgia, 'Times New Roman', serif` — reserved for H1, major section headings, index numbers (`01`–`04`), and vocabulary headwords.
- **UI & Body**: `'Inter', 'Segoe UI', system-ui, sans-serif` — navigation, body copy (`16px / 1.65`), forms, buttons, and metadata.
- **Tabular Data**: `font-variant-numeric: tabular-nums` for band scales, word counters, and accuracy figures.
- **Scale**: `0.75rem` (eyebrow/meta) / `0.875rem` (UI) / `1rem` (body) / `1.5rem` (card/folio heading) / `clamp(1.9rem, 3.2vw, 2.75rem)` (section H2) / `clamp(2.1rem, 4.8vw, 4.15rem)` (hero H1).

### Geometry & Elevation
- **Radius discipline**: Sharp stationery geometry (`0px` for architectural ledger grids and full-bleed bands; `2px–4px` for index cards, inputs, popovers, and primary actions). Avoid uniform `16px–24px` bubble cards.
- **Structure**: Hairline `1px` rules and alternating tonal canvas bands carry hierarchy instead of drop shadows.

## 4. Accessibility
- Body contrast ≥ 4.5:1 and display/control contrast ≥ 3:1 across both light and dark themes and all 6 accent presets.
- Visible `2px` `--focus` outline with `3px` offset on all interactive controls; never `outline: none`.
- Keyboard Escape and outside-click dismissal on menus/popovers; tap targets ≥ 44px on mobile (`375px–390px`), zero horizontal overflow.
- All transitions/transforms degrade cleanly under `@media (prefers-reduced-motion: reduce)`.

## 5. Voice & Tone
- Direct Vietnamese academic register, active verbs (`Làm bài chẩn đoán`, `Lật thẻ`, `Mở phân tích`), sentence case for controls and headings.
- Honest empty/error states that point directly to the next action without vague marketing filler.

## 6. Implementation Practices
- All new presentation overrides live in `frontend/src/styles/atelier-redesign.css`, scoped with `:root:not([data-exam-mode='true'])` so virtual exam rooms (`exam-mode.css`, `workspace.css`) remain isolated.
- Components consume semantic CSS variables from `PreferenceProvider.jsx` rather than hardcoding hex colors per component.
- Preserve existing accessibility roles, test contracts, and route structures.

## 7. Anti-Patterns (Refusal List)
- **No rounded-16px-shadow-sm card grids (U2)**: Use architectural hairline ledger grids and open unboxed bands.
- **No pill-soup navigation (W6)**: Keep ≤ 5 top-level header items with razor-sharp underline active states and one organized mega-menu.
- **No primary-button flooding (U6)**: Limit filled primary buttons to the Hero thesis CTA and Closing CTA; demote mid-page actions to crisp ink-outline or editorial arrow links.
- **No emojis as UI icons (U3)** and no decorative filler orbits/badges.

## 8. Decision-Making
- Editorial Web × Product UI hierarchy wins over marketing spectacle: readability for a 60-minute study session beats decorative glass blur.
- One signature visual element per page: the **IELTS Examination Folio (Band 5.0–9.0 ruler + skill ledger)** in the Hero, paired with the tactile ruled **Vocabulary Index Card** in the Teacher Desk.

## 9. Workflow
1. Audit live rendered states in both Light and Dark themes plus 390px mobile width.
2. Implement against semantic tokens without adding dependencies.
3. Run Vitest regression suite + `vite build` + browser screenshot verification before handoff.
