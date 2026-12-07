#!/usr/bin/env python3
r"""
Agent Office — Deterministic BibTeX & Manuscript Citation Verifier (v0.6.0).
Inspired by OpenScholar / Agent Laboratory source-grounding standards.

Checks:
  1. Parses references.bib and verifies required fields (author/editor, title, year)
     plus provenance (doi, eprint/arXiv, or url).
  2. Detects duplicate BibTeX keys and suspicious placeholder values.
  3. Cross-checks all LaTeX (\cite, \citep, \citet, \citeauthor) and Pandoc ([@key])
     citations in manuscript/ against references.bib.
  4. Flags leftover [CITATION NEEDED] or [RESULT PENDING] placeholders.
  5. Optional --online mode verifies DOIs against Crossref and arXiv IDs against arXiv API.

Usage:
    python3 verify_bibtex.py <project-root> [--bib references.bib] [--manuscript manuscript] [--online]
"""

import argparse
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ENTRY_START_RE = re.compile(r"@([a-zA-Z]+)\s*\{\s*([^,\s]+)\s*,", re.MULTILINE)
FIELD_RE = re.compile(r"\b([a-zA-Z][a-zA-Z0-9_-]*)\s*=\s*(?:\{((?:[^{}]|\{[^{}]*\})*)\}|\"([^\"]*)\"|([0-9]+))", re.DOTALL)
LATEX_CITE_RE = re.compile(r"\\cite[a-zA-Z*]*\s*(?:\[[^\]]*\]\s*){0,2}\{([^}]+)\}")
PANDOC_CITE_RE = re.compile(r"\[[^\]]*@([a-zA-Z0-9_:\.-]+)[^\]]*\]")
PLACEHOLDER_RE = re.compile(r"\[(CITATION NEEDED|RESULT PENDING|TODO:?\s*CITE)[^\]]*\]", re.IGNORECASE)
DOI_RE = re.compile(r"^10\.\d{4,9}/\S+$")
ARXIV_RE = re.compile(r"^(?:arXiv:)?(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+(?:\.[A-Z]{2})?/\d{7})$", re.IGNORECASE)


def parse_bibtex(text: str) -> tuple[dict, list]:
    entries = {}
    duplicates = []
    matches = list(ENTRY_START_RE.finditer(text))
    for i, m in enumerate(matches):
        etype = m.group(1).lower()
        if etype in {"comment", "preamble", "string"}:
            continue
        key = m.group(2).strip()
        body_start = m.end()
        body_end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[body_start:body_end]

        fields = {}
        for fm in FIELD_RE.finditer(body):
            fname = fm.group(1).lower()
            fval = next((g for g in (fm.group(2), fm.group(3), fm.group(4)) if g is not None), "").strip()
            fields[fname] = re.sub(r"\s+", " ", fval)

        if key in entries:
            duplicates.append(key)
        entries[key] = {"type": etype, "fields": fields}
    return entries, duplicates


def scan_manuscript(manuscript_dir: Path) -> tuple[set, list]:
    cited_keys = set()
    placeholders = []
    if not manuscript_dir.exists():
        return cited_keys, placeholders

    targets = [manuscript_dir] if manuscript_dir.is_file() else sorted(
        p for p in manuscript_dir.rglob("*") if p.is_file() and p.suffix.lower() in {".tex", ".md", ".qmd"}
    )
    for p in targets:
        content = p.read_text(encoding="utf-8", errors="replace")
        for m in LATEX_CITE_RE.finditer(content):
            for k in m.group(1).split(","):
                k = k.strip()
                if k:
                    cited_keys.add(k)
        if p.suffix.lower() in {".md", ".qmd"}:
            for m in PANDOC_CITE_RE.finditer(content):
                cited_keys.add(m.group(1).strip())
        for idx, line in enumerate(content.splitlines(), start=1):
            for pm in PLACEHOLDER_RE.finditer(line):
                placeholders.append({
                    "file": str(p.relative_to(manuscript_dir.parent if manuscript_dir.is_dir() else p.parent)),
                    "line": idx,
                    "marker": pm.group(0),
                })
    return cited_keys, placeholders


def verify_online_source(doi: str, eprint: str) -> dict:
    headers = {"User-Agent": "AgentOfficeBibVerifier/0.5 (mailto:local@agent-office)"}
    if doi and DOI_RE.match(doi):
        url = f"https://api.crossref.org/works/{urllib.parse.quote(doi, safe='/')}"
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=6) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode("utf-8"))
                    title = (data.get("message", {}).get("title") or [""])[0]
                    return {"checked": True, "ok": True, "source": "crossref", "remote_title": title[:100]}
        except Exception as exc:
            return {"checked": True, "ok": False, "source": "crossref", "error": str(exc)[:80]}
    if eprint and ARXIV_RE.match(eprint):
        aid = ARXIV_RE.match(eprint).group(1)
        url = f"https://export.arxiv.org/api/query?id_list={urllib.parse.quote(aid)}"
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=6) as resp:
                xml = resp.read().decode("utf-8", errors="replace")
                ok = "<entry>" in xml and aid in xml
                return {"checked": True, "ok": ok, "source": "arxiv"}
        except Exception as exc:
            return {"checked": True, "ok": False, "source": "arxiv", "error": str(exc)[:80]}
    return {"checked": False, "ok": False, "source": "none"}


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify BibTeX provenance and manuscript citations")
    parser.add_argument("project_root", help="Project workspace directory")
    parser.add_argument("--bib", default="", help="Relative or absolute path to references.bib")
    parser.add_argument("--manuscript", default="manuscript", help="Manuscript folder or file")
    parser.add_argument("--online", action="store_true", help="Verify DOIs/arXiv IDs online via Crossref/arXiv API")
    args = parser.parse_args()

    root = Path(args.project_root).resolve()
    bib_candidates = [Path(args.bib)] if args.bib else [root / "references.bib", root / "manuscript" / "references.bib"]
    bib_path = next((p if p.is_absolute() else (root / p) for p in bib_candidates if (p if p.is_absolute() else (root / p)).exists()), None)
    ms_path = Path(args.manuscript) if Path(args.manuscript).is_absolute() else (root / args.manuscript)

    cited_keys, placeholders = scan_manuscript(ms_path)
    issues = []

    if not bib_path:
        entries, duplicates = {}, []
        if cited_keys:
            issues.append({"severity": "HIGH", "code": "MISSING_BIB_FILE", "detail": "Manuscript contains citations but no references.bib was found."})
    else:
        entries, duplicates = parse_bibtex(bib_path.read_text(encoding="utf-8", errors="replace"))

    for dk in duplicates:
        issues.append({"severity": "HIGH", "code": "DUPLICATE_KEY", "key": dk, "detail": f"Duplicate BibTeX key: {dk}"})

    for ck in sorted(cited_keys):
        if ck not in entries:
            issues.append({"severity": "HIGH", "code": "MISSING_CITATION_KEY", "key": ck, "detail": f"Cited in manuscript but missing from references.bib: {ck}"})

    verified_count = 0
    for key, info in entries.items():
        f = info["fields"]
        missing_meta = [req for req in ("title", "year") if not f.get(req)]
        if not (f.get("author") or f.get("editor")):
            missing_meta.append("author/editor")
        if missing_meta:
            issues.append({"severity": "MEDIUM", "code": "INCOMPLETE_METADATA", "key": key, "detail": f"Missing fields: {', '.join(missing_meta)}"})

        doi = f.get("doi", "").replace("https://doi.org/", "").replace("http://doi.org/", "").strip()
        eprint = f.get("eprint", "").strip()
        url = f.get("url", "").strip()
        has_provenance = bool((doi and DOI_RE.match(doi)) or (eprint and ARXIV_RE.match(eprint)) or url.startswith(("http://", "https://")))

        if not has_provenance:
            issues.append({"severity": "HIGH", "code": "UNVERIFIED_PROVENANCE", "key": key, "detail": "No valid DOI, arXiv eprint, or https URL found."})
        else:
            if args.online and (doi or eprint):
                res = verify_online_source(doi, eprint)
                if res["checked"] and not res["ok"]:
                    issues.append({"severity": "HIGH", "code": "ONLINE_VERIFY_FAILED", "key": key, "detail": f"{res['source']} verification failed: {res.get('error', 'not found')}"})
                else:
                    verified_count += 1
            else:
                verified_count += 1

    for ph in placeholders:
        issues.append({"severity": "HIGH", "code": "UNRESOLVED_PLACEHOLDER", "file": ph["file"], "line": ph["line"], "detail": ph["marker"]})

    unused_keys = sorted(k for k in entries if cited_keys and k not in cited_keys)
    high = sum(1 for i in issues if i["severity"] == "HIGH")
    medium = sum(1 for i in issues if i["severity"] == "MEDIUM")

    report = {
        "verdict": "PASS" if high == 0 and medium == 0 else ("FAIL" if high > 0 else "WARN"),
        "bib_path": str(bib_path) if bib_path else None,
        "summary": {
            "bib_entries": len(entries),
            "verified_provenance": verified_count,
            "manuscript_citations": len(cited_keys),
            "unused_bib_keys": len(unused_keys),
            "unresolved_placeholders": len(placeholders),
            "high_issues": high,
            "medium_issues": medium,
        },
        "issues": issues,
        "unused_keys": unused_keys[:25],
    }
    print(json.dumps(report, indent=2))
    return 0 if high == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
