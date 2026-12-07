/**
 * Builds both self-contained artifacts for Agent Office MCP App:
 * 1. mcp-app/dist/agent-office-app.html — 100% offline Three.js + MCP Apps SDK single-file UI
 * 2. mcp-app/dist/server.mjs — zero-dependency bundled Node ESM MCP server (no npm install needed for end users!)
 */
import * as esbuild from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = join(__dirname, 'dist');
mkdirSync(distDir, { recursive: true });

// 1. Bundle browser UI into single-file HTML
const uiResult = await esbuild.build({
  entryPoints: [join(__dirname, 'src', 'client.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2022'],
  write: false,
  platform: 'browser',
});

const jsBundle = uiResult.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const css = readFileSync(join(__dirname, 'src', 'styles.css'), 'utf-8');
const html = readFileSync(join(__dirname, 'src', 'template.html'), 'utf-8')
  .replace('/*__INLINE_CSS__*/', () => css)
  .replace('/*__INLINE_JS__*/', () => jsBundle);

const htmlOutPath = join(distDir, 'agent-office-app.html');
writeFileSync(htmlOutPath, html, 'utf-8');
const htmlKb = (Buffer.byteLength(html, 'utf-8') / 1024).toFixed(1);
console.log(`[agent-office-mcp-app] built ${htmlOutPath} (${htmlKb} KiB)`);

// 2. Bundle Node MCP server into standalone ESM (zero runtime node_modules needed!)
const srvOutPath = join(distDir, 'server.mjs');
await esbuild.build({
  entryPoints: [join(__dirname, 'server.mjs')],
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'node',
  target: ['node18'],
  outfile: srvOutPath,
  banner: {
    js: 'import { createRequire as __aoCreateRequire } from "node:module"; const require = __aoCreateRequire(import.meta.url);',
  },
});
const srvKb = (Buffer.byteLength(readFileSync(srvOutPath, 'utf-8'), 'utf-8') / 1024).toFixed(1);
console.log(`[agent-office-mcp-app] built ${srvOutPath} (${srvKb} KiB)`);
