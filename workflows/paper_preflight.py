"""
Agent Office — Pre-Submission Paper Preflight Workflow (run_workflow).
Runs deterministic BibTeX/citation verification alongside read-only Reviewer #2
and claim-to-artifact traceability checks in parallel.

Args (optional JSON dict):
    {"manuscript": "manuscript", "bib": "references.bib", "online_bib": False}
"""
import json
import os

ws = WORKSPACES[0] if WORKSPACES else "."
ms_dir = args.get("manuscript", "manuscript")
bib_file = args.get("bib", "")
online_flag = "--online" if args.get("online_bib") else ""
verifier = os.path.expanduser("~/.gemini/config/plugins/agent-office/scripts/verify_bibtex.py")

phase("Parallel Paper Preflight")
log(f"Workspace: {ws} | Manuscript: {ms_dir}")

REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "recommendation": {"type": "string"},
        "major_weaknesses": {"type": "array", "items": {"type": "string"}},
        "minor_issues": {"type": "array", "items": {"type": "string"}},
        "rebuttal_questions": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["recommendation", "major_weaknesses", "minor_issues"],
}

TRACE_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {"type": "string", "enum": ["PASS", "GAPS_FOUND"]},
        "untraced_claims": {"type": "array", "items": {"type": "string"}},
        "verified_tables_figures": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["verdict", "untraced_claims"],
}

bib_cmd = f"python3 {verifier} {ws} --manuscript {ms_dir}" + (f" --bib {bib_file}" if bib_file else "") + (f" {online_flag}" if online_flag else "")

async def run_bib_check():
    try:
        out = await call_tool("run_command", CommandLine=bib_cmd, WaitMsBeforeAsync=10000, toolSummary="Verify BibTeX and citations")
        return {"raw": out}
    except Exception as exc:
        return {"error": str(exc)}

async def run_reviewer2():
    return await agent(
        prompt=(
            f"Conduct a strict read-only peer review of {ms_dir}/ in {ws} "
            "(Novelty, Soundness, Experimental Validity, Claim-Evidence Alignment, Threats to Validity, Reproducibility). "
            "Cite exact sections/tables for every major weakness."
        ),
        schema=REVIEW_SCHEMA,
        role="Reviewer #2 (Read-Only Peer Review)",
        type_name="office-reviewer-2",
        model="inherit",
    )

async def run_trace_audit():
    return await agent(
        prompt=(
            f"Audit every quantitative claim, table, and figure in {ms_dir}/ against experiments/results/ "
            f"and experiments/RESULTS_SUMMARY.md in {ws}. Flag any number not traceable to a real output artifact."
        ),
        schema=TRACE_SCHEMA,
        role="Claim-to-Artifact Auditor",
        type_name="office-analyst",
        model="flash",
    )

bib_res, rev_res, trace_res = await parallel(
    [run_bib_check, run_reviewer2, run_trace_audit],
    lambda fn: fn(),
)

phase("Preflight Summary")
report = {
    "bibtex_verifier": bib_res,
    "reviewer_2": rev_res,
    "claim_traceability": trace_res,
}
log(f"Reviewer #2: {rev_res['recommendation']} | Traceability: {trace_res['verdict']}")
print(json.dumps(report, indent=2))
