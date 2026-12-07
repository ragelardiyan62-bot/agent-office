/**
 * Agent Office — Cozy Voxel Studio v2 (Native Antigravity 3D MCP App, v0.6.0).
 *
 * Features:
 * - 4 Divisions (Core HQ, Web Studio, Motion & Creative Studio, Research Lab) — 13 built-in roles + dynamic hires
 * - Procedural Canvas Textures (wood planks, studio tiles, dark creative mat, woven lab carpet,
 *   code/timeline/wireframe/chart monitor screens, and 3D floor signage) — 100% offline!
 * - Smart Standby & Anti-Crowding: inactive divisions go Off-Site (WFH); idle active agents
 *   distribute across Coffee Lounge (max 4), Reading Nook (max 2), and Stay-at-Desk Relax!
 * - True Seated 3D Block Man pose, 3D headphones, books, coffee mugs, Studio Softbox lamp,
 *   clickable Motion Storyboard Wall, Employee Profile cards, OTel Loop Detector, and two-way chat actions.
 */
import * as THREE from 'three';
import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';

const POLL_MS = 2800;
const BOARD_COLUMNS = ['Backlog', 'In Progress', 'In Review', 'Waiting CEO', 'Done'];
const MAX_LOUNGE_AGENTS = 4;
const MAX_NOOK_AGENTS = 2;
const $ = (id) => document.getElementById(id);

const stage = $('stage3d');
const canvas = $('office3dCanvas');
const labelLayer = $('labelLayer');
const tooltip = $('tooltip3d');
const drawer = $('inspectorDrawer');

// ===========================================================================
// MCP APPS SDK HOST BRIDGE
// ===========================================================================
const mcpApp = new App({ name: 'Agent Office', version: '0.6.4' }, {});
let hostCanMessage = false;
let inFlightPoll = false;
let inFlightChatPoll = false;

const ui = {
  workspace: '',
  snap: null,
  chat: null,
  chatConvId: '',
  chatFeedSig: '',
  chatTarget: 'coordinator',
  chatModelTier: 'auto',
  timeOfDay: 'day',
  drawerOpen: false,
  selectedType: null,
  selectedId: null,
  hovered: null,
  manualOverrides: {},
  empTaskFilter: 'all',
  toastMsg: '',
  toastTimer: null,
};

const FURNITURE_FOCUS = {
  whiteboard: { x: -0.8, y: 1.5, z: -5.8, radius: 19.5 },
  bookshelf: { x: 2.8, y: 1.2, z: -5.5, radius: 19.5 },
  ceo_desk: { x: -4.6, y: 1.0, z: -4.1, radius: 19.5 },
  coffee: { x: 8.6, y: 0.9, z: -4.2, radius: 20.5 },
  server: { x: -11.4, y: 1.2, z: 5.2, radius: 19.5 },
  creative: { x: 0.0, y: 1.1, z: 4.5, radius: 19.5 },
  lab: { x: 10.6, y: 1.1, z: 4.8, radius: 20.0 },
};

// All 13 Built-In Roles Across 4 Divisions (v0.6.0)
const ROLE_BLUEPRINT = [
  // Core HQ (Back-Left)
  { id: 'office-pm', name: 'PM / Chief', title: 'Chief of Staff & Project Manager', div: 'core', desk: [-11.0, -4.1], hair: 0x1e293b, shirt: 0x3b82f6, skin: 0xf6d0b1, glasses: false, headphones: false, screenKind: 'design' },
  { id: 'office-librarian', name: 'Librarian', title: 'Memory & Knowledge Keeper', div: 'core', desk: [-7.8, -4.1], hair: 0x4c1d95, shirt: 0x8b5cf6, skin: 0xfde2c4, glasses: true, headphones: false, screenKind: 'code', preferNook: true },

  // Web / App Studio (Front-Left Wing — 5 roomy desks!)
  { id: 'office-architect', name: 'Architect', title: 'Principal System Architect', div: 'web', desk: [-11.5, 2.6], hair: 0x334155, shirt: 0xf59e0b, skin: 0xf6d0b1, glasses: true, headphones: false, screenKind: 'code', preferNook: true },
  { id: 'office-builder', name: 'Builder', title: 'Full-Stack Software Engineer', div: 'web', desk: [-8.6, 2.6], hair: 0x0f172a, shirt: 0x10b981, skin: 0xeac096, glasses: false, headphones: true, screenKind: 'code' },
  { id: 'office-qa-reviewer', name: 'QA Reviewer', title: 'QA & Code Review Engineer', div: 'web', desk: [-5.7, 2.6], hair: 0x7c2d12, shirt: 0x06b6d4, skin: 0xfde2c4, glasses: false, headphones: false, screenKind: 'code' },
  { id: 'office-security', name: 'Security', title: 'AppSec & Threat Auditor', div: 'web', desk: [-9.2, 5.6], hair: 0x111827, shirt: 0xf43f5e, skin: 0xf6d0b1, glasses: true, headphones: false, screenKind: 'code' },
  { id: 'office-devops', name: 'DevOps', title: 'Release, Packaging & Bridge Eng', div: 'web', desk: [-6.1, 5.6], hair: 0x1e3a8a, shirt: 0x0ea5e9, skin: 0xeac096, glasses: false, headphones: false, screenKind: 'code' },

  // Motion & Creative Studio (Front-Center Wing!)
  { id: 'office-ui-designer', name: 'UI Designer', title: 'UI/UX & Design System Architect', div: 'creative', desk: [-1.85, 2.8], hair: 0x9d174d, shirt: 0xd946ef, skin: 0xfde2c4, glasses: false, headphones: false, screenKind: 'design' },
  { id: 'office-animator', name: 'Animator', title: 'UI Motion & Remotion Specialist', div: 'creative', desk: [1.85, 2.8], hair: 0x3b0764, shirt: 0xa855f7, skin: 0xfde2c4, glasses: false, headphones: true, screenKind: 'timeline' },

  // Research & Paper Lab (Front-Right Wing — 4 desks!)
  { id: 'office-lit-scout', name: 'Lit Scout', title: 'Literature & Citation Scout', div: 'research', desk: [5.8, 2.6], hair: 0x831843, shirt: 0xec4899, skin: 0xf6d0b1, glasses: true, headphones: false, screenKind: 'chart', preferNook: true },
  { id: 'office-analyst', name: 'Analyst', title: 'Experiment & Data Analyst', div: 'research', desk: [8.7, 2.6], hair: 0x134e4a, shirt: 0x14b8a6, skin: 0xeac096, glasses: false, headphones: false, screenKind: 'chart' },
  { id: 'office-writer', name: 'Writer', title: 'Academic Manuscript Writer', div: 'research', desk: [11.6, 2.6], hair: 0x312e81, shirt: 0x6366f1, skin: 0xfde2c4, glasses: false, headphones: false, screenKind: 'chart' },
  { id: 'office-reviewer-2', name: 'Reviewer #2', title: 'Independent Peer Reviewer', div: 'research', desk: [7.4, 5.6], hair: 0x450a0a, shirt: 0xef4444, skin: 0xf6d0b1, glasses: true, headphones: false, screenKind: 'chart' },
];

const HALL_Z = -0.5;
const WHITEBOARD_SPOT = { x: -0.8, z: -5.45, face: Math.PI };
const READING_SPOTS = [
  { x: 2.25, z: -5.25, face: Math.PI },
  { x: 3.45, z: -5.25, face: Math.PI },
];
const LOUNGE_SPOTS = [
  { x: 6.7, z: -4.2, face: 0.35 },
  { x: 8.6, z: -4.4, face: -0.15 },
  { x: 10.4, z: -4.3, face: -0.35 },
  { x: 9.2, z: -2.6, face: Math.PI * 0.9 },
];

// ===========================================================================
// PROCEDURAL CANVAS TEXTURES (100% Offline, Crisp Cozy Voxel Look)
// ===========================================================================
function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

const TEX = {
  woodWarm: makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c89e70';
    g.fillRect(0, 0, w, h);
    const plankH = 32;
    for (let y = 0; y < h; y += plankH) {
      const alt = (y / plankH) % 2 === 0;
      g.fillStyle = alt ? '#c99f72' : '#be9365';
      g.fillRect(0, y, w, plankH);
      g.fillStyle = 'rgba(82, 46, 18, 0.14)';
      g.fillRect(0, y + plankH - 2, w, 2);
      const seam = alt ? 110 : 200;
      g.fillRect(seam, y, 2, plankH);
      g.fillStyle = 'rgba(255, 240, 215, 0.08)';
      g.fillRect(0, y + 6, w, 3);
      g.fillRect(0, y + 19, w, 2);
    }
  }, 4, 2),

  woodLounge: makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b48758';
    g.fillRect(0, 0, w, h);
    const s = 32;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        g.fillStyle = ((x / s + y / s) % 2 === 0) ? '#b88b5b' : '#ab7e50';
        g.fillRect(x, y, s, s);
        g.strokeStyle = 'rgba(60, 32, 12, 0.15)';
        g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      }
    }
  }, 3, 2),

  webTiles: makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2d3a4f';
    g.fillRect(0, 0, w, h);
    const s = 64;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        g.fillStyle = ((x / s + y / s) % 2 === 0) ? '#313f55' : '#2a374b';
        g.fillRect(x, y, s, s);
        g.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        g.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      }
    }
  }, 3, 2),

  creativeFloor: makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1f1930';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(168, 85, 247, 0.14)';
    for (let i = 0; i < w; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke();
    }
    g.fillStyle = 'rgba(217, 70, 239, 0.18)';
    for (let y = 16; y < h; y += 32) {
      for (let x = 16; x < w; x += 32) {
        g.fillRect(x - 1, y - 1, 2, 2);
      }
    }
  }, 2, 2),

  labCarpet: makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#393152';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      g.fillStyle = (y % 16 === 0) ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
      g.fillRect(0, y, w, 4);
    }
    for (let x = 0; x < w; x += 12) {
      g.fillStyle = 'rgba(236, 72, 153, 0.05)';
      g.fillRect(x, 0, 2, h);
    }
  }, 3, 2),

  hallTiles: makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8b99ad';
    g.fillRect(0, 0, w, h);
    const s = 64;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        g.fillStyle = ((x / s + y / s) % 2 === 0) ? '#92a0b4' : '#8593a7';
        g.fillRect(x, y, s, s);
        g.strokeStyle = 'rgba(15, 23, 42, 0.1)';
        g.strokeRect(x, y, s, s);
      }
    }
  }, 6, 1),

  screenCode: makeCanvasTex(128, 80, (g, w, h) => {
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e293b'; g.fillRect(0, 0, 24, h);
    const cols = ['#38bdf8', '#34d399', '#f472b6', '#fbbf24', '#c084fc'];
    for (let r = 0; r < 8; r++) {
      g.fillStyle = cols[r % cols.length];
      g.fillRect(30 + (r % 3) * 8, 8 + r * 8, 30 + ((r * 19) % 52), 4);
    }
  }),

  screenTimeline: makeCanvasTex(128, 80, (g, w, h) => {
    g.fillStyle = '#140f24'; g.fillRect(0, 0, w, h);
    // Preview viewport top half
    g.fillStyle = '#24193f'; g.fillRect(8, 6, 112, 34);
    g.fillStyle = '#d946ef'; g.beginPath(); g.arc(42, 23, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#38bdf8'; g.fillRect(62, 15, 44, 7);
    g.fillStyle = '#fbbf24'; g.fillRect(62, 26, 28, 5);
    // Multi-track animation timeline bottom half
    const tracks = ['#a855f7', '#ec4899', '#38bdf8', '#22c55e'];
    tracks.forEach((c, i) => {
      g.fillStyle = '#1e1b2e'; g.fillRect(8, 45 + i * 8, 112, 5);
      g.fillStyle = c; g.fillRect(16 + i * 14, 45 + i * 8, 42 + (i % 2) * 18, 5);
    });
    // Red playhead
    g.fillStyle = '#ef4444'; g.fillRect(66, 42, 2, 34);
  }),

  screenDesign: makeCanvasTex(128, 80, (g, w, h) => {
    g.fillStyle = '#171526'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f8fafc'; g.fillRect(18, 10, 68, 60);
    g.fillStyle = '#d946ef'; g.fillRect(24, 16, 56, 14);
    g.fillStyle = '#cbd5e1'; g.fillRect(24, 35, 24, 28);
    g.fillStyle = '#94a3b8'; g.fillRect(53, 35, 27, 12);
    g.fillStyle = '#38bdf8'; g.fillRect(53, 51, 27, 12);
    // Color swatches right sidebar
    ['#d946ef', '#38bdf8', '#10b981', '#f59e0b'].forEach((c, i) => {
      g.fillStyle = c; g.fillRect(94, 14 + i * 14, 22, 10);
    });
  }),

  screenChart: makeCanvasTex(128, 80, (g, w, h) => {
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#334155'; g.lineWidth = 1;
    g.strokeRect(12, 10, 104, 58);
    g.strokeStyle = '#f472b6'; g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(18, 60); g.lineTo(42, 46); g.lineTo(66, 48); g.lineTo(90, 26); g.lineTo(110, 16);
    g.stroke();
    g.strokeStyle = '#38bdf8'; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(18, 62); g.lineTo(42, 56); g.lineTo(66, 52); g.lineTo(90, 42); g.lineTo(110, 34);
    g.stroke();
  }),

  screenDim: makeCanvasTex(64, 40, (g, w, h) => {
    g.fillStyle = '#0b1120'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(148,163,184,0.18)'; g.fillRect(20, 18, 24, 3);
  }),

  storyboardWall: makeCanvasTex(256, 160, (g, w, h) => {
    g.fillStyle = '#140f24'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c084fc'; g.font = 'bold 14px ui-monospace, monospace';
    g.fillText('MOTION & REMOTION STUDIO', 14, 22);
    // 3 Storyboard frames
    const frames = ['#d946ef', '#38bdf8', '#f59e0b'];
    frames.forEach((col, i) => {
      const fx = 14 + i * 78;
      g.fillStyle = '#241b3d'; g.fillRect(fx, 32, 70, 52);
      g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(fx, 32, 70, 52);
      g.fillStyle = col;
      g.beginPath(); g.arc(fx + 22 + i * 12, 58, 11, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f8fafc'; g.fillRect(fx + 10, 72, 46, 5);
    });
    // Bottom Keyframe Scrubber
    g.fillStyle = '#1e1b2e'; g.fillRect(14, 96, 228, 50);
    ['#a855f7', '#ec4899', '#38bdf8'].forEach((c, i) => {
      g.fillStyle = c; g.fillRect(26 + i * 24, 104 + i * 13, 120 - i * 16, 8);
    });
    g.fillStyle = '#ef4444'; g.fillRect(136, 94, 3, 54);
  }),
};

function makeFloorSign(label, accentHex) {
  const tex = makeCanvasTex(256, 48, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(15, 23, 42, 0.78)';
    g.fillRect(4, 4, w - 8, h - 8);
    g.fillStyle = accentHex;
    g.fillRect(4, 4, 8, h - 8);
    g.font = 'bold 20px ui-monospace, monospace';
    g.textBaseline = 'middle';
    g.fillStyle = '#f8fafc';
    g.fillText(label, 22, h / 2 + 1);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.6),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ===========================================================================
// THREE.JS SCENE, LIGHTING & ORBIT CAMERA
// ===========================================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d1424);
scene.fog = new THREE.FogExp2(0x0d1424, 0.011);

const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.5, 130);
const camState = {
  theta: Math.PI * 0.14,
  phi: 0.94,
  radius: 26.5,
  targetTheta: Math.PI * 0.14,
  targetPhi: 0.94,
  targetRadius: 26.5,
  lookAt: new THREE.Vector3(0, 0.6, 0.4),
  targetLookAt: new THREE.Vector3(0, 0.6, 0.4),
};

function resetCamera() {
  camState.targetTheta = Math.PI * 0.14;
  camState.targetPhi = 0.94;
  camState.targetRadius = 26.5;
  camState.targetLookAt.set(0, 0.6, 0.4);
}

function focusCameraOnSelection(type, id) {
  if (type === 'agent') {
    const a = actors.get(id);
    if (a && a.status !== 'offsite') {
      camState.targetLookAt.set(a.root.position.x + 1.4, 1.0, a.root.position.z);
      camState.targetRadius = Math.min(camState.targetRadius, 19.5);
    }
    return;
  }
  const f = FURNITURE_FOCUS[id];
  if (f) {
    camState.targetLookAt.set(f.x + 1.4, f.y, f.z);
    camState.targetRadius = Math.min(camState.targetRadius, f.radius);
  }
}

function openDrawer(type, id, shouldFocus = true) {
  if (type === 'agent' && ui.selectedId !== id) ui.empTaskFilter = 'all';
  const prevId = ui.selectedId;
  ui.drawerOpen = true;
  ui.selectedType = type;
  ui.selectedId = id;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  if (shouldFocus && id !== 'chat') focusCameraOnSelection(type, id);
  if (id === 'chat' && prevId !== 'chat') ui.chatFeedSig = '';
  renderInspector(true);
  if (id === 'chat') pollChat();
}

function closeDrawer(restoreCam = true) {
  ui.drawerOpen = false;
  ui.selectedType = null;
  ui.selectedId = null;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  for (const a of actors.values()) a.selectRing.visible = false;
  document.querySelectorAll('.dock-btn').forEach((btn) => btn.classList.remove('active'));
  if (restoreCam) resetCamera();
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

function resizeRenderer() {
  const w = Math.max(280, stage.clientWidth);
  const h = Math.max(280, stage.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
new ResizeObserver(resizeRenderer).observe(stage);
resizeRenderer();

const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
sunLight.position.set(16, 24, 14);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 65;
sunLight.shadow.camera.left = -19;
sunLight.shadow.camera.right = 19;
sunLight.shadow.camera.top = 15;
sunLight.shadow.camera.bottom = -15;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.35);
fillLight.position.set(-16, 12, -10);
scene.add(fillLight);

const labLampLights = [];
const creativeLight = new THREE.PointLight(0xd946ef, 0.7, 7.5);
creativeLight.position.set(-2.6, 2.5, 5.2);
scene.add(creativeLight);

const serverLight = new THREE.PointLight(0x22c55e, 0.6, 5.5);
serverLight.position.set(-12.1, 1.8, 5.6);
scene.add(serverLight);

const pickables = [];
const windowPanes = [];
const sunbeams = [];
const serverLeds = [];
const steamPuffs = [];
const deskMonitors = new Map();
let whiteboardStickiesGroup = null;
let ceoAlertGroup = null;

function applyTimeOfDay(mode) {
  ui.timeOfDay = mode;
  if (mode === 'night') {
    scene.background.setHex(0x060a13);
    scene.fog.color.setHex(0x060a13);
    hemiLight.color.setHex(0x38bdf8);
    hemiLight.groundColor.setHex(0x0f172a);
    hemiLight.intensity = 0.45;
    sunLight.color.setHex(0x93c5fd);
    sunLight.intensity = 0.4;
    sunLight.position.set(-12, 18, -10);
    labLampLights.forEach((l) => { l.intensity = 2.0; });
    creativeLight.intensity = 1.7;
    serverLight.intensity = 1.4;
    windowPanes.forEach((m) => m.material.color.setHex(0x0f172a));
    sunbeams.forEach((s) => { s.material.opacity = 0.03; });
  } else if (mode === 'sunset') {
    scene.background.setHex(0x1c1424);
    scene.fog.color.setHex(0x1c1424);
    hemiLight.color.setHex(0xfdba74);
    hemiLight.groundColor.setHex(0x3b2835);
    hemiLight.intensity = 0.8;
    sunLight.color.setHex(0xfb923c);
    sunLight.intensity = 1.3;
    sunLight.position.set(20, 12, 10);
    labLampLights.forEach((l) => { l.intensity = 1.1; });
    creativeLight.intensity = 1.2;
    serverLight.intensity = 0.9;
    windowPanes.forEach((m) => m.material.color.setHex(0xfb923c));
    sunbeams.forEach((s) => { s.material.color.setHex(0xfb923c); s.material.opacity = 0.16; });
  } else {
    scene.background.setHex(0x0d1424);
    scene.fog.color.setHex(0x0d1424);
    hemiLight.color.setHex(0xe0f2fe);
    hemiLight.groundColor.setHex(0x475569);
    hemiLight.intensity = 1.0;
    sunLight.color.setHex(0xfffbeb);
    sunLight.intensity = 1.35;
    sunLight.position.set(16, 24, 14);
    labLampLights.forEach((l) => { l.intensity = 0.2; });
    creativeLight.intensity = 0.65;
    serverLight.intensity = 0.45;
    windowPanes.forEach((m) => m.material.color.setHex(0x7dd3fc));
    sunbeams.forEach((s) => { s.material.color.setHex(0xe0f2fe); s.material.opacity = 0.13; });
  }
}

function box(w, h, d, color, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color: opts.map ? 0xffffff : color,
    map: opts.map ?? null,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveMap: opts.emissiveMap ?? null,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  return mesh;
}

function registerPickable(group, meta) {
  group.userData.pick = meta;
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.pick = meta;
      obj.userData.pickRoot = group;
      pickables.push(obj);
    }
  });
}

// ===========================================================================
// BUILD 4-DIVISION COZY VOXEL ARCHITECTURE (27.6 x 15.6)
// ===========================================================================
function buildOfficeArchitecture() {
  // Architectural plinth with thin accent bevel
  const plinth = box(27.6, 0.72, 15.6, 0x161f2e, { castShadow: false, receiveShadow: true, roughness: 0.85 });
  plinth.position.set(0, -0.36, 0);
  scene.add(plinth);

  const addTexturedFloor = (w, d, x, z, tex, tint = 0xffffff) => {
    const f = box(w, 0.12, d, tint, { map: tex, castShadow: false, receiveShadow: true, roughness: 0.82 });
    f.position.set(x, 0.06, z);
    scene.add(f);
  };

  // Back Row Floors
  addTexturedFloor(17.8, 5.6, -4.4, -4.4, TEX.woodWarm);    // Core HQ + Kanban & Reading Nook
  addTexturedFloor(8.8, 5.6, 8.9, -4.4, TEX.woodLounge);    // Coffee Lounge
  // Central Hallway
  addTexturedFloor(26.6, 2.2, 0, -0.5, TEX.hallTiles);
  // Front 3 Studio Wings
  addTexturedFloor(9.2, 6.7, -8.7, 3.95, TEX.webTiles);     // Web Studio (Left)
  addTexturedFloor(7.6, 6.7, 0.0, 3.95, TEX.creativeFloor); // Motion & Creative Studio (Center)
  addTexturedFloor(9.2, 6.7, 8.7, 3.95, TEX.labCarpet);     // Research & Paper Lab (Right)

  // Floor Zone Signage Decals
  const addSign = (txt, hex, x, z) => {
    const s = makeFloorSign(txt, hex);
    s.position.set(x, 0.135, z);
    scene.add(s);
  };
  addSign('CORE HQ', '#38bdf8', -11.3, -1.9);
  addSign('COFFEE LOUNGE', '#fbbf24', 11.2, -1.9);
  addSign('WEB STUDIO', '#34d399', -11.2, 1.0);
  addSign('MOTION & CREATIVE', '#c084fc', 0.0, 1.0);
  addSign('RESEARCH LAB', '#f472b6', 11.2, 1.0);

  // Back & Left Cutaway Walls with dark wood baseboard trim
  const backWall = box(27.0, 3.5, 0.35, 0xe2e8f0, { roughness: 0.88 });
  backWall.position.set(0, 1.75, -7.4);
  scene.add(backWall);
  const backTrim = box(27.0, 0.24, 0.4, 0x334155, { castShadow: false });
  backTrim.position.set(0, 0.22, -7.38);
  scene.add(backTrim);

  const leftWall = box(0.35, 3.5, 15.0, 0xcbd5e1, { roughness: 0.88 });
  leftWall.position.set(-13.45, 1.75, 0);
  scene.add(leftWall);

  // Translucent Glass Room Dividers (zero camera obstruction)
  const addGlassWall = (w, h, d, x, z) => {
    const gw = box(w, h, d, 0xbae6fd, { transparent: true, opacity: 0.22, castShadow: false });
    gw.position.set(x, h / 2 + 0.12, z);
    scene.add(gw);
    const rail = box(w + 0.04, 0.08, d + 0.04, 0x475569, { castShadow: false });
    rail.position.set(x, h + 0.12, z);
    scene.add(rail);
  };
  addGlassWall(0.12, 2.2, 5.2, 4.5, -4.4);   // Reading Nook <-> Coffee Lounge
  addGlassWall(0.14, 1.5, 6.2, -3.95, 3.95); // Web Studio <-> Creative Studio
  addGlassWall(0.14, 1.5, 6.2, 3.95, 3.95);  // Creative Studio <-> Research Lab

  // Sunlit Back Windows + Floor Sunbeams
  [[-11.0, -7.2], [-7.4, -7.2], [7.2, -7.2], [10.6, -7.2]].forEach(([wx, wz]) => {
    const frame = box(2.6, 1.85, 0.14, 0x334155);
    frame.position.set(wx, 2.05, wz);
    scene.add(frame);
    const glass = box(2.3, 1.55, 0.18, 0x7dd3fc, { emissive: 0x38bdf8, emissiveIntensity: 0.28, castShadow: false });
    glass.position.set(wx, 2.05, wz);
    scene.add(glass);
    windowPanes.push(glass);

    const beam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.13, depthWrite: false }),
    );
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(wx, 0.13, wz + 1.9);
    scene.add(beam);
    sunbeams.push(beam);
  });

  // Glowing Front Entrance Mat
  const mat = box(2.4, 0.06, 0.9, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.35, castShadow: false });
  mat.position.set(0, 0.13, 7.15);
  scene.add(mat);

  // Potted Voxel Plants
  const addPlant = (px, pz, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(px, 0.12, pz);
    g.scale.setScalar(scale);
    const pot = box(0.65, 0.6, 0.65, 0xc2410c);
    pot.position.y = 0.3;
    g.add(pot);
    const b1 = box(0.95, 0.7, 0.95, 0x16a34a);
    b1.position.y = 0.95;
    g.add(b1);
    const b2 = box(0.65, 0.55, 0.65, 0x22c55e);
    b2.position.set(0.08, 1.48, -0.05);
    g.add(b2);
    scene.add(g);
  };
  addPlant(-12.6, -6.2, 1.1);
  addPlant(4.0, -6.4, 0.9);
  addPlant(12.5, -6.2, 1.15);
  addPlant(-3.4, 6.7, 0.85);
  addPlant(3.4, 6.7, 0.85);
}

// ===========================================================================
// BUILD 7 INTERACTIVE 3D FURNITURE OBJECTS
// ===========================================================================
function buildInteractiveFurniture() {
  // 1. 3D Kanban Whiteboard (Back-Center)
  const wbGroup = new THREE.Group();
  wbGroup.position.set(-0.8, 2.05, -7.12);
  wbGroup.add(box(4.4, 2.05, 0.16, 0x334155));
  const wbFace = box(4.12, 1.76, 0.18, 0xf8fafc, { roughness: 0.35 });
  wbFace.position.z = 0.02;
  wbGroup.add(wbFace);
  [-0.68, 0.68].forEach((cx) => {
    const div = box(0.04, 1.58, 0.04, 0xcbd5e1, { castShadow: false });
    div.position.set(cx, 0, 0.11);
    wbGroup.add(div);
  });
  const tray = box(2.6, 0.12, 0.24, 0x475569);
  tray.position.set(0, -0.98, 0.14);
  wbGroup.add(tray);
  whiteboardStickiesGroup = new THREE.Group();
  whiteboardStickiesGroup.position.z = 0.12;
  wbGroup.add(whiteboardStickiesGroup);
  scene.add(wbGroup);
  registerPickable(wbGroup, { type: 'object', id: 'whiteboard', label: 'Papan Tulis Kanban (.office/BOARD.md)' });

  // 2. 3D Bookshelf + Reading Nook Rug
  const bsGroup = new THREE.Group();
  bsGroup.position.set(2.85, 0.12, -6.7);
  const nookRug = box(3.0, 0.04, 2.2, 0x4f46e5, { castShadow: false, roughness: 0.95 });
  nookRug.position.set(0, 0.02, 1.3);
  bsGroup.add(nookRug);
  const bsBody = box(2.4, 2.65, 0.85, 0x6d4528);
  bsBody.position.y = 1.32;
  bsGroup.add(bsBody);
  const bookPalette = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6, 0x06b6d4, 0x14b8a6];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 0.56 + shelf * 0.78;
    const recess = box(2.15, 0.62, 0.72, 0x3b2414, { castShadow: false });
    recess.position.set(0, sy, 0.12);
    bsGroup.add(recess);
    for (let i = 0; i < 8; i++) {
      const bh = 0.42 + ((shelf + i) % 3) * 0.06;
      const bk = box(0.2, bh, 0.48, bookPalette[(shelf * 5 + i) % bookPalette.length]);
      bk.position.set(-0.88 + i * 0.25, sy - 0.28 + bh / 2, 0.24);
      bsGroup.add(bk);
    }
  }
  scene.add(bsGroup);
  registerPickable(bsGroup, { type: 'object', id: 'bookshelf', label: 'Rak Buku & Reading Nook (MEMORY, LESSONS, ADR)' });

  // 3. CEO Executive Desk
  const ceoGroup = new THREE.Group();
  ceoGroup.position.set(-4.6, 0.12, -4.1);
  const rug = box(3.3, 0.04, 2.6, 0x1d4ed8, { castShadow: false, roughness: 0.95 });
  rug.position.y = 0.02;
  ceoGroup.add(rug);
  const top = box(2.45, 0.18, 1.3, 0x5c2d16);
  top.position.y = 0.88;
  ceoGroup.add(top);
  [[-1.05, -0.5], [1.05, -0.5], [-1.05, 0.5], [1.05, 0.5]].forEach(([lx, lz]) => {
    const leg = box(0.16, 0.85, 0.16, 0x3b1b0c);
    leg.position.set(lx, 0.42, lz);
    ceoGroup.add(leg);
  });
  const cSeat = box(0.75, 0.15, 0.7, 0x0f172a);
  cSeat.position.set(-0.1, 0.55, -0.95);
  ceoGroup.add(cSeat);
  const cBack = box(0.75, 0.85, 0.15, 0x1e293b);
  cBack.position.set(-0.1, 1.0, -1.25);
  ceoGroup.add(cBack);
  const lapBase = box(0.7, 0.06, 0.5, 0x334155);
  lapBase.position.set(-0.2, 1.0, 0.05);
  ceoGroup.add(lapBase);
  const lapScr = box(0.7, 0.45, 0.06, 0xffffff, { map: TEX.screenDesign, emissive: 0x38bdf8, emissiveIntensity: 0.35 });
  lapScr.position.set(-0.2, 1.22, -0.18);
  lapScr.rotation.x = -0.2;
  ceoGroup.add(lapScr);
  const trayBox = box(0.65, 0.16, 0.52, 0xdc2626);
  trayBox.position.set(0.75, 1.04, 0.12);
  ceoGroup.add(trayBox);

  ceoAlertGroup = new THREE.Group();
  ceoAlertGroup.position.set(0.75, 1.15, 0.12);
  ceoAlertGroup.add(box(0.48, 0.1, 0.36, 0xfef3c7));
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.2 }),
  );
  crystal.position.y = 0.65;
  ceoAlertGroup.add(crystal);
  ceoAlertGroup.userData.crystal = crystal;
  ceoGroup.add(ceoAlertGroup);
  scene.add(ceoGroup);
  registerPickable(ceoGroup, { type: 'object', id: 'ceo_desk', label: 'Meja CEO (Approval Gates & Hiring)' });

  // 4. Coffee Lounge (Max 4 Idle Coworkers — Cozy, Never Crowded!)
  const loungeGroup = new THREE.Group();
  loungeGroup.position.set(8.9, 0.12, -4.4);
  const lRug = box(7.0, 0.04, 4.1, 0x92400e, { castShadow: false, roughness: 0.95 });
  lRug.position.y = 0.02;
  loungeGroup.add(lRug);
  const sofaBase = box(3.5, 0.52, 1.1, 0xc2410c);
  sofaBase.position.set(0.9, 0.28, -1.05);
  loungeGroup.add(sofaBase);
  const sofaBack = box(3.5, 0.72, 0.28, 0x9a3412);
  sofaBack.position.set(0.9, 0.78, -1.5);
  loungeGroup.add(sofaBack);
  const sofaSide = box(1.1, 0.52, 1.85, 0xc2410c);
  sofaSide.position.set(2.1, 0.28, 0.2);
  loungeGroup.add(sofaSide);
  const cTable = box(1.85, 0.14, 1.0, 0x6d4528);
  cTable.position.set(0.4, 0.45, 0.35);
  loungeGroup.add(cTable);
  const counter = box(1.9, 1.0, 0.95, 0x78350f);
  counter.position.set(-2.5, 0.5, -1.35);
  loungeGroup.add(counter);
  const espresso = box(0.75, 0.75, 0.6, 0x475569, { metalness: 0.45, roughness: 0.3 });
  espresso.position.set(-2.6, 1.38, -1.35);
  loungeGroup.add(espresso);
  for (let i = 0; i < 4; i++) {
    const puff = box(0.16, 0.16, 0.16, 0xffffff, { transparent: true, opacity: 0.55, castShadow: false });
    puff.position.set(-2.6 + (i % 2) * 0.14, 1.9 + i * 0.28, -1.35);
    puff.userData.phase = i * 0.25;
    loungeGroup.add(puff);
    steamPuffs.push(puff);
  }
  scene.add(loungeGroup);
  registerPickable(loungeGroup, { type: 'object', id: 'coffee', label: 'Coffee Lounge (Direktori 13 Karyawan & Standby Status)' });

  // 5. Server Rack (Roomy corner in Web Studio!)
  const srvGroup = new THREE.Group();
  srvGroup.position.set(-12.1, 0.12, 5.6);
  const srvCab = box(1.25, 2.7, 1.25, 0x0f172a, { metalness: 0.35, roughness: 0.38 });
  srvCab.position.y = 1.35;
  srvGroup.add(srvCab);
  for (let r = 0; r < 5; r++) {
    const blade = box(1.08, 0.36, 0.08, 0x1e293b);
    blade.position.set(0, 0.45 + r * 0.46, 0.62);
    srvGroup.add(blade);
    const led1 = box(0.12, 0.1, 0.1, 0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1.0, castShadow: false });
    led1.position.set(-0.34, 0.45 + r * 0.46, 0.66);
    srvGroup.add(led1);
    const led2 = box(0.12, 0.1, 0.1, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.9, castShadow: false });
    led2.position.set(-0.14, 0.45 + r * 0.46, 0.66);
    srvGroup.add(led2);
    serverLeds.push(led1, led2);
  }
  scene.add(srvGroup);
  registerPickable(srvGroup, { type: 'object', id: 'server', label: 'Server Rack (OTel Telemetry & Loop Detector)' });

  // 6. NEW: Interactive Motion Storyboard Wall + Studio Softbox Lamp (Motion & Creative Studio!)
  const creativeGroup = new THREE.Group();
  creativeGroup.position.set(0.0, 0.12, 5.55);
  // Wide 3D Preview Display Easel
  const easelBase = box(3.0, 0.18, 0.6, 0x1e1b2e);
  easelBase.position.y = 0.09;
  creativeGroup.add(easelBase);
  [-1.1, 1.1].forEach((lx) => {
    const leg = box(0.14, 0.85, 0.14, 0x334155);
    leg.position.set(lx, 0.48, 0);
    creativeGroup.add(leg);
  });
  const screenFrame = box(3.2, 1.85, 0.14, 0x1e1b2e, { metalness: 0.25, roughness: 0.35 });
  screenFrame.position.set(0, 1.48, 0);
  creativeGroup.add(screenFrame);
  const screenFace = box(2.96, 1.62, 0.16, 0xffffff, {
    map: TEX.storyboardWall,
    emissive: 0xa855f7,
    emissiveMap: TEX.storyboardWall,
    emissiveIntensity: 0.45,
    castShadow: false,
  });
  screenFace.position.set(0, 1.48, 0.01);
  creativeGroup.add(screenFace);

  // Studio Softbox / Key Light Stand on left side of Creative Studio
  const tripod = box(0.12, 2.2, 0.12, 0x334155);
  tripod.position.set(-2.6, 1.1, -0.3);
  creativeGroup.add(tripod);
  const softbox = box(0.7, 0.55, 0.24, 0x0f172a);
  softbox.position.set(-2.6, 2.25, -0.3);
  softbox.rotation.y = 0.55;
  creativeGroup.add(softbox);
  const diffuser = box(0.6, 0.45, 0.06, 0xfef3c7, { emissive: 0xf5d0fe, emissiveIntensity: 0.9, castShadow: false });
  diffuser.position.set(-2.5, 2.25, -0.2);
  diffuser.rotation.y = 0.55;
  creativeGroup.add(diffuser);

  scene.add(creativeGroup);
  registerPickable(creativeGroup, { type: 'object', id: 'creative', label: 'Motion & Creative Studio (UI & Remotion Tasks)' });

  // 7. Research Lab Graph Board
  const labGroup = new THREE.Group();
  labGroup.position.set(11.4, 0.12, 5.5);
  labGroup.rotation.y = -0.38;
  const stand = box(2.15, 1.7, 0.14, 0x78350f);
  stand.position.y = 1.45;
  labGroup.add(stand);
  const board = box(1.92, 1.44, 0.16, 0xfef3c7, { roughness: 0.4 });
  board.position.set(0, 1.45, 0.02);
  labGroup.add(board);
  [-0.78, 0.78].forEach((lx) => {
    const leg = box(0.12, 0.7, 0.14, 0x451a03);
    leg.position.set(lx, 0.35, 0);
    labGroup.add(leg);
  });
  [0.45, 0.72, 0.98, 0.84].forEach((bh, i) => {
    const bar = box(0.24, bh, 0.14, [0x38bdf8, 0xa855f7, 0x10b981, 0xec4899][i]);
    bar.position.set(-0.54 + i * 0.36, 0.92 + bh / 2, 0.14);
    labGroup.add(bar);
  });
  scene.add(labGroup);
  registerPickable(labGroup, { type: 'object', id: 'lab', label: 'Papan Grafik Lab (Results & Reviewer #2)' });
}

let lastStickiesSig = '';

function rebuildWhiteboardStickies(tasks) {
  if (!whiteboardStickiesGroup) return;
  const sig = (tasks || []).map((t) => `${t.id}:${t.column}:${t.done ? 1 : 0}`).join('|');
  if (sig === lastStickiesSig) return;
  lastStickiesSig = sig;
  while (whiteboardStickiesGroup.children.length) {
    const ch = whiteboardStickiesGroup.children[0];
    whiteboardStickiesGroup.remove(ch);
    ch.geometry?.dispose?.();
    ch.material?.dispose?.();
  }
  const buckets = { left: 0, mid: 0, right: 0 };
  const colorMap = {
    'Waiting CEO': 0xf59e0b,
    'Backlog': 0x94a3b8,
    'In Progress': 0x38bdf8,
    'In Review': 0xa855f7,
    'Done': 0x22c55e,
  };
  (tasks || []).forEach((t) => {
    const b = (t.done || t.column === 'Done') ? 'right' : (t.column === 'In Progress' || t.column === 'In Review') ? 'mid' : 'left';
    const idx = buckets[b]++;
    if (idx >= 6) return;
    const baseX = b === 'left' ? -1.58 : b === 'mid' ? -0.24 : 1.12;
    const sx = baseX + (idx % 2) * 0.52;
    const sy = 0.5 - Math.floor(idx / 2) * 0.42;
    const note = box(0.42, 0.28, 0.04, colorMap[t.column] || 0x38bdf8, { castShadow: false });
    note.position.set(sx, sy, 0);
    whiteboardStickiesGroup.add(note);
  });
}

function screenTexFor(kind) {
  if (kind === 'timeline') return TEX.screenTimeline;
  if (kind === 'design') return TEX.screenDesign;
  if (kind === 'chart') return TEX.screenChart;
  return TEX.screenCode;
}

function buildWorkDesk(bp) {
  const [x, z] = bp.desk;
  const isResearch = bp.div === 'research';
  const isCreative = bp.div === 'creative';
  const g = new THREE.Group();
  g.position.set(x, 0.12, z);

  const deskColor = isCreative ? 0x27203a : isResearch ? 0x9c714c : 0x64748b;
  const top = box(2.1, 0.14, 1.05, deskColor);
  top.position.y = 0.82;
  g.add(top);
  [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]].forEach(([lx, lz]) => {
    const leg = box(0.1, 0.8, 0.1, 0x1e293b);
    leg.position.set(lx, 0.4, lz);
    g.add(leg);
  });

  // Ergonomic Chair
  const seat = box(0.68, 0.12, 0.62, isCreative ? 0x3b0764 : 0x1e293b);
  seat.position.set(0, 0.46, -0.76);
  g.add(seat);
  const back = box(0.68, 0.62, 0.12, isCreative ? 0x581c87 : 0x334155);
  back.position.set(0, 0.8, -1.04);
  g.add(back);

  const activeTex = screenTexFor(bp.screenKind);
  const screens = [];

  if (isCreative) {
    // Ultrawide curved-look Studio Monitor + Drawing Tablet
    const bezel = box(1.48, 0.6, 0.08, 0x0f172a);
    bezel.position.set(0, 1.32, 0.28);
    g.add(bezel);
    const scr = box(1.36, 0.5, 0.09, 0xffffff, { map: activeTex, emissive: 0xd946ef, emissiveMap: activeTex, emissiveIntensity: 0.45, castShadow: false });
    scr.position.copy(bezel.position);
    g.add(scr);
    screens.push({ mesh: scr, activeTex });
    // Wacom / Pen Tablet on desk
    const tablet = box(0.55, 0.04, 0.34, 0x0f172a);
    tablet.position.set(0.48, 0.91, -0.14);
    g.add(tablet);
  } else if (!isResearch) {
    // Dual glowing 3D monitors with procedural code texture
    [-0.46, 0.46].forEach((ox) => {
      const stand = box(0.13, 0.2, 0.1, 0x0f172a);
      stand.position.set(ox, 1.0, 0.26);
      g.add(stand);
      const bezel = box(0.8, 0.52, 0.08, 0x0f172a);
      bezel.position.set(ox, 1.3, 0.26);
      bezel.rotation.y = ox < 0 ? 0.14 : -0.14;
      g.add(bezel);
      const scr = box(0.7, 0.42, 0.09, 0xffffff, { map: activeTex, emissive: 0x38bdf8, emissiveMap: activeTex, emissiveIntensity: 0.4, castShadow: false });
      scr.position.copy(bezel.position);
      scr.rotation.copy(bezel.rotation);
      g.add(scr);
      screens.push({ mesh: scr, activeTex });
    });
  } else {
    // Research Monitor + Papers + Warm Desk Lamp
    const bezel = box(1.04, 0.56, 0.08, 0x0f172a);
    bezel.position.set(-0.2, 1.3, 0.24);
    g.add(bezel);
    const scr = box(0.94, 0.46, 0.09, 0xffffff, { map: activeTex, emissive: 0xec4899, emissiveMap: activeTex, emissiveIntensity: 0.4, castShadow: false });
    scr.position.copy(bezel.position);
    g.add(scr);
    screens.push({ mesh: scr, activeTex });
    const papers = box(0.42, 0.18, 0.54, 0xf8fafc);
    papers.position.set(0.62, 0.98, 0.06);
    g.add(papers);
    const lampStem = box(0.08, 0.48, 0.08, 0x334155);
    lampStem.position.set(-0.84, 1.12, 0.22);
    g.add(lampStem);
    const lampShade = box(0.3, 0.18, 0.3, 0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 0.55 });
    lampShade.position.set(-0.84, 1.4, 0.22);
    g.add(lampShade);
    const pt = new THREE.PointLight(0xfbbf24, 0.2, 4.4);
    pt.position.set(x - 0.82, 1.48, z + 0.12);
    scene.add(pt);
    labLampLights.push(pt);
  }

  const kb = box(0.62, 0.05, 0.22, 0x1e293b);
  kb.position.set(isCreative ? -0.25 : 0, 0.92, -0.16);
  g.add(kb);
  scene.add(g);
  deskMonitors.set(bp.id, screens);
  return g;
}

// Articulated Expressive 3D Block Man (with seated pose, headphones, mug & book!)
function createBlockMan(bp) {
  const root = new THREE.Group();
  root.position.set(bp.desk[0], 0.12, bp.desk[1] - 0.72);

  const ringGeo = new THREE.RingGeometry(0.52, 0.68, 24);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const selectRing = new THREE.Mesh(ringGeo, ringMat);
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.04;
  selectRing.visible = false;
  root.add(selectRing);

  const body = new THREE.Group();
  root.add(body);

  // Legs (pivot at hips so they bend 90° cleanly when seated!)
  const legLPivot = new THREE.Group();
  legLPivot.position.set(-0.15, 0.56, 0);
  const legL = box(0.22, 0.56, 0.24, 0x1e293b);
  legL.position.y = -0.28;
  legLPivot.add(legL);
  body.add(legLPivot);

  const legRPivot = new THREE.Group();
  legRPivot.position.set(0.15, 0.56, 0);
  const legR = box(0.22, 0.56, 0.24, 0x1e293b);
  legR.position.y = -0.28;
  legRPivot.add(legR);
  body.add(legRPivot);

  // Torso + subtle lanyard/collar accent
  const torso = box(0.58, 0.65, 0.34, bp.shirt, { roughness: 0.55 });
  torso.position.y = 0.9;
  body.add(torso);
  const badge = box(0.12, 0.16, 0.04, 0xf8fafc, { castShadow: false });
  badge.position.set(-0.14, 0.95, 0.18);
  body.add(badge);

  // Arms
  const armLPivot = new THREE.Group();
  armLPivot.position.set(-0.4, 1.18, 0);
  const armL = box(0.19, 0.55, 0.2, bp.shirt);
  armL.position.y = -0.25;
  armLPivot.add(armL);
  const handL = box(0.17, 0.15, 0.17, bp.skin);
  handL.position.y = -0.54;
  armLPivot.add(handL);
  // Book held when reading in Reading Nook!
  const book = box(0.32, 0.08, 0.24, 0x38bdf8);
  book.position.set(0.18, -0.52, 0.22);
  book.visible = false;
  armLPivot.add(book);
  body.add(armLPivot);

  const armRPivot = new THREE.Group();
  armRPivot.position.set(0.4, 1.18, 0);
  const armR = box(0.19, 0.55, 0.2, bp.shirt);
  armR.position.y = -0.25;
  armRPivot.add(armR);
  const handR = box(0.17, 0.15, 0.17, bp.skin);
  handR.position.y = -0.54;
  armRPivot.add(handR);
  // Coffee mug held in Lounge
  const mug = box(0.16, 0.2, 0.16, 0xffffff);
  mug.position.set(0, -0.56, 0.16);
  mug.visible = false;
  armRPivot.add(mug);
  body.add(armRPivot);

  // Head + Hair + Eyes + Glasses + Optional 3D Headphones!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.52, 0);
  headGroup.add(box(0.55, 0.53, 0.53, bp.skin, { roughness: 0.5 }));
  const hairTop = box(0.59, 0.17, 0.57, bp.hair);
  hairTop.position.set(0, 0.24, -0.01);
  headGroup.add(hairTop);
  const hairBack = box(0.59, 0.4, 0.17, bp.hair);
  hairBack.position.set(0, 0.05, -0.21);
  headGroup.add(hairBack);
  [-0.12, 0.12].forEach((ex) => {
    const eye = box(0.08, 0.08, 0.04, 0x0f172a, { castShadow: false });
    eye.position.set(ex, 0.02, 0.27);
    headGroup.add(eye);
  });
  if (bp.glasses) {
    const gBridge = box(0.4, 0.13, 0.05, 0x334155, { castShadow: false });
    gBridge.position.set(0, 0.02, 0.29);
    headGroup.add(gBridge);
  }
  if (bp.headphones) {
    const band = box(0.64, 0.07, 0.12, 0x1e293b);
    band.position.set(0, 0.31, 0);
    headGroup.add(band);
    [-0.31, 0.31].forEach((hx) => {
      const cup = box(0.1, 0.22, 0.22, 0xd946ef, { emissive: 0xa855f7, emissiveIntensity: 0.3 });
      cup.position.set(hx, 0.04, 0);
      headGroup.add(cup);
    });
  }
  body.add(headGroup);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x94a3b8, emissiveIntensity: 0.7, roughness: 0.2 }),
  );
  gem.position.set(0, 2.18, 0);
  body.add(gem);

  scene.add(root);
  registerPickable(root, { type: 'agent', id: bp.id, label: `${bp.name} (${bp.id})` });

  const tagEl = document.createElement('div');
  tagEl.className = 'actor-tag';
  const bubbleEl = document.createElement('div');
  bubbleEl.className = 'actor-bubble hidden';
  const nameWrap = document.createElement('div');
  nameWrap.className = 'actor-name';
  const dotEl = document.createElement('span');
  dotEl.className = 'sdot';
  const nameSpan = document.createElement('span');
  nameSpan.textContent = bp.name;
  nameWrap.append(dotEl, nameSpan);
  tagEl.append(bubbleEl, nameWrap);
  labelLayer.appendChild(tagEl);

  return {
    ...bp,
    isDynamic: Boolean(bp.isDynamic),
    hiddenDynamic: false,
    deskGroup: bp.deskGroup || null,
    root, body, legLPivot, legRPivot, armLPivot, armRPivot, headGroup, mug, book, gem, selectRing,
    tagEl,
    bubbleEl,
    dotEl,
    waypoints: [],
    targetFace: 0,
    status: 'idle',
    idleZone: 'desk', // lounge | nook | desk | offsite
    activity: 'Standby',
    strollTimer: 160 + Math.floor(Math.random() * 180),
  };
}

buildOfficeArchitecture();
buildInteractiveFurniture();

const actors = new Map();
ROLE_BLUEPRINT.forEach((bp) => {
  buildWorkDesk(bp);
  actors.set(bp.id, createBlockMan(bp));
});
applyTimeOfDay('day');

// ===========================================================================
// SMART STANDBY, DYNAMIC HIRE SPAWN & PATHFINDING
// ===========================================================================
function isDivActiveInMode(div) {
  const mode = ui.snap?.profile?.mode || 'hybrid';
  if (div === 'core' || mode === 'hybrid') return true;
  if (mode === 'web') return div === 'web' || div === 'creative';
  return mode === div;
}

function routeActorTo(a, tx, tz, faceAngle) {
  a.targetFace = faceAngle;
  const last = a.waypoints.length ? a.waypoints[a.waypoints.length - 1] : { x: a.root.position.x, z: a.root.position.z };
  if (Math.hypot(last.x - tx, last.z - tz) < 0.15) return;
  const az = a.root.position.z;
  const ax = a.root.position.x;
  const sameSide = (az < HALL_Z && tz < HALL_Z) || (az > HALL_Z && tz > HALL_Z);
  const crossUpper = (az < HALL_Z && tz < HALL_Z) && ((ax < 4.5 && tx > 4.5) || (ax > 4.5 && tx < 4.5));
  const crossLower = (az > HALL_Z && tz > HALL_Z) && (
    (ax < -3.95 && tx > -3.95) || (ax > -3.95 && tx < -3.95) ||
    (ax < 3.95 && tx > 3.95) || (ax > 3.95 && tx < 3.95)
  );
  if (!sameSide || crossUpper || crossLower) {
    a.waypoints = [{ x: ax, z: HALL_Z }, { x: tx, z: HALL_Z }, { x: tx, z: tz }];
  } else {
    a.waypoints = [{ x: tx, z: tz }];
  }
}

let dynamicHireSlot = 0;

function syncActorsFromSnapshot() {
  const snap = ui.snap;
  if (!snap) return;
  const tasks = snap.tasks || [];
  const liveAgents = snap.telemetry?.agents || {};

  rebuildWhiteboardStickies(tasks);
  if (ceoAlertGroup) ceoAlertGroup.visible = tasks.some((t) => t.column === 'Waiting CEO');

  // Auto-spawn any dynamic project hire listed in PROJECT_PROFILE.md!
  const rosterIds = new Set((snap.profile?.roster || []).map((r) => r.id));
  (snap.profile?.roster || []).forEach((r) => {
    if (!actors.has(r.id)) {
      const dStr = (r.division || '').toLowerCase();
      const div = dStr.includes('research') ? 'research' : (dStr.includes('creative') || dStr.includes('motion')) ? 'creative' : 'web';
      const slots = {
        creative: [[-2.0, 5.1], [2.0, 5.1]],
        research: [[5.4, 5.6], [9.6, 5.6]],
        web: [[-11.5, 5.6], [-4.8, 5.6]],
      };
      const pickSlot = slots[div][dynamicHireSlot % slots[div].length];
      dynamicHireSlot++;
      const bp = {
        id: r.id,
        name: r.id.replace(/^office-/, ''),
        title: r.division || 'Project Hire Specialist',
        div,
        desk: pickSlot,
        hair: 0xbe185d,
        shirt: 0xa855f7,
        skin: 0xfde2c4,
        glasses: false,
        headphones: div === 'creative',
        screenKind: div === 'creative' ? 'timeline' : div === 'research' ? 'chart' : 'code',
        isDynamic: true,
      };
      bp.deskGroup = buildWorkDesk(bp);
      const actor = createBlockMan(bp);
      actor.root.position.set(0, 0.12, 6.9); // Walks in from front glass door!
      actors.set(bp.id, actor);
    }
  });

  // Hide dynamic hires that belong to a different workspace!
  for (const a of actors.values()) {
    if (!a.isDynamic) continue;
    const belongs = rosterIds.has(a.id);
    a.hiddenDynamic = !belongs;
    if (a.deskGroup) a.deskGroup.visible = belongs;
    if (!belongs) {
      a.root.visible = false;
      a.tagEl.style.display = 'none';
    }
  }

  // Loop Alert Banner + Server Light color
  const loopAlerts = snap.telemetry?.metrics?.loopAlerts || [];
  const loopBanner = $('loopAlertBanner');
  if (loopAlerts.length > 0) {
    const top = loopAlerts[0];
    loopBanner.textContent = `Loop Circuit Breaker: ${top.agent} mengalami ${top.streak}x error berturut-turut pada ${top.tool} — rekomendasikan systematic-debugging!`;
    loopBanner.classList.remove('hidden');
    serverLight.color.setHex(0xef4444);
  } else {
    loopBanner.classList.add('hidden');
    serverLight.color.setHex(0x22c55e);
  }

  // Pass 1: Determine real status per agent
  const idleActiveAgents = [];
  for (const a of actors.values()) {
    if (a.hiddenDynamic) {
      a.status = 'offsite';
      a.idleZone = 'offsite';
      continue;
    }
    const override = ui.manualOverrides[a.id];
    const live = liveAgents[a.id];
    const myTasks = tasks.filter((t) => !t.done && t.owner === a.id);
    const waitingTask = myTasks.find((t) => t.column === 'Waiting CEO');
    const reviewTask = myTasks.find((t) => t.column === 'In Review');
    const progressTask = myTasks.find((t) => t.column === 'In Progress');

    if (override) {
      a.status = override.status;
      a.activity = override.activity;
    } else if (live && live.status && live.status !== 'idle') {
      a.status = live.status;
      a.activity = live.activity || live.status;
    } else if (waitingTask) {
      a.status = 'waiting_approval';
      a.activity = `${waitingTask.id}: ${waitingTask.title}`;
    } else if (reviewTask) {
      a.status = 'reviewing';
      a.activity = `${reviewTask.id}: ${reviewTask.title}`;
    } else if (progressTask) {
      a.status = 'working';
      a.activity = `${progressTask.id}: ${progressTask.title}`;
    } else if (!isDivActiveInMode(a.div)) {
      // Inactive division with no tasks -> Off-Site (WFH) so Lounge NEVER crowds!
      a.status = 'offsite';
      a.idleZone = 'offsite';
      a.activity = 'Off-Site / Standby (Divisi tidak aktif di mode ini)';
    } else {
      a.status = 'idle';
      idleActiveAgents.push(a);
    }
  }

  // Pass 2: Smart Idle Distribution — Reading Nook (max 2) + Lounge (max 4) + Stay-at-Desk Relax!
  let nookUsed = 0;
  let loungeUsed = 0;

  // Prefer readers for Reading Nook first
  idleActiveAgents.sort((a, b) => Number(Boolean(b.preferNook)) - Number(Boolean(a.preferNook)));
  for (const a of idleActiveAgents) {
    if (a.preferNook && nookUsed < MAX_NOOK_AGENTS) {
      const sp = READING_SPOTS[nookUsed++];
      a.idleZone = 'nook';
      a.activity = 'Membaca arsip & MEMORY.md di Reading Nook';
      routeActorTo(a, sp.x, sp.z, sp.face);
    } else if (loungeUsed < MAX_LOUNGE_AGENTS) {
      const sp = LOUNGE_SPOTS[loungeUsed++];
      a.idleZone = 'lounge';
      a.activity = 'Rehat kopi di Coffee Lounge';
      routeActorTo(a, sp.x, sp.z, sp.face);
    } else if (nookUsed < MAX_NOOK_AGENTS) {
      const sp = READING_SPOTS[nookUsed++];
      a.idleZone = 'nook';
      a.activity = 'Membaca dokumen di Reading Nook';
      routeActorTo(a, sp.x, sp.z, sp.face);
    } else {
      // Overflow stays comfortably relaxed at their own desk!
      a.idleZone = 'desk';
      a.activity = 'Standby santai di meja kerja';
      routeActorTo(a, a.desk[0], a.desk[1] - 0.72, 0);
    }
  }

  // Pass 3: Apply visuals, monitor textures, visibility & active desk destinations
  for (const a of actors.values()) {
    const isOffsite = a.status === 'offsite';
    a.root.visible = !isOffsite;

    const statusHex = a.status === 'working' ? 0x22c55e
      : a.status === 'waiting_approval' ? 0xf59e0b
      : a.status === 'reviewing' ? 0x38bdf8
      : 0x64748b;
    a.gem.material.color.setHex(statusHex);
    a.gem.material.emissive.setHex(statusHex);
    a.dotEl.style.background = '#' + statusHex.toString(16).padStart(6, '0');

    const deskOn = a.status === 'working' || a.status === 'reviewing' || a.status === 'waiting_approval';
    (deskMonitors.get(a.id) || []).forEach(({ mesh, activeTex }) => {
      mesh.material.map = deskOn ? activeTex : TEX.screenDim;
      mesh.material.emissiveMap = deskOn ? activeTex : null;
      mesh.material.emissive.setHex(deskOn ? statusHex : 0x0f172a);
      mesh.material.emissiveIntensity = deskOn ? 0.45 : 0.04;
      mesh.material.needsUpdate = true;
    });

    if (a.status === 'working' || a.status === 'reviewing' || a.status === 'waiting_approval') {
      a.idleZone = 'desk';
      if (a.id === 'office-pm' && (a.status === 'reviewing' || a.status === 'waiting_approval')) {
        routeActorTo(a, WHITEBOARD_SPOT.x, WHITEBOARD_SPOT.z, WHITEBOARD_SPOT.face);
      } else {
        routeActorTo(a, a.desk[0], a.desk[1] - 0.72, 0);
      }
    }
  }
}

// ===========================================================================
// ORBIT, ZOOM & RAYCAST
// ===========================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let isDown = false;
let dragMode = 'orbit'; // 'orbit' | 'pan'
let movedPx = 0;
let lastX = 0;
let lastY = 0;
let lastHighlightRoot = null;
const keysPressed = new Set();

const DEFAULT_HINT = 'WASD / Panah / Klik-Kanan Drag: geser · Drag: putar · Scroll: zoom · Klik objek';

function clampCamTarget() {
  camState.targetLookAt.x = Math.max(-15.5, Math.min(15.5, camState.targetLookAt.x));
  camState.targetLookAt.z = Math.max(-9.5, Math.min(9.5, camState.targetLookAt.z));
}

function panCameraGround(rightDelta, forwardDelta) {
  const sinT = Math.sin(camState.theta);
  const cosT = Math.cos(camState.theta);
  // forward = (-sinT, -cosT), right = (cosT, -sinT)
  camState.targetLookAt.x += cosT * rightDelta - sinT * forwardDelta;
  camState.targetLookAt.z += -sinT * rightDelta - cosT * forwardDelta;
  clampCamTarget();
}

function setRootHighlight(root, on) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.isMesh && obj.material && 'emissive' in obj.material) {
      if (on) {
        if (obj.userData._origEmissive === undefined) {
          obj.userData._origEmissive = obj.material.emissive.getHex();
          obj.userData._origEmissiveInt = obj.material.emissiveIntensity;
        }
        obj.material.emissive.setHex(0x38bdf8);
        obj.material.emissiveIntensity = Math.max(obj.userData._origEmissiveInt || 0, 0.22);
      } else if (obj.userData._origEmissive !== undefined) {
        obj.material.emissive.setHex(obj.userData._origEmissive);
        obj.material.emissiveIntensity = obj.userData._origEmissiveInt;
      }
    }
  });
}

function raycastAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables.filter((o) => {
    let p = o;
    while (p) { if (!p.visible) return false; p = p.parent; }
    return true;
  }), false);
  return hits.length ? hits[0].object : null;
}

stage.addEventListener('contextmenu', (e) => e.preventDefault());

stage.addEventListener('pointerdown', (e) => {
  isDown = true;
  dragMode = (e.button === 2 || e.button === 1 || e.shiftKey || keysPressed.has('Space')) ? 'pan' : 'orbit';
  movedPx = 0;
  lastX = e.clientX;
  lastY = e.clientY;
  stage.classList.add('dragging');
});

window.addEventListener('pointermove', (e) => {
  if (isDown) {
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedPx += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    if (dragMode === 'pan') {
      const panScale = camState.radius * 0.00155;
      panCameraGround(-dx * panScale, dy * panScale);
    } else {
      camState.targetTheta -= dx * 0.008;
      camState.targetPhi = Math.max(0.38, Math.min(1.32, camState.targetPhi - dy * 0.007));
    }
    tooltip.classList.add('hidden');
    return;
  }
  const rect = stage.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
    if (lastHighlightRoot) { setRootHighlight(lastHighlightRoot, false); lastHighlightRoot = null; }
    tooltip.classList.add('hidden');
    return;
  }
  const hit = raycastAt(e.clientX, e.clientY);
  const root = hit?.userData?.pickRoot || null;
  if (root !== lastHighlightRoot) {
    if (lastHighlightRoot) setRootHighlight(lastHighlightRoot, false);
    lastHighlightRoot = root;
    if (lastHighlightRoot) setRootHighlight(lastHighlightRoot, true);
  }
  if (hit?.userData?.pick) {
    const p = hit.userData.pick;
    ui.hovered = p;
    stage.classList.add('pointing');
    tooltip.textContent = p.label;
    tooltip.style.left = `${e.clientX - rect.left}px`;
    tooltip.style.top = `${e.clientY - rect.top}px`;
    tooltip.classList.remove('hidden');
    $('hoverHint').textContent = `Klik: ${p.label}`;
  } else {
    ui.hovered = null;
    stage.classList.remove('pointing');
    tooltip.classList.add('hidden');
    $('hoverHint').textContent = DEFAULT_HINT;
  }
});

window.addEventListener('pointerup', (e) => {
  if (!isDown) return;
  const wasOrbit = dragMode === 'orbit';
  isDown = false;
  dragMode = 'orbit';
  stage.classList.remove('dragging');
  if (wasOrbit && movedPx <= 6) {
    const hit = raycastAt(e.clientX, e.clientY);
    if (hit?.userData?.pick) {
      openDrawer(hit.userData.pick.type, hit.userData.pick.id, true);
    } else if (ui.drawerOpen) {
      closeDrawer(true);
    }
  }
});

stage.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.shiftKey) {
    const panScale = camState.radius * 0.0012;
    panCameraGround(e.deltaX * panScale, -e.deltaY * panScale);
  } else {
    camState.targetRadius = Math.max(8, Math.min(38, camState.targetRadius + e.deltaY * 0.016));
  }
}, { passive: false });

$('resetCamBtn').addEventListener('click', () => {
  resetCamera();
});

$('closeDrawerBtn').addEventListener('click', () => {
  closeDrawer(true);
});

$('loopAlertBanner').addEventListener('click', () => {
  openDrawer('object', 'server', true);
});

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.drawerOpen) {
    closeDrawer(true);
    return;
  }
  if (isTypingTarget(e.target)) return;
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
    keysPressed.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  } else if (e.code === 'KeyR') {
    resetCamera();
  }
});

window.addEventListener('keyup', (e) => {
  keysPressed.delete(e.code);
});

window.addEventListener('blur', () => {
  keysPressed.clear();
});

// ===========================================================================
// MCP SERVER TOOL HELPERS & TWO-WAY HOST ACTIONS
// ===========================================================================
async function callOfficeTool(name, args = {}) {
  try {
    const res = await mcpApp.callServerTool({ name, arguments: args });
    if (res?.isError) {
      showToast(`Gagal menjalankan ${name}`);
      return null;
    }
    return res?.structuredContent || null;
  } catch (err) {
    if (name !== 'office_get_snapshot' && name !== 'office_get_chat') {
      showToast(`Error ${name}: ${err?.message || 'gagal'}`);
    }
    return null;
  }
}

async function sendToChat(text) {
  if (!hostCanMessage) return;
  try {
    await mcpApp.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
    showToast('Instruksi dikirim ke chat Antigravity.');
  } catch (err) {
    showToast(`Gagal mengirim ke chat: ${err?.message || 'unsupported'}`);
  }
}

async function openWorkspaceFile(relPath) {
  if (!ui.snap?.workspace) return;
  const fullUri = `file://${ui.snap.workspace}/${relPath}`;
  try {
    await mcpApp.request(
      { method: 'com.google.antigravity/toggle-aux-pane', params: { tabType: 'fileView', uri: fullUri } },
      z.object({ isError: z.boolean().optional() }).passthrough(),
    );
  } catch {
    showToast(`File: ${relPath}`);
  }
}

// ===========================================================================
// FORMATTING & INSPECTOR UI
// ===========================================================================
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatInlineCode(str) {
  return esc(str).replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
}

function formatChatText(str) {
  return esc(str)
    .replace(/\[([^\]]+)\]\((?:file|customization):\/\/[^)]+\)/g, '<code class="inline-code">$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`\n]+)`/g, '<code class="inline-code">$1</code>')
    .replace(/\n/g, '<br>');
}

function composeChatMessage(rawText) {
  const clean = rawText.trim();
  if (!clean) return '';
  const tier = ui.chatModelTier;
  if (ui.chatTarget && ui.chatTarget !== 'coordinator') {
    const tierNote = tier !== 'auto' ? ` (gunakan model tier: ${tier})` : '';
    return `Tolong delegasikan ke ${ui.chatTarget}${tierNote}: ${clean}`;
  }
  if (tier !== 'auto') {
    return `(Gunakan model tier ${tier} untuk subagent jika delegasi) ${clean}`;
  }
  return clean;
}

async function copyTextFallback(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Prompt disalin ke clipboard!');
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Prompt disalin ke clipboard!');
    return true;
  }
}

function parseSkillsList(raw) {
  if (!raw) return [];
  const cleaned = String(raw).trim();
  if (!cleaned || /^_?\(none\)_?$|^[-—]+$|^none$/i.test(cleaned)) return [];
  return cleaned
    .split(',')
    .map((s) => s.replace(/`/g, '').replace(/^_+|_+$/g, '').trim())
    .filter((s) => s && !/^\(none\)$|^none$|^[-—]+$/i.test(s));
}

function hexCss(num) {
  return '#' + (Number(num) & 0xffffff).toString(16).padStart(6, '0');
}

function divisionInfo(div) {
  if (div === 'web') return { label: 'Divisi Web / App Studio', cls: 'div-web' };
  if (div === 'creative') return { label: 'Divisi Motion & Creative', cls: 'div-creative' };
  if (div === 'research') return { label: 'Divisi Research & Paper Lab', cls: 'div-research' };
  return { label: 'Divisi Core HQ', cls: 'div-core' };
}

function statusInfo(st, idleZone) {
  if (st === 'working') return { label: 'Sedang Bekerja', cls: 'st-working', hex: '#22c55e' };
  if (st === 'reviewing') return { label: 'Meninjau / Review', cls: 'st-reviewing', hex: '#38bdf8' };
  if (st === 'waiting_approval') return { label: 'Menunggu CEO', cls: 'st-waiting_approval', hex: '#f59e0b' };
  if (st === 'offsite') return { label: 'Off-Site (Standby)', cls: 'st-offsite', hex: '#64748b' };
  const loc = idleZone === 'nook' ? 'Reading Nook' : idleZone === 'lounge' ? 'Lounge' : 'Di Meja';
  return { label: `Idle (${loc})`, cls: 'st-idle', hex: '#94a3b8' };
}

function colBadgeClass(col) {
  return 'col-badge-' + String(col || 'backlog').toLowerCase().replace(/\s+/g, '-');
}

function showToast(msg) {
  ui.toastMsg = msg;
  const gToast = $('globalToast');
  if (gToast) {
    gToast.textContent = msg;
    gToast.classList.toggle('hidden', !msg);
  }
  if (ui.toastTimer) clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => {
    ui.toastMsg = '';
    if (gToast) gToast.classList.add('hidden');
    if (ui.drawerOpen) renderInspector();
  }, 4200);
  if (ui.drawerOpen) renderInspector();
}

function renderStatusSelect(task, disabled) {
  return `
    <select class="status-select ${colBadgeClass(task.column)}" data-move-select="${esc(task.id)}" ${disabled ? 'disabled' : ''}>
      ${BOARD_COLUMNS.map((c) => `<option value="${esc(c)}" ${c === task.column ? 'selected' : ''}>${esc(c)}</option>`).join('')}
    </select>
  `;
}

function renderBlockAvatarSvg(a) {
  const hair = hexCss(a.hair);
  const skin = hexCss(a.skin);
  const shirt = hexCss(a.shirt);
  return `
    <svg viewBox="0 0 44 44" width="42" height="42" aria-hidden="true">
      <rect x="8" y="28" width="28" height="15" rx="5" fill="${shirt}"/>
      <rect x="12" y="9" width="20" height="19" rx="4" fill="${skin}"/>
      <rect x="11" y="7" width="22" height="7" rx="3" fill="${hair}"/>
      <rect x="16" y="17" width="3" height="3.5" rx="1" fill="#0f172a"/>
      <rect x="25" y="17" width="3" height="3.5" rx="1" fill="#0f172a"/>
      ${a.glasses ? `<rect x="14" y="16" width="7" height="5.5" rx="1.2" fill="none" stroke="#334155" stroke-width="1.3"/><rect x="23" y="16" width="7" height="5.5" rx="1.2" fill="none" stroke="#334155" stroke-width="1.3"/><line x1="21" y1="18.5" x2="23" y2="18.5" stroke="#334155" stroke-width="1.3"/>` : ''}
      ${a.headphones ? `<rect x="9" y="14" width="3.5" height="9" rx="1.5" fill="#d946ef"/><rect x="31.5" y="14" width="3.5" height="9" rx="1.5" fill="#d946ef"/>` : ''}
    </svg>
  `;
}

function renderHeader() {
  const snap = ui.snap;
  if (!snap) return;
  $('projectTitle').textContent = snap.profile?.name || 'Agent Office';
  $('modeBadge').textContent = (snap.profile?.mode || 'hybrid').toUpperCase();
  const demoBanner = $('demoBanner');
  if (snap.isDemo) {
    demoBanner.innerHTML = 'Preview Mode · Jalankan <code>office-kickoff</code> untuk data nyata';
    demoBanner.classList.remove('hidden');
  } else if (snap.hasOffice === false) {
    demoBanner.innerHTML = 'Live Mode (belum ada <code>.office/</code>) · Jalankan <code>office-kickoff</code> di chat project untuk aktifkan Kanban BOARD.md';
    demoBanner.classList.remove('hidden');
  } else {
    demoBanner.classList.add('hidden');
  }

  const sel = $('workspaceSelect');
  const list = snap.workspaces || [];
  if (list.length > 1) {
    sel.classList.remove('hidden');
    const sig = list.map((w) => w.path).join('|');
    if (sel.dataset.sig !== sig) {
      sel.dataset.sig = sig;
      sel.innerHTML = list.map((w) => `<option value="${esc(w.path)}">${esc(w.name)}</option>`).join('');
    }
    if (snap.workspace) sel.value = snap.workspace;
  } else {
    sel.classList.add('hidden');
  }

  const tasks = snap.tasks || [];
  const done = tasks.filter((t) => t.done || t.column === 'Done').length;
  const pending = tasks.length - done;
  const waitingCeo = tasks.filter((t) => t.column === 'Waiting CEO').length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  $('progressPct').textContent = `${pct}% (${done}/${tasks.length})`;
  $('progressFill').style.width = `${pct}%`;

  const all = [...actors.values()].filter((a) => !a.hiddenDynamic);
  const onSite = all.filter((a) => a.status !== 'offsite').length;
  const working = all.filter((a) => a.status === 'working' || a.status === 'reviewing' || a.status === 'waiting_approval').length;
  $('activeAgentsMeta').textContent = `${working} kerja · ${onSite}/${all.length} di kantor`;

  const latest = (snap.telemetry?.events || [])[0];
  $('liveText').textContent = latest ? `${latest.time}` : (snap.isDemo ? 'Preview' : 'Live');

  // Update Game Dock live badges
  const bBoard = $('badgeBoard');
  bBoard.textContent = String(pending);
  bBoard.classList.toggle('hidden', pending === 0);

  const bCeo = $('badgeCeo');
  bCeo.textContent = String(waitingCeo);
  bCeo.classList.toggle('hidden', waitingCeo === 0);

  const bTeam = $('badgeTeam');
  bTeam.textContent = `${onSite}`;
  bTeam.classList.toggle('hidden', onSite === 0);

  const loops = snap.telemetry?.metrics?.loopAlerts || [];
  $('badgeLoop').classList.toggle('hidden', loops.length === 0);
}

function renderInspector(force = false) {
  const snap = ui.snap;
  if (!snap) return;

  for (const a of actors.values()) {
    a.selectRing.visible = (ui.drawerOpen && ui.selectedType === 'agent' && ui.selectedId === a.id && a.status !== 'offsite' && !a.hiddenDynamic);
  }
  document.querySelectorAll('.dock-btn').forEach((btn) => {
    btn.classList.toggle('active', ui.drawerOpen && ui.selectedType === 'object' && btn.dataset.spot === ui.selectedId);
  });
  if (!ui.drawerOpen || !ui.selectedId) return;

  // Guard: never wipe half-typed text inside Whiteboard/Motion Studio forms during background polling!
  const body = $('panelBody');
  const activeEl = document.activeElement;
  if (!force && ui.selectedId !== 'chat' && activeEl && body.contains(activeEl) && isTypingTarget(activeEl)) {
    return;
  }

  const kicker = $('panelKicker');
  const title = $('panelTitle');
  const meta = $('panelMeta');
  const tasks = snap.tasks || [];

  // EMPLOYEE PROFILE CARD
  if (ui.selectedType === 'agent') {
    const a = actors.get(ui.selectedId);
    if (!a) return;
    const rosterRow = (snap.profile?.roster || []).find((r) => r.id === a.id);
    const liveInfo = snap.telemetry?.agents?.[a.id];
    const myTasks = tasks.filter((t) => t.owner === a.id);
    const doneTasks = myTasks.filter((t) => t.done || t.column === 'Done');
    const activeTasks = myTasks.filter((t) => !t.done && t.column !== 'Done');
    const reviewTasks = myTasks.filter((t) => t.column === 'In Review' || t.column === 'Waiting CEO');
    const builtInSkills = parseSkillsList(rosterRow?.builtIn);
    const externalSkills = parseSkillsList(rosterRow?.externalSkills);
    const totalSkills = builtInSkills.length + externalSkills.length;
    const divMeta = divisionInfo(a.div);
    const stMeta = statusInfo(a.status, a.idleZone);
    const empPct = myTasks.length ? Math.round((doneTasks.length / myTasks.length) * 100) : 0;

    kicker.textContent = 'PROFIL KARYAWAN';
    title.textContent = a.name;
    meta.textContent = stMeta.label.toUpperCase();

    const filteredTasks = myTasks.filter((t) => {
      if (ui.empTaskFilter === 'active') return t.column === 'In Progress' || t.column === 'Backlog';
      if (ui.empTaskFilter === 'review') return t.column === 'In Review' || t.column === 'Waiting CEO';
      if (ui.empTaskFilter === 'done') return t.done || t.column === 'Done';
      return true;
    });

    const updatedClock = liveInfo?.updatedAt ? new Date(liveInfo.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

    body.innerHTML = `
      <div class="emp-hero">
        <div class="emp-top">
          <div class="emp-avatar-wrap">
            ${renderBlockAvatarSvg(a)}
            <span class="emp-status-ring" style="background:${stMeta.hex}"></span>
          </div>
          <div class="emp-identity">
            <div class="emp-name-row">
              <span class="emp-name">${esc(a.name)}</span>
              <span class="emp-id-tag mono">${esc(a.id)}</span>
            </div>
            <div class="emp-role-title">${esc(a.title || 'Specialist Agent')}</div>
            <div class="emp-badges">
              <span class="div-pill ${divMeta.cls}">${esc(divMeta.label)}</span>
              <span class="st-pill ${stMeta.cls}">${esc(stMeta.label)}</span>
            </div>
          </div>
        </div>

        <div class="emp-stats">
          <div class="emp-stat"><div class="emp-stat-val mono">${activeTasks.length}</div><div class="emp-stat-lbl">Tugas Aktif</div></div>
          <div class="emp-stat"><div class="emp-stat-val mono">${doneTasks.length}</div><div class="emp-stat-lbl">Selesai</div></div>
          <div class="emp-stat"><div class="emp-stat-val mono">${totalSkills}</div><div class="emp-stat-lbl">Skill Aktif</div></div>
        </div>

        <div class="file-btn-row">
          <button type="button" class="btn-primary" id="chatDelegateBtn">💬 Chat &amp; Tugaskan ${esc(a.name)}</button>
          ${a.status === 'offsite' ? `<button type="button" class="btn-secondary" id="callToOfficeBtn">Panggil Masuk Kantor</button>` : ''}
        </div>
      </div>

      <div class="emp-section ${a.status === 'working' || a.status === 'reviewing' ? 'emp-now' : ''}">
        <div class="card-top">
          <span class="skill-group-lbl">Sedang Dikerjakan Sekarang</span>
          ${updatedClock ? `<span class="owner-chip mono">${esc(updatedClock)}</span>` : ''}
        </div>
        <div class="task-title">${formatInlineCode(a.activity)}</div>
        ${myTasks.length ? `
          <div class="progress-strip" style="margin-top:2px;">
            <div class="progress-head"><span>Progres Beban Kerja</span><span class="mono">${doneTasks.length}/${myTasks.length} (${empPct}%)</span></div>
            <div class="progress-track"><div class="progress-fill" style="width:${empPct}%"></div></div>
          </div>
        ` : ''}
      </div>

      <div class="emp-section">
        <div class="card-top">
          <span class="skill-group-lbl">Keahlian &amp; Skill (${totalSkills})</span>
          <span class="owner-chip">${externalSkills.length} Equipped</span>
        </div>
        ${builtInSkills.length ? `
          <div class="skill-group-lbl" style="font-size:9.5px;opacity:.8;">Core / Built-in</div>
          <div class="skill-chips">${builtInSkills.map((sk) => `<span class="skill-chip skill-builtin">${esc(sk)}</span>`).join('')}</div>
        ` : ''}
        ${externalSkills.length ? `
          <div class="skill-group-lbl" style="font-size:9.5px;opacity:.8;margin-top:3px;">Equipped / Vetted Skills</div>
          <div class="skill-chips">${externalSkills.map((sk) => `<span class="skill-chip skill-external">✓ ${esc(sk)}</span>`).join('')}</div>
        ` : (!builtInSkills.length ? '<div class="empty-note">Belum ada skill tercatat di PROJECT_PROFILE.md.</div>' : '')}
      </div>

      <div class="card-top" style="margin-top:2px;"><span class="kicker">Daftar Pekerjaan (${myTasks.length})</span></div>
      ${ui.toastMsg ? `<div class="move-toast">${esc(ui.toastMsg)}</div>` : ''}
      <div class="task-filter-bar">
        <button type="button" class="filter-pill ${ui.empTaskFilter === 'all' ? 'active' : ''}" data-emp-filter="all">Semua (${myTasks.length})</button>
        <button type="button" class="filter-pill ${ui.empTaskFilter === 'active' ? 'active' : ''}" data-emp-filter="active">In Progress / Backlog (${myTasks.filter((t) => t.column === 'In Progress' || t.column === 'Backlog').length})</button>
        <button type="button" class="filter-pill ${ui.empTaskFilter === 'review' ? 'active' : ''}" data-emp-filter="review">Review / CEO (${reviewTasks.length})</button>
        <button type="button" class="filter-pill ${ui.empTaskFilter === 'done' ? 'active' : ''}" data-emp-filter="done">Selesai (${doneTasks.length})</button>
      </div>

      ${filteredTasks.length ? filteredTasks.map((t) => `
        <div class="card ${t.column === 'Waiting CEO' ? 'card-warn' : ''}">
          <div class="card-top">
            <span class="task-id mono">${esc(t.id)}</span>
            ${renderStatusSelect(t, snap.isDemo)}
          </div>
          <div class="task-title">${formatInlineCode(t.title)}</div>
          ${t.ac ? `<div class="task-ac">AC: ${formatInlineCode(t.ac)}</div>` : ''}
        </div>
      `).join('') : '<div class="empty-note">Tidak ada pekerjaan pada filter ini.</div>'}
    `;

    const delBtn = $('chatDelegateBtn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        ui.chatTarget = a.id;
        openDrawer('object', 'chat', false);
        setTimeout(() => { const inp = $('chatInput'); if (inp) inp.focus(); }, 60);
      });
    }
    const callBtn = $('callToOfficeBtn');
    if (callBtn) {
      callBtn.addEventListener('click', () => {
        a.root.position.set(0, 0.12, 6.9); // Walks in from front glass entrance!
        ui.manualOverrides[a.id] = { status: 'working', activity: 'Dipanggil CEO masuk kantor' };
        syncActorsFromSnapshot();
        renderHeader();
        renderInspector();
      });
    }
    body.querySelectorAll('[data-emp-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.empTaskFilter = btn.dataset.empFilter; renderInspector(); });
    });
    bindStatusSelects(body, snap);
    return;
  }

  // LIVE CHAT DRAWER (Read Transcript + Send / Sub-Agent Model Tier Picker)
  if (ui.selectedId === 'chat') {
    kicker.textContent = hostCanMessage ? 'LIVE CHAT · TERHUBUNG KE ANTIGRAVITY' : 'LIVE CHAT · MODE BACA (GLOBAL)';
    title.textContent = 'Percakapan & Delegasi';
    meta.textContent = ui.chat?.activeModel ? ui.chat.activeModel.toUpperCase() : 'SYNCING';

    // Mount Chat Drawer shell once so live polling never resets user's draft textarea!
    if (!body.querySelector('.chat-shell')) {
      const roleOpts = [...actors.values()]
        .map((a) => `<option value="${esc(a.id)}">@${esc(a.name)} (${esc(a.id)})</option>`)
        .join('');
      body.innerHTML = `
        <div class="chat-shell">
          <div class="chat-toolbar">
            <select id="chatConvSelect" class="chat-conv-select" title="Pilih percakapan Antigravity"></select>
            <span id="chatModelBadge" class="chat-model-pill mono">model</span>
            <button type="button" id="chatRefreshBtn" class="btn-secondary" title="Refresh transkrip">↻</button>
          </div>
          <div id="chatFeed" class="chat-feed">
            <div class="empty-note">Memuat transkrip percakapan...</div>
          </div>
          <div class="chat-composer">
            <div class="chat-route-row">
              <select id="chatTargetSelect" class="select-input" title="Target penerima pesan">
                <option value="coordinator">🎯 Koordinator (Chat Ini)</option>
                ${roleOpts}
              </select>
              <select id="chatModelSelect" class="select-input mono" title="Tier model untuk sub-agent">
                <option value="auto">Model: Auto</option>
                <option value="flash">Subagent: Flash</option>
                <option value="pro">Subagent: Pro</option>
                <option value="flash_lite">Subagent: Lite</option>
              </select>
            </div>
            <div class="chat-input-row">
              <textarea id="chatInput" class="chat-textarea" rows="2" placeholder="${hostCanMessage ? 'Ketik pesan ke chat ini... (Enter kirim)' : 'Ketik prompt lalu klik Salin (atau buka di Side Pane untuk kirim langsung)...'}"></textarea>
              <button type="button" id="chatSendBtn" class="btn-primary">${hostCanMessage ? 'Kirim ↑' : 'Salin'}</button>
            </div>
            <div class="chat-mode-note">
              ${hostCanMessage
                ? 'Model utama diubah dari dropdown Antigravity di bawah chat; selector di atas mengatur tier model sub-agent.'
                : 'Mode Global Sidebar bersifat baca-saja. Buka lewat "+ → Plugins → Agent Office" di Side Pane kanan untuk kirim langsung.'}
            </div>
          </div>
        </div>
      `;

      $('chatConvSelect').addEventListener('change', (e) => {
        ui.chatConvId = e.target.value;
        ui.chatFeedSig = '';
        pollChat();
      });
      $('chatRefreshBtn').addEventListener('click', () => {
        ui.chatFeedSig = '';
        pollChat();
      });
      $('chatTargetSelect').addEventListener('change', (e) => { ui.chatTarget = e.target.value; });
      $('chatModelSelect').addEventListener('change', (e) => { ui.chatModelTier = e.target.value; });

      const doSend = async () => {
        const inp = $('chatInput');
        const payload = composeChatMessage(inp.value);
        if (!payload) return;
        if (hostCanMessage) {
          inp.value = '';
          await sendToChat(payload);
          setTimeout(pollChat, 1200);
        } else {
          await copyTextFallback(payload);
        }
      };

      $('chatSendBtn').addEventListener('click', doSend);
      $('chatInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          doSend();
        }
      });
    }

    // Sync target & model dropdowns
    const tSel = $('chatTargetSelect');
    if (tSel && tSel.value !== ui.chatTarget) tSel.value = ui.chatTarget;
    const mSel = $('chatModelSelect');
    if (mSel && mSel.value !== ui.chatModelTier) mSel.value = ui.chatModelTier;

    updateChatFeedDom();
    return;
  }

  // WHITEBOARD
  if (ui.selectedId === 'whiteboard') {
    const done = tasks.filter((t) => t.done || t.column === 'Done').length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    kicker.textContent = 'PAPAN TULIS 3D · .office/BOARD.md';
    title.textContent = 'Daftar Tugas & Progress';
    meta.textContent = `${pct}% DONE`;

    const canWriteBoard = !snap.isDemo && snap.hasOffice !== false;
    const addControls = !canWriteBoard ? (snap.hasOffice === false ? `
      <div class="card card-warn">
        <div class="task-title">Project aktif secara Live (belum ada <code>.office/BOARD.md</code>)</div>
        <div class="task-ac">Jalankan <code>office-kickoff</code> di chat project ini untuk membuat Papan Tulis Kanban, Memori, dan Profil Tim permanen.</div>
      </div>
    ` : '') : `
      <form id="addTaskForm" class="add-form">
        <input id="newTaskTitle" class="text-input" type="text" placeholder="Tambah tugas baru ke BOARD.md..." required />
        <select id="newTaskDiv" class="select-input">
          <option value="web">Web</option>
          <option value="creative">Creative</option>
          <option value="research">Riset</option>
          <option value="core">Core</option>
        </select>
        <button type="submit" class="btn-primary">+ Tambah</button>
      </form>
    `;

    body.innerHTML = addControls + (ui.toastMsg ? `<div class="move-toast">${esc(ui.toastMsg)}</div>` : '') + (tasks.length ? tasks.map((t) => `
      <div class="card ${t.column === 'Waiting CEO' ? 'card-warn' : ''}">
        <div class="card-top">
          <div><span class="task-id mono">${esc(t.id)}</span> <span class="owner-chip">${esc(t.owner)}</span></div>
          ${renderStatusSelect(t, snap.isDemo)}
        </div>
        <div class="task-title">${formatInlineCode(t.title)}</div>
        ${t.ac ? `<div class="task-ac">AC: ${formatInlineCode(t.ac)}</div>` : ''}
      </div>
    `).join('') : '<div class="empty-note">Belum ada tugas di BOARD.md.</div>');

    const form = $('addTaskForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const titleVal = $('newTaskTitle').value.trim();
        const divVal = $('newTaskDiv').value;
        if (!titleVal || !snap.workspace) return;
        const ownerMap = { web: 'office-builder', creative: 'office-animator', research: 'office-analyst', core: 'office-pm' };
        const updated = await callOfficeTool('office_add_task', {
          workspace: snap.workspace, title: titleVal, div: divVal,
          owner: ownerMap[divVal] || 'office-pm', column: 'In Progress',
        });
        if (updated) { ui.snap = updated; syncActorsFromSnapshot(); renderHeader(); renderInspector(true); }
      });
    }
    bindStatusSelects(body, snap);
    return;
  }

  // NEW: MOTION & CREATIVE STUDIO PANEL
  if (ui.selectedId === 'creative') {
    const creativeRoles = [...actors.values()].filter((a) => a.div === 'creative' && !a.hiddenDynamic);
    const creativeTasks = tasks.filter((t) => t.div === 'creative' || t.owner === 'office-ui-designer' || t.owner === 'office-animator');
    kicker.textContent = 'MOTION & CREATIVE STUDIO · UI & ANIMATOR';
    title.textContent = 'Studio Desain, Motion & Remotion';
    meta.textContent = `${creativeTasks.length} TASKS`;

    body.innerHTML = `
      ${(!snap.isDemo && snap.hasOffice !== false) ? `
        <form id="addCreativeForm" class="add-form">
          <input id="newCreativeTitle" class="text-input" type="text" placeholder="Tambah task animasi / UI / Remotion..." required />
          <select id="newCreativeOwner" class="select-input">
            <option value="office-animator">Animator</option>
            <option value="office-ui-designer">UI Designer</option>
          </select>
          <button type="submit" class="btn-primary">+ Tambah</button>
        </form>
      ` : ''}
      ${ui.toastMsg ? `<div class="move-toast">${esc(ui.toastMsg)}</div>` : ''}
      <div class="kicker">Tim Creative (${creativeRoles.length})</div>
      ${creativeRoles.map((a) => {
        const stMeta = statusInfo(a.status, a.idleZone);
        return `
          <div class="card" style="cursor:pointer" data-pick-agent="${esc(a.id)}">
            <div class="emp-top">
              <div class="emp-avatar-wrap" style="width:40px;height:40px;border-radius:9px;">
                ${renderBlockAvatarSvg(a)}
                <span class="emp-status-ring" style="width:10px;height:10px;background:${stMeta.hex}"></span>
              </div>
              <div class="emp-identity">
                <div class="card-top"><strong class="task-title">${esc(a.name)}</strong><span class="st-pill ${stMeta.cls}">${esc(stMeta.label)}</span></div>
                <div class="task-ac">${esc(a.title)}</div>
              </div>
            </div>
          </div>
        `;
      }).join('')}
      <div class="kicker">Task Creative &amp; Motion (${creativeTasks.length})</div>
      ${creativeTasks.length ? creativeTasks.map((t) => `
        <div class="card">
          <div class="card-top">
            <div><span class="task-id mono">${esc(t.id)}</span> <span class="owner-chip">${esc(t.owner)}</span></div>
            ${renderStatusSelect(t, snap.isDemo)}
          </div>
          <div class="task-title">${formatInlineCode(t.title)}</div>
        </div>
      `).join('') : '<div class="empty-note">Belum ada task Creative/Motion (prefix C-XX atau owner UI Designer / Animator).</div>'}
    `;

    const cForm = $('addCreativeForm');
    if (cForm) {
      cForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const titleVal = $('newCreativeTitle').value.trim();
        const ownerVal = $('newCreativeOwner').value;
        if (!titleVal || !snap.workspace) return;
        const updated = await callOfficeTool('office_add_task', {
          workspace: snap.workspace, title: titleVal, div: 'creative', owner: ownerVal, column: 'In Progress',
        });
        if (updated) { ui.snap = updated; syncActorsFromSnapshot(); renderHeader(); renderInspector(true); }
      });
    }
    body.querySelectorAll('[data-pick-agent]').forEach((el) => {
      el.addEventListener('click', () => {
        openDrawer('agent', el.dataset.pickAgent, true);
      });
    });
    bindStatusSelects(body, snap);
    return;
  }

  // CEO DESK
  if (ui.selectedId === 'ceo_desk') {
    const waiting = tasks.filter((t) => t.column === 'Waiting CEO');
    kicker.textContent = 'MEJA CEO 3D · APPROVAL GATES';
    title.textContent = 'Kotak Masuk Keputusan CEO';
    meta.textContent = `${waiting.length} PENDING`;
    body.innerHTML = (ui.toastMsg ? `<div class="move-toast">${esc(ui.toastMsg)}</div>` : '') + (waiting.length ? waiting.map((t) => `
      <div class="card card-warn">
        <div class="card-top">
          <span class="task-id mono">${esc(t.id)}</span>
          <span class="owner-chip">Owner: ${esc(t.owner)}</span>
        </div>
        <div class="task-title">${formatInlineCode(t.title)}</div>
        ${t.ac ? `<div class="task-ac">AC: ${formatInlineCode(t.ac)}</div>` : ''}
        ${snap.isDemo ? '' : `
          <div class="file-btn-row" style="margin-top:4px;">
            <button class="btn-primary" data-approve-id="${esc(t.id)}">Approve → In Progress</button>
            ${hostCanMessage ? `<button class="btn-secondary" data-approve-chat="${esc(t.id)}">Approve &amp; Kirim ke Chat</button>` : ''}
          </div>
        `}
      </div>
    `).join('') : '<div class="empty-note">Tidak ada gate menunggu persetujuan CEO.</div>');

    body.querySelectorAll('[data-approve-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!snap.workspace) return;
        const updated = await callOfficeTool('office_move_task', {
          workspace: snap.workspace, id: btn.dataset.approveId, column: 'In Progress',
        });
        if (updated) { ui.snap = updated; showToast(`${btn.dataset.approveId} disetujui CEO!`); syncActorsFromSnapshot(); renderHeader(); renderInspector(); }
      });
    });
    body.querySelectorAll('[data-approve-chat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!snap.workspace) return;
        const id = btn.dataset.approveChat;
        const updated = await callOfficeTool('office_move_task', { workspace: snap.workspace, id, column: 'In Progress' });
        if (updated) { ui.snap = updated; syncActorsFromSnapshot(); renderHeader(); renderInspector(true); }
        await sendToChat(`CEO Approved gate ${id}. Silakan lanjutkan eksekusi task ${id} sesuai BOARD.md.`);
      });
    });
    return;
  }

  // BOOKSHELF
  if (ui.selectedId === 'bookshelf') {
    kicker.textContent = 'RAK BUKU & READING NOOK · MEMORY, LESSONS & ADR';
    title.textContent = 'Arsip & Memori 3-Tier';
    meta.textContent = `${snap.citations?.count || 0} BIB`;
    const cites = snap.citations?.entries || [];
    body.innerHTML = `
      ${!snap.isDemo ? `
        <div class="file-btn-row">
          <button class="btn-secondary" data-open-file=".office/MEMORY.md">Buka MEMORY.md</button>
          <button class="btn-secondary" data-open-file=".office/LESSONS.md">Buka LESSONS.md</button>
          <button class="btn-secondary" data-open-file=".office/DECISIONS.md">Buka DECISIONS.md</button>
          <button class="btn-secondary" data-open-file=".office/BOARD.md">Buka BOARD.md</button>
        </div>
      ` : ''}
      <div class="kicker">MEMORY.md (Semantic Living State)</div>
      <div class="md-box">${esc(snap.memoryMd || '(kosong)')}</div>
      <div class="kicker">LESSONS.md (Episodic Post-Mortems)</div>
      <div class="md-box">${esc(snap.lessonsMd || '(belum ada episodic lessons — diisi saat office-standup retro)')}</div>
      <div class="kicker">DECISIONS.md (ADR / RDL)</div>
      <div class="md-box">${esc(snap.decisionsMd || '(belum ada keputusan)')}</div>
      ${cites.length ? `
        <div class="kicker">references.bib (${cites.length} sitasi)</div>
        <div class="card">${cites.slice(0, 8).map((c) => `
          <div class="task-ac mono">${c.verified ? '✓' : '⚠'} ${esc(c.key)} (${esc(c.year || '?')}) — ${esc(c.title.slice(0, 62))}</div>
        `).join('')}</div>
      ` : ''}
    `;
    body.querySelectorAll('[data-open-file]').forEach((btn) => {
      btn.addEventListener('click', () => openWorkspaceFile(btn.dataset.openFile));
    });
    return;
  }

  // COFFEE LOUNGE (DIRECTORY OF ALL 13+ ROLES WITH SMART STANDBY STATUS)
  if (ui.selectedId === 'coffee') {
    const roster = snap.profile?.roster || [];
    const all = [...actors.values()].filter((a) => !a.hiddenDynamic);
    const inLounge = all.filter((a) => a.idleZone === 'lounge').length;
    const inNook = all.filter((a) => a.idleZone === 'nook').length;
    const offSite = all.filter((a) => a.status === 'offsite').length;

    kicker.textContent = `DIREKTORI TIM · 4 DIVISI (${all.length} KARYAWAN)`;
    title.textContent = 'Profil & Lokasi Karyawan';
    meta.textContent = `${inLounge} LOUNGE · ${inNook} NOOK · ${offSite} WFH`;
    body.innerHTML = all.map((a) => {
      const r = roster.find((x) => x.id === a.id);
      const divMeta = divisionInfo(a.div);
      const stMeta = statusInfo(a.status, a.idleZone);
      const totalSk = parseSkillsList(r?.builtIn).length + parseSkillsList(r?.externalSkills).length;
      return `
        <div class="card" style="cursor:pointer;${a.status === 'offsite' ? 'opacity:0.68;' : ''}" data-pick-agent="${esc(a.id)}">
          <div class="emp-top">
            <div class="emp-avatar-wrap" style="width:40px;height:40px;border-radius:9px;">
              ${renderBlockAvatarSvg(a)}
              <span class="emp-status-ring" style="width:10px;height:10px;background:${stMeta.hex}"></span>
            </div>
            <div class="emp-identity">
              <div class="card-top">
                <strong class="task-title">${esc(a.name)}</strong>
                <span class="st-pill ${stMeta.cls}">${esc(stMeta.label)}</span>
              </div>
              <div class="task-ac">${esc(a.title || a.id)}</div>
              <div class="emp-badges" style="margin-top:4px;">
                <span class="div-pill ${divMeta.cls}">${esc(divMeta.label.replace('Divisi ', ''))}</span>
                <span class="owner-chip mono">${totalSk} skills</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
    body.querySelectorAll('[data-pick-agent]').forEach((el) => {
      el.addEventListener('click', () => {
        openDrawer('agent', el.dataset.pickAgent, true);
      });
    });
    return;
  }

  // SERVER RACK (OTEL TELEMETRY + LOOP DETECTOR)
  if (ui.selectedId === 'server') {
    const events = snap.telemetry?.events || [];
    const metrics = snap.telemetry?.metrics || {};
    const totalCalls = metrics.totalToolCalls || 0;
    const totalErr = metrics.totalErrors || 0;
    const errRate = totalCalls ? Math.round((totalErr / totalCalls) * 100) : 0;
    const models = Object.entries(metrics.models || {});
    const loops = metrics.loopAlerts || [];

    kicker.textContent = 'SERVER RACK 3D · OTEL TELEMETRY';
    title.textContent = 'Observabilitas & Loop Detector';
    meta.textContent = `${totalCalls} CALLS`;

    body.innerHTML = `
      <div class="emp-stats">
        <div class="emp-stat"><div class="emp-stat-val mono">${totalCalls}</div><div class="emp-stat-lbl">Tool Calls</div></div>
        <div class="emp-stat"><div class="emp-stat-val mono" style="color:${errRate > 15 ? 'var(--ao-error)' : 'var(--ao-success)'}">${errRate}%</div><div class="emp-stat-lbl">Error Rate</div></div>
        <div class="emp-stat"><div class="emp-stat-val mono" style="color:${loops.length ? 'var(--ao-error)' : 'var(--ao-primary)'}">${loops.length}</div><div class="emp-stat-lbl">Loop Alerts</div></div>
      </div>
      ${models.length ? `
        <div class="emp-section">
          <div class="skill-group-lbl">Distribusi Model</div>
          <div class="skill-chips">${models.map(([m, c]) => `<span class="skill-chip skill-builtin mono">${esc(m)}: ${c}</span>`).join('')}</div>
        </div>
      ` : ''}
      ${loops.length ? loops.map((al) => `
        <div class="loop-banner">⚠ ${esc(al.agent)}: ${al.streak}x error berturut (${esc(al.tool)}) — ${esc(al.recommendation)}</div>
      `).join('') : ''}
      <div class="kicker">Event Stream Terbaru (${events.length})</div>
      ${events.length ? events.slice(0, 18).map((ev) => `
        <div class="log-item ${ev.level === 'warn' ? 'log-warn' : ev.level === 'ok' ? 'log-ok' : ''}">
          <div class="log-meta mono">${esc(ev.time)} · <strong>${esc(ev.agent)}</strong> (${esc(ev.tool)})</div>
          <div>${esc(ev.msg)}</div>
        </div>
      `).join('') : '<div class="empty-note">Belum ada event telemetry tercatat.</div>'}
    `;
    return;
  }

  // RESEARCH LAB
  if (ui.selectedId === 'lab') {
    kicker.textContent = 'RESEARCH LAB 3D · EXPERIMENTS & REVIEWER #2';
    title.textContent = 'Hasil Eksperimen & Peer Review';
    meta.textContent = snap.peerReviewMd ? 'REVIEWED' : 'LAB';
    body.innerHTML = `
      <div class="kicker">experiments/RESULTS_SUMMARY.md</div>
      <div class="md-box">${esc(snap.resultsMd || 'Belum ada experiments/RESULTS_SUMMARY.md di workspace ini.')}</div>
      <div class="kicker">research/PEER_REVIEW.md</div>
      <div class="md-box">${esc(snap.peerReviewMd || 'Belum ada laporan Reviewer #2 di workspace ini.')}</div>
    `;
  }
}

function bindStatusSelects(container, snap) {
  container.querySelectorAll('[data-move-select]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      if (snap.isDemo || !snap.workspace) return;
      const tid = sel.dataset.moveSelect;
      const targetCol = sel.value;
      const updated = await callOfficeTool('office_move_task', {
        workspace: snap.workspace, id: tid, column: targetCol,
      });
      if (updated) {
        ui.snap = updated;
        showToast(`${tid} dipindah ke "${targetCol}" (.office/BOARD.md tersimpan).`);
        syncActorsFromSnapshot();
        renderHeader();
        renderInspector(true);
      }
    });
  });
}

// ===========================================================================
// CONTROLS & POLLING
// ===========================================================================
document.querySelectorAll('.seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyTimeOfDay(btn.dataset.time);
    document.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });
});

document.querySelectorAll('.dock-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const spot = btn.dataset.spot;
    if (ui.drawerOpen && ui.selectedType === 'object' && ui.selectedId === spot) {
      closeDrawer(true);
    } else {
      openDrawer('object', spot, true);
    }
  });
});

$('simBtn').addEventListener('click', () => {
  const states = [
    { status: 'working', activity: 'Mengetik fokus di meja kerja' },
    { status: 'reviewing', activity: 'Review kualitas & Papan Tulis' },
    { status: 'idle', activity: 'Istirahat sebentar' },
    { status: 'waiting_approval', activity: 'Butuh approval CEO' },
  ];
  for (const a of actors.values()) {
    if (!isDivActiveInMode(a.div)) continue;
    if (Math.random() > 0.3) {
      ui.manualOverrides[a.id] = states[Math.floor(Math.random() * states.length)];
    } else {
      delete ui.manualOverrides[a.id];
    }
  }
  syncActorsFromSnapshot();
  renderHeader();
  renderInspector();
});

$('workspaceSelect').addEventListener('change', (e) => {
  ui.workspace = e.target.value;
  ui.manualOverrides = {};
  ui.chatConvId = '';
  ui.chatFeedSig = '';
  ui.chatTarget = 'coordinator';
  poll();
  pollChat();
});

function applySnapshot(snap) {
  if (!snap) return;
  ui.snap = snap;
  if (!ui.workspace && snap.workspace) ui.workspace = snap.workspace;
  syncActorsFromSnapshot();
  renderHeader();
  renderInspector();
}

function updateChatFeedDom() {
  const chat = ui.chat;
  if (!chat) return;
  const badge = $('chatModelBadge');
  if (badge) badge.textContent = chat.activeModel || 'active';
  const meta = $('panelMeta');
  if (ui.drawerOpen && ui.selectedId === 'chat' && meta) {
    meta.textContent = chat.activeModel ? chat.activeModel.toUpperCase() : 'LIVE';
  }

  const cSel = $('chatConvSelect');
  if (cSel) {
    const convs = chat.conversations || [];
    const optSig = convs.map((c) => `${c.id}:${c.matchesWorkspace ? '1' : '0'}:${c.label}`).join('|');
    if (cSel.dataset.sig !== optSig) {
      cSel.dataset.sig = optSig;
      cSel.innerHTML = convs.map((c) =>
        `<option value="${esc(c.id)}">${c.matchesWorkspace ? '★ ' : ''}${esc(c.label)} (${esc(c.clock)})</option>`
      ).join('') || '<option value="">(belum ada percakapan)</option>';
    }
    if (chat.activeId) cSel.value = chat.activeId;
  }

  const feed = $('chatFeed');
  if (!feed) return;
  const msgs = chat.messages || [];
  const last = msgs[msgs.length - 1];
  const sig = `${chat.activeId}|${chat.workspaceName}|${chat.workspaceMatched}|${msgs.length}|${last?.step || ''}|${last?.text?.length || 0}`;
  if (ui.chatFeedSig === sig) return;

  const nearBottom = (feed.scrollHeight - feed.scrollTop - feed.clientHeight) < 80 || !ui.chatFeedSig;
  ui.chatFeedSig = sig;
  const noMatchBanner = (chat.workspaceName && !chat.workspaceMatched)
    ? `<div class="hud-alert hud-alert-warn" style="margin-bottom:4px;">Belum ditemukan transkrip khusus untuk <strong>${esc(chat.workspaceName)}</strong> — menampilkan chat lain atau pilih dari dropdown di atas.</div>`
    : '';
  feed.innerHTML = noMatchBanner + (msgs.length ? msgs.map((m) => `
    <div class="chat-msg chat-msg-${m.role}">
      <div class="chat-bubble">${formatChatText(m.text)}</div>
      <div class="chat-meta mono">
        <span>${m.role === 'user' ? 'CEO' : (m.model || 'Agent')}</span>
        ${m.toolCount ? `<span class="chat-tool-tag">⚡ ${m.toolCount} tool</span>` : ''}
        ${m.time ? `<span>${esc(m.time)}</span>` : ''}
      </div>
    </div>
  `).join('') : '<div class="empty-note">Belum ada pesan di transkrip ini.</div>');

  if (nearBottom) {
    feed.scrollTop = feed.scrollHeight;
  }
}

async function pollChat() {
  if (inFlightChatPoll) return;
  inFlightChatPoll = true;
  try {
    const args = {};
    if (ui.chatConvId) args.conversationId = ui.chatConvId;
    if (ui.workspace) args.workspace = ui.workspace;
    const chat = await callOfficeTool('office_get_chat', args);
    if (chat) {
      ui.chat = chat;
      if (chat.activeId) ui.chatConvId = chat.activeId;
      const bChat = $('badgeChat');
      if (bChat) {
        const cnt = chat.messages?.length || 0;
        bChat.textContent = cnt > 0 ? String(cnt) : '';
        bChat.classList.toggle('hidden', cnt === 0);
      }
      if (ui.drawerOpen && ui.selectedId === 'chat') updateChatFeedDom();
    }
  } catch {
    // ignore transient poll error
  } finally {
    inFlightChatPoll = false;
  }
}

async function poll() {
  if (inFlightPoll) return;
  inFlightPoll = true;
  try {
    const snap = await callOfficeTool('office_get_snapshot', ui.workspace ? { workspace: ui.workspace } : {});
    if (snap) applySnapshot(snap);
    if (ui.drawerOpen && ui.selectedId === 'chat') pollChat();
  } catch {
    $('liveText').textContent = 'Syncing...';
  } finally {
    inFlightPoll = false;
  }
}

mcpApp.ontoolinput = () => { $('liveText').textContent = 'Loading...'; };
mcpApp.ontoolresult = (result) => {
  if (result?.structuredContent) applySnapshot(result.structuredContent);
};
mcpApp.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

// ===========================================================================
// 60FPS ANIMATION LOOP (WITH TRUE SEATED POSE & READING NOOK!)
// ===========================================================================
function lerpAngle(cur, target, t) {
  let diff = target - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return cur + diff * t;
}

const clock = new THREE.Clock();
const projVec = new THREE.Vector3();

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Free RTS / Tycoon Keyboard Camera Movement (WASD / Arrow Keys + Q/E rotate)
  if (keysPressed.size > 0) {
    const boost = (keysPressed.has('ShiftLeft') || keysPressed.has('ShiftRight')) ? 1.85 : 1.0;
    const moveSpeed = (7.5 + camState.radius * 0.28) * boost * dt;
    let fwd = 0;
    let right = 0;
    if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) fwd += 1;
    if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) fwd -= 1;
    if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) right += 1;
    if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) right -= 1;
    if (fwd !== 0 || right !== 0) {
      const len = Math.hypot(fwd, right);
      panCameraGround((right / len) * moveSpeed, (fwd / len) * moveSpeed);
    }
    if (keysPressed.has('KeyQ')) camState.targetTheta -= 1.6 * dt;
    if (keysPressed.has('KeyE')) camState.targetTheta += 1.6 * dt;
  }

  camState.theta += (camState.targetTheta - camState.theta) * 0.12;
  camState.phi += (camState.targetPhi - camState.phi) * 0.12;
  camState.radius += (camState.targetRadius - camState.radius) * 0.12;
  camState.lookAt.lerp(camState.targetLookAt, 0.1);
  camera.position.set(
    camState.lookAt.x + camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta),
    camState.lookAt.y + camState.radius * Math.cos(camState.phi),
    camState.lookAt.z + camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta),
  );
  camera.lookAt(camState.lookAt);

  if (ceoAlertGroup && ceoAlertGroup.visible) {
    const c = ceoAlertGroup.userData.crystal;
    c.rotation.y = t * 2.2;
    c.position.y = 0.65 + Math.sin(t * 3.8) * 0.1;
  }

  steamPuffs.forEach((p) => {
    const cycle = (t * 0.45 + p.userData.phase) % 1;
    p.position.y = 1.85 + cycle * 1.1;
    p.material.opacity = (1 - cycle) * 0.55;
    p.scale.setScalar(0.7 + cycle * 0.7);
  });

  const hasLoopAlert = (ui.snap?.telemetry?.metrics?.loopAlerts || []).length > 0;
  serverLeds.forEach((led, i) => {
    const on = Math.sin(t * (hasLoopAlert ? 9 : 3.5 + (i % 3) * 1.6) + i * 1.3) > 0.15;
    if (hasLoopAlert && i % 2 === 0) led.material.emissive.setHex(0xef4444);
    else if (i % 2 === 0) led.material.emissive.setHex(0x22c55e);
    led.material.emissiveIntensity = on ? 1.15 : 0.15;
  });

  const sw = stage.clientWidth;
  const sh = stage.clientHeight;
  for (const a of actors.values()) {
    if (a.status === 'offsite' || a.hiddenDynamic) {
      a.tagEl.style.display = 'none';
      continue;
    }
    const walking = a.waypoints.length > 0;
    if (walking) {
      const wp = a.waypoints[0];
      const dx = wp.x - a.root.position.x;
      const dz = wp.z - a.root.position.z;
      const dist = Math.hypot(dx, dz);
      const speed = 3.4 * dt;
      if (dist <= speed) {
        a.root.position.x = wp.x;
        a.root.position.z = wp.z;
        a.waypoints.shift();
      } else {
        a.root.position.x += (dx / dist) * speed;
        a.root.position.z += (dz / dist) * speed;
        a.root.rotation.y = lerpAngle(a.root.rotation.y, Math.atan2(dx, dz), 0.22);
      }
      const stride = Math.sin(t * 11) * 0.62;
      a.legLPivot.rotation.x = stride;
      a.legRPivot.rotation.x = -stride;
      a.armLPivot.rotation.x = -stride * 0.85;
      a.armRPivot.rotation.x = stride * 0.85;
      a.body.position.y = Math.abs(Math.sin(t * 11)) * 0.08;
      a.mug.visible = false;
      a.book.visible = false;
    } else {
      a.root.rotation.y = lerpAngle(a.root.rotation.y, a.targetFace, 0.15);
      const atOwnDesk = a.idleZone === 'desk' && !(a.id === 'office-pm' && (a.status === 'reviewing' || a.status === 'waiting_approval'));

      if (atOwnDesk) {
        // TRUE SEATED POSE on chair!
        a.body.position.y = -0.22;
        a.legLPivot.rotation.x = -Math.PI * 0.44;
        a.legRPivot.rotation.x = -Math.PI * 0.44;
        a.book.visible = false;

        if (a.status === 'working') {
          a.armLPivot.rotation.x = -0.98 + Math.sin(t * 15) * 0.16;
          a.armRPivot.rotation.x = -0.98 - Math.sin(t * 15) * 0.16;
          a.headGroup.rotation.y = Math.sin(t * 1.4 + a.desk[0]) * 0.14;
          a.mug.visible = false;
        } else if (a.status === 'reviewing' || a.status === 'waiting_approval') {
          a.armLPivot.rotation.x = -0.5;
          a.armRPivot.rotation.x = -0.75 + Math.sin(t * 4) * 0.1;
          a.headGroup.rotation.y = Math.sin(t * 2.0) * 0.22;
          a.mug.visible = false;
        } else {
          // Stay-at-Desk Relaxed Idle!
          a.armLPivot.rotation.x = -0.25;
          a.armRPivot.rotation.x = -0.65 + Math.sin(t * 1.5) * 0.06;
          a.headGroup.rotation.y = Math.sin(t * 0.8 + a.desk[0]) * 0.26;
          a.mug.visible = true;
        }
      } else {
        // Standing (Whiteboard, Reading Nook, or Coffee Lounge)
        a.body.position.y = 0;
        a.legLPivot.rotation.x *= 0.8;
        a.legRPivot.rotation.x *= 0.8;

        if (a.idleZone === 'nook') {
          a.armLPivot.rotation.x = -0.78;
          a.armRPivot.rotation.x = -0.72;
          a.headGroup.rotation.y = Math.sin(t * 0.9) * 0.15;
          a.book.visible = true;
          a.mug.visible = false;
        } else if (a.idleZone === 'lounge') {
          a.armLPivot.rotation.x = 0.05;
          a.armRPivot.rotation.x = -0.75 + Math.sin(t * 1.8) * 0.08;
          a.headGroup.rotation.y = Math.sin(t * 0.9 + a.desk[0]) * 0.25;
          a.mug.visible = true;
          a.book.visible = false;
          a.strollTimer--;
          if (a.strollTimer <= 0) {
            a.strollTimer = 280 + Math.floor(Math.random() * 260);
            const sp = LOUNGE_SPOTS[Math.floor(Math.random() * LOUNGE_SPOTS.length)];
            routeActorTo(a, sp.x + (Math.random() * 0.4 - 0.2), sp.z + (Math.random() * 0.35 - 0.17), sp.face);
          }
        } else {
          // PM standing at Whiteboard
          a.armLPivot.rotation.x = -0.35;
          a.armRPivot.rotation.x = -0.8 + Math.sin(t * 4) * 0.16;
          a.headGroup.rotation.y = Math.sin(t * 1.8) * 0.18;
          a.mug.visible = false;
          a.book.visible = false;
        }
      }
    }

    a.gem.rotation.y = t * 2.0;
    a.gem.position.y = 2.18 + Math.sin(t * 3.0 + a.desk[0]) * 0.06;

    projVec.set(a.root.position.x, a.root.position.y + a.body.position.y + 2.42, a.root.position.z);
    projVec.project(camera);
    if (projVec.z > 1) {
      a.tagEl.style.display = 'none';
    } else {
      a.tagEl.style.display = 'flex';
      a.tagEl.style.left = `${(projVec.x * 0.5 + 0.5) * sw}px`;
      a.tagEl.style.top = `${(-projVec.y * 0.5 + 0.5) * sh}px`;
      const showBubble = (a.status === 'waiting_approval' || a.status === 'working' || a.status === 'reviewing' || (ui.selectedType === 'agent' && ui.selectedId === a.id));
      a.bubbleEl.classList.toggle('hidden', !showBubble);
      if (showBubble) {
        a.bubbleEl.className = `actor-bubble${a.status === 'waiting_approval' ? ' warn' : ''}`;
        a.bubbleEl.textContent = a.status === 'waiting_approval'
          ? 'Need CEO OK!'
          : (a.activity || a.status).slice(0, 24);
      }
    }
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

async function boot() {
  try {
    await mcpApp.connect();
    const ctx = mcpApp.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    const caps = mcpApp.getHostCapabilities();
    hostCanMessage = Boolean(caps?.message);
    if (!ui.snap) await poll();
    setInterval(poll, POLL_MS);
  } catch (err) {
    $('liveText').textContent = 'Offline Preview';
    console.error('[agent-office-mcp-app] connect error:', err);
  }
}

boot();
requestAnimationFrame(animate);
