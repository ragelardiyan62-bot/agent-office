# Trusted Open-Source Agent Skill Sources (Curated Reference)

> [!CAUTION]
> **Trust, but ALWAYS Verify:** Even skills originating from reputable GitHub organizations below **MUST** pass the `office-skill-vetter` security scan and explicit CEO approval before installation. Upstream commits or forks can introduce risky scripts or prompt injections.

## Core & Multi-Domain Engineering
- **`anthropics/skills`** (Official Anthropic Skills)
  - Best for: `office-builder` (`frontend-design`, document formats `/pdf`, `/docx`, `/xlsx`), `office-qa-reviewer` (`webapp-testing` / Playwright).
- **`vercel-labs/agent-skills`** (Vercel Labs / `skills.sh`)
  - Best for: `office-architect` & `office-builder` (`vercel-react-best-practices`, Next.js architecture, composition patterns, preview deploys).
- **`supabase/agent-skills`** (Official Supabase, MIT)
  - Best for: `office-architect` & `office-builder` (`supabase-postgres-best-practices` — SQL indexing, N+1, locking, connection pooling, RLS).
- **`addyosmani/agent-skills`** (Addy Osmani, MIT)
  - Best for: `office-architect` (`api-and-interface-design`), `office-devops` (`ci-cd-and-automation`, `shipping-and-launch`), `office-pm` (`spec-driven-development`).
- **`obra/superpowers`**
  - Best for: `office-pm`, `office-builder`, `office-qa-reviewer` (systematic debugging, disciplined planning, TDD, workflow recovery).
- **`VoltAgent/awesome-agent-skills`**
  - Best for: Discovering vendor-maintained skills (Supabase, Stripe, Cloudflare, DevOps, Security) when hiring on-demand specialist roles.

## Motion Design, Animation & Creative Video
- **`remotion-dev/skills`** (Official Remotion Team)
  - Best for: `office-animator` (`remotion-best-practices` — programmatic React video, spring physics, captions, studio & render workflows; strip `remotion-docs/` Algolia POST and `.svg`/`.geojson` assets during Stage 4 sanitization).
- **`emilkowalski/skills`** (Emil Kowalski, MIT)
  - Best for: `office-animator` & `office-ui-designer` (`animate`, `animation-performance` — UI motion craft, interruptible transitions, 60fps GPU-composited rules).
- **`greensock/gsap-skills`** (Official GreenSock, MIT)
  - Best for: `office-animator` & `office-builder` (`gsap-core`, `gsap-scrolltrigger`, `gsap-react` — tweens, timelines, scroll choreography, `useGSAP` cleanup).

## Research, Data Science & Academic Paper Writing
- **`K-Dense-AI/scientific-agent-skills`**
  - Best for: `office-lit-scout` (`literature-review` across arXiv/PubMed/Semantic Scholar) and `office-analyst` (scientific computing, statistical analysis, publication plotting).
- **`Master-cai/Research-Paper-Writing-Skills`**
  - Best for: `office-writer` (structured academic drafting, claim-evidence alignment, abstract/intro/method/results polish).
- **`ngtiendong/Academic-Research-Agent-Skill`**
  - Best for: `office-reviewer-2` & `office-writer` (STEM novelty gates, mathematical formalization, strict zero-hallucination citation grounding).

## Mapping Built-in Roles to Skill Categories

| Office Role | Built-In Playbook Focus | Recommended External Skill Categories |
| :--- | :--- | :--- |
| `office-pm` | Scoping, Kanban, Hiring | Structured planning, workflow audit (`obra/superpowers`) |
| `office-librarian` | Memory, ADR/RDL indexing | Docs/PDF extraction (`anthropics/skills`) |
| `office-architect` | System/DB/API design | React/Next.js architecture, cloud/DB schema skills (`vercel-labs`, Supabase) |
| `office-builder` | High-craft FE/BE + TDD | `frontend-design` (`anthropics/skills`), framework best practices |
| `office-qa-reviewer` | Code audit, E2E & security | `webapp-testing` (`anthropics/skills`), security review checklists |
| `office-lit-scout` | Systematic lit review + BibTeX | `literature-review` (`K-Dense-AI/scientific-agent-skills`) |
| `office-analyst` | Reproducible experiments & plots | Scientific computing, stats, visualization (`K-Dense-AI/scientific-agent-skills`) |
| `office-writer` | Claim-evidence LaTeX/MD paper | Academic paper writing (`Research-Paper-Writing-Skills`) |
| `office-reviewer-2` | Adversarial peer review | Novelty & rigor evaluation (`Academic-Research-Agent-Skill`) |
