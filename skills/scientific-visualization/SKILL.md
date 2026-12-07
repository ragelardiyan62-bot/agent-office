---
name: scientific-visualization
description: "Publication-grade scientific figure, chart, and booktabs table generation skill (adapted from K-Dense-AI/scientific-agent-skills scientific-visualization, MIT License). Activate for office-analyst and office-writer when creating plots, architecture diagrams, or LaTeX tables."
license: MIT
metadata:
  upstream: "https://github.com/K-Dense-AI/scientific-agent-skills (skills/scientific-visualization)"
---

# Scientific Visualization & Publication Figures

## 1. Journal-Ready Visual Standards
- **Vector-First Export:** Save every plot in vector format (`.pdf` or `.svg`) for LaTeX/manuscript inclusion, plus high-DPI `.png` (`dpi=300`) for Markdown/web previews.
- **Colorblind-Safe Palettes:** Use Okabe-Ito, Viridis, or Paul Tol palettes; pair color differences with distinct line styles (`solid`, `dashed`, `dotted`) and marker shapes (`o`, `s`, `^`) so figures remain legible in grayscale print.
- **Typography & Ink Ratio:** Match figure font sizes to manuscript body text (8–10pt at final column width: `3.3 in` single-column, `6.8 in` double-column). Remove top/right chart spines (`despine`) and subtle grid clutter.

## 2. Faithful Data Representation
- **Always Show Uncertainty:** Include error bars (`±1 SD`, `95% CI`, or shaded confidence bands) and sample size ($N$) in every comparison plot.
- **Self-Contained Captions:** Every figure and table caption must state: (1) what is plotted, (2) dataset/setting & error bar definition, and (3) the main quantitative takeaway.
- **LaTeX `booktabs` Tables:** Generate tables programmatically with `\toprule`, `\midrule`, `\bottomrule` (zero vertical rules), consistent decimal precision, bold best results, and underlined second-best results.
