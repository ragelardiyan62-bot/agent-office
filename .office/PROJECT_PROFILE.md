# Project Profile

- **Project Name:** Agent Office Plugin (`v1.0.0`)
- **Mode:** `hybrid`
- **One-Line Goal:** Reusable four-division Antigravity Agent Office plugin (Core HQ, Web Studio, Motion & Creative Studio, Research Lab) with native Cozy Voxel Studio v2 3D MCP App and Zero-Trust `SKILL_LOCK.json` governance.
- **Created:** 2026-11-22

## Environment & Stack / Target Venue
- **Web/App & Creative Stack:** Node.js ESM (`@modelcontextprotocol/sdk`, `@modelcontextprotocol/ext-apps`), Three.js WebGL (`esbuild` single-file HTML bundle), Python 3 stdlib (telemetry hooks, `vet_skill.py`, `verify_bibtex.py`)
- **Research / Paper Format:** Markdown / LaTeX / BibTeX pipeline support
- **Key Commands:**
  - Build MCP App Bundle (UI + Server): `cd mcp-app && node build.mjs`
  - Verify Skill Supply-Chain Lock: `python3 skills/office-skill-vetter/scripts/vet_skill.py --verify-lock .office/SKILL_LOCK.json skills`
  - Validate Manifests & Scripts: `jq . plugin.json && jq . hooks.json && jq . mcp_config.json && python3 -W error -m py_compile scripts/*.py skills/office-skill-vetter/scripts/vet_skill.py`

## Active Roster & Equipped Skills Matrix

| Role | Division | Status | Built-In Capabilities | Vetted External Skills Installed (Pinned in `.office/SKILL_LOCK.json`) |
| :--- | :--- | :--- | :--- | :--- |
| `office-pm` | Core HQ | Active | Scoping, Kanban, Situational Roster, Dynamic Hiring | `shipping-and-launch` |
| `office-librarian` | Core HQ | Active | Repo Indexing, `MEMORY.md`, `LESSONS.md`, `DECISIONS.md` | `codebase-memory` |
| `office-architect` | Web Studio | Active | System/DB/API Design, React/Perf Architecture | `api-and-interface-design`, `supabase-postgres-best-practices`, `react-performance`, `react-composition-patterns` |
| `office-builder` | Web Studio | Active | TDD, Root-Cause Debugging, High-Craft UI | `api-and-interface-design`, `supabase-postgres-best-practices`, `gsap-react`, `react-performance`, `react-composition-patterns`, `systematic-debugging`, `verification-before-completion` |
| `office-qa-reviewer` | Web Studio | Active | Code Review, Regression Matrix, Automated Testing | `webapp-testing`, `verification-before-completion` |
| `office-security` | Web Studio | Active | OWASP Top 10, Differential Security Review, Skill Vetting | `differential-security-review`, `office-skill-vetter` |
| `office-devops` | Web Studio | Active | CI/CD Pipelines, Desktop Packaging, Safe Deploy | `ci-cd-and-automation`, `shipping-and-launch`, `systematic-debugging`, `verification-before-completion` |
| `office-ui-designer` | Creative Studio | Active | UI/UX Architecture, Design Tokens, Brand/Banners/Slides, Video Art QA | `saas-ui-motion-video`, `animate`, `animation-performance`, `react-composition-patterns` |
| `office-animator` | Creative Studio | Active | SaaS Video UI Motion (`16:9`+`9:16`), Micro-Interactions, GSAP, Remotion, 3D/Canvas | `saas-ui-motion-video`, `animate`, `animation-performance`, `gsap-core`, `gsap-scrolltrigger`, `gsap-react` |
| `office-lit-scout` | Research Lab | Active | Systematic Lit Review, Zero-Fake BibTeX | `literature-review` |
| `office-analyst` | Research Lab | Active | Reproducible Experiments, Stats, Pub Plots | `statistical-analysis`, `scientific-visualization` |
| `office-writer` | Research Lab | Active | Claim-Evidence LaTeX/MD Drafting | `academic-paper-writing`, `scientific-visualization` |
| `office-reviewer-2` | Research Lab | Active | Read-Only Adversarial Peer Review | `academic-paper-writing` |

### Project-Specific Dynamic Hires
- _(none yet — proposed by `office-pm` and approved by CEO as needed)_

## Repo Conventions & Constraints
- All external GitHub skills MUST pass `office-skill-vetter` quarantine + `vet_skill.py` scan + CEO Security Gate + SHA-256 pinning in `.office/SKILL_LOCK.json`.
- Native MCP App (`mcp-app/dist/agent-office-app.html`) uses zero external CDNs so it runs reliably offline inside Antigravity CSP.
