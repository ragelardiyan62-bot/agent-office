#!/usr/bin/env node
/**
 * Agent Office — Native Antigravity MCP App Server (v0.5.0).
 * Exposes the 3D Block Man Agent Office directly inside Antigravity's
 * side pane (aux_pane), left sidebar (global), and inline conversation view
 * using MCP Apps (SEP-1865) + com.google.antigravity/ui entrypoints.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  RESOURCE_MIME_TYPE,
  registerAppResource,
  registerAppTool,
} from '@modelcontextprotocol/ext-apps/server';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import {
  COLUMNS,
  addBoardTask,
  buildSnapshot,
  moveBoardTask,
} from './office-store.mjs';
import { readChatSnapshot } from './chat-store.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const APP_URI = 'ui://agent-office/app.html';
const DIST_HTML = existsSync(join(__dirname, 'agent-office-app.html'))
  ? join(__dirname, 'agent-office-app.html')
  : join(__dirname, 'dist', 'agent-office-app.html');

// Parse --data_dir=... CLI flag passed from mcp_config.json (${PLUGIN_DATA})
const dataDirArg = process.argv.find((a) => a.startsWith('--data_dir='));
const DATA_DIR = dataDirArg ? dataDirArg.slice('--data_dir='.length) : (process.env.PLUGIN_DATA || '');

const server = new McpServer({
  name: 'agent-office',
  version: '1.0.0',
});

// 1. UI HTML Resource (read fresh on open so rebuilds take effect immediately)
registerAppResource(
  server,
  'Agent Office 3D App',
  APP_URI,
  {
    description: 'Interactive 3D Block Man Agent Office UI',
    mimeType: RESOURCE_MIME_TYPE,
    _meta: { ui: { prefersBorder: false } },
  },
  async () => {
    const htmlPath = process.env.AGENT_OFFICE_APP_HTML || DIST_HTML;
    const html = existsSync(htmlPath)
      ? readFileSync(htmlPath, 'utf-8')
      : '<!doctype html><html><body><p>Run npm run build in mcp-app/ to generate dist/agent-office-app.html</p></body></html>';
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: { ui: { prefersBorder: false } },
        },
      ],
    };
  },
);

function summarizeForModel(snap) {
  const tasks = snap.tasks || [];
  const done = tasks.filter((t) => t.done || t.column === 'Done').length;
  const waiting = tasks.filter((t) => t.column === 'Waiting CEO').length;
  const alerts = (snap.telemetry?.metrics?.loopAlerts || []).length;
  return [
    `Agent Office opened for "${snap.profile?.name || 'Preview'}" (${snap.profile?.mode || 'hybrid'} mode).`,
    `Tasks: ${done}/${tasks.length} Done, ${waiting} Waiting CEO.`,
    alerts ? `Loop Alerts active: ${alerts}.` : '',
  ].filter(Boolean).join(' ');
}

// 2. Main User/Model Entrypoint Tool (Side Pane + Left Sidebar Global + Inline)
registerAppTool(
  server,
  'open_agent_office',
  {
    title: 'Agent Office',
    description: 'Open the interactive 3D Block Man Agent Office showing live team roles, equipped skills, Kanban whiteboard (.office/BOARD.md), CEO approval gates, project memory/lessons, and OTel telemetry.',
    inputSchema: z.object({
      workspace: z.string().optional().describe('Optional absolute workspace path containing .office/'),
    }),
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: 'Agent Office' },
          { type: 'global', title: 'Agent Office' },
        ],
      },
    },
  },
  async ({ workspace } = {}) => {
    const snap = buildSnapshot(workspace || '', DATA_DIR);
    return {
      content: [{ type: 'text', text: summarizeForModel(snap) }],
      structuredContent: snap,
    };
  },
);

// 3. App-Only Tool: Live Snapshot Polling (hidden from model)
registerAppTool(
  server,
  'office_get_snapshot',
  {
    title: 'Get Agent Office Snapshot',
    description: 'Internal app-only tool to refresh live .office/ state and telemetry.',
    inputSchema: z.object({
      workspace: z.string().optional(),
    }),
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ workspace } = {}) => {
    const snap = buildSnapshot(workspace || '', DATA_DIR);
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: snap,
    };
  },
);

// 4. App-Only Tool: Move Task Column in .office/BOARD.md
registerAppTool(
  server,
  'office_move_task',
  {
    title: 'Move Board Task',
    description: 'Internal app-only tool to move a task column in .office/BOARD.md.',
    inputSchema: z.object({
      workspace: z.string(),
      id: z.string(),
      column: z.enum(COLUMNS),
    }),
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ workspace, id, column }) => {
    const snap = moveBoardTask(workspace, id, column, DATA_DIR);
    return {
      content: [{ type: 'text', text: `Moved ${id} to ${column}` }],
      structuredContent: snap,
    };
  },
);

// 5. App-Only Tool: Add Task to .office/BOARD.md
registerAppTool(
  server,
  'office_add_task',
  {
    title: 'Add Board Task',
    description: 'Internal app-only tool to add a new task to .office/BOARD.md.',
    inputSchema: z.object({
      workspace: z.string(),
      title: z.string(),
      owner: z.string().optional(),
      div: z.enum(['core', 'web', 'creative', 'research']).optional(),
      column: z.enum(COLUMNS).optional(),
    }),
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ workspace, title, owner, div, column }) => {
    const snap = addBoardTask(workspace, { title, owner, div, column }, DATA_DIR);
    return {
      content: [{ type: 'text', text: `Added task "${title}"` }],
      structuredContent: snap,
    };
  },
);

// 6. App-Only Tool: Live Chat Transcript Viewer (read-only from Antigravity transcript.jsonl)
registerAppTool(
  server,
  'office_get_chat',
  {
    title: 'Get Live Chat Transcript',
    description: 'Internal app-only tool to read recent User/Agent chat messages and active model from local Antigravity transcripts.',
    inputSchema: z.object({
      conversationId: z.string().optional(),
      workspace: z.string().optional(),
    }),
    _meta: { ui: { visibility: ['app'] } },
  },
  async ({ conversationId, workspace } = {}) => {
    const chat = readChatSnapshot(conversationId || '', workspace || '');
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: chat,
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
