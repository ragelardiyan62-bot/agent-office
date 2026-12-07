---
name: office-kickoff
description: Onboard a new or existing project into Agent Office. Detects or confirms the project mode (web, creative, research, or hybrid), scaffolds all 5 .office/ files (PROJECT_PROFILE.md, BOARD.md, MEMORY.md, LESSONS.md, DECISIONS.md) with the complete 13-role / 4-division roster and verified equipped skills, scans existing files with office-librarian, and seeds initial milestones with office-pm.
---

# Skill: Office Kickoff (`office-kickoff`)

Use this skill when starting a new project with **Agent Office** or onboarding an existing repository/research folder that does not yet have a `.office/` directory.

## Step 1: Inspect Workspace & Determine Mode

1. Check if `<workspace>/.office/` already exists.
   - If it exists, do **not** overwrite existing `MEMORY.md`, `LESSONS.md`, `DECISIONS.md`, or `BOARD.md`. Offer to run `office-standup` or refresh only the roster/skills table in `PROJECT_PROFILE.md`.
2. Inspect the top-level workspace contents to infer the project type:
   - **`web`** — Web/App codebase (`package.json`, `composer.json`, `pyproject.toml`, `requirements.txt`, `Dockerfile`, `src/`, `app.py`, etc.).
   - **`creative`** — Motion design, Remotion video, interactive showcase, or brand/design-system workspace.
   - **`research`** — Research/Paper workspace (`.tex`, `references.bib`, `notebooks/`, `experiments/`, `manuscript/`, etc.).
   - **`hybrid`** — Both an application/demo codebase and research/paper artifacts.
3. If the directory is empty or ambiguous, ask the user:
   - Project name & 1-sentence goal
   - Mode: `web`, `creative`, `research`, or `hybrid`
   - Primary stack (for `web`/`creative`/`hybrid`) or target venue/format such as IEEE/ACM/LaTeX/Markdown (for `research`/`hybrid`)

## Step 2: Scaffold All 5 `.office/` Files (Zero Missing Skills!)

Read the authoritative templates under `~/.gemini/config/plugins/agent-office/templates/` and create `<workspace>/.office/` with all **5** files:

1. **`.office/PROJECT_PROFILE.md`** — **MUST copy the complete 13-role, 4-division roster matrix** (`Core HQ`, `Web Studio`, `Creative Studio`, `Research Lab`) from `templates/PROJECT_PROFILE.md` so every built-in role keeps all global Agent Office equipped skills (never leave the Skills column blank or `_(none)_`!). Then inspect `<workspace>/.agents/skills/` (if present) and append any project-specific skills to the matching roles.
2. **`.office/BOARD.md`** — 5-column Kanban (`Waiting CEO`, `In Progress`, `In Review`, `Backlog`, `Done`) supporting `T-XX` (Web), `C-XX` (Creative), `R-XX` (Research), and `H-XX` (Hybrid/Ops).
3. **`.office/MEMORY.md`** — Initial 5-section living snapshot (`< 100 lines`).
4. **`.office/LESSONS.md`** — Episodic post-mortem & pitfall log (`< 50 lines`).
5. **`.office/DECISIONS.md`** — Initial `ADR-XX` / `RDL-XX` decision log table.

## Step 3: Populate Context & Initial Plan

- **If existing project (has files):** Invoke `office-librarian` to scan the repository/research directory and populate `.office/PROJECT_PROFILE.md` (detected stack & commands) and `.office/MEMORY.md` with accurate file maps and current state.
- **If the user provided a goal/brief:** Invoke `office-pm` to break the goal into Milestone 1 tasks in `.office/BOARD.md` and check whether any extra specialist role or external skill should be proposed under the **On-Demand Role Hiring Protocol**.

## Step 4: Present Kickoff Summary to CEO

Reply concisely with:
- Confirmed mode (`web` / `creative` / `research` / `hybrid`) and the 5 `.office/` files created (with clickable links).
- Active 4-division Roster (13 roles) & equipped skills summary + any optional Hiring Proposal from `office-pm`.
- Top 3 recommended next actions (and ask for CEO approval if an architecture/methodology gate applies).
