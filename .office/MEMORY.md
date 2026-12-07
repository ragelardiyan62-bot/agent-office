# Project Living Memory

> Keep this file under **100 lines**. Move durable rationale to `DECISIONS.md` and pitfalls to `LESSONS.md`.

## 1. Current Snapshot
Agent Office **v1.0.0** is ready for public open-source release (MIT): **13 built-in specialist roles across 4 divisions** and **26 open-source skills** (17 core incl. `saas-ui-motion-video` + 9 MIT GitHub-vetted Creative & Engineering skills pinned in `.office/SKILL_LOCK.json`), **Cozy Voxel Studio v2** Full-Screen 3D Game MCP App (`mcp-app/dist/server.mjs` + `dist/agent-office-app.html`, zero `npm install` needed) with **Smart Standby**, **Free RTS Camera**, **Live Chat Drawer**, **Zero-Config Live Workspaces**, hardened `vet_skill.py`, deterministic `verify_bibtex.py`, OTel telemetry + Loop Detector, episodic `.office/LESSONS.md`, and parallel `run_workflow` templates.

## 2. Active Focus & Blockers
- **Focus:** Ready for daily use across Web/App, Motion/Creative, and Research projects; run `--verify-lock` during periodic standups.
- **Blockers:** None.

## 3. Key Architecture / Methodology Map
- `rules/AGENTS.md` — Token-optimized Charter (v0.6.0), 4 divisions / 13 roles, Context Capsule, 5 CEO Gates
- `agents/office-animator.md` — Global Motion Graphics & Web Animator specialist (`creative` division)
- `mcp-app/server.mjs` + `mcp-app/dist/agent-office-app.html` — Cozy Voxel Studio v2 MCP App (`ui://agent-office/app.html`)
- `skills/office-skill-vetter/scripts/vet_skill.py` — Static security scanner + SHA-256 `SKILL_LOCK.json`
- `scripts/verify_bibtex.py` — Deterministic BibTeX & manuscript citation verifier
- `scripts/office_telemetry.py` — OTel-inspired metrics + 3-error Loop Circuit Breaker (4 divisions)
- `workflows/parallel_audit.py` & `workflows/paper_preflight.py` — `run_workflow` fan-out templates

## 4. Known Issues / Gotchas
- See `.office/LESSONS.md` (`L-01`–`L-04`).

## 5. Next Immediate Step
Discuss and prioritize sub-agent skill upgrades with the CEO, vetting any external GitHub skills through `office-skill-vetter` before pinning into `.office/SKILL_LOCK.json`.
