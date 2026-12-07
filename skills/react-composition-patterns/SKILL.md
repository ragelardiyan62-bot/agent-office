---
name: react-composition-patterns
description: "Scalable React 19 component composition patterns (adapted from vercel-labs/agent-skills composition-patterns, MIT License). Activate when designing reusable UI components, dialogs, cards, tables, or refactoring components with too many boolean props."
license: MIT
metadata:
  upstream: "https://github.com/vercel-labs/agent-skills (composition-patterns)"
---

# React 19 Component Composition Patterns

## 1. Eliminate Boolean Prop Proliferation
- **Anti-Pattern:** Passing 5+ boolean flags (`isCompact`, `isCashier`, `showFooter`, `hasCancelButton`, `isReadOnly`) into one monolithic component with tangled `if/else` branches.
- **Pattern:** Use **Compound Components** or **Explicit Variants / Slots** (`children`, `headerAction`, `footer`) so callers compose only the pieces they need.

## 2. Compound Components & Radix/shadcn Slots
- Follow the `shadcn/ui` composition model (`Card` → `CardHeader` + `CardContent` + `CardFooter`; `Dialog` → `DialogTrigger` + `DialogContent` + `DialogFooter`).
- Keep presentational primitives stateless and reusable in `resources/js/components/ui/`; place domain-specific business rules (e.g., salary payout form or TBS weighing card) in feature subcomponents or page modules.

## 3. Explicit Variant Components Over Mode Flags
- When two views share <50% of their markup or form fields (e.g., `Admin` vs `Cashier` table sections, or `Create` vs `Print Receipt`), extract shared calculation logic into a pure TypeScript module (`src/lib/pricing.ts`, `format.ts`) and keep the UI variants clean and explicit.

## 4. State Decoupling & Form Composition
- Pass typed data and explicit callback props (`onSubmit`, `onCancel`, `isProcessing`) to modal/inline form subcomponents so they remain easy to test and reuse.
