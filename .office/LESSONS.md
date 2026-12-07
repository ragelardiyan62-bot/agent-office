# Episodic Lessons & Post-Mortems

> Keep under **50 lines**. Capture recurring bugs, gotchas, and review feedback by module so `Context Capsule` injects them before touching the same area again.

| ID | Module / Area | Root Cause / Pitfall | Guardrail / Proven Fix |
| :--- | :--- | :--- | :--- |
| `L-01` | `hooks.json` | Adding `PreToolUse` interferes with user permission prompts (`allow`/`ask`) | Telemetry hooks MUST only use `SessionStart`, `PreInvocation`, `PostToolUse`, `Stop` |
| `L-02` | `mcp_config.json` / macOS | GUI process `PATH` often omits `/opt/homebrew/bin` or `/usr/local/bin` | Route `mcp_config.json` through portable `bin/run-mcp-server.sh` that resolves `node` across macOS & Linux |
| `L-03` | `mcp-app` CSP | External CDNs / split ES modules are blocked by default MCP App CSP | Bundle Three.js + `@modelcontextprotocol/ext-apps` into one HTML via `esbuild` (`node build.mjs`) |
| `L-04` | `office3d.js` Board UX | Single cycling button (`In Progress ↻`) caused surprise moves under active filter | Always use explicit `<select>` status dropdown + move toast notification |
