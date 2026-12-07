/**
 * Live Antigravity Chat Transcript Reader for Agent Office MCP App.
 * Reads official ~/.gemini/antigravity/brain/<id>/.system_generated/logs/transcript.jsonl
 * strictly read-only, filtering user conversations and matching by active workspace.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';

const BRAIN_ROOT = join(homedir(), '.gemini', 'antigravity', 'brain');
const SCAN_LIMIT = 45;
const MAX_CONVERSATIONS = 16;
const MAX_MESSAGES = 45;
const MAX_TEXT_CHARS = 1800;

function extractUserRequest(raw) {
  const txt = String(raw || '');
  const m = txt.match(/<USER_REQUEST>\s*([\s\S]*?)\s*<\/USER_REQUEST>/);
  if (m) return m[1].trim();
  return txt
    .replace(/<CONTEXT_SUMMARY>[\s\S]*?<\/CONTEXT_SUMMARY>/g, '')
    .replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/g, '')
    .trim();
}

function fmtClock(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function countOccurrences(haystack, needle, cap = 30) {
  if (!needle || !haystack) return 0;
  let count = 0;
  let pos = 0;
  while (count < cap) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    count++;
    pos = idx + needle.length;
  }
  return count;
}

function readWorkspaceConvId(workspace) {
  if (!workspace) return '';
  try {
    const p = join(workspace, '.office', 'state.json');
    if (existsSync(p)) {
      const data = JSON.parse(readFileSync(p, 'utf-8'));
      if (data.conversationId) return String(data.conversationId);
    }
  } catch {}
  try {
    const globalP = join(homedir(), '.gemini', 'antigravity', 'plugin_data', 'agent-office', 'live_state.json');
    if (existsSync(globalP)) {
      const g = JSON.parse(readFileSync(globalP, 'utf-8'));
      const b = g?.byWorkspace?.[workspace];
      if (b?.conversationId) return String(b.conversationId);
      if (g?.workspace === workspace && g?.conversationId) return String(g.conversationId);
    }
  } catch {}
  return '';
}

function listRecentConversations(workspace = '') {
  if (!existsSync(BRAIN_ROOT)) return [];
  const rawDirs = [];
  let dirs = [];
  try {
    dirs = readdirSync(BRAIN_ROOT, { withFileTypes: true });
  } catch {
    return [];
  }

  for (const d of dirs) {
    if (!d.isDirectory() || d.name.startsWith('.')) continue;
    const logPath = join(BRAIN_ROOT, d.name, '.system_generated', 'logs', 'transcript.jsonl');
    if (!existsSync(logPath)) continue;
    try {
      const st = statSync(logPath);
      if (st.size < 20) continue;
      rawDirs.push({ id: d.name, logPath, mtimeMs: st.mtimeMs });
    } catch {
      // skip unreadable
    }
  }

  rawDirs.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const candidates = rawDirs.slice(0, SCAN_LIMIT);

  const wsNorm = String(workspace || '').replace(/\/+$/, '');
  const wsBase = wsNorm ? basename(wsNorm) : '';
  const stateConvId = readWorkspaceConvId(wsNorm);
  const results = [];

  for (const it of candidates) {
    let raw = '';
    try {
      raw = readFileSync(it.logPath, 'utf-8');
    } catch {
      continue;
    }
    // Skip internal subagent logs that have no explicit user prompt
    if (!raw.includes('"USER_EXPLICIT"')) continue;

    let label = it.id.slice(0, 8);
    const lines = raw.split('\n').filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i].includes('"USER_INPUT"')) continue;
      try {
        const rec = JSON.parse(lines[i]);
        if (rec.type === 'USER_INPUT' && rec.source === 'USER_EXPLICIT') {
          const text = extractUserRequest(rec.content);
          if (text) {
            label = text.replace(/\s+/g, ' ').slice(0, 50);
            break;
          }
        }
      } catch {
        // ignore malformed line
      }
    }

    // Score match against selected workspace: Tier 3 exact state.json convId, Tier 2 strong path, Tier 1 path mention
    let wsTier = 0;
    if (stateConvId && it.id === stateConvId) {
      wsTier = 3;
    } else if (wsNorm) {
      const exactHits = countOccurrences(raw, wsNorm, 40);
      const segHits = wsBase ? countOccurrences(raw, `/${wsBase}/`, 40) : 0;
      if (exactHits >= 3 || segHits >= 5) wsTier = 2;
      else if (exactHits >= 1 || segHits >= 2) wsTier = 1;
    }

    results.push({
      id: it.id,
      label,
      mtimeMs: it.mtimeMs,
      updatedAt: new Date(it.mtimeMs).toISOString(),
      clock: fmtClock(new Date(it.mtimeMs).toISOString()),
      matchesWorkspace: wsTier > 0,
      wsTier,
    });
  }

  // Sort primary workspace conversations (tier 2 -> tier 1 -> others), newest first within each tier
  results.sort((a, b) => {
    if (a.wsTier !== b.wsTier) return b.wsTier - a.wsTier;
    return b.mtimeMs - a.mtimeMs;
  });

  return results.slice(0, MAX_CONVERSATIONS).map(({ mtimeMs, wsTier, ...rest }) => rest);
}

export function readChatSnapshot(requestedId = '', workspace = '') {
  const conversations = listRecentConversations(workspace);
  const envId = process.env.ANTIGRAVITY_CONVERSATION_ID || '';
  const fallbackId = requestedId || envId;

  if (!conversations.length && fallbackId) {
    const p = join(BRAIN_ROOT, fallbackId, '.system_generated', 'logs', 'transcript.jsonl');
    if (existsSync(p)) {
      const st = statSync(p);
      conversations.push({
        id: fallbackId,
        label: 'Active Conversation',
        updatedAt: new Date(st.mtimeMs).toISOString(),
        clock: fmtClock(new Date(st.mtimeMs).toISOString()),
        matchesWorkspace: true,
      });
    }
  }

  if (!conversations.length) {
    return {
      conversations: [],
      activeId: '',
      activeModel: '',
      workspaceName: workspace ? basename(workspace) : '',
      workspaceMatched: false,
      messages: [],
      totalMessages: 0,
      updatedAt: new Date().toISOString(),
    };
  }

  const matchedConv = conversations.find((c) => c.matchesWorkspace);
  let activeId = requestedId;
  if (!activeId || !conversations.some((c) => c.id === activeId)) {
    if (workspace && matchedConv) {
      activeId = matchedConv.id;
    } else if (!workspace && conversations.some((c) => c.id === envId)) {
      activeId = envId;
    } else {
      activeId = conversations[0].id;
    }
  }

  const selectedMeta = conversations.find((c) => c.id === activeId);
  const logPath = join(BRAIN_ROOT, activeId, '.system_generated', 'logs', 'transcript.jsonl');
  const messages = [];
  let activeModel = '';

  try {
    const lines = readFileSync(logPath, 'utf-8').split('\n').filter(Boolean);
    for (const line of lines) {
      if (!line.includes('"USER_INPUT"') && !line.includes('"PLANNER_RESPONSE"')) continue;
      let rec;
      try {
        rec = JSON.parse(line);
      } catch {
        continue;
      }

      if (rec.type === 'USER_INPUT' && rec.source === 'USER_EXPLICIT') {
        const text = extractUserRequest(rec.content);
        if (!text) continue;
        messages.push({
          step: String(rec.step_index || messages.length),
          role: 'user',
          text: text.length > MAX_TEXT_CHARS ? `${text.slice(0, MAX_TEXT_CHARS)}…` : text,
          time: fmtClock(rec.created_at),
          model: '',
          toolCount: 0,
        });
      } else if (rec.type === 'PLANNER_RESPONSE' && rec.source === 'MODEL') {
        if (rec.model) activeModel = String(rec.model);
        const text = String(rec.content || '').trim();
        if (!text) continue;
        messages.push({
          step: String(rec.step_index || messages.length),
          role: 'agent',
          text: text.length > MAX_TEXT_CHARS ? `${text.slice(0, MAX_TEXT_CHARS)}…` : text,
          time: fmtClock(rec.created_at),
          model: String(rec.model || ''),
          toolCount: Array.isArray(rec.tool_calls) ? rec.tool_calls.length : 0,
        });
      }
    }
  } catch {
    // return partial/empty gracefully
  }

  return {
    conversations,
    activeId,
    activeModel,
    workspaceName: workspace ? basename(workspace) : '',
    workspaceMatched: Boolean(selectedMeta?.matchesWorkspace),
    messages: messages.slice(-MAX_MESSAGES),
    totalMessages: messages.length,
    updatedAt: new Date().toISOString(),
  };
}
