---
trigger: always_on
---

# Design Discipline

## Anti–Tailwind Dashboard Syndrome
- Never default to generic SaaS dashboard patterns, card-inside-card clutter, or template filler.
- Avoid decorative badge/pill spam, gratuitous gradients, heavy drop shadows (`shadow-xl`, `shadow-2xl`), and redundant borders.
- Establish hierarchy primarily through typography, spacing, alignment, and restrained contrast. Every visual element must serve a clear functional purpose.

## Custom Brand via Semantic Tokens
- Route **all** color, surface, border, and radius styling through semantic CSS variables and design tokens (e.g., `bg-background`, `text-foreground`, `bg-card`, `text-muted-foreground`, `bg-primary`, `border-border`).
- **Never** scatter raw Tailwind palette utilities (such as `bg-blue-500`, `text-gray-400`, `border-slate-200`) or hardcoded hex/RGB values inside feature components.
- Extend or override component primitives via clean wrappers and variants rather than piling ad-hoc utility overrides on top of primitives.

## Iconography
- Use minimal vector icons from **`lucide-react`** exclusively, with consistent stroke weight and sizing.
- **Never use emojis** anywhere in the UI (headings, buttons, navigation, status messages, placeholders, or empty states).

