---
name: verification-before-completion
description: "Evidence-before-assertions completion gate (adapted from obra/superpowers, MIT License). Activate before claiming any task, bug fix, refactor, or build is complete."
license: MIT
metadata:
  upstream: "https://github.com/obra/superpowers (skills/verification-before-completion)"
---

# Verification Before Completion (No Success Theater)

> **Iron Law:** *Never claim a task is fixed, passing, or complete without fresh command output executed in the current turn after your final edit.*

## 1. The 4-Step Verification Gate

Before reporting `DONE` or `PASS` to the Office Manager or CEO:
1. **Identify the Exact Proof Command(s):**
   - PHP / Backend edit → `vendor/bin/pint --dirty --format agent` AND `php artisan test --compact --filter=<AffectedTest>`
   - TypeScript / React / Inertia edit → `npm run types:check` AND `npm run lint:check`
   - Build / Asset / Dependency edit → `npm run build`
   - Research / BibTeX / Paper edit → citation key & result table cross-check command
2. **Run After the Final Edit:** Any edit made *after* a test run invalidates that test run. Re-run verification after your very last file modification.
3. **Inspect Real Output & Exit Code:** Confirm exit code `0`, pass counts, and zero new warnings/errors.
4. **Report Evidence Verbatim:** State the exact commands executed and their real pass/fail counts in your handoff report.

## 2. Forbidden Shortcuts (Red Flags)
- Saying *"This should fix it"* or *"Tests should pass now"* without running them.
- Running unrelated tests while skipping the test covering the modified code path.
- Claiming UI parity without checking loading, empty, error, and success states.
- Ignoring skipped/incomplete tests or silent TypeScript errors.
