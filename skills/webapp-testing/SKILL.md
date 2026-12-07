---
name: webapp-testing
description: "End-to-end web application, browser UI, and smoke testing methodology (adapted from anthropics/skills webapp-testing, Apache-2.0 License). Activate when verifying rendered UI flows, responsive layouts, print/receipt views, console errors, or running browser/Pest smoke tests."
license: Apache-2.0
metadata:
  upstream: "https://github.com/anthropics/skills (skills/webapp-testing)"
---

# Web Application & UI Verification Workflow

## 1. Recon-First UI & Endpoint Verification
1. **Verify Server & Route Readiness:** Check routes (`php artisan route:list --path=...`) and resolve the live project URL via Laravel Boost `get-absolute-url` (served automatically by Laravel Herd; never start duplicate dev servers unnecessarily).
2. **Check Browser & Runtime Logs:** Inspect recent client errors/exceptions using Laravel Boost `browser-logs` and backend logs (`storage/logs/laravel.log`).

## 2. Multi-Layer Test Execution (Pest + UI Assertions)
1. **Inertia Contract & Prop Assertions:** In Pest feature tests, assert both HTTP status and Inertia component/props (`$response->assertInertia(fn (Assert $page) => $page->component('...')->has('...'))`).
2. **Adversarial & Boundary Input Matrix:**
   - **Monetary / Weight Boundaries:** `0`, negative numbers, `nominal > belum_dibayar` (must return `422`), decimal/rounding boundaries.
   - **Role & State Locks:** `Kasir` vs `Owner` (`403 Forbidden`), editing locked/printed transactions, deleting the last Owner account.
   - **Book-Closing Boundaries:** Dates crossing the `18→17` monthly cutoff (`17th 23:59` vs `18th 00:00`).
3. **Visual / Browser & Print Checks:**
   - When verifying live UI in the browser subagent or Playwright, confirm: zero console errors, proper button disable states during form submission, tabular number alignment, and clean `@media print` rendering for 58mm thermal receipts and A4 reports.
