import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

const PRESETS = [
  {
    name: 'Villa Ad',
    kind: 'image',
    bgGrad: ['#1b1a18', '#332c27', '#5e4a3b'],
    title: 'Koramangala\nResidences',
    sub: 'Lodha architectural campaign',
    tag: '01 · Real estate · Print & ad',
    accent: '#d97757',
  },
  {
    name: 'EV Launch',
    kind: 'image',
    bgGrad: ['#15181c', '#242e38', '#3b4e5e'],
    title: 'Flying Flea\nC6 Electric',
    sub: 'Royal Enfield studio visual',
    tag: '02 · Automotive · Social graphic',
    accent: '#829eb5',
  },
  {
    name: 'Motion Reel',
    kind: 'video',
    bgGrad: ['#1e1817', '#382522', '#613c31'],
    title: 'Chennai\nTiffins Reel',
    sub: 'AI-assisted motion system',
    tag: '03 · F&B · Kinetic video reel',
    accent: '#d4a65a',
  },
];

// Layers 01-03 are shared across image & motion presets; Layer 04 switches cleanly by preset.kind
const LAYER_TOOLS = [
  [
    { id: 'claude', bg: '#F4EFE8', fg: '#D97757', kind: 'claude' },
    { id: 'antigravity', bg: '#14171C', fg: '#8AB4F8', kind: 'antigravity' },
    { id: 'chatgpt', bg: '#10A37F', fg: '#FFFFFF', kind: 'chatgpt' },
    { id: 'gemini', bg: '#FFFFFF', fg: '#4285F4', kind: 'gemini' },
    { id: 'firefly', bg: '#1B1118', fg: '#FF4F79', kind: 'firefly' },
  ],
  [
    { id: 'illustrator', bg: '#330000', fg: '#FF9A00', kind: 'mono', text: 'Ai' },
    { id: 'indesign', bg: '#49021F', fg: '#FF3366', kind: 'mono', text: 'Id' },
    { id: 'figma', bg: '#1E1E1E', fg: '#FFFFFF', kind: 'figma' },
  ],
  [
    { id: 'photoshop', bg: '#001E36', fg: '#31A8FF', kind: 'mono', text: 'Ps' },
    { id: 'canva', bg: '#FFFFFF', fg: '#00C4CC', kind: 'canva' },
  ],
  [
    { id: 'framer', bg: '#111111', fg: '#FFFFFF', kind: 'framer', modes: ['image', 'video'] },
    { id: 'illustrator-fin', bg: '#330000', fg: '#FF9A00', kind: 'mono', text: 'Ai', modes: ['image'] },
    { id: 'indesign-fin', bg: '#49021F', fg: '#FF3366', kind: 'mono', text: 'Id', modes: ['image'] },
    { id: 'premiere', bg: '#00005B', fg: '#9999FF', kind: 'mono', text: 'Pr', modes: ['video'] },
    { id: 'capcut', bg: '#141414', fg: '#FFFFFF', kind: 'capcut', modes: ['video'] },
  ],
];

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function createLogoTexture(tool, maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = tool.bg;
  ctx.fillRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.5;

  if (tool.kind === 'mono') {
    ctx.strokeStyle = tool.fg;
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 28, 28, size - 56, size - 56, 36);
    ctx.stroke();
    ctx.fillStyle = tool.fg;
    ctx.font = '700 108px "Manrope", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tool.text, cx, cy + 6);
  } else if (tool.kind === 'figma') {
    const r = 23;
    const drawPill = (x, y, color, tl, tr, br, bl) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x + tl, y);
      ctx.lineTo(x + r * 2 - tr, y);
      ctx.quadraticCurveTo(x + r * 2, y, x + r * 2, y + tr);
      ctx.lineTo(x + r * 2, y + r * 2 - br);
      ctx.quadraticCurveTo(x + r * 2, y + r * 2, x + r * 2 - br, y + r * 2);
      ctx.lineTo(x + bl, y + r * 2);
      ctx.quadraticCurveTo(x, y + r * 2, x, y + r * 2 - bl);
      ctx.lineTo(x, y + tl);
      ctx.quadraticCurveTo(x, y, x + tl, y);
      ctx.closePath();
      ctx.fill();
    };
    const sx = cx - r * 2;
    const sy = cy - r * 3;
    drawPill(sx, sy, '#F24E1E', r, 0, 0, r);
    drawPill(sx + r * 2, sy, '#FF7262', 0, r, r, 0);
    drawPill(sx, sy + r * 2, '#A259FF', r, 0, 0, r);
    drawPill(sx + r * 2, sy + r * 2, '#1ABCFE', r, r, r, r);
    drawPill(sx, sy + r * 4, '#0ACF83', r, 0, r, r);
  } else if (tool.kind === 'canva') {
    const g = ctx.createLinearGradient(40, 40, 216, 216);
    g.addColorStop(0, '#00C4CC');
    g.addColorStop(1, '#7D2AE8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'italic 700 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Canva', cx, cy + 2);
  } else if (tool.kind === 'framer') {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(cx - 52, cy - 78);
    ctx.lineTo(cx + 52, cy - 78);
    ctx.lineTo(cx + 52, cy - 26);
    ctx.lineTo(cx, cy - 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 52, cy - 26);
    ctx.lineTo(cx, cy - 26);
    ctx.lineTo(cx + 52, cy + 26);
    ctx.lineTo(cx - 52, cy + 26);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 52, cy + 26);
    ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx, cy + 78);
    ctx.closePath();
    ctx.fill();
  } else if (tool.kind === 'capcut') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 46);
    ctx.lineTo(cx + 46, cy + 16);
    ctx.lineTo(cx - 56, cy + 52);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 56, cy + 46);
    ctx.lineTo(cx + 46, cy - 16);
    ctx.lineTo(cx - 56, cy - 52);
    ctx.stroke();
  } else if (tool.kind === 'claude') {
    ctx.strokeStyle = '#D97757';
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 2 === 0 ? 14 : 10;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
      ctx.lineTo(cx + Math.cos(a) * (i % 2 === 0 ? 78 : 62), cy + Math.sin(a) * (i % 2 === 0 ? 78 : 62));
      ctx.stroke();
    }
    ctx.fillStyle = '#D97757';
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool.kind === 'antigravity') {
    const g = ctx.createLinearGradient(55, 55, 200, 200);
    g.addColorStop(0, '#4285F4');
    g.addColorStop(0.5, '#7AD7F0');
    g.addColorStop(1, '#A259FF');
    ctx.strokeStyle = g;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 54, cy + 52);
    ctx.quadraticCurveTo(cx, cy - 82, cx + 54, cy + 52);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, 72, 24, -0.28, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool.kind === 'chatgpt') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-12, -22);
      ctx.lineTo(26, -44);
      ctx.arc(18, -30, 28, -Math.PI * 0.4, Math.PI * 0.45);
      ctx.stroke();
      ctx.restore();
    }
  } else if (tool.kind === 'gemini') {
    const g = ctx.createLinearGradient(50, 50, 206, 206);
    g.addColorStop(0, '#4285F4');
    g.addColorStop(0.5, '#9B72CB');
    g.addColorStop(1, '#D96570');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 82);
    ctx.quadraticCurveTo(cx + 6, cy - 6, cx + 82, cy);
    ctx.quadraticCurveTo(cx + 6, cy + 6, cx, cy + 82);
    ctx.quadraticCurveTo(cx - 6, cy + 6, cx - 82, cy);
    ctx.quadraticCurveTo(cx - 6, cy - 6, cx, cy - 82);
    ctx.closePath();
    ctx.fill();
  } else if (tool.kind === 'firefly') {
    const g = ctx.createLinearGradient(48, 48, 208, 208);
    g.addColorStop(0, '#FF3366');
    g.addColorStop(0.55, '#FF751F');
    g.addColorStop(1, '#FFD166');
    ctx.strokeStyle = g;
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, 28, 28, size - 56, size - 56, 36);
    ctx.stroke();
    ctx.fillStyle = g;
    ctx.font = '700 104px "Manrope", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Fi', cx, cy + 5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function createSquircleGeo(half = 0.19, r = 0.06, depth = 0.06) {
  const s = new THREE.Shape();
  const x = -half;
  const y = -half;
  const w = half * 2;
  const h = half * 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    curveSegments: 12,
  });
  geo.center();

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const span = (half + 0.015) * 2;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const nz = norm.getZ(i);
    const u = nz < -0.1 ? 0.5 - px / span : px / span + 0.5;
    uv.setXY(i, u, py / span + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

function createPlateGeo(w = 3.2, h = 2.0, r = 0.14) {
  const s = new THREE.Shape();
  const x = -w * 0.5;
  const y = -h * 0.5;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ShapeGeometry(s, 18);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

function drawLayerCanvas(layerIdx, preset, canvas, phase = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (layerIdx === 0) {
    // 01: AI Synthesis & Atmospheric Studio Base
    const g = ctx.createRadialGradient(w * 0.72, h * 0.34, 30, w * 0.45, h * 0.5, w * 0.85);
    g.addColorStop(0, preset.bgGrad[2]);
    g.addColorStop(0.5, preset.bgGrad[1]);
    g.addColorStop(1, preset.bgGrad[0]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Subtle generative depth light sphere
    const orb = ctx.createRadialGradient(w * 0.68, h * 0.42, 10, w * 0.68, h * 0.42, 230);
    orb.addColorStop(0, 'rgba(255,255,255,0.22)');
    orb.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(244,243,239,0.55)';
    ctx.font = '600 20px "Manrope", sans-serif';
    ctx.fillText('01 · AI SYNTHESIS & STUDIO DEPTH', 48, 52);
    ctx.fillStyle = 'rgba(244,243,239,0.34)';
    ctx.font = '500 17px "Manrope", sans-serif';
    ctx.fillText('Prompt frame -> lighting balance -> generative base pass', 48, h - 40);
  } else if (layerIdx === 1) {
    // 02: Engineering Blueprint Grid & Vector Geometry (translucent)
    ctx.fillStyle = 'rgba(244, 243, 239, 0.14)';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    for (let x = 64; x < w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 32);
      ctx.lineTo(x, h - 32);
      ctx.stroke();
    }
    for (let y = 64; y < h; y += 80) {
      ctx.beginPath();
      ctx.moveTo(32, y);
      ctx.lineTo(w - 32, y);
      ctx.stroke();
    }

    // Golden-ratio architectural arcs & vector path
    ctx.strokeStyle = preset.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 130, 440, 340);

    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(680, 310, 175, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Bezier vector handles
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(140, 440);
    ctx.bezierCurveTo(320, 140, 620, 490, 880, 190);
    ctx.stroke();

    ctx.fillStyle = preset.accent;
    [
      [140, 440],
      [320, 140],
      [620, 490],
      [880, 190],
    ].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 20px "Manrope", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('02 · ENGINEERING GRID & VECTOR', w - 48, 52);
    ctx.textAlign = 'left';
  } else if (layerIdx === 2) {
    // 03: Retouch, Grade & Editorial Hierarchy
    ctx.fillStyle = 'rgba(22, 22, 21, 0.16)';
    ctx.fillRect(0, 0, w, h);

    // Subtle border & tag pill
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.fillStyle = preset.accent;
    ctx.font = '700 20px "Manrope", sans-serif';
    ctx.fillText(preset.tag, 56, 112);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 72px "Unbounded", sans-serif';
    const lines = preset.title.split('\n');
    lines.forEach((line, idx) => {
      ctx.fillText(line, 56, 290 + idx * 84);
    });

    ctx.fillStyle = 'rgba(244,243,239,0.84)';
    ctx.font = '600 24px "Manrope", sans-serif';
    ctx.fillText(preset.sub, 56, 466);

    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = '600 20px "Manrope", sans-serif';
    ctx.fillText('03 · RETOUCH, COLOR & HIERARCHY', 56, h - 52);
  } else {
    // 04: Crop Marks & Print Export (image presets) OR Motion Timeline Overlay (video presets)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, 0, w, h);

    // Corner crop / frame reticles
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    const m = 34;
    const arm = 36;
    [
      [m, m, 1, 1],
      [w - m, m, -1, 1],
      [m, h - m, 1, -1],
      [w - m, h - m, -1, -1],
    ].forEach(([cx, cy, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(cx + sx * arm, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * arm);
      ctx.stroke();
    });

    if (preset.kind === 'video') {
      // Timeline tracks + moving playhead only for Motion Reel
      const tracks = [
        { y: h - 146, w: 320, x: 96, c: '#31A8FF' },
        { y: h - 116, w: 460, x: 180, c: '#D97757' },
        { y: h - 86, w: 380, x: 260, c: '#10A37F' },
      ];
      tracks.forEach((tr) => {
        ctx.fillStyle = tr.c;
        drawRoundedRect(ctx, tr.x, tr.y, tr.w, 16, 8);
        ctx.fill();
      });

      const px = 110 + ((Math.sin(phase) * 0.5 + 0.5) * (w - 240));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, h - 172);
      ctx.lineTo(px, h - 56);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, h - 172, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '700 20px "Manrope", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('04 · MOTION & VIDEO TIMELINE', w - 52, h - 42);
      ctx.textAlign = 'left';
    } else {
      // Print / static safe-area margins & CMYK/sRGB registration badge
      ctx.setLineDash([6, 8]);
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(56, 56, w - 112, h - 112);
      ctx.setLineDash([]);

      const swatches = ['#161615', '#735A45', preset.accent, '#F4F3EF'];
      swatches.forEach((hex, idx) => {
        ctx.fillStyle = hex;
        drawRoundedRect(ctx, w - 220 + idx * 42, 46, 30, 14, 7);
        ctx.fill();
      });

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '700 20px "Manrope", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('04 · PRINT FINISH, CROP & WEB EXPORT', w - 52, h - 42);
      ctx.textAlign = 'left';
    }
  }
}

export class ExplodedArtboard3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isVisible = false;

    this.explodeTarget = 0.76;
    this.explodeSmooth = 0.76;
    this.focusedLayer = 2;
    this.presetIdx = 0;

    this.orbitTarget = { x: 0.34, y: -0.46 };
    this.orbitSmooth = { x: 0.34, y: -0.46 };
    this.dragging = false;
    this.lastPointer = { x: 0, y: 0 };

    this.layers = [];
    this.toolSquircles = [];

    if (!this._initRenderer()) return;
    this._initScene();
    this._buildArtboard();
    this._bindEvents();

    this.resize();
    this.renderer.setAnimationLoop(this._animate.bind(this));
  }

  _initRenderer() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      return true;
    } catch {
      return false;
    }
  }

  _initScene() {
    this.timer = new THREE.Timer();
    this.scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.75;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(34, 1.35, 0.1, 30);
    this.camera.position.set(0, 0.15, 6.4);
    this.camera.lookAt(0, 0, 0);

    const key = new THREE.DirectionalLight('#fffdf8', 1.3);
    key.position.set(3.5, 5.0, 5.5);
    this.scene.add(key);

    this.stackGroup = new THREE.Group();
    this.scene.add(this.stackGroup);
  }

  _buildArtboard() {
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);
    this.plateGeo = createPlateGeo(3.2, 2.0, 0.14);
    this.borderGeo = new THREE.EdgesGeometry(this.plateGeo);
    this.squircleGeo = createSquircleGeo(0.18, 0.055, 0.055);
    this.sideMat = new THREE.MeshPhysicalMaterial({
      color: '#ecece8',
      roughness: 0.2,
      metalness: 0.05,
      clearcoat: 0.8,
    });

    for (let i = 0; i < 4; i++) {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 640;
      drawLayerCanvas(i, PRESETS[this.presetIdx], c, 0);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;

      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 1.0,
        side: THREE.DoubleSide,
        depthWrite: i === 0,
      });

      const layerGroup = new THREE.Group();
      const plate = new THREE.Mesh(this.plateGeo, mat);
      layerGroup.add(plate);

      const borderMat = new THREE.LineBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.55,
      });
      const border = new THREE.LineSegments(this.borderGeo, borderMat);
      layerGroup.add(border);

      // Build 3D beveled tool squircle cluster beside this layer (staggered 2-col if > 3 tools)
      const tools = LAYER_TOOLS[i];
      const toolMeshes = tools.map((tool, tIdx) => {
        const tTex = createLogoTexture(tool, maxAniso);
        const capMat = new THREE.MeshPhysicalMaterial({
          map: tTex,
          roughness: 0.18,
          clearcoat: 0.9,
          transparent: true,
          opacity: 1.0,
        });
        const tMesh = new THREE.Mesh(this.squircleGeo, [capMat, this.sideMat]);
        const colIdx = tools.length > 3 ? tIdx % 2 : 0;
        const perCol = tools.length > 3 ? Math.ceil(tools.length / 2) : tools.length;
        const rowSlot = tools.length > 3 ? Math.floor(tIdx / 2) : tIdx;
        const rowOffset = rowSlot - (perCol - 1) * 0.5;
        tMesh.position.set(1.92 + colIdx * 0.44, rowOffset * 0.44, 0.06);
        layerGroup.add(tMesh);
        this.toolSquircles.push({
          mesh: tMesh,
          capMat,
          tex: tTex,
          basePos: tMesh.position.clone(),
          layerIdx: i,
          idx: tIdx,
          modes: tool.modes || null,
          modeVis: 1,
        });
        return tMesh;
      });

      this.stackGroup.add(layerGroup);
      this.layers.push({
        idx: i,
        group: layerGroup,
        canvas: c,
        tex,
        mat,
        borderMat,
        toolMeshes,
        visible: true,
        targetVis: 1.0,
        smoothVis: 1.0,
      });
    }
    this._repositionLayer04Tools();
  }

  _repositionLayer04Tools() {
    const mode = PRESETS[this.presetIdx]?.kind || 'image';
    const activeL4 = this.toolSquircles.filter((t) => t.layerIdx === 3 && (!t.modes || t.modes.includes(mode)));
    activeL4.forEach((t, slot) => {
      const offset = slot - (activeL4.length - 1) * 0.5;
      t.basePos.set(1.92, offset * 0.44, 0.06);
      t.mesh.position.y = t.basePos.y;
    });
  }

  setExplode(pct) {
    this.explodeTarget = clamp(pct / 100, 0, 1);
  }

  setPreset(idx) {
    this.presetIdx = clamp(idx, 0, PRESETS.length - 1);
    this._repositionLayer04Tools();
    for (const l of this.layers) {
      drawLayerCanvas(l.idx, PRESETS[this.presetIdx], l.canvas, 0);
      l.tex.needsUpdate = true;
    }
  }

  setLayerVisible(idx, isVisible) {
    const l = this.layers[idx];
    if (!l) return;
    l.visible = isVisible;
    l.targetVis = isVisible ? 1.0 : 0.0;
  }

  focusLayer(idx) {
    this.focusedLayer = idx;
  }

  _bindEvents() {
    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);

    if ('IntersectionObserver' in window) {
      this._observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries) this.isVisible = e.isIntersecting;
        },
        { threshold: 0.08 }
      );
      this._observer.observe(this.canvas);
    } else {
      this.isVisible = true;
    }

    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
      this.orbitTarget.y = clamp(this.orbitTarget.y + dx * 0.007, -1.05, 1.05);
      this.orbitTarget.x = clamp(this.orbitTarget.x + dy * 0.006, -0.45, 0.78);
    });

    const stopDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener('pointerup', stopDrag);
    this.canvas.addEventListener('pointercancel', stopDrag);
  }

  resize() {
    if (!this.renderer) return;
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect?.width || 640));
    const h = Math.max(280, Math.round(rect?.height || 430));
    const aspect = w / h;

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    // Fit nicely inside narrow mobile frames vs wide desktop
    const scale = clamp(aspect * 0.72, 0.68, 1.0);
    this.stackGroup.scale.setScalar(scale);
    this.stackGroup.position.x = aspect < 1.1 ? -0.15 : -0.22;
  }

  _animate() {
    this.timer.update();
    if (!this.isVisible) return;
    const dt = Math.min(this.timer.getDelta(), 0.05);
    const elapsed = this.timer.getElapsed();

    const damp = this.reducedMotion ? 1 : 1 - Math.exp(-10 * dt);
    this.explodeSmooth = lerp(this.explodeSmooth, this.explodeTarget, damp);
    this.orbitSmooth.x = lerp(this.orbitSmooth.x, this.orbitTarget.x, damp);
    this.orbitSmooth.y = lerp(this.orbitSmooth.y, this.orbitTarget.y, damp);

    const idleFloat = !this.dragging && !this.reducedMotion ? Math.sin(elapsed * 0.7) * 0.035 : 0;
    this.stackGroup.rotation.x = this.orbitSmooth.x;
    this.stackGroup.rotation.y = this.orbitSmooth.y + idleFloat;

    // Animate Layer 04 motion playhead cleanly only on video presets
    const activeMode = PRESETS[this.presetIdx]?.kind || 'image';
    const l4 = this.layers[3];
    if (l4 && l4.visible && activeMode === 'video' && !this.reducedMotion) {
      drawLayerCanvas(3, PRESETS[this.presetIdx], l4.canvas, elapsed * 1.4);
      l4.tex.needsUpdate = true;
    }

    for (const l of this.layers) {
      l.smoothVis = lerp(l.smoothVis, l.targetVis, damp);
      l.group.visible = l.smoothVis > 0.01;

      const isFocused = l.idx === this.focusedLayer;
      const focusPull = isFocused && this.explodeSmooth > 0.2 ? 0.14 : 0.0;
      const zSpread = (l.idx - 1.5) * 0.68 * this.explodeSmooth + 0.02 * l.idx;
      const yLift = (l.idx - 1.5) * 0.08 * this.explodeSmooth;

      l.group.position.set(focusPull * 0.35, yLift, zSpread + focusPull);

      const dim = this.focusedLayer >= 0 && !isFocused && this.explodeSmooth > 0.2 ? 0.76 : 1.0;
      l.mat.opacity = l.smoothVis * dim;
      l.borderMat.opacity = l.smoothVis * (isFocused ? 0.92 : 0.42);
    }

    for (const t of this.toolSquircles) {
      const parentLayer = this.layers[t.layerIdx];
      const vis = parentLayer ? parentLayer.smoothVis : 1;
      const modeTarget = !t.modes || t.modes.includes(activeMode) ? 1.0 : 0.0;
      t.modeVis = lerp(t.modeVis, modeTarget, damp);

      const bloom = clamp((this.explodeSmooth - 0.14) / 0.34, 0.0, 1.0);
      const showTools = vis * bloom * t.modeVis;
      t.mesh.visible = showTools > 0.02;
      t.capMat.opacity = showTools;

      const isFocused = t.layerIdx === this.focusedLayer;
      const s = (isFocused ? 1.08 : 0.92) * bloom * t.modeVis;
      t.mesh.scale.setScalar(Math.max(0.001, s));
      t.mesh.position.x = lerp(1.2, t.basePos.x, bloom);
      if (!this.reducedMotion) {
        t.mesh.rotation.y = Math.sin(elapsed * 1.1 + t.idx * 0.8 + t.layerIdx) * 0.16;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (!this.renderer) return;
    window.removeEventListener('resize', this._onResize);
    this._observer?.disconnect();
    this.renderer.setAnimationLoop(null);
    this.plateGeo.dispose();
    this.borderGeo.dispose();
    this.squircleGeo.dispose();
    this.sideMat.dispose();
    for (const l of this.layers) {
      l.mat.dispose();
      l.tex.dispose();
      l.borderMat.dispose();
    }
    for (const t of this.toolSquircles) {
      t.capMat.dispose();
      t.tex.dispose();
    }
    this.envRT.dispose();
    this.renderer.dispose();
  }
}
