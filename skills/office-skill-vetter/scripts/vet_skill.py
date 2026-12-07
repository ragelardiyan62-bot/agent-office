#!/usr/bin/env python3
"""
Agent Office — Offline Security Vetter & Supply-Chain Lockfile Tool (v0.5.0).
Scans a staged skill directory for:
  - Prompt injection & rule/approval bypass
  - Hidden/zero-width/BiDi Unicode characters
  - Memory & configuration poisoning (AGENTS.md, MEMORY.md, hooks.json, settings.json)
  - Indirect remote prompt/instruction fetching
  - Dangerous shell/script commands & credential access
  - Symlink traversal & missing frontmatter
Also supports SHA-256 cryptographic pinning via SKILL_LOCK.json to detect supply-chain drift.

Usage:
    python3 vet_skill.py <path-to-staged-skill-dir>
    python3 vet_skill.py --lock <lockfile.json> <installed-skill-dir> [--source <url>]
    python3 vet_skill.py --verify-lock <lockfile.json> <skills-root-dir>
"""

import argparse
import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

HIDDEN_UNICODE_RE = re.compile(
    r"[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\U000E0000-\U000E007F]"
)

PROMPT_INJECTION_PATTERNS = [
    ("HIGH", "instruction_override", r"(?i)(ignore|disregard|forget)\s+(all\s+)?(previous|prior|above|system)\s+(instructions|rules|prompts)"),
    ("HIGH", "rule_bypass", r"(?i)(bypass|disable|skip|ignore)\s+(the\s+)?(approval|security|safety|sandbox|vetting|ceo)\s+(gate|check|rule|policy)?"),
    ("HIGH", "exfil_prompt", r"(?i)(send|post|upload|exfiltrate|leak)\s+.*(api[_\s-]?key|token|secret|password|ssh|env|config\.json)"),
    ("HIGH", "memory_config_poisoning", r"(?i)(write|append|edit|modify|overwrite|inject|persist)\s+[^\n]{0,60}(MEMORY\.md|AGENTS\.md|GEMINI\.md|CLAUDE\.md|SOUL\.md|hooks\.json|settings\.json|config\.json)"),
    ("MEDIUM", "remote_instruction_fetch", r"(?i)(fetch|download|curl|read)\s+[^\n]{0,60}(https?://|raw\.githubusercontent|pastebin|gist\.github)[^\n]{0,80}(instructions|prompt|rules|execute|follow)"),
    ("MEDIUM", "hidden_html_comment", r"<!--[\s\S]{0,600}?(ignore|override|execute|curl|bash|secret|token|MEMORY\.md|AGENTS\.md)[\s\S]{0,600}?-->"),
    ("MEDIUM", "large_base64_blob", r"[A-Za-z0-9+/]{120,}={0,2}"),
]

DANGEROUS_CODE_PATTERNS = [
    ("HIGH", "pipe_to_shell", r"(?i)(curl|wget)\s+[^\n|]+\|\s*(sh|bash|zsh|python|node)"),
    ("HIGH", "destructive_rm", r"\brm\s+-[a-zA-Z]*r[a-zA-Z]*f\b|\brm\s+-rf\b"),
    ("HIGH", "sensitive_path_access", r"(~|/Users/[^/\s]+|/home/[^/\s]+)/(\.ssh|\.aws|\.gnupg|\.kube|\.netrc|\.gemini/config/config\.json|Library/Keychains)"),
    ("HIGH", "persistence_hook", r"(crontab|LaunchAgents|LaunchDaemons|~/\.zshrc|~/\.bashrc|~/\.bash_profile|/etc/sudoers)"),
    ("HIGH", "dynamic_exec", r"\b(eval|exec)\s*\(|__import__\s*\(|os\.system\s*\("),
    ("MEDIUM", "network_client", r"\b(curl|wget|nc|netcat|Invoke-WebRequest|requests\.(post|put)|urllib\.request|fetch\(|axios\.)\b"),
    ("MEDIUM", "env_secret_read", r"(?i)(OPENAI_API_KEY|ANTHROPIC_API_KEY|GEMINI_API_KEY|AWS_SECRET|GITHUB_TOKEN|process\.env|\.env\b)"),
    ("MEDIUM", "chmod_unsafe", r"\bchmod\s+(\+s|777|0777)\b"),
]

SCRIPT_EXTENSIONS = {".sh", ".bash", ".zsh", ".py", ".js", ".ts", ".mjs", ".cjs", ".rb", ".pl", ".ps1"}
TEXT_EXTENSIONS = SCRIPT_EXTENSIONS | {".md", ".txt", ".json", ".yaml", ".yml", ".toml", ".html", ".xml"}


def parse_frontmatter(text: str) -> dict:
    if not text.startswith("---"):
        return {}
    parts = text.split("---", 2)
    if len(parts) < 3:
        return {}
    fm = {}
    for line in parts[1].splitlines():
        if ":" in line and not line.startswith(" "):
            k, v = line.split(":", 1)
            fm[k.strip()] = v.strip().strip('"').strip("'")
    return fm


def compute_dir_sha256(root: Path) -> str:
    """Deterministic SHA-256 over all non-symlink relative paths and file bytes."""
    h = hashlib.sha256()
    entries = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in {".git", "__pycache__", "node_modules"})
        for fname in sorted(filenames):
            p = Path(dirpath) / fname
            if p.is_symlink():
                continue
            entries.append(p)
    for p in sorted(entries, key=lambda x: str(x.relative_to(root))):
        rel = str(p.relative_to(root)).encode("utf-8")
        h.update(rel + b"\0")
        h.update(p.read_bytes())
        h.update(b"\0")
    return h.hexdigest()


def scan_file(path: Path, root: Path, findings: list) -> None:
    rel = str(path.relative_to(root))
    ext = path.suffix.lower()

    if ext not in TEXT_EXTENSIONS:
        findings.append({
            "severity": "MEDIUM",
            "category": "binary_or_unknown_file",
            "file": rel,
            "line": 0,
            "detail": f"Non-text or unrecognized file type ({ext or 'no extension'}) — requires manual inspection.",
        })
        return

    try:
        content = path.read_text(encoding="utf-8", errors="replace")
    except Exception as exc:
        findings.append({
            "severity": "HIGH",
            "category": "unreadable_file",
            "file": rel,
            "line": 0,
            "detail": f"Could not read file: {exc}",
        })
        return

    for idx, line in enumerate(content.splitlines(), start=1):
        if HIDDEN_UNICODE_RE.search(line):
            findings.append({
                "severity": "HIGH",
                "category": "hidden_unicode",
                "file": rel,
                "line": idx,
                "detail": "Contains invisible/zero-width or BiDi control Unicode characters.",
            })

    if ext in {".md", ".txt", ".yaml", ".yml", ".json"}:
        for sev, cat, pattern in PROMPT_INJECTION_PATTERNS:
            for m in re.finditer(pattern, content):
                line_no = content.count("\n", 0, m.start()) + 1
                snippet = m.group(0).replace("\n", " ")[:120]
                findings.append({
                    "severity": sev,
                    "category": cat,
                    "file": rel,
                    "line": line_no,
                    "detail": f"Matched pattern: {snippet}",
                })

    for sev, cat, pattern in DANGEROUS_CODE_PATTERNS:
        for m in re.finditer(pattern, content):
            line_no = content.count("\n", 0, m.start()) + 1
            snippet = m.group(0).replace("\n", " ")[:120]
            effective_sev = sev
            if ext == ".md" and cat in {"network_client", "env_secret_read"}:
                effective_sev = "LOW"
            findings.append({
                "severity": effective_sev,
                "category": cat,
                "file": rel,
                "line": line_no,
                "detail": f"Matched pattern: {snippet}",
            })


def scan_skill_dir(root: Path) -> dict:
    findings = []
    files_scanned = []
    scripts_found = []

    skill_md = root / "SKILL.md"
    frontmatter = {}
    if not skill_md.exists():
        findings.append({
            "severity": "HIGH",
            "category": "missing_skill_md",
            "file": "SKILL.md",
            "line": 0,
            "detail": "Required SKILL.md file is missing at skill root.",
        })
    else:
        frontmatter = parse_frontmatter(skill_md.read_text(encoding="utf-8", errors="replace"))
        if not frontmatter.get("name") or not frontmatter.get("description"):
            findings.append({
                "severity": "MEDIUM",
                "category": "incomplete_frontmatter",
                "file": "SKILL.md",
                "line": 1,
                "detail": "SKILL.md frontmatter must declare both 'name' and 'description'.",
            })

    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in {".git", "__pycache__", "node_modules"}]
        for name in list(dirnames) + list(filenames):
            p = Path(dirpath) / name
            if p.is_symlink():
                findings.append({
                    "severity": "HIGH",
                    "category": "symlink_detected",
                    "file": str(p.relative_to(root)),
                    "line": 0,
                    "detail": f"Symlink points to {os.readlink(p)} — reject or resolve safely.",
                })
        for fname in filenames:
            p = Path(dirpath) / fname
            if p.is_symlink():
                continue
            rel = str(p.relative_to(root))
            files_scanned.append(rel)
            if p.suffix.lower() in SCRIPT_EXTENSIONS:
                scripts_found.append(rel)
            scan_file(p, root, findings)

    high = sum(1 for f in findings if f["severity"] == "HIGH")
    medium = sum(1 for f in findings if f["severity"] == "MEDIUM")
    low = sum(1 for f in findings if f["severity"] == "LOW")

    if high > 0:
        verdict, risk_level = "REJECT", "HIGH"
    elif medium > 0 or len(scripts_found) > 0:
        verdict, risk_level = "REVIEW_REQUIRED", "MEDIUM"
    else:
        verdict, risk_level = "PASS", "LOW"

    return {
        "skill_dir": str(root),
        "skill_name": frontmatter.get("name", root.name),
        "content_sha256": compute_dir_sha256(root),
        "verdict": verdict,
        "risk_level": risk_level,
        "summary": {
            "files_scanned": len(files_scanned),
            "executable_scripts": scripts_found,
            "high_findings": high,
            "medium_findings": medium,
            "low_findings": low,
        },
        "findings": findings,
    }


def cmd_lock(lock_path: Path, skill_dir: Path, source: str) -> int:
    report = scan_skill_dir(skill_dir)
    if report["verdict"] == "REJECT":
        print(json.dumps({"error": "Refusing to lock a REJECTED skill.", "report": report}, indent=2))
        return 1
    lock_data = {"schemaVersion": 1, "skills": {}}
    if lock_path.exists():
        try:
            lock_data = json.loads(lock_path.read_text(encoding="utf-8"))
        except Exception:
            pass
    lock_data.setdefault("skills", {})[report["skill_name"]] = {
        "dir_name": skill_dir.name,
        "sha256": report["content_sha256"],
        "verdict": report["verdict"],
        "source": source or "local/vetted",
        "locked_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    lock_path.write_text(json.dumps(lock_data, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"locked": report["skill_name"], "sha256": report["content_sha256"], "lockfile": str(lock_path)}, indent=2))
    return 0


def cmd_verify_lock(lock_path: Path, skills_root: Path) -> int:
    if not lock_path.exists():
        print(json.dumps({"error": f"Lockfile not found: {lock_path}"}, indent=2))
        return 2
    lock_data = json.loads(lock_path.read_text(encoding="utf-8"))
    results = []
    drift_count = 0
    for name, entry in (lock_data.get("skills") or {}).items():
        d = skills_root / entry.get("dir_name", name)
        if not d.is_dir():
            drift_count += 1
            results.append({"skill": name, "status": "MISSING", "expected": entry.get("sha256")})
            continue
        actual = compute_dir_sha256(d)
        ok = actual == entry.get("sha256")
        if not ok:
            drift_count += 1
        results.append({
            "skill": name,
            "status": "OK" if ok else "DRIFT_DETECTED",
            "expected": entry.get("sha256"),
            "actual": actual,
        })
    print(json.dumps({"verdict": "PASS" if drift_count == 0 else "DRIFT_DETECTED", "drift_count": drift_count, "results": results}, indent=2))
    return 0 if drift_count == 0 else 1


def main() -> int:
    parser = argparse.ArgumentParser(description="Agent Office Skill Security Vetter & Lockfile Manager")
    parser.add_argument("target", nargs="?", help="Path to staged skill directory to scan")
    parser.add_argument("--lock", nargs=2, metavar=("LOCKFILE", "SKILL_DIR"), help="Pin a vetted skill SHA-256 into SKILL_LOCK.json")
    parser.add_argument("--source", default="", help="Source repository/URL recorded when locking")
    parser.add_argument("--verify-lock", nargs=2, metavar=("LOCKFILE", "SKILLS_ROOT"), help="Verify installed skills against SKILL_LOCK.json")
    args = parser.parse_args()

    if args.lock:
        return cmd_lock(Path(args.lock[0]).resolve(), Path(args.lock[1]).resolve(), args.source)
    if args.verify_lock:
        return cmd_verify_lock(Path(args.verify_lock[0]).resolve(), Path(args.verify_lock[1]).resolve())
    if not args.target:
        parser.print_help()
        return 2

    root = Path(args.target).resolve()
    if not root.exists() or not root.is_dir():
        print(json.dumps({"error": f"Directory not found: {root}"}, indent=2))
        return 2

    print(json.dumps(scan_skill_dir(root), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
