---
name: differential-security-review
description: "Risk-first differential security code review methodology (adapted from trailofbits/skills differential-review, MIT/Apache-2.0 License). Activate when auditing git diffs, commits, authentication/RBAC changes, financial ledgers, or external integrations."
license: MIT
metadata:
  upstream: "https://github.com/trailofbits/skills (plugins/differential-review)"
---

# Differential Security Review (Trail of Bits Methodology)

## 1. Risk-First Triage & Blast Radius Analysis
1. **Scope the Diff:** Run `git diff` (or inspect changed files) and classify every hunk by risk tier:
   - **Tier 1 (Critical):** Authentication, Hybrid RBAC/ABAC (`Owner` vs `Kasir`, anti-edit locks), financial ledgers (`kas`, `bon`, `talangan`, `pembayaran_gaji`), cryptography/secrets (`Crypt`, OAuth tokens), raw SQL/shell execution.
   - **Tier 2 (High):** External HTTP/API calls (Google Drive, Fonnte WA), file uploads/exports (PDF, CSV formula injection), hardware serial bridges (`scale/`).
   - **Tier 3 (Normal):** Pure UI styling, formatting, or read-only display helpers.
2. **Trace Callers & Blast Radius:** For every modified function or service method, search callers (`grep -rn`) to verify that changing return types, rounding rules, or transaction boundaries does not silently break upstream callers.

## 2. Adversarial Vulnerability Checklist
- **Authorization Bypass & IDOR:** Can a `Kasir` or unauthenticated user hit the endpoint directly via POST/PUT/DELETE? Is route model binding scoped and guarded by an explicit `abort_unless` / Gate / Policy check?
- **Financial & Ledger Invariants:** Are multi-table ledger writes wrapped in `DB::transaction()`? Can concurrent requests or partial/cancelled payouts drive balances negative or desynchronize `sudah_dibayar` flags?
- **Secret & PII Hygiene:** Are new credential fields added to `Setting::TERENKRIPSI`? Are secrets or real farmer/worker names ever leaked into Inertia shared props, logs, or test files?
- **Injection & Output Escaping:** Check for unescaped output in React (`dangerouslySetInnerHTML`), Blade (`{!! !!}`), DomPDF templates, and CSV exports.

## 3. Mandatory Proof via Security Regression Test
- Every Tier 1 or Tier 2 security change MUST have an automated Pest test proving the attack vector fails (`assertForbidden()`, `assertSessionHasErrors()`, or encrypted DB assertion).
