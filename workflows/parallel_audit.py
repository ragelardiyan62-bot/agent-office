"""
Agent Office — Deterministic Parallel Audit Workflow (run_workflow).
Fans out office-qa-reviewer and office-security concurrently on the current
workspace diff / target files, then prints a consolidated merge gate summary.

Args (optional JSON dict):
    {"scope": "git diff HEAD~1", "files": ["path/to/file.ts"], "test_cmd": "npm test"}
"""
import json

scope = args.get("scope", "current uncommitted git diff and recently changed files")
files = args.get("files", [])
test_cmd = args.get("test_cmd", "")
ws = WORKSPACES[0] if WORKSPACES else "."

phase("Parallel QA & Security Audit")
log(f"Workspace: {ws} | Scope: {scope}")

AUDIT_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {"type": "string", "enum": ["PASS", "CHANGES_REQUESTED"]},
        "blockers": {"type": "array", "items": {"type": "string"}},
        "warnings": {"type": "array", "items": {"type": "string"}},
        "verification": {"type": "string"},
    },
    "required": ["verdict", "blockers", "warnings", "verification"],
}

file_hint = f"Target files: {', '.join(files)}\n" if files else ""
test_hint = f"Run verification command: `{test_cmd}`\n" if test_cmd else ""

angles = [
    {
        "type_name": "office-qa-reviewer",
        "role": "QA Diff & Regression Reviewer",
        "prompt": (
            f"Audit {scope} in {ws} against .office/BOARD.md acceptance criteria.\n"
            f"{file_hint}{test_hint}"
            "Check correctness, regressions, edge cases, and empty/error states. "
            "Return structured verdict, blockers, warnings, and exact verification output."
        ),
    },
    {
        "type_name": "office-security",
        "role": "Differential Security Auditor",
        "prompt": (
            f"Run a risk-first differential security audit on {scope} in {ws}.\n"
            f"{file_hint}"
            "Check OWASP Top 10, authN/authZ RBAC boundaries, secrets/encryption, "
            "and input validation. Return structured verdict, blockers, warnings, and notes."
        ),
    },
]

results = await parallel(
    angles,
    lambda a: agent(
        prompt=a["prompt"],
        schema=AUDIT_SCHEMA,
        role=a["role"],
        type_name=a["type_name"],
        model="inherit",
    ),
)

phase("Consolidated Audit Gate")
qa_res, sec_res = results
overall = "PASS" if (qa_res["verdict"] == "PASS" and sec_res["verdict"] == "PASS") else "CHANGES_REQUESTED"
summary = {
    "overall_verdict": overall,
    "qa": qa_res,
    "security": sec_res,
}
log(f"Overall verdict: {overall} (QA={qa_res['verdict']}, Security={sec_res['verdict']})")
print(json.dumps(summary, indent=2))
