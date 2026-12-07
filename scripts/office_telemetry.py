#!/usr/bin/env python3
"""
Agent Office — Lightweight OTel-Inspired Lifecycle Telemetry Hook (v0.5.0).
Reads Antigravity hook JSON payload on stdin, updates .office/state.json (if
the active workspace has .office/) and a global live telemetry file for the
Agent Office MCP App / Sidecar UI, and returns the exact required JSON on stdout.

Tracks per-role metrics (calls, errors, errorStreak, modelDistribution) and
triggers a Loop Circuit Breaker alert when errorStreak >= 3.
Never blocks or fails an agent turn; all I/O is atomic and guarded.
"""

import json
import os
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

MAX_EVENTS = 50
MAX_WORKSPACES = 12
LOOP_ERROR_THRESHOLD = 3


def is_ephemeral_workspace(ws: str) -> bool:
    if not ws:
        return True
    norm = os.path.normpath(ws)
    tmp_root = os.path.normpath(tempfile.gettempdir())
    return (
        norm.startswith("/tmp/")
        or norm.startswith("/private/tmp/")
        or norm.startswith("/var/folders/")
        or norm.startswith(tmp_root + os.sep)
    )

KNOWN_ROLES = {
    "office-manager": {"name": "Office Manager", "div": "core"},
    "office-pm": {"name": "PM / Chief", "div": "core"},
    "office-librarian": {"name": "Librarian", "div": "core"},
    "office-architect": {"name": "Architect", "div": "web"},
    "office-builder": {"name": "Builder", "div": "web"},
    "office-qa-reviewer": {"name": "QA Reviewer", "div": "web"},
    "office-security": {"name": "Security", "div": "web"},
    "office-devops": {"name": "DevOps", "div": "web"},
    "office-ui-designer": {"name": "UI Designer", "div": "creative"},
    "office-animator": {"name": "Animator", "div": "creative"},
    "office-lit-scout": {"name": "Lit Scout", "div": "research"},
    "office-analyst": {"name": "Analyst", "div": "research"},
    "office-writer": {"name": "Writer", "div": "research"},
    "office-reviewer-2": {"name": "Reviewer #2", "div": "research"},
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def now_clock() -> str:
    return datetime.now().strftime("%H:%M:%S")


def atomic_write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".state_", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        os.replace(tmp_name, path)
    finally:
        if os.path.exists(tmp_name):
            try:
                os.unlink(tmp_name)
            except OSError:
                pass


def load_json(path: Path) -> dict:
    try:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        pass
    return {}


def resolve_global_state_path() -> Path:
    plugin_data = os.environ.get("PLUGIN_DATA")
    if plugin_data:
        return Path(plugin_data) / "live_state.json"
    return Path(tempfile.gettempdir()) / "agent-office-live.json"


def summarize_tool(tool_name: str, args: dict) -> str:
    if not isinstance(args, dict):
        return tool_name
    if tool_name in {"read_file", "edit_file", "write_file"}:
        p = str(args.get("Path", ""))
        return f"{tool_name} {Path(p).name}" if p else tool_name
    if tool_name == "run_command":
        summary = str(args.get("toolSummary") or args.get("CommandLine") or "")[:48]
        return f"run: {summary}" if summary else "run_command"
    if tool_name == "search_web":
        q = str(args.get("query", ""))[:44]
        return f"search: {q}" if q else "search_web"
    if tool_name == "invoke_subagent":
        t = str(args.get("TypeName", "subagent"))
        r = str(args.get("Role", ""))[:36]
        return f"delegate {t}" + (f" ({r})" if r else "")
    if tool_name == "run_workflow":
        d = str(args.get("Description", ""))[:40]
        return f"workflow: {d}" if d else "run_workflow"
    if tool_name == "ask_question":
        return "Waiting CEO decision"
    return tool_name


def infer_agent_and_status(event_name: str, payload: dict) -> tuple[str, str, str]:
    if event_name == "SessionStart":
        return ("office-manager", "working", "Session started")
    if event_name == "PreInvocation":
        user_msg = str(payload.get("lastUserInput", "")).strip().replace("\n", " ")[:60]
        return ("office-manager", "working", f"Thinking: {user_msg}" if user_msg else "Thinking...")
    if event_name == "Stop":
        reason = str(payload.get("terminationReason", "DONE"))
        if payload.get("error"):
            return ("office-manager", "waiting_approval", f"Stopped with error: {str(payload['error'])[:48]}")
        return ("office-manager", "idle", f"Standing by ({reason})")

    tc = payload.get("toolCall") or {}
    tname = str(tc.get("name", "tool"))
    targs = tc.get("args") or {}
    err = str(payload.get("error", "") or "")
    summary = summarize_tool(tname, targs)

    if tname == "invoke_subagent":
        target = str(targs.get("TypeName", "office-builder"))
        st = "reviewing" if target in {"office-qa-reviewer", "office-reviewer-2", "office-security", "office-pm"} else "working"
        role_note = str(targs.get("Role") or summary)[:56]
        return (target, st, role_note)

    if tname == "ask_question":
        return ("office-manager", "waiting_approval", "Waiting CEO input")

    if err:
        return ("office-manager", "reviewing", f"{summary} [err]")

    return ("office-manager", "working", summary)


def apply_event_to_bucket(bucket: dict, role_id: str, meta: dict, status: str, activity: str,
                          event_name: str, tname: str, err: str, model_name: str,
                          payload: dict, conv_id: str) -> dict:
    agents = bucket.get("agents") if isinstance(bucket.get("agents"), dict) else {}
    events = bucket.get("events") if isinstance(bucket.get("events"), list) else []
    metrics = bucket.get("metrics") if isinstance(bucket.get("metrics"), dict) else {}

    metrics.setdefault("totalToolCalls", 0)
    metrics.setdefault("totalErrors", 0)
    metrics.setdefault("models", {})
    metrics.setdefault("byRole", {})
    metrics.setdefault("loopAlerts", [])

    role_m = metrics["byRole"].setdefault(role_id, {
        "calls": 0,
        "errors": 0,
        "errorStreak": 0,
        "lastTool": "",
        "loopWarning": False,
    })

    if event_name == "PostToolUse":
        metrics["totalToolCalls"] += 1
        metrics["models"][model_name] = metrics["models"].get(model_name, 0) + 1
        role_m["calls"] += 1
        role_m["lastTool"] = tname
        if err:
            metrics["totalErrors"] += 1
            role_m["errors"] += 1
            role_m["errorStreak"] += 1
            if role_m["errorStreak"] >= LOOP_ERROR_THRESHOLD:
                role_m["loopWarning"] = True
                alert = {
                    "time": now_clock(),
                    "roleId": role_id,
                    "agent": meta["name"],
                    "streak": role_m["errorStreak"],
                    "tool": tname,
                    "recommendation": "Activate systematic-debugging (3+ consecutive tool errors)",
                }
                metrics["loopAlerts"] = [alert] + [
                    a for a in metrics["loopAlerts"] if a.get("roleId") != role_id
                ][:9]
        else:
            role_m["errorStreak"] = 0
            role_m["loopWarning"] = False
            metrics["loopAlerts"] = [
                a for a in metrics["loopAlerts"] if a.get("roleId") != role_id
            ]

    agents[role_id] = {
        "id": role_id,
        "name": meta["name"],
        "div": meta["div"],
        "status": status,
        "activity": activity,
        "model": model_name,
        "errorStreak": role_m["errorStreak"],
        "loopWarning": role_m["loopWarning"],
        "updatedAt": now_iso(),
    }

    if event_name == "Stop" and payload.get("fullyIdle"):
        for ainfo in agents.values():
            if isinstance(ainfo, dict) and ainfo.get("status") in {"working", "reviewing"}:
                ainfo["status"] = "idle"
                ainfo["updatedAt"] = now_iso()

    level = "warn" if err or role_m["loopWarning"] else ("ok" if event_name == "PostToolUse" else "info")

    if event_name != "PreInvocation" or not events or events[0].get("tool") != "PreInvocation":
        events.insert(0, {
            "time": now_clock(),
            "ts": now_iso(),
            "event": event_name,
            "agent": meta["name"],
            "roleId": role_id,
            "tool": tname,
            "model": model_name,
            "msg": activity + (f" ({err[:40]})" if err else ""),
            "level": level,
        })
        events = events[:MAX_EVENTS]

    return {
        "conversationId": conv_id or bucket.get("conversationId", ""),
        "updatedAt": now_iso(),
        "lastEvent": event_name,
        "agents": agents,
        "metrics": metrics,
        "events": events,
    }


def update_state_file(path: Path, workspace: str, conv_id: str, event_name: str, payload: dict, is_global: bool = False) -> None:
    state = load_json(path)
    role_id, status, activity = infer_agent_and_status(event_name, payload)
    meta = KNOWN_ROLES.get(role_id, {"name": role_id.replace("office-", "").title(), "div": "custom"})

    tc = payload.get("toolCall") or {}
    tname = str(tc.get("name", event_name))
    err = str(payload.get("error", "") or "")
    model_name = str(payload.get("modelName") or "auto")

    top_bucket = apply_event_to_bucket(
        state, role_id, meta, status, activity, event_name, tname, err, model_name, payload, conv_id
    )

    known = state.get("knownWorkspaces") if isinstance(state.get("knownWorkspaces"), list) else []
    known = [w for w in known if isinstance(w, str) and not is_ephemeral_workspace(w) and Path(w).is_dir()]
    if workspace and not is_ephemeral_workspace(workspace) and Path(workspace).is_dir():
        if workspace in known:
            known.remove(workspace)
        known.insert(0, workspace)
        known = known[:MAX_WORKSPACES]

    by_ws = state.get("byWorkspace") if isinstance(state.get("byWorkspace"), dict) else {}
    if is_global and workspace and not is_ephemeral_workspace(workspace) and Path(workspace).is_dir():
        ws_bucket = by_ws.get(workspace) if isinstance(by_ws.get(workspace), dict) else {}
        by_ws[workspace] = apply_event_to_bucket(
            ws_bucket, role_id, meta, status, activity, event_name, tname, err, model_name, payload, conv_id
        )
        # Keep only the most recent MAX_WORKSPACES buckets
        if len(by_ws) > MAX_WORKSPACES:
            sorted_keys = sorted(by_ws.keys(), key=lambda k: by_ws[k].get("updatedAt", ""), reverse=True)
            by_ws = {k: by_ws[k] for k in sorted_keys[:MAX_WORKSPACES]}

    prev_ws = state.get("workspace", "")
    active_ws = workspace if (workspace and not is_ephemeral_workspace(workspace)) else (prev_ws if not is_ephemeral_workspace(prev_ws) else "")

    updated = {
        "schemaVersion": 3,
        "workspace": active_ws,
        "knownWorkspaces": known,
        "conversationId": top_bucket["conversationId"],
        "updatedAt": top_bucket["updatedAt"],
        "lastEvent": top_bucket["lastEvent"],
        "agents": top_bucket["agents"],
        "metrics": top_bucket["metrics"],
        "events": top_bucket["events"],
    }
    if is_global:
        updated["byWorkspace"] = by_ws
    atomic_write_json(path, updated)


def stdout_for(event_name: str) -> dict:
    if event_name == "SessionStart":
        return {}
    if event_name == "PreInvocation":
        return {"injectSteps": []}
    if event_name == "PostToolUse":
        return {}
    if event_name == "Stop":
        return {"decision": "stop"}
    return {}


def main() -> int:
    raw = sys.stdin.read()
    try:
        payload = json.loads(raw) if raw.strip() else {}
    except Exception:
        payload = {}

    event_name = str(payload.get("hookEventName", "PostToolUse"))
    conv_id = str(payload.get("conversationId", ""))
    ws_list = payload.get("workspacePaths") or []
    workspace = str(ws_list[0]) if ws_list else str(payload.get("cwd", ""))

    try:
        global_path = resolve_global_state_path()
        update_state_file(global_path, workspace, conv_id, event_name, payload, is_global=True)

        tmp_path = Path(tempfile.gettempdir()) / "agent-office-live.json"
        if tmp_path != global_path:
            update_state_file(tmp_path, workspace, conv_id, event_name, payload, is_global=True)

        if workspace:
            office_dir = Path(workspace) / ".office"
            if office_dir.is_dir():
                update_state_file(office_dir / "state.json", workspace, conv_id, event_name, payload, is_global=False)
    except Exception:
        pass

    print(json.dumps(stdout_for(event_name)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
