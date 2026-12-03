---
trigger: always_on
---

# RTL & Mobile-First Responsive Discipline

## Mobile-First Design
- Design and build cleanly from **`375px` mobile viewports upward**, then scale gracefully to tablet and desktop with constrained readable line lengths and balanced containers—never awkwardly stretch narrow elements across wide viewports.
- Prevent unintended page-level horizontal overflow on every breakpoint.
- Enforce accessible touch targets on interactive elements (**`min-h-[44px]`** and adequate spacing between tap targets).

## Strict Persian RTL Hygiene
- Persian UI is strictly **`dir="rtl"`** using the **`Vazirmatn`** typeface.
- Enforce proper Persian orthography:
  - Use standard Persian characters (`ی`, `ک`) rather than Arabic equivalents (`ي`, `ك`).
  - Use proper half-space / ZWNJ (`‌`) where required (e.g., `می‌شود`, `برنامه‌نویسی`).
  - Follow clean Persian punctuation spacing.
- Prefer CSS/Tailwind logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`, `text-end`) over physical `left`/`right` utilities so RTL mirroring stays consistent.

## Explicit LTR Isolation
- Any code block, inline code snippet, technical identifier, CLI command, URL, email, or LTR token **must** be explicitly isolated with:
  - `dir="ltr"`
  - Monospace font (`font-mono`)
  - Safe overflow handling (`overflow-x-auto` for blocks; safe wrapping/containment inline) so LTR content never breaks surrounding RTL flow or causes horizontal page scroll.

