import * as THREE from 'three';

function clamp(v, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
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
  uniform vec2 uGrid;       // (6.0, 5.0)
  uniform vec2 uCellSize;
  uniform float uCurrCell;
  uniform float uBlinkCell; // 58
  uniform float uBlinkMix;  // 0..1
  uniform vec2 uBlurVec;
  uniform vec4 uFadeEdges;  // (leftFadeEnd, rightFadeStart, topFadeStart, bottomFadeEnd)
  uniform float uKeyBg;     // 0 = off (landscape desktop), 1 = remove neutral studio backdrop
  uniform vec3 uBgParams;   // (lumaMin, lumaMax, satMax)

  vec2 cellUv(float localIdx, vec2 localUv) {
    float cols = uGrid.x;
    float rows = uGrid.y;
    float col = mod(localIdx, cols);
    float row = floor(localIdx / cols);
    float glRow = (rows - 1.0) - row;
    vec2 pad = vec2(1.0) / (uGrid * uCellSize);
    vec2 tileScale = 1.0 / uGrid;
    vec2 clampedLocal = clamp(localUv, 0.0, 1.0);
    vec2 origin = vec2(col, glRow) * tileScale;
    return origin + pad + clampedLocal * (tileScale - pad * 2.0);
  }

  vec3 sampleGlobalCell(float globalIdx, vec2 localUv) {
    if (globalIdx < 29.5) {
      return texture2D(uAtlas0, cellUv(globalIdx, localUv)).rgb;
    }
    return texture2D(uAtlas1, cellUv(globalIdx - 30.0, localUv)).rgb;
  }

  void main() {
    if (uReady < 0.5 || uOpacity <= 0.004) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float headMask = smoothstep(0.30, 0.52, vUv.y);
    vec2 blur = uBlurVec * headMask;
    float blurMag = length(blur);

    vec3 poseColor;
    if (blurMag > 0.00025) {
      vec3 c0 = sampleGlobalCell(uCurrCell, vUv);
      vec3 c1 = sampleGlobalCell(uCurrCell, vUv + blur * 0.5);
      vec3 c2 = sampleGlobalCell(uCurrCell, vUv - blur * 0.5);
      vec3 c3 = sampleGlobalCell(uCurrCell, vUv + blur);
      vec3 c4 = sampleGlobalCell(uCurrCell, vUv - blur);
      poseColor = c0 * 0.34 + (c1 + c2) * 0.22 + (c3 + c4) * 0.11;
    } else {
      poseColor = sampleGlobalCell(uCurrCell, vUv);
    }

    if (uBlinkMix > 0.005) {
      poseColor = mix(poseColor, sampleGlobalCell(uBlinkCell, vUv), uBlinkMix);
    }

    float leftFade = uFadeEdges.x > 0.001 ? smoothstep(0.0, uFadeEdges.x, vUv.x) : 1.0;
    float rightFade = uFadeEdges.y < 0.999 ? smoothstep(0.92, uFadeEdges.y, vUv.x) : 1.0;
    float topFade = uFadeEdges.z < 0.999 ? smoothstep(1.0, uFadeEdges.z, vUv.y) : 1.0;
    float bottomFade = uFadeEdges.w > 0.001 ? smoothstep(0.0, uFadeEdges.w, vUv.y) : 1.0;
    float alpha = leftFade * rightFade * topFade * bottomFade * uOpacity;

    if (uKeyBg > 0.5 && alpha > 0.004) {
      // Textures are decoded SRGBColorSpace -> linear; convert back to sRGB for stable chroma/luma keying
      vec3 srgb = pow(max(poseColor, vec3(0.0)), vec3(1.0 / 2.2));
      float maxC = max(srgb.r, max(srgb.g, srgb.b));
      float minC = min(srgb.r, min(srgb.g, srgb.b));
      float sat = maxC - minC;
      float luma = dot(srgb, vec3(0.299, 0.587, 0.114));

      // Detect neutral studio background pixels (smooth ramp eliminates halo, vignette & WebP speckle)
      float isNeutral = 1.0 - smoothstep(uBgParams.z * 0.55, uBgParams.z, sat);
      float isBgLuma = smoothstep(uBgParams.x - 0.05, uBgParams.x + 0.04, luma);
      float bgMask = isNeutral * isBgLuma;

      // Protect clear glasses / face center & shirt torso so white stripes/buttons/lenses stay solid
      vec2 fUv = (vUv - vec2(0.51, 0.57)) / vec2(0.145, 0.115);
      float faceProtect = 1.0 - smoothstep(0.75, 1.08, length(fUv));
      // Shirt body trapezoid (below neck, tapering smoothly inward at shoulders)
      float torsoTop = smoothstep(0.41, 0.31, vUv.y);
      float torsoHalfW = mix(0.24, 0.42, clamp((0.39 - vUv.y) / 0.32, 0.0, 1.0));
      float torsoX = 1.0 - smoothstep(torsoHalfW - 0.05, torsoHalfW + 0.02, abs(vUv.x - 0.51));
      float torsoProtect = torsoTop * torsoX;
      float protect = max(faceProtect, torsoProtect);

      float keep = 1.0 - bgMask * (1.0 - protect);
      alpha *= clamp(keep, 0.0, 1.0);
    }

    gl_FragColor = vec4(poseColor, alpha);
    #include <colorspace_fragment>
  }
`;

const RING_MAX = 48;

function angleRadToRingPos(rad, stops) {
  const deg = THREE.MathUtils.radToDeg(rad);
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (deg <= a.deg && deg >= b.deg) {
      const t = (a.deg - deg) / (a.deg - b.deg);
      return clamp(lerp(a.pos, b.pos, t), 0, RING_MAX);
    }
  }
  return 0;
}

class LookRig {
  constructor(scene, config, useSmallAtlas, reducedMotion) {
    this.scene = scene;
    this.config = config;
    this.useSmallAtlas = useSmallAtlas;
    this.reducedMotion = reducedMotion;

    this.targetLook = { x: 0, y: 0 };
    this.isActive = false;
    this.opacity = config.initialOpacity ?? 1.0;

    this.centerCell = config.centerCell;
    this.blinkCell = config.blinkCell;
    this.currCell = this.centerCell;
    this.ringPos = RING_MAX;
    this.state = 'center'; // 'center' | 'ring' | 'bridge'
    this.bridgeSeq = [];
    this.bridgeIdx = 0;
    this.bridgeGoal = 'center'; // 'center' | 'ring'
    this.bridgeFps = 26;
    this.idleTimer = 0.0;
    this.angularVel = 0.0;
    this.smoothBlur = new THREE.Vector2(0, 0);

    this.nextBlinkAt = 2.8 + Math.random() * 1.4;
    this.blinkProgress = -1;

    this.eyeScreenAnchor = { x: config.side === 'left' ? 0.26 : 0.74, y: 0.36 };
    this.basePos = new THREE.Vector3(0, 0, 0);
    this.baseScale = new THREE.Vector3(1, 1, 1);
    this.cachedMobileBox = null;
    this.mobileMetrics = null;

    const cellW = useSmallAtlas ? config.smSize[0] : config.lgSize[0];
    const cellH = useSmallAtlas ? config.smSize[1] : config.lgSize[1];

    this.uniforms = {
      uAtlas0: { value: null },
      uAtlas1: { value: null },
      uReady: { value: 0.0 },
      uOpacity: { value: this.opacity },
      uGrid: { value: new THREE.Vector2(6, 5) },
      uCellSize: { value: new THREE.Vector2(cellW, cellH) },
      uCurrCell: { value: this.centerCell },
      uBlinkCell: { value: this.blinkCell },
      uBlinkMix: { value: 0.0 },
      uBlurVec: { value: new THREE.Vector2(0, 0) },
      uFadeEdges: { value: new THREE.Vector4(0.28, 1.0, 0.90, 0.0) },
      uKeyBg: { value: 0.0 },
      uBgParams: { value: new THREE.Vector3(config.bgLumaMin ?? 0.74, 0.99, config.bgSatMax ?? 0.068) },
    };

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 1), this.material);
    this.mesh.renderOrder = config.renderOrder || 0;
    this.scene.add(this.mesh);
    this._loadAtlases();
  }

  _loadAtlases() {
    const loader = new THREE.TextureLoader();
    const suffix = this.useSmallAtlas ? '-sm' : '';
    let loaded = 0;

    const configureTex = (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      return tex;
    };

    const markLoaded = () => {
      loaded += 1;
      if (loaded === 2) {
        this.uniforms.uReady.value = 1.0;
        this.config.onReady?.();
      }
    };

    const onError = () => this.config.onFallback?.();

    loader.load(
      `./assets/${this.config.prefix}atlas-0${suffix}.webp`,
      (t) => {
        this.uniforms.uAtlas0.value = configureTex(t);
        markLoaded();
      },
      undefined,
      onError
    );

    loader.load(
      `./assets/${this.config.prefix}atlas-1${suffix}.webp`,
      (t) => {
        this.uniforms.uAtlas1.value = configureTex(t);
        markLoaded();
      },
      undefined,
      onError
    );
  }

  setLookClient(clientX, clientY) {
    const vw = window.innerWidth || 1;
    const vh = window.innerHeight || 1;
    const ax = this.eyeScreenAnchor.x * vw;
    const ay = this.eyeScreenAnchor.y * vh;

    const leftSpan = Math.max(vw * 0.22, ax * 0.84);
    const rightSpan = Math.max(vw * 0.22, (vw - ax) * 0.88);
    const dx = clientX - ax;
    const nx = dx < 0 ? dx / leftSpan : dx / rightSpan;

    const upSpan = Math.max(vh * 0.24, ay * 0.78);
    const downSpan = Math.max(vh * 0.28, (vh - ay) * 0.62);
    const dy = ay - clientY;
    const ny = dy > 0 ? dy / upSpan : dy / downSpan;

    this.targetLook.x = clamp(nx, -1, 1);
    this.targetLook.y = clamp(ny, -1, 1);
    this.isActive = true;
  }

  setLookNormalized(nx, ny) {
    this.targetLook.x = clamp(nx, -1, 1);
    this.targetLook.y = clamp(ny, -1, 1);
    this.isActive = Math.hypot(this.targetLook.x, this.targetLook.y) >= 0.16;
  }

  returnToCenter() {
    this.isActive = false;
    this.targetLook.x = 0;
    this.targetLook.y = 0;
  }

  layout(viewW, viewH, isMobile, vw, vh, scrollY = window.scrollY) {
    const cellAspect = this.config.lgSize[0] / this.config.lgSize[1];
    const isTallPortraitDesktop = !isMobile && vh > vw * 1.15;

    if (isMobile || isTallPortraitDesktop) {
      const anchorEl = this.config.anchorEl;
      const rect = anchorEl ? anchorEl.getBoundingClientRect() : null;
      // Fit strictly inside the spacer element's rendered height so hair never overlaps buttons or next section
      const spacerWorldH =
        rect && rect.height > 20 ? (rect.height / vh) * viewH * (isTallPortraitDesktop ? 0.98 : 0.94) : clamp(viewH * 0.42, 1.4, viewH * 0.46);
      const maxWidthFrac = isTallPortraitDesktop ? 0.54 : 0.92;
      const targetH = Math.min(spacerWorldH, (viewW * maxWidthFrac) / cellAspect);
      const targetW = targetH * cellAspect;
      this.baseScale.set(targetW, targetH, 1);

      if (rect && rect.height > 20) {
        this.cachedMobileBox = {
          centerXNorm: (rect.left + rect.width * 0.5) / vw,
          docTop: rect.top + Math.round(scrollY),
          docBottom: rect.bottom + Math.round(scrollY),
        };
      }
      this.mobileMetrics = { viewW, viewH, vh, targetH };
      this.uniforms.uKeyBg.value = 1.0;
      if (this.config.side === 'left') {
        this.uniforms.uFadeEdges.value.set(0.14, 0.82, 0.88, 0.08);
      } else {
        this.uniforms.uFadeEdges.value.set(0.14, 0.86, 0.88, 0.08);
      }
      this.mesh.scale.copy(this.baseScale);
      this.updateMobileFromScroll(scrollY);
      return;
    }

    this.uniforms.uKeyBg.value = 0.0;
    this.cachedMobileBox = null;
    this.mobileMetrics = null;
    const targetH = Math.min(viewH * 0.94, (viewW * 0.56) / cellAspect);
    const targetW = targetH * cellAspect;
    this.baseScale.set(targetW, targetH, 1);

    const yBottomFlush = -viewH * 0.5 + targetH * 0.5 - 0.04;
    let posX;
    if (this.config.side === 'left') {
      posX = -viewW * 0.5 + targetW * 0.5 - 0.04;
      // Feather both left & right edges (and keep far-right watermark completely hidden)
      this.uniforms.uFadeEdges.value.set(0.20, 0.72, 0.90, 0.0);
    } else {
      posX = viewW * 0.5 - targetW * 0.5 + 0.04;
      this.uniforms.uFadeEdges.value.set(0.28, 1.0, 0.90, 0.0);
    }

    this.basePos.set(posX, yBottomFlush, 0);
    const eyeWorldX = posX + (this.config.eyeU - 0.5) * targetW;
    const eyeWorldY = yBottomFlush + (this.config.eyeV - 0.5) * targetH;
    this.eyeScreenAnchor = {
      x: 0.5 + eyeWorldX / viewW,
      y: 0.5 - eyeWorldY / viewH,
    };

    this.mesh.scale.copy(this.baseScale);
    this.mesh.position.copy(this.basePos);
  }

  updateMobileFromScroll(scrollY) {
    if (!this.cachedMobileBox || !this.mobileMetrics) return;
    const y = Math.round(scrollY);
    const { centerXNorm, docTop, docBottom } = this.cachedMobileBox;
    const { viewW, viewH, vh, targetH } = this.mobileMetrics;
    const top = docTop - y;
    const bottom = docBottom - y;
    const bottomNorm = bottom / vh;
    const worldX = (centerXNorm - 0.5) * viewW;
    const worldY = (0.5 - bottomNorm) * viewH + targetH * 0.5;

    this.basePos.set(worldX, worldY, 0);
    this.mesh.position.copy(this.basePos);
    this.eyeScreenAnchor = {
      x: centerXNorm,
      y: bottomNorm - (targetH * 0.68) / viewH,
    };
    if (bottom <= 0 || top >= vh) {
      this.opacity = 0.0;
      return;
    }
    // Keep crisp original opacity while on screen; feather only as it exits past the fixed 56px header
    const fadeTop = clamp((bottom - 56) / 96, 0, 1);
    const fadeBot = clamp((vh - top) / 80, 0, 1);
    this.opacity = Math.min(fadeTop, fadeBot);
  }

  setDesktopOpacity(op) {
    this.opacity = clamp(op, 0, 1);
  }

  _startBridge(seq, goal, fps = 26) {
    if (this.reducedMotion || seq.length <= 1) {
      this.state = goal;
      this.currCell = goal === 'center' ? this.centerCell : seq[seq.length - 1];
      if (goal === 'ring') this.ringPos = this.currCell;
      this.angularVel = 0;
      return;
    }
    this.state = 'bridge';
    this.bridgeSeq = seq;
    this.bridgeIdx = 0;
    this.bridgeGoal = goal;
    this.bridgeFps = fps;
    this.currCell = seq[0];
    this.angularVel = 0;
  }

  _stepRingLinear(targetPos, dt, maxRate = 40.0, kp = 9.5) {
    const delta = targetPos - this.ringPos;
    if (Math.abs(delta) < 0.06) {
      this.ringPos = targetPos;
      this.angularVel = 0;
      return true;
    }
    if (this.reducedMotion) {
      this.ringPos = targetPos;
      this.angularVel = 0;
      return true;
    }
    const desiredVel = clamp(delta * kp, -maxRate, maxRate);
    this.angularVel = desiredVel;
    const step = desiredVel * dt;
    if (Math.abs(step) >= Math.abs(delta)) {
      this.ringPos = targetPos;
      this.angularVel = 0;
      return true;
    }
    this.ringPos = clamp(this.ringPos + step, 0, RING_MAX);
    return false;
  }

  update(dt, elapsed) {
    this.uniforms.uOpacity.value = this.opacity;
    this.mesh.visible = this.opacity > 0.004;
    if (!this.mesh.visible) return;

    const radius = Math.hypot(this.targetLook.x, this.targetLook.y);
    const rawWantsCenter = !this.isActive || radius < 0.16;

    // Small debounce prevents bouncing to center when moving between neighboring buttons
    if (rawWantsCenter) {
      this.idleTimer = Math.min(1.0, this.idleTimer + dt);
    } else {
      this.idleTimer = 0.0;
    }
    const wantsCenter = rawWantsCenter && (this.state === 'center' || this.idleTimer >= 0.14);

    let targetBlurX = 0;
    let targetBlurY = 0;

    if (this.state === 'bridge') {
      this.bridgeIdx += dt * this.bridgeFps;
      const maxIdx = this.bridgeSeq.length - 1;
      if (this.bridgeIdx >= maxIdx) {
        const finalCell = this.bridgeSeq[maxIdx];
        this.currCell = finalCell;
        this.state = this.bridgeGoal;
        if (this.bridgeGoal === 'ring') {
          this.ringPos = finalCell;
        }
      } else {
        this.currCell = this.bridgeSeq[Math.round(this.bridgeIdx)];
      }
      this.angularVel = 0;
    } else if (wantsCenter) {
      if (this.state === 'ring') {
        const useStartBridge = Boolean(this.config.exitFromStart) && this.ringPos < 22;
        const exitTarget = useStartBridge ? 0 : RING_MAX;
        const arrived = this._stepRingLinear(exitTarget, dt, 48.0, 9.0);
        this.currCell = Math.round(this.ringPos);
        if (arrived) {
          const seq = useStartBridge ? this.config.exitFromStart : this.config.exitFromEnd;
          this._startBridge(seq, 'center', this.config.exitFps || 24);
        }
      } else {
        this.currCell = this.centerCell;
        this.angularVel = 0;
      }
    } else if (!rawWantsCenter) {
      const targetRingPos = angleRadToRingPos(
        Math.atan2(this.targetLook.y, this.targetLook.x),
        this.config.angleStops
      );
      if (this.state === 'center') {
        const useStartEnter = Boolean(this.config.enterToStart) && targetRingPos < 22;
        const seq = useStartEnter ? this.config.enterToStart : this.config.enterToEnd;
        this._startBridge(seq, 'ring', this.config.enterFps || 30);
      } else {
        this._stepRingLinear(targetRingPos, dt, 42.0, 10.5);
        this.currCell = Math.round(this.ringPos);
      }
    }

    // Gentle directional micro-blur ONLY during fast active ring sweeps (zero on bridge / rest)
    if (!this.reducedMotion && this.state === 'ring' && !wantsCenter && Math.abs(this.angularVel) > 16.0) {
      const theta = (this.ringPos / RING_MAX) * Math.PI * 2;
      const strength = clamp((Math.abs(this.angularVel) - 16.0) / 36.0, 0, 1) * 0.0022;
      const sign = Math.sign(this.angularVel);
      targetBlurX = Math.sin(theta) * strength * sign;
      targetBlurY = Math.cos(theta) * strength * sign * 0.55;
    }

    const blurDamp = 1 - Math.exp(-18 * dt);
    this.smoothBlur.x = lerp(this.smoothBlur.x, targetBlurX, blurDamp);
    this.smoothBlur.y = lerp(this.smoothBlur.y, targetBlurY, blurDamp);
    this.uniforms.uBlurVec.value.copy(this.smoothBlur);

    this.uniforms.uCurrCell.value = this.currCell;

    let blinkMix = 0;
    if (!this.reducedMotion && this.state === 'center') {
      if (this.blinkProgress < 0 && elapsed >= this.nextBlinkAt) {
        this.blinkProgress = 0;
      }
      if (this.blinkProgress >= 0) {
        this.blinkProgress += dt / 0.15;
        if (this.blinkProgress >= 1) {
          this.blinkProgress = -1;
          this.nextBlinkAt = elapsed + 3.6 + Math.random() * 2.8;
        } else {
          blinkMix = Math.sin(this.blinkProgress * Math.PI);
        }
      }
    } else {
      this.blinkProgress = -1;
    }
    this.uniforms.uBlinkMix.value = blinkMix;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    if (this.uniforms.uAtlas0.value) this.uniforms.uAtlas0.value.dispose();
    if (this.uniforms.uAtlas1.value) this.uniforms.uAtlas1.value.dispose();
  }
}

export class PortfolioStage3D {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.onFallback = options.onFallback || (() => {});
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scrollProgress = 0;

    if (!this._initRenderer()) {
      this.onFallback();
      return;
    }

    const maxTex = this.renderer.capabilities.maxTextureSize || 0;
    if (maxTex < 2880) {
      this.renderer.dispose();
      this.renderer = null;
      this.onFallback();
      return;
    }

    const isNarrow = window.innerWidth <= 900;
    const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
    const useSmallAtlas = isNarrow || lowMem || maxTex < 3840;

    this.timer = new THREE.Timer();
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 30);
    this.camera.position.set(0, 0, 5.2);

    this.rigs = {
      home: new LookRig(
        this.scene,
        {
          prefix: '',
          side: 'right',
          lgSize: [640, 720],
          smSize: [480, 540],
          eyeU: 0.54,
          eyeV: 0.68,
          initialOpacity: 1.0,
          renderOrder: 1,
          bgLumaMin: 0.76,
          bgSatMax: 0.072,
          centerCell: 57,
          blinkCell: 58,
          exitFromEnd: [48, 49, 50, 51, 52, 53, 54, 55, 56, 57],
          exitFromStart: [0, 59, 57],
          enterToEnd: [57, 56, 55, 54, 53, 52, 51, 50, 49, 48],
          enterToStart: [57, 59, 0],
          exitFps: 24,
          enterFps: 30,
          anchorEl: options.homeAnchor,
          onReady: options.onHomeReady,
          onFallback: () => options.onFallback?.('home'),
          angleStops: [
            { deg: 180, pos: 0.0 },
            { deg: 135, pos: 5.98 },
            { deg: 90, pos: 14.34 },
            { deg: 45, pos: 20.32 },
            { deg: 0, pos: 26.29 },
            { deg: -45, pos: 33.46 },
            { deg: -90, pos: 38.5 },
            { deg: -135, pos: 44.0 },
            { deg: -180, pos: 48.0 },
          ],
        },
        useSmallAtlas,
        this.reducedMotion
      ),
      about: new LookRig(
        this.scene,
        {
          prefix: 'p2-',
          side: 'left',
          lgSize: [640, 664],
          smSize: [480, 498],
          eyeU: 0.50,
          eyeV: 0.67,
          initialOpacity: 0.0,
          renderOrder: 2,
          bgLumaMin: 0.58,
          bgSatMax: 0.058,
          centerCell: 55,
          blinkCell: 58,
          exitFromEnd: [48, 49, 50, 51, 52, 53, 54, 55],
          exitFromStart: null,
          enterToEnd: [55, 54, 53, 52, 51, 50, 49, 48],
          enterToStart: null,
          exitFps: 24,
          enterFps: 30,
          anchorEl: options.aboutAnchor,
          onReady: options.onAboutReady,
          onFallback: () => options.onFallback?.('about'),
          angleStops: [
            { deg: 180, pos: 0.0 },
            { deg: 135, pos: 7.17 },
            { deg: 90, pos: 13.15 },
            { deg: 45, pos: 17.93 },
            { deg: 0, pos: 23.90 },
            { deg: -45, pos: 31.07 },
            { deg: -90, pos: 38.24 },
            { deg: -135, pos: 44.22 },
            { deg: -180, pos: 48.0 },
          ],
        },
        useSmallAtlas,
        this.reducedMotion
      ),
    };

    this._lastW = window.innerWidth || 0;
    this._lastH = window.innerHeight || 0;
    this._cleared = false;
    this.autoRaf = options.autoRaf !== false;
    this._onResize = () => {
      const nw = window.innerWidth || 0;
      const nh = window.innerHeight || 0;
      // Ignore mobile browser URL-bar height slides (< 120px vertical only)
      if (nw <= 900 && nw === this._lastW && Math.abs(nh - this._lastH) < 120) return;
      this._lastW = nw;
      this._lastH = nh;
      this.resize(window.scrollY);
    };
    window.addEventListener('resize', this._onResize);
    this.resize();
    if (this.autoRaf) {
      this.renderer.setAnimationLoop(this._animate.bind(this));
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

  setScrollProgress(toAboutT, pastAboutT = 0, scrollY = window.scrollY) {
    this.scrollProgress = clamp(toAboutT, 0, 1);
    this.pastAboutProgress = clamp(pastAboutT, 0, 1);
    if (!this.renderer) return;
    const isTallPortrait = window.innerWidth > 900 && window.innerHeight > window.innerWidth * 1.15;
    if (window.innerWidth > 900 && !isTallPortrait) {
      const fadeOutP2 = 1.0 - smoothstep(0.0, 0.55, this.pastAboutProgress);
      this.rigs.home.setDesktopOpacity(1.0 - smoothstep(0.06, 0.66, this.scrollProgress));
      this.rigs.about.setDesktopOpacity(smoothstep(0.28, 0.88, this.scrollProgress) * fadeOutP2);
    } else {
      this.updateMobileLayout(scrollY);
    }
  }

  updateMobileLayout(scrollY = window.scrollY) {
    const isTallPortrait = window.innerWidth > 900 && window.innerHeight > window.innerWidth * 1.15;
    if (!this.renderer || (window.innerWidth > 900 && !isTallPortrait)) return;
    this.rigs.home.updateMobileFromScroll(scrollY);
    this.rigs.about.updateMobileFromScroll(scrollY);
  }

  getRig(name) {
    return this.rigs?.[name];
  }

  resize(scrollY = window.scrollY) {
    if (!this.renderer) return;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);

    const dist = this.camera.position.z;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const viewH = 2 * Math.tan(vFov / 2) * dist;
    const viewW = viewH * aspect;
    const isMobile = w <= 900;
    const isTallPortrait = !isMobile && h > w * 1.15;

    this.rigs.home.layout(viewW, viewH, isMobile, w, h, scrollY);
    this.rigs.about.layout(viewW, viewH, isMobile, w, h, scrollY);

    if (!isMobile && !isTallPortrait) {
      this.setScrollProgress(this.scrollProgress, this.pastAboutProgress || 0, scrollY);
    }
  }

  renderFrame() {
    if (!this.renderer) return;
    this._animate();
  }

  _animate() {
    const anyVisible = this.rigs.home.opacity > 0.004 || this.rigs.about.opacity > 0.004;
    if (!anyVisible) {
      if (!this._cleared) {
        this.renderer.clear();
        this._cleared = true;
      }
      return;
    }
    this._cleared = false;
    this.timer.update();
    const dt = Math.min(this.timer.getDelta(), 0.05);
    const elapsed = this.timer.getElapsed();

    this.rigs.home.update(dt, elapsed);
    this.rigs.about.update(dt, elapsed);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (!this.renderer) return;
    window.removeEventListener('resize', this._onResize);
    this.renderer.setAnimationLoop(null);
    this.rigs.home.dispose();
    this.rigs.about.dispose();
    this.renderer.dispose();
  }
}
