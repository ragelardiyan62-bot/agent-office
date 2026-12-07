---
name: academic-paper-writing
description: "Claim-evidence academic manuscript drafting, paragraph coherence, and peer-review rebuttal skill (adapted from Master-cai/Research-Paper-Writing-Skills, MIT License). Activate for office-writer and office-reviewer-2 when drafting or auditing papers."
license: MIT
metadata:
  upstream: "https://github.com/Master-cai/Research-Paper-Writing-Skills"
---

# Academic Paper Writing & Rebuttal Craft

## 1. Story & Reverse-Outline Architecture
1. **Lock the Core Story First:** Before polishing sentences, write a 4-line spine: (1) *Concrete Problem & Why It Matters*, (2) *Why Existing Methods Fail (The Gap)*, (3) *Our Key Technical Insight & Mechanism*, (4) *Headline Empirical Proof*.
2. **One Paragraph, One Message:** The **first sentence (topic sentence)** of every paragraph must state its main takeaway. Every subsequent sentence must provide logical development, a formal equation, a verified citation (`\cite{...}`), or a concrete experimental result (`Table X` / `Figure Y`).
3. **Reverse Outlining Check:** Read only the first sentence of each paragraph in a section — if those sentences alone do not form a coherent argument, restructure the section.

## 2. Section-Specific Precision
- **Abstract (5 Sentences):** Context → Gap → Method/Insight → Quantitative Gain over Baselines (exact `%` / metric from `RESULTS_SUMMARY.md`) → Broader Takeaway.
- **Introduction:** End with 3–4 numbered, falsifiable **Contributions**, each explicitly forward-referencing the section/table that substantiates it.
- **Method:** Define a complete **Notation Table** upfront; never introduce a symbol without definition or reuse the same symbol for two meanings.
- **Experiments & Limitations:** Structure around explicit Research Questions (`RQ1`–`RQ4`), explain *why* ablations behave as observed, and include an honest **Threats to Validity & Limitations** subsection.

## 3. Peer-Review & Rebuttal Protocol
- Cross-check 100% of numbers in Abstract/Intro/Text against `experiments/RESULTS_SUMMARY.md` and 100% of `\cite{}` keys against `references.bib`.
- When writing rebuttals (`research/PEER_REVIEW.md`), respond point-by-point with: (1) direct answer + new empirical evidence/table, and (2) exact manuscript diff/revision location.
