---
name: web-ship
description: End-to-end Web/App feature delivery pipeline for Agent Office. Orchestrates office-pm, office-architect, office-ui-designer, parallel office-builder workers, office-devops, office-qa-reviewer, office-security, and office-librarian with mandatory CEO approval gates.
---

# Skill: Web/App Feature Pipeline (`web-ship`)

Use this skill to design, build, test, secure, and ship a non-trivial feature or refactor in a `web` or `hybrid` project.

## Phase 1: Scope & Roster Check (`office-pm`)
1. Invoke `office-pm` with the user's brief.
2. `office-pm` reads `.office/PROJECT_PROFILE.md`, `.office/MEMORY.md`, and `.office/BOARD.md`, breaks the brief into `T-XX` / `H-XX` tasks with clear Acceptance Criteria and `[Urgency · Size]` tags, and identifies which specialists are needed (`office-architect`, `office-ui-designer`, `office-builder`, `office-devops`, `office-qa-reviewer`, `office-security`).
   - If an external skill is proposed, run **`office-skill-vetter`** before installing.

## Phase 2: Architecture, UI/UX & Contracts (`office-architect` + `office-ui-designer`)
1. Invoke `office-architect` with the `T-XX` spec and a context brief from `.office/MEMORY.md`.
2. `office-architect` inspects live schemas/routes and produces/updates `docs/ARCHITECTURE.md` (DB schema, API contracts, component boundaries, parallelizable module slices) and records key trade-offs (`ADR-XX`) in `.office/DECISIONS.md`.
3. For UI-heavy or brand/print tasks, invoke `office-ui-designer` to define the component hierarchy, design tokens, interaction states (loading/empty/error/success), and responsive/print layouts.

## Gate 1: Mandatory CEO Architecture Approval
Pause and present to the CEO:
- Summary of `T-XX` scope, contracts/schema changes, UI flow, and parallel work slices.
- Any Hiring Proposal or Security-Vetted Skill request.
- Wait for explicit CEO sign-off before coding begins.

## Phase 3: Parallel Implementation (`office-builder` / `office-ui-designer` / `office-devops`)
1. Assign each non-overlapping slice (e.g., Backend API, Frontend UI, CI/Build/Hardware Bridge) to `office-builder`, `office-ui-designer`, or `office-devops`.
   - When spawning multiple builders simultaneously, use `workspace: "share"` (or strict non-overlapping file ownership) so workers never collide.
2. Each worker follows Karpathy surgical changes + TDD + high-craft UI standards and runs `pint`, `types:check`, `lint:check`, and targeted Pest unit/feature tests before reporting back.

## Phase 4: Independent QA & Security Audit (`office-qa-reviewer` + `office-security`)
1. Invoke `office-qa-reviewer` to inspect the full diff against `docs/ARCHITECTURE.md` and `BOARD.md` Acceptance Criteria, and run the automated test & verification matrix.
2. When a task touches authentication, RBAC/ABAC permissions, financial ledgers, encryption/secrets, or external integrations, also invoke `office-security` for a deep threat & authorization audit.
3. If verdict is `CHANGES_REQUESTED` or `VULNERABILITIES_FOUND`: route `Blocker` / `Critical` / `High` items back to `office-builder`, and re-verify until `PASS`.

## Gate 2: CEO Review, Safe Release & Sync (`office-devops` + `office-librarian`)
1. Present the final summary, changed files, test output, and residual risks to the CEO (pause before any remote push, deploy, force-push, or destructive migration).
2. Run `office-librarian` and `office-pm` (or `office-standup` Wrap-Up) to mark `T-XX` tasks `Done` in `.office/BOARD.md` and refresh `.office/MEMORY.md` in sync with `git log`.
