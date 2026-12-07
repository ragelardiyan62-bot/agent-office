---
name: statistical-analysis
description: "Rigorous experimental statistics, hypothesis testing, effect sizes, and ablation analysis skill (adapted from K-Dense-AI/scientific-agent-skills statistical-analysis, MIT License). Activate for office-analyst when designing experiments, checking assumptions, or reporting significance."
license: MIT
metadata:
  upstream: "https://github.com/K-Dense-AI/scientific-agent-skills (skills/statistical-analysis)"
---

# Statistical Analysis & Experimental Rigor

## 1. Pre-Test Assumption & Leakage Checks
1. **Zero Data Leakage:** Confirm train/validation/test splits are strictly disjoint (fit scalers, encoders, or thresholds on train split only; respect temporal or group boundaries).
2. **Distribution & Assumption Diagnostics:** Check normality (Shapiro-Wilk / Q-Q) and homoscedasticity (Levene) before choosing parametric vs. non-parametric tests.

## 2. Test Selection Matrix
| Comparison Scenario | Parametric Test | Non-Parametric / Robust Alternative | Effect Size Metric |
| :--- | :--- | :--- | :--- |
| **2 Paired Models (Same Splits/Seeds)** | Paired t-test | Wilcoxon signed-rank / Paired bootstrap | Cohen's $d_z$ or Cliff's $\delta$ |
| **2 Independent Groups** | Welch's t-test | Mann-Whitney U / Permutation test | Hedges' $g$ or Rank-biserial |
| **3+ Models / Ablation Variants** | Repeated-measures ANOVA + Tukey | Friedman test + Nemenyi / Holm-Bonferroni | $\eta^2$ or Kendall's $W$ |
| **Binary Classification Predictions** | — | McNemar's test / DeLong's AUC test | Odds Ratio / $\Delta$AUC (95% CI) |

## 3. Reporting Standards (Traceable & Complete)
- Always report **Point Estimate + Uncertainty** (`mean ± std` or `median [IQR]` + `95% CI` across $N \ge 5$ random seeds/folds) alongside test statistic, exact $p$-value (corrected for multiple comparisons via Holm-Bonferroni or Benjamini-Hochberg), and effect size.
- Export all computed statistics directly from script outputs to `experiments/results/` and `experiments/RESULTS_SUMMARY.md` — never hand-calculate numbers in prose.
