<div align="center">

<img src="assets/logo.svg" alt="Agent Office Logo" width="84" height="84" />

# Agent Office

**A 4-Division Virtual AI Agent Office Plugin for Google Antigravity**

[![License: MIT](https://img.shields.io/badge/License-MIT-38bdf8.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-1.0.0-22c55e.svg)](plugin.json)
[![Antigravity MCP App](https://img.shields.io/badge/MCP_Apps-SEP--1865-a855f7.svg)](mcp-app/server.mjs)
[![Roles](https://img.shields.io/badge/Built--In_Roles-13_across_4_Divisions-f59e0b.svg)](#the-4-division-roster-13-built-in-roles)
[![Skills](https://img.shields.io/badge/Vetted_Skills-26_MIT%2FApache--2.0-10b981.svg)](#bundled-skills-26-open-source-skills)

*Turn Google Antigravity into a living, full-screen 3D Cozy Voxel studio with 13 specialist sub-agents, zero-trust SHA-256 skill governance, OTel loop detection, and live chat & Kanban orchestration.*

<br />

<img src="assets/office-concept-isometric.jpg" alt="Agent Office Concept Preview" width="760" />

</div>

---

## Quick Install (Zero `npm install` Needed!)

The MCP server (`mcp-app/dist/server.mjs`) and offline 3D Three.js UI (`mcp-app/dist/agent-office-app.html`) come pre-bundled. You only need **Node.js ≥ 18** and **Python 3.9+**.

### macOS & Linux
```bash
git clone https://github.com/ragelardiyan62-bot/agent-office.git ~/.gemini/config/plugins/agent-office
```

That's it! Antigravity discovers plugins under `~/.gemini/config/plugins/` automatically:
1. Open **Plugins → Agent Office** from the **Left Sidebar** (Full-Screen Global view) or the **Right Side Pane `+` menu** (enables two-way **Send Chat** directly into your active conversation!).
2. Run **`office-kickoff`** in any project to scaffold `.office/` (`PROJECT_PROFILE.md`, `BOARD.md`, `MEMORY.md`, `LESSONS.md`, `DECISIONS.md`) — or just start delegating right away and watch your workspace appear automatically in **Zero-Config Live Mode**.

### Update to Latest Version
```bash
git -C ~/.gemini/config/plugins/agent-office pull
```

---

## Highlights

- **Full-Screen 3D Cozy Voxel Studio (Native MCP App — SEP-1865):**
  - 100% offline Three.js WebGL diorama with procedural wood planks, studio tiles, dark creative mat, woven lab carpet, live monitor screens, day/sunset/night lighting, and floating character status bubbles.
  - **Game-First UI:** Full `100vw × 100vh` viewport with minimal translucent HUD, bottom **Game Action Dock** with live badges, and a **Click-to-Open Floating Glass Drawer** that smoothly focuses the camera on the clicked employee or 3D furniture.
  - **Smart Standby (Anti-Crowding):** Inactive divisions stay **Off-Site (WFH)** (callable on demand); idle active coworkers distribute across **Coffee Lounge (max 4)**, **Reading Nook (max 2)**, and **Stay-at-Desk Relax**.
- **Built-In Live Chat Drawer (`💬 Chat`):**
  - Read project-matched conversations live from local Antigravity transcripts with active model badges and tool-call counters.
  - Compose & send messages directly to the active conversation (in Side Pane mode) with a **Target Employee** + **Sub-Agent Model Tier** (`Auto / Flash / Pro / Lite`) selector.
- **Zero-Config Live Workspaces & Auto-Merged Skills:**
  - Any workspace actively using Agent Office hooks automatically appears in the workspace selector with isolated per-project telemetry (`byWorkspace`) — even before running `office-kickoff`.
  - Automatically scans installed plugin, global, and workspace skills so Employee Profile Cards always display accurate, verified skills.
- **Zero-Trust Supply-Chain Skill Vetter (`office-skill-vetter`):**
  - Quarantine staging + offline static security scanner (`vet_skill.py`) detecting hidden Unicode, prompt injection, memory/config poisoning, and risky scripts, plus cryptographic SHA-256 pinning via `.office/SKILL_LOCK.json`.
- **Research & Engineering Guardrails:**
  - Deterministic BibTeX & manuscript citation verifier (`scripts/verify_bibtex.py`), OTel-inspired telemetry with a **3-error Loop Circuit Breaker** (`scripts/office_telemetry.py`), 3-tier Cognitive Memory (`MEMORY.md`, `LESSONS.md`, `DECISIONS.md`), and parallel `run_workflow` scripts (`workflows/parallel_audit.py`, `workflows/paper_preflight.py`).

---

## 3D Office Controls

| Control | Action |
| :--- | :--- |
| **`WASD`** or **Arrow Keys (`↑ ↓ ← →`)** | Pan camera freely across the office floor (hold `Shift` to sprint) |
| **Right-Click Drag** / **Middle-Drag** / **`Shift` + Drag** / **`Space` + Drag** | Drag floor to pan camera |
| **Left-Click Drag** or **`Q` / `E`** | Orbit / rotate 360° around the studio |
| **Scroll Wheel** | Zoom in / out |
| **Left-Click Character or 3D Furniture** | Focus camera & open contextual Employee Profile / Kanban / Memory / Telemetry Drawer |
| **`Esc`** / Click `✕` / Click Empty Floor | Close drawer & smoothly return to panoramic overview |
| **`R`** | Reset camera to default panorama |

---

## The 4-Division Roster (13 Built-In Roles)

| Division | Role | Focus |
| :--- | :--- | :--- |
| **Core HQ** | `office-pm` | Scoping, Kanban (`T-XX`/`C-XX`/`R-XX`/`H-XX`), Karpathy scope discipline, dynamic hiring |
| **Core HQ** | `office-librarian` | Fast repo/git indexing, `MEMORY.md` (<100 lines), `LESSONS.md`, `DECISIONS.md`, Context Capsules |
| **Web / App Studio** | `office-architect` | Live schema/route inspection, DB/API contracts, `docs/ARCHITECTURE.md`, ADRs |
| **Web / App Studio** | `office-builder` | Full-stack FE/BE implementation with TDD, surgical diffs, parallel shared-workspace builds |
| **Web / App Studio** | `office-qa-reviewer` | Diff & contract audits, regression tests, E2E & browser verification |
| **Web / App Studio** | `office-security` | OWASP Top 10, RBAC/ABAC auth audits, differential security reviews, skill vetting |
| **Web / App Studio** | `office-devops` | CI/CD pipelines, release checklists, desktop packaging, hardware bridges, safe deploys |
| **Motion & Creative Studio** | `office-ui-designer` | High-craft UI/UX, design tokens, Tailwind/shadcn, banners/slides, SaaS video art QA |
| **Motion & Creative Studio** | `office-animator` | SaaS UI motion videos (`16:9`+`9:16`), micro-interactions, GSAP/ScrollTrigger, 3D/Canvas motion |
| **Research & Paper Lab** | `office-lit-scout` | Systematic literature reviews, synthesis matrices, zero-hallucination BibTeX |
| **Research & Paper Lab** | `office-analyst` | Reproducible experiments, statistical tests, ablations, publication-grade plots |
| **Research & Paper Lab** | `office-writer` | Claim-evidence LaTeX/Markdown manuscript drafting & venue formatting |
| **Research & Paper Lab** | `office-reviewer-2` | Read-only independent adversarial peer reviewer |

---

## Bundled Skills (26 Open-Source Skills)

- **Office Pipelines & Governance (6):** `office-kickoff`, `office-standup`, `office-skill-vetter`, `web-ship`, `paper-pipeline`, `research-to-app`
- **Motion & Creative (6):** `saas-ui-motion-video`, `animate`, `animation-performance`, `gsap-core`, `gsap-scrolltrigger`, `gsap-react`
- **Web, Architecture, Security & DevOps (10):** `api-and-interface-design`, `supabase-postgres-best-practices`, `ci-cd-and-automation`, `shipping-and-launch`, `react-performance`, `react-composition-patterns`, `systematic-debugging`, `verification-before-completion`, `webapp-testing`, `differential-security-review`
- **Research & Academic Writing (4):** `literature-review`, `statistical-analysis`, `scientific-visualization`, `academic-paper-writing`

> **Optional Remotion Official Skill:** `remotion-dev/skills` is distributed under the separate [Remotion License](https://www.remotion.dev/license) (not MIT), so it is not redistributed in this repository. If you are eligible under the Remotion License, you can safely vet and install it locally into `~/.gemini/config/skills/` using `office-skill-vetter`.

---

## Development & Verification

If you modify files under `mcp-app/src/` or `mcp-app/*.mjs`, rebuild the self-contained bundles:

```bash
cd mcp-app
npm ci
npm run build
```

Run the full verification suite:
```bash
# 1. Verify Python telemetry, BibTeX verifier & security vetter (zero warnings)
python3 -W error -m py_compile scripts/office_telemetry.py scripts/verify_bibtex.py skills/office-skill-vetter/scripts/vet_skill.py

# 2. Verify SHA-256 supply-chain lock for all external vetted skills
python3 skills/office-skill-vetter/scripts/vet_skill.py --verify-lock .office/SKILL_LOCK.json skills

# 3. Validate JSON manifests
jq . plugin.json hooks.json mcp_config.json >/dev/null
```

---

## License & Attributions

- **Agent Office** is released under the [MIT License](LICENSE).
- Third-party bundled open-source skills and runtime dependencies are credited in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
