import * as THREE from 'three';

function clamp(v, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uAtlas0;
  uniform sampler2D uAtlas1;
  uniform float uReady;
  uniform float uOpacity;
  uniform vec2 uGrid;      // (6.0, 5.0)
  uniform vec2 uCellSize;  // (640, 360) or (480, 270)
  uniform float uFrame;    // 0 .. 59

  vec2 cellUv(float localIdx, vec2 localUv) {
    float cols = uGrid.x;
    float rows = uGrid.y;
    float col = mod(localIdx, cols);
    float row = floor(localIdx / cols);
    float glRow = (rows - 1.0) - row;
    vec2 pad = vec2(1.0) / (uGrid * uCellSize);
    vec2 tileScale = 1.0 / uGrid;
    vec2 origin = vec2(col, glRow) * tileScale;
    return origin + pad + clamp(localUv, 0.0, 1.0) * (tileScale - pad * 2.0);
  }

  vec4 sampleGlobalCell(float globalIdx, vec2 localUv) {
    float idx = clamp(floor(globalIdx + 0.5), 0.0, 59.0);
    if (idx < 29.5) {
      return texture2D(uAtlas0, cellUv(idx, localUv));
    }
    return texture2D(uAtlas1, cellUv(idx - 30.0, localUv));
  }

  void main() {
    if (uReady < 0.5 || uOpacity <= 0.004) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec4 texel = sampleGlobalCell(uFrame, vUv);
    float edgeX = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    float edgeY = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);

    float alpha = clamp(texel.a, 0.0, 1.0) * edgeX * edgeY * uOpacity;
    gl_FragColor = vec4(texel.rgb, alpha);
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

export class HatStage3D {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.runway = options.runway || null;
    this.onFallback = options.onFallback || (() => {});
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.autoRaf = options.autoRaf !== false;

    this.targetProgress = 0;
    this.smoothProgress = 0;
    this.pointerTarget = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };
    this.lastTs = 0;
    this.isInView = false;

    this.runwayDocTop = 0;
    this.runwayBottom = 900;
    this.runwayScrollable = 1;
    this.viewH = window.innerHeight || 900;
    this.isMobile = (window.innerWidth || 1280) <= 900;

    if (!this.canvas || !this._initRenderer()) {
      this.onFallback();
      return;
    }

    const isNarrow = window.innerWidth <= 900;
    const maxTex = this.renderer.capabilities.maxTextureSize || 0;
    const useSmall = isNarrow || maxTex < 3840;
    const suffix = useSmall ? '-sm' : '';
    const cellW = useSmall ? 480 : 640;
    const cellH = useSmall ? 270 : 360;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1.77, 0.1, 20);
    this.camera.position.set(0, 0, 5.0);

    this.uniforms = {
      uAtlas0: { value: null },
      uAtlas1: { value: null },
      uReady: { value: 0.0 },
      uOpacity: { value: isNarrow ? 0.24 : 0.34 },
      uGrid: { value: new THREE.Vector2(6, 5) },
      uCellSize: { value: new THREE.Vector2(cellW, cellH) },
      uFrame: { value: 0.0 },
    };

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
    this.scene.add(this.mesh);

    this._loadAtlases(suffix);
    this.measureMetrics(window.scrollY);
    this.resize();
    this._bindEvents();

    if (this.autoRaf) {
      const loop = (ts) => {
        this.renderFrame(ts, window.scrollY);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  _initRenderer() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      const dprCap = (window.innerWidth || 1280) <= 900 ? 1.5 : 2;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      return true;
    } catch {
      return false;
    }
  }

  _loadAtlases(suffix) {
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);
    let loaded = 0;

    [0, 1].forEach((idx) => {
      loader.load(
        `./assets/hat-atlas-${idx}${suffix}.webp`,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          tex.anisotropy = maxAniso;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          this.uniforms[`uAtlas${idx}`].value = tex;
          loaded += 1;
          if (loaded === 2) {
            this.uniforms.uReady.value = 1.0;
          }
        },
        undefined,
        () => {
          this.onFallback();
        }
      );
    });
  }

  measureMetrics(scrollY = window.scrollY) {
    if (!this.runway) return;
    const rect = this.runway.getBoundingClientRect();
    this.viewH = window.innerHeight || 900;
    this.isMobile = (window.innerWidth || 1280) <= 900;
    this.runwayDocTop = rect.top + scrollY;
    this.runwayBottom = rect.bottom + scrollY;
    this.runwayScrollable = Math.max(1, this.runway.offsetHeight - this.viewH);
  }

  setPointerNormalized(nx, ny) {
    this.pointerTarget.x = clamp(nx, -1, 1);
    this.pointerTarget.y = clamp(ny, -1, 1);
  }

  _computeProgress(scrollY) {
    // Begin spinning slightly before runway top docks and finish smoothly at runway end
    const entryLead = this.viewH * 0.25;
    const totalSpan = Math.max(1, this.runwayScrollable + entryLead);
    const p = clamp((scrollY - (this.runwayDocTop - entryLead)) / totalSpan, 0, 1);
    this.isInView = scrollY + this.viewH >= this.runwayDocTop - 220 && scrollY <= this.runwayBottom + 220;
    return p;
  }

  renderFrame(ts, scrollY = window.scrollY) {
    this.targetProgress = this._computeProgress(scrollY);
    if (!this.renderer || !this.isInView) return this.smoothProgress;

    const dt = this.lastTs ? Math.min(0.05, (ts - this.lastTs) / 1000) : 0.016;
    this.lastTs = ts;

    const damp = this.reducedMotion ? 1 : 1 - Math.exp(-12 * dt);
    this.smoothProgress = lerp(this.smoothProgress, this.targetProgress, damp);
    this.pointerSmooth.x = lerp(this.pointerSmooth.x, this.pointerTarget.x, damp);
    this.pointerSmooth.y = lerp(this.pointerSmooth.y, this.pointerTarget.y, damp);

    // Map 0..1 scroll progress directly across 0..59 (full 360 degree turn)
    this.uniforms.uFrame.value = Math.round(this.smoothProgress * 59);

    // Subtle lowered background opacity behind crisp foreground milestones
    const baseOp = this.isMobile ? 0.18 : 0.24;
    const fadeEdge =
      clamp(this.smoothProgress / 0.06, 0.6, 1.0) *
      clamp((1.0 - this.smoothProgress) / 0.06, 0.6, 1.0);
    this.uniforms.uOpacity.value = baseOp * fadeEdge;

    const pScale = this.reducedMotion ? 1.0 : lerp(0.95, 1.07, Math.sin(this.smoothProgress * Math.PI));
    this.mesh.scale.set(this.baseScaleW * pScale, this.baseScaleH * pScale, 1);
    this.mesh.position.set(
      this.reducedMotion ? 0 : -this.pointerSmooth.x * 0.14,
      this.reducedMotion ? 0 : this.pointerSmooth.y * 0.08,
      0
    );
    this.mesh.rotation.z = this.reducedMotion ? 0 : -this.pointerSmooth.x * 0.035;

    this.renderer.render(this.scene, this.camera);
    return this.smoothProgress;
  }

  resize() {
    if (!this.renderer || !this.canvas) return;
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(280, Math.round(rect?.width || window.innerWidth));
    const h = Math.max(280, Math.round(rect?.height || window.innerHeight));
    const aspect = w / h;

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    const dist = this.camera.position.z;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const viewH = 2 * Math.tan(vFov / 2) * dist;
    const viewW = viewH * aspect;

    // 16:9 graduation hat plane sized cleanly behind the center timeline
    const capAspect = 16 / 9;
    this.baseScaleW = Math.min(viewW * 0.92, viewH * 0.96 * capAspect);
    this.baseScaleH = this.baseScaleW / capAspect;
    this.mesh.scale.set(this.baseScaleW, this.baseScaleH, 1);
  }

  _bindEvents() {
    this._lastW = window.innerWidth || 0;
    this._lastH = window.innerHeight || 0;
    this._onResize = () => {
      const nw = window.innerWidth || 0;
      const nh = window.innerHeight || 0;
      if (nw <= 900 && nw === this._lastW && Math.abs(nh - this._lastH) < 120) return;
      this._lastW = nw;
      this._lastH = nh;
      this.measureMetrics(window.scrollY);
      this.resize();
    };
    window.addEventListener('resize', this._onResize);
  }

  dispose() {
    if (!this.renderer) return;
    window.removeEventListener('resize', this._onResize);
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.uniforms.uAtlas0.value?.dispose();
    this.uniforms.uAtlas1.value?.dispose();
    this.renderer.dispose();
  }
}
