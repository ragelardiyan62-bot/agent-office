---
name: literature-review
description: "Systematic literature review, PRISMA screening, and zero-hallucination BibTeX verification skill (adapted from K-Dense-AI/scientific-agent-skills literature-review, MIT License). Activate for office-lit-scout when searching scholarly databases, building synthesis matrices, or curating references.bib."
license: MIT
metadata:
  upstream: "https://github.com/K-Dense-AI/scientific-agent-skills (skills/literature-review)"
---

# Systematic Literature Review & Citation Verification

## 1. Structured Search & PRISMA Screening Protocol
1. **Query Formulation:** Decompose Research Questions (RQs) into boolean query blocks: `(Core Problem Terms) AND (Method / Architecture Terms) AND (Domain / Benchmark Terms)` with explicit publication year and venue filters.
2. **Multi-Source Coverage:** Search across arXiv, Semantic Scholar, Crossref, ACM Digital Library, IEEE Xplore, ACL Anthology, NeurIPS/ICML/ICLR, and PubMed.
3. **Inclusion / Exclusion Logging:** Record screening counts in `research/LIT_REVIEW.md` (Identified → Screened → Included) with explicit inclusion/exclusion criteria.

## 2. Thematic Synthesis Matrix (No Laundry Lists)
Organize included papers into a structured comparison table in `research/LIT_REVIEW.md`:
- `BibTeX Key` | `Venue & Year` | `Problem Formulation` | `Core Methodology` | `Dataset / Scale` | `Headline Metric` | `Key Limitation / Gap Filled by Our Work`

## 3. Zero-Hallucination BibTeX Hygiene (Hard Rule)
- **100% Verified Identifiers:** Every entry in `references.bib` MUST contain a verified `doi`, `eprint` (arXiv ID), or official publisher `url`. Never guess metadata from memory.
- **Automated BibTeX Audit:** Verify balanced braces `{}`, required fields (`author`, `title`, `year`, `journal`/`booktitle`), protected capitalization in titles (`{LLM}`, `{Bayesian}`), and zero duplicate citation keys.
- Mark unverified or paywalled citations explicitly as `[CITATION NEEDED: <claim>]`.
