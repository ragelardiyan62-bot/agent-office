/**
 * Agent Office — Shared Workspace & .office/ Data Store.
 * Used by the native Antigravity MCP App server (mcp-app/server.mjs).
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const PLUGIN_ROOT = existsSync(join(__dirname, '..', 'plugin.json'))
  ? resolve(__dirname, '..')
  : resolve(__dirname, '..', '..');
export const COLUMNS = ['Waiting CEO', 'In Progress', 'In Review', 'Backlog', 'Done'];

function safeRead(path, maxBytes = 128 * 1024) {
  try {
    if (!existsSync(path)) return null;
    const st = statSync(path);
    if (st.size > maxBytes) return null;
    return readFileSync(path, 'utf-8');
  } catch {
    return null;
  }
}

function safeJson(path) {
  const txt = safeRead(path);
  if (!txt) return null;
  try {
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

export function readGlobalLiveState(dataDir = '') {
  const candidates = [];
  if (dataDir) candidates.push(join(dataDir, 'live_state.json'));
  if (process.env.PLUGIN_DATA) candidates.push(join(process.env.PLUGIN_DATA, 'live_state.json'));
  candidates.push(join(tmpdir(), 'agent-office-live.json'));

  let best = null;
  let bestTime = 0;
  for (const p of candidates) {
    const data = safeJson(p);
    if (!data) continue;
    const t = Date.parse(data.updatedAt || '') || 0;
    if (t >= bestTime) {
      best = data;
      bestTime = t;
    }
  }
  return best;
}

function isEphemeralDir(resolved) {
  const t = resolve(tmpdir());
  return (
    resolved.startsWith('/tmp/') ||
    resolved.startsWith('/private/tmp/') ||
    resolved.startsWith('/var/folders/') ||
    resolved.startsWith(`${t}/`)
  );
}

export function discoverWorkspaces(liveState, extraWs = '') {
  const found = new Map();
  const addDir = (dir, requireOffice = false) => {
    if (!dir) return;
    try {
      const resolved = resolve(dir);
      if (isEphemeralDir(resolved)) return;
      if (!existsSync(resolved)) return;
      const hasOffice = existsSync(join(resolved, '.office'));
      if (requireOffice && !hasOffice) return;
      if (!found.has(resolved)) {
        found.set(resolved, {
          path: resolved,
          name: hasOffice ? basename(resolved) : `${basename(resolved)} (Live)`,
          hasOffice,
        });
      }
    } catch {}
  };

  if (extraWs) addDir(extraWs, false);
  if (liveState?.workspace) addDir(liveState.workspace, false);
  if (Array.isArray(liveState?.knownWorkspaces)) {
    for (const kw of liveState.knownWorkspaces) addDir(kw, false);
  }
  if (liveState?.byWorkspace && typeof liveState.byWorkspace === 'object') {
    for (const kw of Object.keys(liveState.byWorkspace)) addDir(kw, false);
  }
  if (process.env.OFFICE_WORKSPACE) addDir(process.env.OFFICE_WORKSPACE, false);
  addDir(PLUGIN_ROOT, true);

  const scratchRoot = join(homedir(), '.gemini', 'antigravity', 'scratch');
  try {
    if (existsSync(scratchRoot)) {
      for (const entry of readdirSync(scratchRoot, { withFileTypes: true })) {
        if (entry.isDirectory()) addDir(join(scratchRoot, entry.name), true);
      }
    }
  } catch {}

  return [...found.values()];
}

export function parseBoard(md) {
  const tasks = [];
  if (!md) return tasks;
  let currentCol = 'Backlog';
  for (const rawLine of md.split(/\r?\n/)) {
    const hMatch = /^##\s+(.+?)\s*$/.exec(rawLine);
    if (hMatch) {
      const col = COLUMNS.find((c) => c.toLowerCase() === hMatch[1].toLowerCase());
      if (col) currentCol = col;
      continue;
    }
    const tMatch = /^-\s+\[([ xX])\]\s+\*\*([^*]+)\*\*\s*\|\s*([^|]+?)(?:\s*\|\s*Owner:\s*`?([^`|]+)`?)?(?:\s*\|\s*AC:\s*(.+))?$/.exec(rawLine.trim());
    if (tMatch) {
      const done = tMatch[1].toLowerCase() === 'x' || currentCol === 'Done';
      const id = tMatch[2].trim();
      const title = tMatch[3].trim();
      const owner = (tMatch[4] || 'office-pm').trim();
      const ac = (tMatch[5] || '').trim();
      const isCreativeOwner = owner === 'office-ui-designer' || owner === 'office-animator';
      const div = id.startsWith('R-') ? 'research' : (id.startsWith('C-') || isCreativeOwner) ? 'creative' : id.startsWith('T-') ? 'web' : 'core';
      tasks.push({ id, title, owner, ac, column: currentCol, done, div });
    }
  }
  return tasks;
}

function serializeBoardMove(md, taskId, nextColumn) {
  const lines = md.split(/\r?\n/);
  let extracted = null;
  const kept = [];
  for (const line of lines) {
    const m = /^-\s+\[[ xX]\]\s+\*\*([^*]+)\*\*\s*\|/.exec(line.trim());
    if (m && m[1].trim() === taskId && !extracted) {
      const box = nextColumn === 'Done' ? 'x' : ' ';
      extracted = line.replace(/^(\s*-\s+\[)[ xX](\])/, `$1${box}$2`);
      continue;
    }
    kept.push(line);
  }
  if (!extracted) return md;

  const out = [];
  let inserted = false;
  for (let i = 0; i < kept.length; i++) {
    out.push(kept[i]);
    const hMatch = /^##\s+(.+?)\s*$/.exec(kept[i]);
    if (hMatch && hMatch[1].trim().toLowerCase() === nextColumn.toLowerCase()) {
      if (i + 1 < kept.length && /^-\s+_\(none\)_\s*$/.test(kept[i + 1].trim())) i++;
      out.push(extracted);
      inserted = true;
    }
  }
  if (!inserted) out.push('', `## ${nextColumn}`, extracted);
  return out.join('\n');
}

function serializeBoardAdd(md, { id, title, owner, ac, column }) {
  const targetCol = COLUMNS.includes(column) ? column : 'Backlog';
  const box = targetCol === 'Done' ? 'x' : ' ';
  const newLine = `- [${box}] **${id}** | ${title} | Owner: \`${owner}\` | AC: ${ac || 'Added from Agent Office App'}`;
  const lines = (md || '# Office Kanban Board\n').split(/\r?\n/);
  const out = [];
  let inserted = false;
  for (let i = 0; i < lines.length; i++) {
    out.push(lines[i]);
    const hMatch = /^##\s+(.+?)\s*$/.exec(lines[i]);
    if (hMatch && hMatch[1].trim().toLowerCase() === targetCol.toLowerCase()) {
      if (i + 1 < lines.length && /^-\s+_\(none\)_\s*$/.test(lines[i + 1].trim())) i++;
      out.push(newLine);
      inserted = true;
    }
  }
  if (!inserted) out.push('', `## ${targetCol}`, newLine);
  return out.join('\n');
}

function listSkillsInDir(dir) {
  const out = [];
  if (!dir || !existsSync(dir)) return out;
  try {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      if (existsSync(join(dir, entry.name, 'SKILL.md'))) {
        out.push(entry.name);
      }
    }
  } catch {}
  return out;
}

function discoverInstalledSkills(workspace = '') {
  const set = new Set();
  const home = homedir();
  const roots = [
    join(PLUGIN_ROOT, 'skills'),
    join(home, '.gemini', 'config', 'skills'),
    join(home, '.agents', 'skills'),
  ];
  if (workspace) {
    roots.push(join(workspace, '.agents', 'skills'));
    roots.push(join(workspace, '.gemini', 'skills'));
  }
  for (const r of roots) {
    for (const name of listSkillsInDir(r)) set.add(name);
  }
  return set;
}

function parseSkillTokens(raw) {
  if (!raw) return [];
  const cleaned = String(raw).trim();
  if (!cleaned || /^_?\(none\)_?$|^[-—]+$|^none$/i.test(cleaned)) return [];
  return cleaned
    .split(',')
    .map((s) => s.replace(/`/g, '').replace(/^_+|_+$/g, '').trim())
    .filter((s) => s && !/^\(none\)$|^none$|^[-—]+$/i.test(s));
}

function mergeSkillStrings(baseRaw, extraRaw, filterBaseSet = null) {
  const seen = new Set();
  const merged = [];
  for (const tok of parseSkillTokens(baseRaw)) {
    if (filterBaseSet && !filterBaseSet.has(tok)) continue;
    const key = tok.toLowerCase();
    if (!seen.has(key)) { seen.add(key); merged.push(tok); }
  }
  for (const tok of parseSkillTokens(extraRaw)) {
    const key = tok.toLowerCase();
    if (!seen.has(key)) { seen.add(key); merged.push(tok); }
  }
  return merged.length ? merged.join(', ') : '_(none)_';
}

function buildMergedRoster(projectRoster, workspace = '') {
  const installed = discoverInstalledSkills(workspace);
  const templateMd = safeRead(join(PLUGIN_ROOT, 'templates', 'PROJECT_PROFILE.md'));
  const defaultRoster = parseProfile(templateMd).roster;
  const projMap = new Map((projectRoster || []).map((r) => [r.id, r]));
  const merged = [];
  const seenIds = new Set();

  for (const defRow of defaultRoster) {
    seenIds.add(defRow.id);
    const pr = projMap.get(defRow.id);
    merged.push({
      id: defRow.id,
      division: pr?.division || defRow.division,
      status: pr?.status || defRow.status,
      builtIn: mergeSkillStrings(defRow.builtIn, pr?.builtIn || '', null),
      externalSkills: mergeSkillStrings(defRow.externalSkills, pr?.externalSkills || '', installed),
    });
  }

  // Keep any project-specific dynamic hires listed in PROJECT_PROFILE.md
  for (const pr of (projectRoster || [])) {
    if (seenIds.has(pr.id)) continue;
    seenIds.add(pr.id);
    merged.push(pr);
  }
  return { roster: merged, installedSkills: [...installed].sort() };
}

function parseProfile(md) {
  const profile = { name: '', mode: 'hybrid', goal: '', roster: [] };
  if (!md) return profile;
  const nameM = /\*\*Project Name:\*\*\s*(.+)/.exec(md);
  const modeM = /\*\*Mode:\*\*\s*`?(web|creative|research|hybrid)`?/i.exec(md);
  const goalM = /\*\*One-Line Goal:\*\*\s*(.+)/.exec(md);
  if (nameM) profile.name = nameM[1].trim();
  if (modeM) profile.mode = modeM[1].toLowerCase();
  if (goalM) profile.goal = goalM[1].trim();

  for (const line of md.split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) continue;
    const cols = line.split('|').map((c) => c.trim()).filter(Boolean);
    if (cols.length >= 4 && cols[0].startsWith('`office-')) {
      profile.roster.push({
        id: cols[0].replace(/`/g, ''),
        division: cols[1],
        status: cols[2],
        builtIn: cols[3],
        externalSkills: cols[4] || '_(none)_',
      });
    }
  }
  return profile;
}

function parseBibtex(bib) {
  if (!bib) return { count: 0, entries: [] };
  const entries = [];
  const re = /@\w+\{([^,\s]+),([\s\S]*?)\n\}/g;
  let m;
  while ((m = re.exec(bib)) !== null && entries.length < 30) {
    const key = m[1];
    const body = m[2];
    const titleM = /title\s*=\s*[\{"]([^\}"]+)/i.exec(body);
    const yearM = /year\s*=\s*[\{"]?(\d{4})/i.exec(body);
    const doiM = /(doi|eprint|url)\s*=\s*[\{"]([^\}"]+)/i.exec(body);
    entries.push({
      key,
      title: titleM ? titleM[1].trim() : key,
      year: yearM ? yearM[1] : '',
      verified: Boolean(doiM),
      source: doiM ? doiM[2].trim() : '',
    });
  }
  return { count: entries.length, entries };
}

export function buildSnapshot(requestedWorkspace = '', dataDir = '') {
  const liveState = readGlobalLiveState(dataDir);
  const workspaces = discoverWorkspaces(liveState, requestedWorkspace);

  let activeWs = null;
  if (requestedWorkspace && workspaces.some((w) => w.path === resolve(requestedWorkspace))) {
    activeWs = resolve(requestedWorkspace);
  } else if (liveState?.workspace && workspaces.some((w) => w.path === resolve(liveState.workspace))) {
    activeWs = resolve(liveState.workspace);
  } else if (workspaces.length > 0) {
    activeWs = workspaces[0].path;
  }

  if (!activeWs) {
    const { roster, installedSkills } = buildMergedRoster([], '');
    return {
      isDemo: true,
      hasOffice: false,
      workspace: null,
      workspaces: [],
      profile: {
        name: 'Agent Office (Preview)',
        mode: 'hybrid',
        goal: 'Run office-kickoff to connect .office/',
        roster,
        installedSkills,
      },
      tasks: [],
      memoryMd: 'Belum ada workspace dengan folder `.office/`. Jalankan skill `office-kickoff`.',
      decisionsMd: '',
      lessonsMd: '',
      resultsMd: null,
      peerReviewMd: null,
      citations: { count: 0, entries: [] },
      telemetry: liveState || { updatedAt: null, agents: {}, metrics: {}, events: [] },
    };
  }

  const officeDir = join(activeWs, '.office');
  const hasOffice = existsSync(officeDir);
  const profileMd = hasOffice ? safeRead(join(officeDir, 'PROJECT_PROFILE.md')) : null;
  const boardMd = hasOffice ? safeRead(join(officeDir, 'BOARD.md')) : null;
  const memoryMd = hasOffice
    ? (safeRead(join(officeDir, 'MEMORY.md')) || '')
    : 'Project ini aktif secara live memakai Agent Office, namun belum memiliki folder `.office/`.\n\nJalankan skill `office-kickoff` di chat project ini untuk mengaktifkan Papan Tulis Kanban (`BOARD.md`), Memori 3-Tier (`MEMORY.md` / `LESSONS.md`), dan `PROJECT_PROFILE.md`.';
  const decisionsMd = hasOffice ? (safeRead(join(officeDir, 'DECISIONS.md')) || '') : '';
  const lessonsMd = hasOffice ? (safeRead(join(officeDir, 'LESSONS.md')) || '') : '';
  const wsState = hasOffice ? safeJson(join(officeDir, 'state.json')) : null;

  const resultsMd = safeRead(join(activeWs, 'experiments', 'RESULTS_SUMMARY.md'));
  const peerReviewMd = safeRead(join(activeWs, 'research', 'PEER_REVIEW.md'));
  const bibMd = safeRead(join(activeWs, 'references.bib')) || safeRead(join(activeWs, 'manuscript', 'references.bib'));

  const emptyTelemetry = { updatedAt: null, agents: {}, metrics: {}, events: [] };
  const byWsState = liveState?.byWorkspace?.[activeWs] || null;
  const liveMatchesWs = Boolean(liveState?.workspace && resolve(liveState.workspace) === activeWs);
  let telemetry = wsState || byWsState || (liveMatchesWs ? liveState : emptyTelemetry);
  if (wsState && byWsState) {
    const tWs = Date.parse(wsState.updatedAt || '') || 0;
    const tBy = Date.parse(byWsState.updatedAt || '') || 0;
    telemetry = tBy > tWs ? byWsState : wsState;
  } else if (wsState && liveMatchesWs) {
    const tWs = Date.parse(wsState.updatedAt || '') || 0;
    const tGl = Date.parse(liveState.updatedAt || '') || 0;
    telemetry = tGl > tWs ? liveState : wsState;
  }

  const profile = parseProfile(profileMd);
  if (!profile.name) profile.name = basename(activeWs);
  const { roster, installedSkills } = buildMergedRoster(profile.roster, activeWs);
  profile.roster = roster;
  profile.installedSkills = installedSkills;

  return {
    isDemo: false,
    hasOffice,
    workspace: activeWs,
    workspaces,
    profile,
    tasks: parseBoard(boardMd),
    memoryMd,
    decisionsMd,
    lessonsMd,
    resultsMd,
    peerReviewMd,
    citations: parseBibtex(bibMd),
    telemetry,
  };
}

export function moveBoardTask(workspace, taskId, column, dataDir = '') {
  const liveState = readGlobalLiveState(dataDir);
  const ws = resolve(workspace || '');
  const allowed = discoverWorkspaces(liveState, ws).some((w) => w.path === ws && w.hasOffice);
  if (!allowed || !taskId || !COLUMNS.includes(column)) {
    throw new Error('Invalid workspace (missing .office/), task ID, or target column');
  }
  const boardPath = join(ws, '.office', 'BOARD.md');
  const current = safeRead(boardPath);
  if (!current) throw new Error('BOARD.md not found in workspace');
  writeFileSync(boardPath, serializeBoardMove(current, taskId.trim(), column), 'utf-8');
  return buildSnapshot(ws, dataDir);
}

export function addBoardTask(workspace, { title, owner = 'office-pm', div = 'core', column = 'In Progress' }, dataDir = '') {
  const liveState = readGlobalLiveState(dataDir);
  const ws = resolve(workspace || '');
  const allowed = discoverWorkspaces(liveState, ws).some((w) => w.path === ws && w.hasOffice);
  const cleanTitle = String(title || '').replace(/[\r\n]+/g, ' ').replace(/\|/g, '/').trim().slice(0, 160);
  if (!allowed || !cleanTitle) throw new Error('Workspace belum memiliki .office/ (jalankan office-kickoff dulu) atau judul kosong');

  const boardPath = join(ws, '.office', 'BOARD.md');
  const current = safeRead(boardPath) || '# Office Kanban Board\n';
  const existing = parseBoard(current);
  const prefix = div === 'research' ? 'R' : div === 'creative' ? 'C' : div === 'web' ? 'T' : 'H';
  let maxNum = 0;
  for (const t of existing) {
    const m = new RegExp(`^${prefix}-(\\d+)`, 'i').exec(t.id);
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  const id = `${prefix}-${String(maxNum + 1).padStart(2, '0')}`;
  writeFileSync(boardPath, serializeBoardAdd(current, { id, title: cleanTitle, owner, column }), 'utf-8');
  return buildSnapshot(ws, dataDir);
}
