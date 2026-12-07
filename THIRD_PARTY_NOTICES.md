# Third-Party Notices & Attributions

Agent Office is licensed under the MIT License (`LICENSE`). It bundles or adapts the following open-source skills and libraries under their respective permissive licenses. All bundled third-party skills are statically vetted via `office-skill-vetter` and SHA-256 pinned in `.office/SKILL_LOCK.json`.

## Bundled Open-Source Skills

| Skill(s) | Upstream Source | License |
| :--- | :--- | :---: |
| `animate`, `animation-performance` | [emilkowalski/skills](https://github.com/emilkowalski/skills) — Emil Kowalski | MIT |
| `gsap-core`, `gsap-scrolltrigger`, `gsap-react` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) — GreenSock | MIT |
| `supabase-postgres-best-practices` | [supabase/agent-skills](https://github.com/supabase/agent-skills) — Supabase | MIT |
| `api-and-interface-design`, `ci-cd-and-automation`, `shipping-and-launch` | [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) — Addy Osmani | MIT |
| `react-performance`, `react-composition-patterns` | Adapted from [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) — Vercel Labs | MIT |
| `systematic-debugging`, `verification-before-completion` | Adapted from [obra/superpowers](https://github.com/obra/superpowers) | MIT |
| `webapp-testing` | Adapted from [anthropics/skills](https://github.com/anthropics/skills) — Anthropic | Apache-2.0 |
| `differential-security-review` | Adapted from [trailofbits/skills](https://github.com/trailofbits/skills) — Trail of Bits | MIT / Apache-2.0 |
| `literature-review`, `statistical-analysis`, `scientific-visualization` | Adapted from [K-Dense-AI/scientific-agent-skills](https://github.com/K-Dense-AI/scientific-agent-skills) — K-Dense AI | MIT |
| `academic-paper-writing` | Adapted from [Master-cai/Research-Paper-Writing-Skills](https://github.com/Master-cai/Research-Paper-Writing-Skills) | MIT |

## Bundled JavaScript Runtime Dependencies (in `mcp-app/dist/`)

| Package | Purpose | License |
| :--- | :--- | :---: |
| `three` | 3D WebGL Cozy Voxel Studio renderer (bundled offline into `dist/agent-office-app.html`) | MIT |
| `@modelcontextprotocol/sdk` | Model Context Protocol server SDK (bundled into `dist/server.mjs`) | MIT |
| `@modelcontextprotocol/ext-apps` | MCP Apps (SEP-1865) host/app bridge | MIT |
| `zod` | Runtime tool schema validation | MIT |
