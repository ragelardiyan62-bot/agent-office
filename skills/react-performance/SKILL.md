---
name: react-performance
description: "React 19 and Inertia v2/v3 performance optimization rules (adapted from vercel-labs/agent-skills react-best-practices, MIT License). Activate when designing or optimizing React pages, data fetching, tables, charts, or bundle sizes."
license: MIT
metadata:
  upstream: "https://github.com/vercel-labs/agent-skills (react-best-practices)"
---

# React 19 & Inertia Performance Best Practices

## 1. Eliminate Request & Render Waterfalls (CRITICAL)
- **Server-Side Aggregation:** In Laravel + Inertia, compute and eager-load related data in the Controller/Service in a single request (`with()`, `withSum()`, `withCount()`) rather than firing sequential client-side XHR requests after mount.
- **Deferred Props for Heavy Secondary Data:** Use `Inertia::defer()` for expensive secondary widgets (charts, historical recaps) paired with a fixed-height `animate-pulse` skeleton to prevent Cumulative Layout Shift (`CLS < 0.1`).
- **Partial Reloads:** When refreshing or polling (`usePoll` or `router.reload`), always pass `only: ['targetProp']` so the server skips computing unchanged props.

## 2. Re-Render & State Hygiene (HIGH)
- **Derive State During Render:** Never store computed values in `useState` + `useEffect` (e.g., totals, filtered lists, `ongkos` calculations). Compute them directly during render (or via `useMemo` if expensive over >500 rows).
- **Colocate Fast-Changing State:** Keep typing/input state close to the form or modal (`useForm` or local input component) so keystrokes do not re-render heavy parent tables.
- **Stable List Keys:** Always use stable database IDs (`key={item.id}`), never array indexes (`key={idx}`), on dynamic or filterable rows.

## 3. Bundle & Asset Hygiene (HIGH)
- **Direct Barrel-Free Imports:** Import icons and heavy libraries (such as Recharts or PDF viewers) cleanly; lazy-load rarely opened heavy visual modules where appropriate.
- **Centralized Helpers:** Reuse `resources/js/lib/format.ts` (`Intl.NumberFormat` instances cached at module scope) instead of instantiating `new Intl.NumberFormat('id-ID')` inside table row render loops.
