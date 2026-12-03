# Borhan (برهان) Design System

> **Refined mathematical precision meets calm, tactile interactivity.**
> Visual identity, token architecture, typography, and component craft guidelines for **Borhan (برهان)** — a Persian (RTL) interactive platform for learning **Lean 4** theorem proving.

---

## 1. Aesthetic Philosophy

Borhan draws from two complementary traditions: the editorial clarity of a printed mathematical monograph and the responsive, tactile precision of a modern proof notebook.

- **Quiet surfaces, sharp ideas:** Generous whitespace, archival paper tones, and crisp `1px` structural hairlines let Persian explanations and Lean 4 formal expressions carry full visual authority.
- **Tactile without theatricality:** Interactive elements (tactic chips, action buttons, inputs) communicate affordance through crisp edges, surface shifts, and clear active/selected states — never through heavy drop shadows, neon glows, or decorative animations.
- **Strict Anti-Clutter Rules:**
  - Zero generic SaaS dashboard chrome or card-inside-card nesting.
  - Zero decorative badge/pill spam, zero gratuitous gradients, zero `shadow-xl` / `shadow-2xl`.
  - Zero emojis anywhere in the UI. Use minimal `lucide-react` icons (`strokeWidth={1.75}`) strictly where they carry functional meaning.
  - All colors flow through semantic CSS variables — never scatter raw Tailwind palette utilities (e.g., `bg-blue-500`, `text-emerald-600`, `text-gray-400`) inside components.

---

## 2. Color System (60–30–10)

Borhan is **light-first**, paired with a calibrated **Observatory Slate** dark mode driven by `.dark` class CSS variables. Every surface/foreground pair meets or exceeds WCAG AA contrast (`>= 4.5:1`; primary ink and primary CTA exceed AAA `>= 7:1`).

### 60% — Crisp Porcelain & Layered Surfaces
| Semantic Token | Light Value | Dark Value (`.dark`) | Usage |
| --- | --- | --- | --- |
| `--background` | `#F2F5FA` | `#0E131B` | Primary page canvas (fresh porcelain / observatory slate) |
| `--card` | `#FFFFFF` | `#151C27` | Elevated proof sheets, panels, and primary containers |
| `--secondary` / `--muted` | `#E6ECF5` | `#1E2736` | Secondary surfaces, subtle bands, disabled control fills |
| `--surface-code` | `#E9EFF8` | `#0B1018` | Recessed cool-indigo surface exclusively for `dir="ltr"` Lean 4 code & goal blocks |

### 30% — Ink & Structural Hairlines
| Semantic Token | Light Value | Dark Value (`.dark`) | Usage |
| --- | --- | --- | --- |
| `--foreground` | `#111827` | `#F1F5FA` | Primary ink for Persian prose, headings, and proof statements |
| `--muted-foreground` | `#47546B` | `#98A6BC` | Secondary copy, captions, helper text, and inactive metadata |
| `--border` | `#CDD7E6` | `#2A364A` | Crisp `1px` structural hairlines, dividers, and card edges |
| `--input` / `--input-edge` | `#B3C2D8` / `#8DA1BF` | `#3B4B64` / `#536888` | Interactive control borders and subtle tactile bottom lip |

### 10% — Signature Brand Accent (Borhan Royal Sapphire / لاجوردی برهان)
A deep, balanced royal sapphire in both light and dark modes — crisp white foreground ink on solid actions, with zero neon washout.

| Semantic Token | Light Value | Dark Value (`.dark`) | Usage |
| --- | --- | --- | --- |
| `--primary` | `#1E56C5` | `#2F6FE4` | Primary actions, active progress fill, selected tactic emphasis |
| `--primary-foreground` | `#FFFFFF` | `#FFFFFF` | Foreground text/icons on `--primary` |
| `--primary-hover` | `#1745A3` | `#3F7EF0` | Hover state for primary interactive controls |
| `--primary-border` | `#10327A` | `#1D4FA8` | Tactile `border-b-2` bottom edge on primary buttons and selected chips |
| `--accent` | `#DBE9FF` | `#172B4D` | Soft sapphire tint for selected chips, active tabs, and subtle hover washes |
| `--accent-foreground` | `#133C8F` | `#BFD9FF` | Ink on `--accent` surfaces |
| `--ring` | `#1E56C5` | `#4D8BF5` | Keyboard focus indicator ring |

### Semantic Proof Verification States
Unmistakable, crisp jewel-toned WCAG AA+/AAA states in both light and dark modes.

| Role | Token Prefix | Light (Ink / Surface / Border / Text) | Dark (Ink / Surface / Border / Text) | Usage |
| --- | --- | --- | --- | --- |
| **Proof Verified** | `--success*` | `#12834A` / `#D6F4E4` / `#5BC690` / `#094F2C` | `#2AC479` / `#0F2F21` / `#2A8C5F` / `#B8F5D6` | Valid proof step, verified chips, completion celebration |
| **Tactic Error** | `--destructive*` | `#C9283E` / `#FCE0E5` / `#E88997` / `#821223` | `#DC3E52` / `#31141B` / `#872D3D` / `#FFC7CF` | Unification mismatch, unknown tactic, failed check |
| **Hint / Goal Focus** | `--hint*` | `#B86B00` / `#FCECC6` / `#E2AF48` / `#6E3F00` | `#E09A24` / `#2D210D` / `#805919` / `#FCE1AA` | Active goal hint, theorem guidance, non-blocking note |

### Lean 4 Formal Syntax Tokens
| Semantic Token | Light Value | Dark Value (`.dark`) | Formal Role |
| --- | --- | --- | --- |
| `--code-keyword` | `#1A4EBF` | `#6BA8FF` | Keywords & tactics (`theorem`, `by`, `intro`, `rw`, `exact`, `rfl`) |
| `--code-type` | `#0C7A50` | `#3CD696` | Types & universes (`Nat`, `Prop`, `Type`) |
| `--code-symbol` | `#B84209` | `#F49C47` | Logical & mathematical operators (`⊢`, `∀`, `∃`, `→`, `↔`, `=`) |
| `--code-comment` | `#4F5E75` | `#8E9FB8` | Lean comments (`-- ...`) and hypothesis separators |

---

## 3. Typography

Fonts are loaded once in `src/app/layout.tsx` via `next/font/google` with CSS variables and `display: "swap"`.

- **Persian UI (`--font-vazirmatn`):** `Vazirmatn` (`subsets: ["arabic", "latin"]`) mapped to `--font-sans`. Tuned with generous line-heights (`1.75–1.85` for body) to keep Persian ascenders, dots, and half-spaces effortless to scan.
- **Formal Lean 4 & Monospace (`--font-jetbrains-mono`):** `JetBrains Mono` (`subsets: ["latin"]`) mapped to `--font-mono`. Selected for razor-sharp rendering of Unicode mathematical symbols (`⊢`, `∀`, `→`, `ℕ`), distinct `0/O` and `1/l`, and `tabular-nums` alignment.

### Type Scale
| Role | Size (Mobile → Desktop) | Weight | Line Height | Usage |
| --- | --- | --- | --- | --- |
| **Display / H1** | `1.75rem` → `2.25rem` (28–36px) | `700` | `1.35` | Page titles and monograph headers |
| **Heading / H2** | `1.375rem` → `1.625rem` (22–26px) | `700` | `1.45` | Section titles |
| **Subheading / H3** | `1.0625rem` → `1.1875rem` (17–19px) | `600` | `1.5` | Card titles, sub-group headers |
| **Body** | `0.9375rem` → `1rem` (15–16px) | `400` | `1.85` | Persian instructional prose (max measure `65ch`) |
| **Body Small** | `0.875rem` (14px) | `400` / `500` | `1.75` | Secondary descriptions, callouts, labels |
| **Caption / Meta** | `0.75rem` (12px) | `500` | `1.6` | Token names, helper text, subtle metadata |
| **Proof / Code Block** | `0.875rem` (14px) | `400` / `500` | `1.7` | Lean 4 code blocks, hypotheses, and goal states (`dir="ltr"`) |
| **Inline Code** | `0.85em` (relative) | `500` | `1.4` | Inline tactics and identifiers inside Persian prose (`dir="ltr"`) |

### Persian Orthography Standards
- Always use standard Persian characters (`ی`, `ک`) — never Arabic (`ي`, `ك`).
- Always use proper half-spaces / ZWNJ (`‌`) where grammatically required (`می‌شود`, `یادگیری`, `کدنویسی`, `اثبات‌های`).
- Keep microcopy active, direct, and concise — never decorative filler.

---

## 4. Spacing, Layout & Radius Rules

- **Mobile-First:** Design from `375px` upward with zero unintended page-level horizontal overflow. Constrain wide containers cleanly (`max-w-5xl` for multi-column showcases, `max-w-3xl` for reading/proof columns).
- **Logical Properties Only:** Use Tailwind logical utilities (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`, `text-end`) so RTL mirroring stays exact. Avoid `space-x-*` / `space-y-*`; prefer `flex` / `grid` with `gap-*`.
- **Touch Target Floor:** Every interactive element (`Button`, `Input`, `TacticChip`, toggles) enforces **`min-h-[44px]`** and sufficient gap between adjacent tap targets.
- **Border Radius Hierarchy:**
  - `rounded-sm` (`4px`): Inline code tokens and small markers.
  - `rounded-lg` (`8px`, `--radius: 0.5rem`): Interactive controls (`Button`, `Input`, `TacticChip`).
  - `rounded-xl` (`12px`): Cards, proof blocks, and feedback callouts.
  - `rounded-full`: Continuous progress bar tracks and indicators.
- **Elevation:** Flat `1px solid var(--border)` hierarchy by default (`shadow-none`). Surface contrast (`--background` vs `--card` vs `--surface-code`) creates clear depth without drop-shadow clutter.

---

## 5. RTL / LTR Isolation Rules

Borhan mixes Persian editorial prose (`RTL`) with Lean 4 formal syntax (`LTR`). Every formal token must remain directionally isolated:

- **Document Root:** `<html lang="fa" dir="rtl">`.
- **Block Isolation (Proof & Code Blocks):**
  - Wrap with `dir="ltr"`, `font-mono`, `text-left`, `bg-surface-code`, and `overflow-x-auto`.
  - Long Lean expressions scroll smoothly inside their container without forcing page-level overflow on `375px` viewports.
- **Inline Isolation (Tactics, Types, Goals inside Persian text):**
  - Wrap with `<code dir="ltr" className="... font-mono [unicode-bidi:isolate]">` so parentheses, colons (`h : a = b`), arrows (`→`), and turnstiles (`⊢`) never invert or reorder adjacent Persian words.

---

## 6. Interaction & Motion Principles

- **Immediate & Purposeful:** Motion only confirms user actions (toggling a tactic chip, focusing an input, advancing progress, switching theme) — never decorative scroll reveals or floating hover lifts.
- **Timing:** `150ms` transitions for color, border, and surface changes; `200ms` ease-out for progress bar width updates.
- **Tactile Press Feedback:** Interactive controls (`Button`, `TacticChip`), circular path nodes (`PathNode`), and active unit banners carry crisp symmetric `1:1` diagonal offset edges (`2px 2px 0` on controls/chips, `3px 3px 0` on circular nodes/banners, driven by semantic tokens `--primary-border`, `--success-edge`, `--input-edge`) that depress equally right and down (`active:translate-x-[2px] active:translate-y-[2px]`) — zero `shadow-xl`, zero gradients, and zero layout shift. Disabled controls stay flat.
- **Accessibility:**
  - High-visibility keyboard focus via `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`.
  - Respect `@media (prefers-reduced-motion: reduce)` globally by disabling non-essential motion.

