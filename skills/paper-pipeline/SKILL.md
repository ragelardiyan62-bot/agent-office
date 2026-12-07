---
name: paper-pipeline
description: End-to-end Research and Academic Paper workflow for Agent Office. Orchestrates office-pm, office-lit-scout, office-analyst, office-writer, and read-only office-reviewer-2 with PI methodology gates and strict citation and metric traceability.
---

# Skill: Research & Paper Pipeline (`paper-pipeline`)

Use this skill to manage an academic research study or manuscript in a `research` or `hybrid` project—from Research Questions (RQs) to pre-submission peer review.

## Phase 1: Research Scoping & Milestone Plan (`office-pm`)
1. Invoke `office-pm` to confirm target venue/format in `.office/PROJECT_PROFILE.md` (IEEE, ACM, ACL, Springer, Markdown/LaTeX), define Research Questions (RQs), and break milestones into `R-XX` tasks in `.office/BOARD.md`.
2. Check if specialized research skills (e.g., domain stats, bioinformatics, venue template) are needed; route any external skill through **`office-skill-vetter`** first.

## Phase 2: Systematic Literature Review (`office-lit-scout`)
1. Invoke `office-lit-scout` to run structured scholarly searches, build the thematic synthesis matrix in `research/LIT_REVIEW.md`, and populate `references.bib` with **100% verified citations** (DOI / arXiv ID / publisher URL).
2. Extract concrete research gaps & positioning relative to top baselines.

## Phase 3: Experimental Protocol Design (`office-analyst`)
1. Invoke `office-analyst` to draft `experiments/PROTOCOL.md`: datasets, leak-free splits, baselines, metrics, statistical significance plan, ablation plan, and seed control.

## Gate 1: Mandatory PI Research Methodology Approval
Pause and present the literature gaps, RQs, and `experiments/PROTOCOL.md` to the PI (CEO).
- Wait for explicit PI sign-off before running full experiments or freezing baselines.
- Log approved protocol choices as `RDL-XX` in `.office/DECISIONS.md`.

## Phase 4: Execution, Analysis & Figures (`office-analyst`)
1. `office-analyst` runs experiments, ablations, and statistical tests; saves raw logs to `experiments/results/`, generates vector-ready figures, and summarizes verified metrics in `experiments/RESULTS_SUMMARY.md`.

## Phase 5: Manuscript Drafting (`office-writer`)
1. Invoke `office-writer` with `research/LIT_REVIEW.md`, `references.bib`, and `experiments/RESULTS_SUMMARY.md`.
2. `office-writer` drafts/updates sections in `manuscript/` following strict **claim-evidence chains** (zero fabricated citations, every number traceable to `experiments/`), and runs the configured LaTeX/Markdown build check.

## Phase 6: Deterministic Preflight & Independent Peer Review (`verify_bibtex.py` + `office-reviewer-2`)
1. Run deterministic citation verification before peer review:
   ```bash
   python3 ~/.gemini/config/plugins/agent-office/scripts/verify_bibtex.py <workspace> --manuscript manuscript
   ```
   (Or run the full parallel preflight via `run_workflow` using `~/.gemini/config/plugins/agent-office/workflows/paper_preflight.py`.)
2. Invoke `office-reviewer-2` (read-only, fresh context) to audit the manuscript and experimental logs.
3. Save the critique to `research/PEER_REVIEW.md` and present the scorecard & Major Weaknesses to the PI:
   - **Major Methodology / Experiment Gaps:** Loop back to `office-analyst` (with PI approval if protocol changes).
   - **Missing Literature / Positioning:** Loop back to `office-lit-scout`.
   - **Clarity / Structure / Framing:** Loop back to `office-writer`.
4. Close the cycle with `office-standup` Wrap-Up to update `BOARD.md`, `MEMORY.md`, `LESSONS.md`, and `DECISIONS.md`.
