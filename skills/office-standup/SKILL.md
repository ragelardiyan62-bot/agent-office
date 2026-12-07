---
name: office-standup
description: Start-of-session briefing or end-of-session wrap-up for an Agent Office project. Syncs .office/BOARD.md, .office/MEMORY.md, .office/LESSONS.md, and .office/DECISIONS.md with a 1-minute episodic retro and optional SKILL_LOCK.json integrity verification.
---

# Skill: Office Standup (`office-standup`)

Use this skill at the **start** of a work session (to reload context fast) or at the **end** of a work session (to save progress, distill episodic lessons, and prevent context loss).

## Mode A: Start-of-Session Standup (Default when opening/resuming)

1. Read `.office/MEMORY.md` and `.office/BOARD.md` (and `.office/LESSONS.md` if present; if `.office/` is missing, suggest `office-kickoff`).
2. Check quick workspace state if relevant (`git status -s` and last 3 commits) so the briefing reflects reality even if edits happened outside Antigravity.
3. If `.office/SKILL_LOCK.json` exists and external skills were modified, optionally run `vet_skill.py --verify-lock` to confirm zero supply-chain drift.
4. Deliver a tight **Executive Standup Brief** (max ~10 lines):
   - **Project & Mode:** Name + `web` / `research` / `hybrid`
   - **Current Snapshot:** 1–2 sentences from `MEMORY.md`
   - **Waiting CEO (Approval Gates):** Any blocked items needing immediate decision
   - **In Progress / In Review:** Active tasks with IDs and owners
   - **Suggested Focus Today:** Top 2–3 concrete next actions

## Mode B: End-of-Session Wrap-Up (When user says wrap up / selesai / tutup sesi / sync memory)

1. Review what was accomplished in the current session (files changed, tests/experiments run, decisions made, bugs hit, review rejections).
2. Delegate (or execute cleanly):
   - **`office-pm`** updates `.office/BOARD.md`: mark completed items as `Done`, move active/review items, add follow-up tasks to `Backlog` or `Waiting CEO`.
   - **`office-librarian`** updates `.office/MEMORY.md` (<= 100 lines, crystal-clear **Next Immediate Step**) and appends durable choices to `.office/DECISIONS.md`.
   - **1-Minute Episodic Retro (Self-Improving Memory):** If the session hit a recurring bug, subtle gotcha, QA/Security blocker, or Reviewer #2 rejection, distill **1 concise row** into **`.office/LESSONS.md`** (keep <= 50 lines) so future Context Capsules inject that guardrail automatically.
3. Present a compact **Wrap-Up Receipt**:
   - Tasks completed & moved
   - Decisions (`ADR`/`RDL`) & Lessons (`L-XX`) logged
   - Exact **Next Immediate Step** saved for the next session
