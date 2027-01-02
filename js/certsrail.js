export const CERTIFICATES = [
  {
    id: 'claude-101',
    index: '01',
    title: 'Claude 101',
    issuer: 'Claude Academy',
    date: 'Dec 22, 2026',
    metaPill: 'Claude Academy · Dec 2026',
    category: 'Course completion badge',
    focus: 'Prompting · AI workflows · Claude fundamentals',
    credential: 'Verify on Claude Academy ↗',
    verifyUrl: 'https://academy.claude.com/verify/9405d1aa8472cf2d5c40f7bc9a2c91e1',
    description:
      'Completed Claude Academy’s foundational Claude 101 course covering structured prompting, reasoning workflows, and applied AI productivity for creative and studio projects',
    thumb: './assets/certificates/cert-01-claude-101-md.webp',
    full: './assets/certificates/cert-01-claude-101.webp',
    bg: '#f2f0ec',
  },
  {
    id: 'be10x-ai',
    index: '02',
    title: 'AI Tools & Claude Workshop',
    issuer: 'be10X',
    date: 'Jun 7, 2026',
    metaPill: 'be10X · Jun 2026',
    category: 'Verified workshop certificate',
    focus: 'AI presentations · Analysis · Rapid workflows',
    credential: 'be10X Verified · Issued June 7, 2026',
    description:
      'Hands-on workshop focused on accelerating presentations, structured data analysis, and rapid AI-assisted prototyping and debugging workflows',
    thumb: './assets/certificates/cert-02-be10x-ai-md.webp',
    full: './assets/certificates/cert-02-be10x-ai.webp',
    bg: '#f2f0ec',
  },
  {
    id: 'google-genai',
    index: '03',
    title: 'Gen AI Academy APAC 2026',
    issuer: 'Google Cloud × Hack2skill',
    date: 'May 19, 2026',
    metaPill: 'Google Cloud · May 2026',
    category: 'Cohort 1 hackathon certificate',
    focus: 'Generative AI · Google Cloud · Real-world solutions',
    credential: 'ID · 2026H2S05GCGENAIAPACC1-P00719',
    description:
      'Participated in the Google Cloud Gen AI Academy APAC 2026 Cohort 1 Hackathon powered by Hack2skill, building practical AI-driven solutions using Google Cloud technologies',
    thumb: './assets/certificates/cert-03-google-genai-md.webp',
    full: './assets/certificates/cert-03-google-genai.webp',
    bg: '#141413',
  },
  {
    id: 'datacamp-alteryx',
    index: '04',
    title: 'Introduction to Alteryx',
    issuer: 'DataCamp',
    date: 'Feb 18, 2026',
    metaPill: 'DataCamp · Feb 2026',
    category: 'Statement of accomplishment · 2 hrs',
    focus: 'Data preparation · Workflow automation · Analytics',
    credential: 'Certificate #46,229,054',
    description:
      'Completed DataCamp’s two-hour Introduction to Alteryx track covering visual data workflow design, cleaning pipelines, and automated analytical reporting',
    thumb: './assets/certificates/cert-04-datacamp-alteryx-md.webp',
    full: './assets/certificates/cert-04-datacamp-alteryx.webp',
    bg: '#141d26',
  },
  {
    id: 'linkedin-genai',
    index: '05',
    title: 'What Is Generative AI?',
    issuer: 'LinkedIn Learning',
    date: 'Feb 17, 2026',
    metaPill: 'LinkedIn Learning · Feb 2026',
    category: 'Course completion · 1 hr 3 min',
    focus: 'Generative AI tools · AI foundations',
    credential: 'ID · 0435ae6ec2f78601bb4bcae5750b0df97158af2fd44e26f255f398371403a8cd',
    description:
      'Covered core generative AI concepts, model capabilities, creative applications, and responsible deployment of generative tools inside everyday design workflows',
    thumb: './assets/certificates/cert-05-linkedin-genai-md.webp',
    full: './assets/certificates/cert-05-linkedin-genai.webp',
    bg: '#f2f0ec',
  },
  {
    id: 'deloitte-analytics',
    index: '06',
    title: 'Data Analytics Job Simulation',
    issuer: 'Deloitte × Forage',
    date: 'Feb 14, 2026',
    metaPill: 'Deloitte · Feb 2026',
    category: 'Practical job simulation',
    focus: 'Data analysis · Forensic technology',
    credential: 'Enrolment · gcWYTYx5YMCCRZ6ek | User · QB8C5Gm2BDQoqApiD',
    description:
      'Completed practical Deloitte simulation tasks via Forage spanning structured data analysis and forensic technology problem solving',
    thumb: './assets/certificates/cert-06-deloitte-analytics-md.webp',
    full: './assets/certificates/cert-06-deloitte-analytics.webp',
    bg: '#f2f0ec',
  },
  {
    id: 'udemy-after-effects',
    index: '07',
    title: 'Adobe After Effects & Motion',
    issuer: 'Udemy · Sayman Creative',
    date: 'Oct 31, 2024',
    metaPill: 'Udemy · Oct 2024',
    category: 'Certificate of completion · 4.5 hrs',
    focus: 'Motion graphics · Keyframe animation · Compositing',
    credential: 'ID · UC-fb5e2bb4-ee83-4d86-828a-962e119b9af1',
    description:
      'Completed 4.5 hours of hands-on motion graphics and animation training in Adobe After Effects, building foundational pacing, easing, and compositing discipline',
    thumb: './assets/certificates/cert-07-udemy-after-effects-md.webp',
    full: './assets/certificates/cert-07-udemy-after-effects.webp',
    bg: '#f2f0ec',
  },
];

function clamp(v, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

function mapScrollToIdx(scrollP, maxIdx, anchor) {
  if (!anchor) return scrollP * maxIdx;
  const { s0, i0 } = anchor;
  if (Math.abs(scrollP - s0) <= 0.0005) return i0;
  if (scrollP > s0) {
    if (s0 >= 0.999) return i0;
    return i0 + ((scrollP - s0) / (1 - s0)) * (maxIdx - i0);
  }
  if (s0 <= 0.001) return i0;
  return i0 - ((s0 - scrollP) / s0) * i0;
}

/**
 * Pure 2D flat horizontal linear certificate rail driven by Lenis scroll.
 * Zero layout reads inside renderFrame(); only GPU transform / opacity / zIndex updates.
 */
export class CertLinearRail {
  constructor(options = {}) {
    this.runway = options.runway;
    this.stage = options.stage;
    this.track = options.track;
    this.progressBar = options.progressBar;
    this.counterEl = options.counterEl;
    this.titleEl = options.titleEl;
    this.pillEl = options.pillEl;
    this.prevBtn = options.prevBtn;
    this.nextBtn = options.nextBtn;
    this.inspectBtn = options.inspectBtn;
    this.onRequestScroll = options.onRequestScroll || (() => {});
    this.onInspect = options.onInspect || (() => {});

    this.items = CERTIFICATES;
    this.cards = [];
    this.lastActiveIdx = -1;
    this.lastProgress = -1;
    this.lastScrollP = 0;
    this.currentFloat = 0;
    this.targetIdx = 0;
    this.manualAnchor = null;
    this.lastTimeMs = NaN;
    this.pointerDown = false;
    this.pointerId = null;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.dragLastX = 0;
    this.dragLastT = 0;
    this.dragVelX = 0;
    this.dragDx = 0;
    this.dragStartFloat = 0;
    this.dragStartAnchorIdx = 0;
    this.dragIntent = null;
    this.dragging = false;
    this.suppressClickUntil = 0;

    this.metrics = {
      runwayTop: 0,
      scrollSpan: 1,
      viewH: 800,
      cardW: 520,
      stepX: 332,
      ready: false,
      isStaticBand: false,
    };

    if (!this.runway || !this.track) return;
    this._buildCards();
    this._bindControls();
    this.measureMetrics();
    this.renderFrame(window.scrollY || 0, true);
  }

  _buildCards() {
    this.track.innerHTML = '';
    this.cards = this.items.map((cert, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cert-card';
      btn.dataset.certId = cert.id;
      btn.dataset.certIndex = String(idx);
      btn.setAttribute('aria-label', `${cert.title} — ${cert.issuer}, ${cert.date}`);

      const img = document.createElement('img');
      img.src = cert.thumb;
      img.alt = `${cert.title} certificate issued by ${cert.issuer}`;
      img.loading = 'eager';
      img.decoding = 'async';
      img.draggable = false;
      if (cert.bg) btn.style.background = cert.bg;

      btn.appendChild(img);
      btn.addEventListener('click', (e) => {
        if (performance.now() < this.suppressClickUntil) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if (idx === this.lastActiveIdx) {
          this.onInspect(cert);
        } else {
          this.scrollToIndex(idx);
        }
      });

      this.track.appendChild(btn);
      return {
        el: btn,
        lastTx: NaN,
        lastScale: NaN,
        lastOpacity: NaN,
        lastZ: -1,
        lastActive: null,
      };
    });
  }

  _getControlBaseIdx() {
    if (this.manualAnchor && Math.abs(this.lastScrollP - this.manualAnchor.s0) < 0.02) {
      return this.manualAnchor.i0;
    }
    return Math.max(0, this.lastActiveIdx);
  }

  _bindControls() {
    this.prevBtn?.addEventListener('click', () => {
      const next = Math.max(0, this._getControlBaseIdx() - 1);
      this.scrollToIndex(next);
    });

    this.nextBtn?.addEventListener('click', () => {
      const next = Math.min(this.items.length - 1, this._getControlBaseIdx() + 1);
      this.scrollToIndex(next);
    });

    this.inspectBtn?.addEventListener('click', () => {
      const cert = this.items[Math.max(0, this.lastActiveIdx)];
      if (cert) this.onInspect(cert);
    });

    // Keyboard navigation when focused inside the stage
    this.stage?.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.scrollToIndex(Math.min(this.items.length - 1, this._getControlBaseIdx() + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.scrollToIndex(Math.max(0, this._getControlBaseIdx() - 1));
      }
    });

    // Horizontal one-by-one swipe/drag (works seamlessly alongside vertical scroll motion!)
    this.stage?.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.pointerDown = true;
      this.pointerId = e.pointerId;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragLastX = e.clientX;
      this.dragLastT = performance.now();
      this.dragVelX = 0;
      this.dragDx = 0;
      const maxIdx = Math.max(0, this.items.length - 1);
      const anchorFresh = this.manualAnchor && Math.abs(this.lastScrollP - this.manualAnchor.s0) < 0.02;
      this.dragStartFloat = clamp(this.currentFloat, 0, maxIdx);
      this.dragStartAnchorIdx = anchorFresh && Math.abs(this.manualAnchor.i0 - this.currentFloat) < 0.95
        ? this.manualAnchor.i0
        : clamp(Math.round(this.currentFloat), 0, maxIdx);
      this.dragIntent = null;
      this.dragging = false;
    });

    this.stage?.addEventListener('pointermove', (e) => {
      if (!this.pointerDown || e.pointerId !== this.pointerId) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (this.dragIntent === null) {
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);
        if (absDy > 7 && absDy >= absDx * 0.9) {
          this.pointerDown = false;
          this.pointerId = null;
          this.dragIntent = 'v';
          return;
        }
        if (absDx >= 8 && absDx > absDy * 1.15) {
          this.dragIntent = 'h';
          this.dragging = true;
          this.dragLastX = e.clientX;
          this.dragLastT = performance.now();
          this.dragVelX = 0;
          try {
            this.stage.setPointerCapture(e.pointerId);
          } catch (_) {
            // Ignore capture errors
          }
        } else {
          return;
        }
      }
      if (this.dragIntent === 'h') {
        if (e.cancelable) e.preventDefault();
        const now = performance.now();
        const dtMs = Math.max(4, now - (this.dragLastT || now));
        const instantVx = (e.clientX - (this.dragLastX ?? e.clientX)) / dtMs;
        this.dragVelX = this.dragVelX * 0.65 + instantVx * 0.35;
        this.dragLastX = e.clientX;
        this.dragLastT = now;
        this.dragDx = dx;
        const pxPerCard = Math.max(115, this.metrics.stepX * 0.85);
        const maxIdx = Math.max(0, this.items.length - 1);
        const rawDelta = clamp(-dx / pxPerCard, -1.2, 1.2);
        const raw = this.dragStartFloat + rawDelta;
        if (raw < 0) {
          this.currentFloat = raw * 0.26;
        } else if (raw > maxIdx) {
          this.currentFloat = maxIdx + (raw - maxIdx) * 0.26;
        } else {
          this.currentFloat = raw;
        }
      }
    });

    const endDrag = (e) => {
      if (!this.pointerDown || (e.pointerId !== undefined && e.pointerId !== this.pointerId)) return;
      const wasH = this.dragIntent === 'h';
      const dx = this.dragDx;
      const vx = this.dragVelX || 0;
      const startIdx = this.dragStartAnchorIdx;
      const pid = this.pointerId;
      this.pointerDown = false;
      this.pointerId = null;
      this.dragIntent = null;
      this.dragging = false;
      this.dragDx = 0;
      this.dragVelX = 0;
      if (wasH) {
        try {
          this.stage.releasePointerCapture(pid);
        } catch (_) {
          // Ignore
        }
        if (Math.abs(dx) > 8) {
          this.suppressClickUntil = performance.now() + 250;
        }
        if (e.type === 'pointerup' || (e.type === 'pointercancel' && (Math.abs(dx) >= 26 || Math.abs(vx) > 0.18))) {
          const maxIdx = Math.max(0, this.items.length - 1);
          let nextIdx = startIdx;
          if (Math.abs(vx) > 0.18 || Math.abs(dx) >= 28) {
            const dir = Math.abs(vx) > 0.18 ? (vx < 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
            nextIdx = clamp(startIdx + dir, 0, maxIdx);
          }
          // Anchor at current scroll position — zero vertical scroll jump or bounce-back!
          this.targetIdx = nextIdx;
          this.manualAnchor = { s0: this.lastScrollP, i0: nextIdx };
        }
      }
    };
    this.stage?.addEventListener('pointerup', endDrag);
    this.stage?.addEventListener('pointercancel', endDrag);
    this.stage?.addEventListener('lostpointercapture', endDrag);
  }

  measureMetrics() {
    if (!this.runway || !this.stage) return;
    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1280;
    const runwayTop = this.runway.offsetTop;
    const runwayHeight = this.runway.offsetHeight || vh * 3;
    const isStaticBand = runwayHeight <= vh + 40;
    const scrollSpan = Math.max(1, runwayHeight - vh);

    const sampleCard = this.cards[0]?.el;
    const measuredW = sampleCard ? sampleCard.offsetWidth : 0;
    const cardW = measuredW > 0 ? measuredW : Math.min(540, vw * 0.72);
    // Recessed flanking cards overlap ~22%–28% behind the foreground hero certificate
    const stepFactor = vw <= 640 ? 0.62 : 0.66;

    this.metrics = {
      runwayTop,
      scrollSpan,
      viewH: vh,
      cardW,
      stepX: cardW * stepFactor,
      ready: true,
      isStaticBand,
    };
    this.lastProgress = -1;
  }

  scrollToIndex(idx) {
    const clampedIdx = clamp(idx, 0, this.items.length - 1);
    const vw = window.innerWidth || 1280;
    if (this.metrics.isStaticBand || vw <= 900) {
      this.targetIdx = clampedIdx;
      this.manualAnchor = { s0: this.lastScrollP, i0: clampedIdx };
      return;
    }
    this.manualAnchor = null;
    const frac = this.items.length > 1 ? clampedIdx / (this.items.length - 1) : 0;
    const targetY = this.metrics.runwayTop + frac * this.metrics.scrollSpan;
    this.onRequestScroll(targetY);
  }

  renderFrame(scrollY, force = false, timeMs = NaN) {
    if (!this.metrics.ready || this.cards.length === 0) return;

    const { runwayTop, scrollSpan, stepX, isStaticBand, viewH } = this.metrics;
    const runwayHeight = scrollSpan + viewH;
    const count = this.items.length;
    const maxIdx = Math.max(1, count - 1);
    const scrollP = isStaticBand ? this.lastScrollP : clamp((scrollY - runwayTop) / scrollSpan, 0, 1);
    this.lastScrollP = scrollP;

    // Reset manual swipe anchor cleanly once user scrolls far away from Certifications
    if (!this.dragging && this.manualAnchor && !isStaticBand) {
      if (scrollY < runwayTop - viewH * 0.9 || scrollY > runwayTop + runwayHeight + viewH * 0.9) {
        this.manualAnchor = null;
      }
    }

    const dt = Number.isFinite(timeMs) && Number.isFinite(this.lastTimeMs)
      ? clamp((timeMs - this.lastTimeMs) / 1000, 0.001, 0.05)
      : 1 / 60;
    if (Number.isFinite(timeMs)) this.lastTimeMs = timeMs;

    if (this.dragging) {
      // 1:1 live drag tracking handled directly in pointermove
    } else if (isStaticBand || this.manualAnchor) {
      const targetFloat = isStaticBand
        ? this.targetIdx
        : mapScrollToIdx(scrollP, maxIdx, this.manualAnchor);
      const diff = targetFloat - this.currentFloat;
      if (force || Math.abs(diff) < 0.001) {
        this.currentFloat = targetFloat;
      } else {
        this.currentFloat += diff * (1 - Math.exp(-dt * 14));
      }
    } else {
      const targetFloat = scrollP * maxIdx;
      const diff = targetFloat - this.currentFloat;
      if (force || Math.abs(diff) < 0.001) {
        this.currentFloat = targetFloat;
      } else {
        this.currentFloat += diff * (1 - Math.exp(-dt * 20));
      }
      this.targetIdx = Math.round(targetFloat);
    }

    const rawProgress = clamp(this.currentFloat / maxIdx, 0, 1);
    if (!force && !this.dragging && Math.abs(rawProgress - this.lastProgress) < 0.00025 && Math.abs((this.lastRenderedFloat ?? -99) - this.currentFloat) < 0.0008) {
      return;
    }
    this.lastProgress = rawProgress;
    this.lastRenderedFloat = this.currentFloat;

    const activeFloat = this.currentFloat;
    const activeIdx = clamp(Math.round(activeFloat), 0, maxIdx);

    for (let i = 0; i < count; i++) {
      const card = this.cards[i];
      const delta = i - activeFloat;
      const abs = Math.abs(delta);

      // Flat horizontal linear translation — 0deg rotation, 0 vertical arc
      const tx = delta * stepX;

      // Stepped depth scale: 1.00 center -> 0.76 flank -> 0.66 outer
      let scale;
      if (abs <= 1) {
        scale = 1 - abs * 0.24;
      } else {
        scale = Math.max(0.62, 0.76 - (abs - 1) * 0.09);
      }

      // Smooth brightness/opacity falloff into edge vignettes
      let opacity;
      if (abs <= 1) {
        opacity = 1 - abs * 0.34;
      } else if (abs <= 2.35) {
        opacity = Math.max(0, 0.66 - (abs - 1) * 0.48);
      } else {
        opacity = 0;
      }

      const z = Math.round(30 - Math.min(abs, 3) * 10);
      const isCenter = i === activeIdx;

      if (
        force ||
        Math.abs(tx - card.lastTx) > 0.15 ||
        Math.abs(scale - card.lastScale) > 0.0008
      ) {
        card.lastTx = tx;
        card.lastScale = scale;
        card.el.style.transform = `translate3d(calc(-50% + ${tx.toFixed(1)}px), -50%, 0) scale(${scale.toFixed(4)})`;
      }

      if (force || Math.abs(opacity - card.lastOpacity) > 0.004) {
        card.lastOpacity = opacity;
        card.el.style.opacity = opacity.toFixed(3);
        card.el.style.pointerEvents = opacity > 0.12 ? 'auto' : 'none';
      }

      if (force || z !== card.lastZ) {
        card.lastZ = z;
        card.el.style.zIndex = String(z);
      }

      if (force || isCenter !== card.lastActive) {
        card.lastActive = isCenter;
        card.el.classList.toggle('is-active', isCenter);
        card.el.setAttribute('aria-current', isCenter ? 'true' : 'false');
      }
    }

    if (this.progressBar) {
      this.progressBar.style.transform = `scaleX(${Math.max(0.08, rawProgress).toFixed(4)})`;
    }

    if (force || activeIdx !== this.lastActiveIdx) {
      this.lastActiveIdx = activeIdx;
      const cert = this.items[activeIdx];
      if (this.counterEl) {
        this.counterEl.textContent = `${cert.index} / ${String(count).padStart(2, '0')}`;
      }
      if (this.titleEl) this.titleEl.textContent = cert.title;
      if (this.pillEl) this.pillEl.textContent = cert.metaPill;
      if (this.prevBtn) this.prevBtn.disabled = activeIdx <= 0;
      if (this.nextBtn) this.nextBtn.disabled = activeIdx >= count - 1;
    }
  }
}
