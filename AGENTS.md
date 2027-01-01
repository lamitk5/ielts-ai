# IELTS AI Tutor

## Stack

React + Vite + Tailwind CSS + Framer Motion + React Router + Recharts.

## Direction

- Backend: Java Spring Boot.
- Database: PostgreSQL + pgvector.
- Design: Bright energetic studio (clean light surfaces, teal brand, coral highlights, skill colors, rounded cards).

## Core rules

- Use approved colors only unless the spec explicitly changes.
- Use Be Vietnam Pro for headings, body, and UI.
- Reuse shared components; do not duplicate Button, GlassCard, or animation patterns.
- Add dependencies only when the current task clearly needs them.
- Implement one task at a time; do not implement future phases early.
- Treat Reading, Listening, Writing, and Speaking as first-class areas.
- Label AI-produced IELTS scores as estimates later.
- Keep frontend code independent of vendor-specific AI payloads.
- Respect reduced motion and accessibility.

# Pre-Coding Rules & Workflow

Follow this workflow strictly **before writing or running any code**.

## 1. Understand Context First (Graph-First, Not Blind Grep)
- If a codebase graph or report exists (e.g., `graphify-out/GRAPH_REPORT.md`, `graph.json`, or architecture docs), read it **before** running broad glob/grep searches.
- Trace the real execution flow, callers, and dependencies of every file you plan to touch.
- Never guess APIs, schemas, file paths, or config values—inspect the actual source files first.

## 2. Clarify & Plan Before Building
- For ambiguous or non-trivial tasks, **stop and ask clarifying questions** before writing code.
- Break the task into small, verifiable steps stating:
  - Which exact files will be created or modified.
  - What behavior changes and how you will verify it.
- Wait for approval on architectural changes, breaking changes, or new dependencies.

## 3. Minimalism & Reuse First (Lazy Senior Dev Rule)
- **The best code is the code you never wrote.** Before writing anything new, check what already exists in the repo, standard library, or browser/platform APIs.
- Do not install new packages, create unnecessary abstractions, or over-engineer for hypothetical future needs.
- **Never cut:** input/trust-boundary validation, error handling, data-loss protection, security, or accessibility.
- If a deliberate shortcut is taken, mark it with a concise `// shortcut: <reason> - revisit when <condition>` comment.

## 4. UI/UX Guardrails (When Touching Frontend)
- Match the project's existing design system, tokens, spacing, and components first.
- Avoid generic "AI-look" defaults (random purple/pink gradients, inconsistent radii, emojis as UI icons—use SVG icon sets like Lucide/Heroicons).
- Ensure minimum contrast (4.5:1 for text), visible keyboard focus states, responsive layout, loading/empty/error states, and reduced-motion support for both `prefers-reduced-motion` and `data-reduced-motion`.

## 5. Implement & Verify With Evidence
- Prefer **TDD (RED → GREEN → REFACTOR)** for non-trivial logic, parsers, money/calculations, security rules, branches, or bug fixes: write/update a focused test first, verify it fails, write minimal code to pass, then refactor.
- For bugs, follow systematic root-cause debugging: reproduce → isolate root cause → fix minimally → verify regression test passes.
- Run relevant tests, type-check, and linter **after** your edits. Never claim a task is done or fixed without verified output.
- Do not touch unrelated files or silently alter existing behavior outside the task scope.

## 6. Final Response Checklist
End every coding task with a brief summary containing:
1. What changed (exact files & key logic).
2. Verification performed (commands run & pass/fail results).
3. Anything skipped, unverified, or any remaining risks/shortcuts.
