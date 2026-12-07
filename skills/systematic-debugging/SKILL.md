---
name: systematic-debugging
description: "Four-phase root-cause debugging methodology (adapted from obra/superpowers, MIT License). Activate whenever troubleshooting a bug, failing test, race condition, hardware/serial glitch, or unexpected runtime behavior."
license: MIT
metadata:
  upstream: "https://github.com/obra/superpowers (skills/systematic-debugging)"
---

# Systematic Debugging (4-Phase Root-Cause Discipline)

> **Iron Law:** *No fixes without root-cause investigation first.* Never guess-patch a symptom or apply multiple speculative edits at once.

## Phase 1: Root-Cause Investigation (Read & Reproduce)
1. **Read the Exact Failure:** Inspect the full stack trace, error message, line number, or log (application logs, daemon logs, or browser console).
2. **Reproduce Deterministically:** Write or run a minimal failing test (`php artisan test --compact --filter=...`) or exact reproduction command.
3. **Check Recent Diffs:** Run `git diff` / `git log -n 5 --oneline` to see what changed near the failure path.
4. **Trace Data Backward:** Trace the bad value from the point of failure backward through callers (`Controller` → `Service` → `Model` / `Frontend Form` → `Props`) until you find the exact line where valid state became invalid.

## Phase 2: Pattern & Reference Analysis
1. **Compare Against Working Siblings:** Find a working module in the same codebase (e.g., compare a broken payout or modal against a working one) and list every structural difference.
2. **Verify Contracts:** Check types, FormRequest rules, Eloquent casts, and DB column constraints (`database-schema`).

## Phase 3: Single-Variable Hypothesis & Test
1. **State the Hypothesis Explicitly:** *"The bug occurs at `file:line` because X receives Y when condition Z holds."*
2. **Test One Variable at a Time:** Make the smallest diagnostic check or failing unit/feature assertion. If the hypothesis fails, revert the probe cleanly before testing the next hypothesis.

## Phase 4: Surgical Fix & Regression Guard
1. **Fix the Root Cause (Not the Symptom):** Apply the minimal code change at the source of the bug—not a downstream `try/catch` or null-suppression band-aid.
2. **Defense in Depth:** Ensure the regression test fails without your fix and passes with your fix.
3. **3-Fix Escalation Rule:** If 3 consecutive fix attempts fail, **STOP**. You are dealing with an architectural misunderstanding—report findings to `office-architect` or the CEO rather than stacking more patches.
