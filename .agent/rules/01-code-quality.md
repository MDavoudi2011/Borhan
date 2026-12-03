---
trigger: always_on
---

# Code Quality & Architecture

## Modularity & Size Limits
- Keep modules focused, cohesive, and extensible with a single clear responsibility.
- Target **under ~150 lines per component**; split complex views into smaller, composable subcomponents, custom hooks, or pure utility modules.
- Prefer composition over boolean-prop proliferation.

## Strict TypeScript
- Write strictly typed TypeScript (`strict: true`); avoid `any`, implicit types, and unnecessary type assertions.
- Define explicit prop interfaces, return types for shared utilities, and discriminated unions for state transitions.

## Separation of Concerns
- Maintain clear boundaries between:
  - **UI primitives** (reusable, domain-agnostic components),
  - **Layout** (structural shells, containers, and spacing),
  - **Data & logic** (fetching, state management, transformations, and validation).
- **Never hardcode content or datasets inside UI components.** Keep copy, lists, lookup tables, and configuration in dedicated data/content modules so components remain declarative and reusable.

## Maintainability
- Use `@/*` path aliases consistently for internal imports.
- Keep Server Components as the default in Next.js App Router; add `"use client"` only at the smallest leaf boundary that requires interactivity.

