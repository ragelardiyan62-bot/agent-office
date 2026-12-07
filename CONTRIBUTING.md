# Contributing to Agent Office

Thanks for helping improve **Agent Office**!

## Guidelines

1. **Keep It Simple & Token-Efficient:** Follow Karpathy guidelines — surgical diffs, zero speculative abstractions, and lean prompts.
2. **Zero-Trust External Skills:** Any third-party `SKILL.md` added to `skills/` must:
   - Have a permissive open-source license compatible with MIT (e.g., MIT or Apache-2.0) and be credited in `THIRD_PARTY_NOTICES.md`.
   - Pass `python3 skills/office-skill-vetter/scripts/vet_skill.py <skill-dir>` with `verdict: "PASS"` (zero HIGH/MEDIUM findings).
   - Be SHA-256 pinned in `.office/SKILL_LOCK.json` via `--lock` and pass `--verify-lock`.
3. **Rebuild Pre-Bundled MCP App Artifacts:** Whenever editing `mcp-app/src/*` or `mcp-app/*.mjs`, run:
   ```bash
   cd mcp-app && npm ci && npm run build
   ```
   and commit updated `mcp-app/dist/agent-office-app.html` and `mcp-app/dist/server.mjs` so end users can keep installing with zero `npm install`.
4. **Never Hook `PreToolUse`:** `hooks.json` must only use `SessionStart`, `PreInvocation`, `PostToolUse`, and `Stop` so user permission prompts are never disrupted.

## Local Pre-PR Checklist

```bash
python3 -W error -m py_compile scripts/office_telemetry.py scripts/verify_bibtex.py skills/office-skill-vetter/scripts/vet_skill.py
python3 skills/office-skill-vetter/scripts/vet_skill.py --verify-lock .office/SKILL_LOCK.json skills
jq . plugin.json hooks.json mcp_config.json >/dev/null
```
