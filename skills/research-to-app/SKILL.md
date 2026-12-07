---
name: research-to-app
description: Hybrid Bridge pipeline connecting Research and Paper Lab with Web/App Studio. Freezes an explicit data/model contract between office-analyst and office-architect, builds an interactive demo or evaluation dashboard with office-builder and office-qa-reviewer, and feeds system architecture and user-study evidence back into the paper via office-writer.
---

# Skill: Research-to-App Bridge (`research-to-app`)

Use this skill for **`hybrid`** projects that combine empirical research / paper writing with a live interactive web demo, visualization dashboard, or system prototype.

## Step 1: Dual-Division Alignment (`office-pm`)
1. Confirm `.office/PROJECT_PROFILE.md` is set to `Mode: hybrid` with both Web Stack and Paper Venue commands configured.
2. `office-pm` maps linked tasks across divisions in `.office/BOARD.md` (`R-XX` research tasks, `T-XX` web/demo tasks, `H-XX` bridge contract tasks).

## Step 2: Freeze the Research ↔ App Contract (`office-analyst` + `office-architect`)
1. **`office-analyst`** defines the model/experiment output artifact schema (metrics JSON, prediction payload, dataset sample format, latency/memory profile) in `bridge/CONTRACT.json` (or `docs/BRIDGE_CONTRACT.md`).
2. **`office-architect`** designs the Web/App API and UI visualization layer directly on top of that contract so demo behavior always reflects genuine experimental artifacts — never hardcoded mock numbers.
3. Log the frozen interface as `ADR-XX` / `RDL-XX` in `.office/DECISIONS.md`.

## Gate 1: Mandatory CEO / PI Bridge Approval
Pause and confirm the frozen contract and demo scope with the CEO/PI before building.

## Step 3: Parallel Dual-Wing Execution
Run both wings cleanly without file collisions:
- **Web Studio Wing:** `office-builder` builds the interactive demo/dashboard against the frozen contract; `office-qa-reviewer` verifies API/UI correctness, performance, and edge cases.
- **Research Lab Wing:** `office-analyst` finalizes ablations/benchmarks and exports reproducible figures/tables; `office-lit-scout` keeps system/demo related work verified in `references.bib`.

## Step 4: Paper Integration & Demo Verification (`office-writer` + `office-reviewer-2`)
1. **`office-writer`** documents the implemented system architecture, interactive demo workflow, latency/scalability numbers (from `office-qa-reviewer` / `office-analyst`), and screenshots/diagrams into the paper's *System Design / Demo* section.
2. **`office-reviewer-2`** audits the combined paper + system claims for consistency (confirming claims match the real implemented app and logged metrics).
3. Sync `.office/BOARD.md` and `.office/MEMORY.md` via `office-standup`.
