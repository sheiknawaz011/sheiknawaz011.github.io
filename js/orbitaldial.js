export const ORBITAL_WORKS = [
  {
    id: 'cr7-vector',
    index: '01',
    title: 'Cristiano Ronaldo CR7',
    category: 'Vector art',
    tools: 'Illustrator · Photoshop',
    deliverables: 'Faceted vector portrait poster',
    description:
      'Low-poly geometric vector illustration of Cristiano Ronaldo with high-contrast crimson blocking and bold condensed display type',
    thumb: './assets/works/01-cr7-vector-art-sm.webp',
    full: './assets/works/01-cr7-vector-art.webp',
  },
  {
    id: 'kohli-sketch',
    index: '02',
    title: 'Virat Kohli',
    category: 'Ink sketch poster',
    tools: 'Photoshop · Illustrator',
    deliverables: 'Mixed-media sports illustration',
    description:
      'Split cobalt-blue and ember-orange diagonal composition pairing expressive ink line work with layered display lettering',
    thumb: './assets/works/02-virat-kohli-sketch-sm.webp',
    full: './assets/works/02-virat-kohli-sketch.webp',
  },
  {
    id: 'burgundy-sneaker',
    index: '03',
    title: 'Burgundy Sneaker',
    category: 'Product ad',
    tools: 'Photoshop · Lightroom',
    deliverables: 'Commercial footwear hero creative',
    description:
      'Minimal studio product advertisement built around deep burgundy tones, soft contact shading, and signature line-art framing',
    thumb: './assets/works/03-sneaker-product-ad-sm.webp',
    full: './assets/works/03-sneaker-product-ad.webp',
  },
  {
    id: 'the-king-plays',
    index: '04',
    title: 'The King Plays',
    category: 'Match-day typography',
    tools: 'Photoshop · Illustrator',
    deliverables: 'Event countdown poster',
    description:
      'Match-day countdown visual combining stacked solid and outlined kinetic type, golden depth accents, and dramatic silhouette layering',
    thumb: './assets/works/04-the-king-plays-sm.webp',
    full: './assets/works/04-the-king-plays.webp',
    fit: 'contain',
  },
  {
    id: 'big-mac-ad',
    index: '05',
    title: 'Big Mac',
    category: 'Commercial food ad',
    tools: 'Photoshop · Adobe Firefly',
    deliverables: 'Retail food campaign poster',
    description:
      'Dynamic layered food manipulation with depth-blurred motion elements integrated around bold extruded brand typography',
    thumb: './assets/works/05-big-mac-food-ad-sm.webp',
    full: './assets/works/05-big-mac-food-ad.webp',
  },
  {
    id: 'messi-montage',
    index: '06',
    title: 'Lionel Messi 10',
    category: 'Sports montage',
    tools: 'Photoshop',
    deliverables: 'Editorial tribute collage',
    description:
      'Multi-era career tribute montage uniting layered portrait blending, giant vertical typography, and atmospheric color grading',
    thumb: './assets/works/06-messi-montage-sm.webp',
    full: './assets/works/06-messi-montage.webp',
  },
  {
    id: 'kohli-18-collage',
    index: '07',
    title: 'Kohli 18',
    category: 'Trophy collage',
    tools: 'Photoshop',
    deliverables: 'Championship poster series',
    description:
      'Numeral-masked trophy collage arranging five iconic match moments inside a bold 18 frame with crowd atmospheric depth',
    thumb: './assets/works/07-kohli-18-collage-sm.webp',
    full: './assets/works/07-kohli-18-collage.webp',
  },
  {
    id: 'me-and-the-devil',
    index: '08',
    title: 'Me and the Devil',
    category: 'Photo manipulation',
    tools: 'Photoshop',
    deliverables: 'Conceptual graphic poster',
    description:
      'Dark crimson photo manipulation framing low-key silhouette lighting inside sculpted horns and custom distressed display type',
    thumb: './assets/works/08-me-and-the-devil-sm.webp',
    full: './assets/works/08-me-and-the-devil.webp',
  },
];

const DEG_TO_RAD = Math.PI / 180;
const EPSILON = 0.0005;
const DRAG_INTENT_PX = 6;
const DRAG_CANCEL_VERTICAL_PX = 8;
const CLICK_SUPPRESS_DX = 8;
const CLICK_SUPPRESS_MS = 250;
const AMBIENT_RING_DEG_PER_MS = 0.004;
const MARQUEE_DRIFT_PX_PER_MS = 0.022;

function clamp(v, min, max) {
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

function wrapNegativeStride(value, stride) {
  return (((value % stride) + stride) % stride) - stride;
}

function measureMarqueeStride(el) {
  if (!el || !el.children || el.children.length < 2) return 0;
  const stride = el.children[1].offsetLeft - el.children[0].offsetLeft;
  return Number.isFinite(stride) && stride > 20 ? stride : 0;
}

export class OrbitalPosterDial {
  constructor(options = {}) {
    const {
      runway = null,
      viewport = null,
      track = null,
      marqueeSolid = null,
      marqueeOutline = null,
      ringSvg = null,
      counterEl = null,
      titleEl = null,
      catEl = null,
      prevBtn = null,
      nextBtn = null,
      inspectBtn = null,
      onInspect = null,
      onRequestScroll = null,
    } = options;

    this.runway = runway;
    this.viewport = viewport;
    this.track = track;
    this.marqueeSolid = marqueeSolid;
    this.marqueeOutline = marqueeOutline;
    this.ringSvg = ringSvg;
    this.counterEl = counterEl;
    this.titleEl = titleEl;
    this.catEl = catEl;
    this.prevBtn = prevBtn;
    this.nextBtn = nextBtn;
    this.inspectBtn = inspectBtn;
    this.onInspect = typeof onInspect === 'function' ? onInspect : null;
    this.onRequestScroll = typeof onRequestScroll === 'function' ? onRequestScroll : null;

    this.works = ORBITAL_WORKS;
    this.total = this.works.length;
    this.totalLabel = String(this.total).padStart(2, '0');
    this.maxIdx = Math.max(0, this.total - 1);

    this.metrics = {
      runwayTop: 0,
      runwayHeight: 1,
      viewW: 1280,
      viewH: 900,
      radius: 588,
      angleStepDeg: 22,
      dragPxPerCard: 190,
      marqueeSolidStride: 0,
      marqueeOutlineStride: 0,
      reducedMotion: false,
      isStaticBand: false,
    };

    this.cards = [];
    this.cardImages = [];
    this.cardStates = [];

    this.currentIdx = 0;
    this.lastScrollTarget = 0;
    this.lastScrollP = 0;
    this.panOffset = 0;
    this.manualAnchor = null;
    this.commandedIdx = null;
    this.commandedUntil = 0;

    this.hasRendered = false;
    this.wasOffscreen = false;
    this.prevRenderedIdx = NaN;
    this.prevRenderedScrollP = NaN;
    this.prevSnappedIdx = -1;
    this.lastTimeMs = NaN;

    this.prevSolidTransform = '';
    this.prevOutlineTransform = '';
    this.prevRingTransform = '';

    this.pointerDown = false;
    this.pointerId = null;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.dragLastX = 0;
    this.dragLastT = 0;
    this.dragVelX = 0;
    this.dragDx = 0;
    this.dragStartIdx = 0;
    this.dragStartAnchorIdx = 0;
    this.dragFloat = 0;
    this.dragStartPanOffset = 0;
    this.dragIntent = null;
    this.captured = false;
    this.dragging = false;
    this.suppressClickUntil = 0;

    this.destroyed = false;

    this.motionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    this._onPrevClick = () => this.stepBy(-1);
    this._onNextClick = () => this.stepBy(1);
    this._onInspectClick = () => {
      const idx = this._getActiveIndex();
      const work = this.works[idx];
      if (work) this.onInspect?.(work, idx);
    };
    this._onKeyDown = (e) => this._handleKeyDown(e);
    this._onWheel = () => {
      this.commandedIdx = null;
      this.commandedUntil = 0;
    };
    this._onPointerDown = (e) => this._handlePointerDown(e);
    this._onPointerMove = (e) => this._handlePointerMove(e);
    this._onPointerUp = (e) => this._handlePointerUp(e);
    this._onTrackClick = (e) => this._handleTrackClick(e);
    this._onMotionChange = (e) => {
      this.metrics.reducedMotion = Boolean(e.matches);
      this.hasRendered = false;
      this.prevSolidTransform = '';
      this.prevOutlineTransform = '';
      this.prevRingTransform = '';
    };

    this._buildCards();
    this._bindEvents();
    this.measureMetrics();

    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!this.destroyed) {
          this.measureMetrics();
        }
      });
    }
  }

  _buildCards() {
    if (!this.track || typeof document === 'undefined') return;

    const frag = document.createDocumentFragment();
    this.cards = [];
    this.cardImages = [];
    this.cardStates = [];

    for (let i = 0; i < this.total; i++) {
      const w = this.works[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'orbital-card';
      btn.dataset.idx = String(i);
      btn.setAttribute('aria-label', `${w.index}. ${w.title} — ${w.category}`);

      const media = document.createElement('div');
      media.className = w.fit === 'contain' ? 'orbital-card-media is-contain' : 'orbital-card-media';

      const img = document.createElement('img');
      img.src = w.thumb;
      img.alt = `${w.title} — ${w.category}`;
      img.loading = i < 4 ? 'eager' : 'lazy';
      img.decoding = 'async';
      img.draggable = false;

      const badge = document.createElement('span');
      badge.className = 'orbital-card-badge';
      badge.textContent = w.index;

      media.appendChild(img);
      btn.appendChild(media);
      btn.appendChild(badge);
      frag.appendChild(btn);

      this.cards.push(btn);
      this.cardImages.push(img);
      this.cardStates.push({
        hidden: null,
        active: null,
        zIndex: null,
        transform: '',
        opacity: '',
      });
    }

    this.track.textContent = '';
    this.track.appendChild(frag);
  }

  _bindEvents() {
    if (this.prevBtn) this.prevBtn.addEventListener('click', this._onPrevClick);
    if (this.nextBtn) this.nextBtn.addEventListener('click', this._onNextClick);
    if (this.inspectBtn) this.inspectBtn.addEventListener('click', this._onInspectClick);

    const keyHost = this.runway || this.viewport;
    if (keyHost) {
      keyHost.addEventListener('keydown', this._onKeyDown);
      keyHost.addEventListener('wheel', this._onWheel, { passive: true });
    }

    if (this.viewport) {
      this.viewport.addEventListener('pointerdown', this._onPointerDown);
      this.viewport.addEventListener('pointermove', this._onPointerMove);
      this.viewport.addEventListener('pointerup', this._onPointerUp);
      this.viewport.addEventListener('pointercancel', this._onPointerUp);
      this.viewport.addEventListener('lostpointercapture', this._onPointerUp);
    }

    if (this.track) {
      this.track.addEventListener('click', this._onTrackClick);
    }

    if (this.motionQuery) {
      if (typeof this.motionQuery.addEventListener === 'function') {
        this.motionQuery.addEventListener('change', this._onMotionChange);
      } else if (typeof this.motionQuery.addListener === 'function') {
        this.motionQuery.addListener(this._onMotionChange);
      }
    }
  }

  measureMetrics() {
    if (this.destroyed || typeof window === 'undefined') return;

    const viewW = window.innerWidth || document.documentElement.clientWidth || 1280;
    const viewH = window.innerHeight || document.documentElement.clientHeight || 900;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    let runwayTop = 0;
    let runwayHeight = viewH;
    if (this.runway) {
      const rect = this.runway.getBoundingClientRect();
      runwayTop = rect.top + scrollY;
      runwayHeight = this.runway.offsetHeight || rect.height || viewH;
    }

    let radius;
    let angleStepDeg;
    if (viewW > 900) {
      radius = Math.min(720, Math.max(520, viewW * 0.48));
      angleStepDeg = 14.5;
    } else if (viewW > 560) {
      radius = Math.min(540, Math.max(420, viewW * 0.6));
      angleStepDeg = 15.5;
    } else {
      radius = Math.max(340, viewW * 0.94);
      angleStepDeg = 16.5;
    }

    // Keep the lush stacked overlap proportional to the rendered card width
    // so shorter laptops (1536x720, 1366x640, 1280x600) stay stacked just like 1280x800
    const cardW = this.cards[0]?.offsetWidth || 0;
    if (cardW > 40 && viewW > 900) {
      const targetStepPx = cardW * 0.68;
      const maxStackedRadius = targetStepPx / Math.sin(angleStepDeg * DEG_TO_RAD);
      radius = Math.min(radius, Math.max(320, maxStackedRadius));
    }

    const dragPxPerCard = clamp(Math.sin(angleStepDeg * DEG_TO_RAD) * radius * 0.85, 130, 240);

    this.metrics.runwayTop = runwayTop;
    this.metrics.runwayHeight = runwayHeight;
    this.metrics.viewW = viewW;
    this.metrics.viewH = viewH;
    this.metrics.radius = radius;
    this.metrics.angleStepDeg = angleStepDeg;
    this.metrics.dragPxPerCard = dragPxPerCard;
    this.metrics.marqueeSolidStride = measureMarqueeStride(this.marqueeSolid);
    this.metrics.marqueeOutlineStride = measureMarqueeStride(this.marqueeOutline);
    this.metrics.reducedMotion = Boolean(this.motionQuery && this.motionQuery.matches);
    this.metrics.isStaticBand = runwayHeight <= viewH + 40;

    this.hasRendered = false;
  }

  _getActiveIndex() {
    return clamp(Math.round(this.currentIdx), 0, this.maxIdx);
  }

  _scrollYForIndex(idx) {
    const scrollable = Math.max(0, this.metrics.runwayHeight - this.metrics.viewH);
    const ratio = this.maxIdx > 0 ? clamp(idx, 0, this.maxIdx) / this.maxIdx : 0;
    return this.metrics.runwayTop + ratio * scrollable;
  }

  goTo(targetIdx) {
    if (this.destroyed || this.total === 0) return;

    const clamped = clamp(Math.round(targetIdx), 0, this.maxIdx);
    const scrollable = this.metrics.runwayHeight - this.metrics.viewH;
    const useManual = this.metrics.isStaticBand || this.metrics.viewW <= 900 || !this.onRequestScroll || scrollable <= 1;

    if (useManual) {
      // Keep vertical scroll untouched on mobile/compact views so Prev/Next/card tap never bounce back
      this.commandedIdx = null;
      this.commandedUntil = 0;
      this.panOffset = 0;
      this.manualAnchor = { s0: this.lastScrollP, i0: clamped };
      return;
    }

    this.manualAnchor = null;
    this.panOffset = 0;
    this.commandedIdx = clamped;
    this.commandedUntil = performance.now() + 900;
    this.onRequestScroll(this._scrollYForIndex(clamped));
  }

  stepBy(delta) {
    const now = performance.now();
    const anchorFresh = this.manualAnchor && Math.abs(this.lastScrollP - this.manualAnchor.s0) < 0.02;
    const base = anchorFresh
      ? this.manualAnchor.i0
      : (this.commandedIdx !== null && now < this.commandedUntil
          ? this.commandedIdx
          : this._getActiveIndex());
    this.goTo(base + delta);
  }

  _handleKeyDown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.stepBy(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      this.stepBy(1);
    }
  }

  _handlePointerDown(e) {
    if (!this.viewport) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    this.pointerDown = true;
    this.pointerId = e.pointerId;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragLastX = e.clientX;
    this.dragLastT = performance.now();
    this.dragVelX = 0;
    this.dragDx = 0;
    // Anchor directly to live rendered card position so grabbing mid-motion never jumps
    const anchorFresh = this.manualAnchor && Math.abs(this.lastScrollP - this.manualAnchor.s0) < 0.02;
    this.dragStartIdx = clamp(this.currentIdx, 0, this.maxIdx);
    this.dragStartAnchorIdx = anchorFresh && Math.abs(this.manualAnchor.i0 - this.currentIdx) < 0.95
      ? this.manualAnchor.i0
      : clamp(Math.round(this.currentIdx), 0, this.maxIdx);
    this.dragFloat = this.dragStartIdx;
    this.dragIntent = null;
    this.captured = false;
    this.dragging = false;
    this.commandedIdx = null;
    this.commandedUntil = 0;
  }

  _handlePointerMove(e) {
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

      if (absDx >= Math.max(DRAG_INTENT_PX, 8) && absDx > absDy * 1.15) {
        this.dragIntent = 'h';
        this.dragging = true;
        this.dragLastX = e.clientX;
        this.dragLastT = performance.now();
        this.dragVelX = 0;
        if (this.viewport && typeof this.viewport.setPointerCapture === 'function') {
          try {
            this.viewport.setPointerCapture(e.pointerId);
            this.captured = true;
          } catch (_) {
            this.captured = false;
          }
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

      const cardStepPx = this.metrics.viewW <= 900
        ? Math.max(115, Math.min(200, this.metrics.viewW * 0.44))
        : this.metrics.dragPxPerCard;
      // Keep visual drag clamped tightly around one card step so gestures feel strictly one-by-one
      const rawDelta = clamp(-dx / cardStepPx, -1.2, 1.2);
      const rawIdx = this.dragStartIdx + rawDelta;
      if (rawIdx < 0) {
        this.dragFloat = rawIdx * 0.26;
      } else if (rawIdx > this.maxIdx) {
        this.dragFloat = this.maxIdx + (rawIdx - this.maxIdx) * 0.26;
      } else {
        this.dragFloat = rawIdx;
      }
    }
  }

  _handlePointerUp(e) {
    if (!this.pointerDown || (e.pointerId !== undefined && e.pointerId !== this.pointerId)) return;

    const wasHorizontal = this.dragIntent === 'h';
    const dx = this.dragDx;
    const vx = this.dragVelX || 0;
    const startIdx = clamp(this.dragStartAnchorIdx, 0, this.maxIdx);
    const pointerId = this.pointerId;
    const wasCaptured = this.captured;

    this.pointerDown = false;
    this.pointerId = null;
    this.dragIntent = null;
    this.captured = false;
    this.dragging = false;
    this.dragDx = 0;
    this.dragVelX = 0;

    if (wasCaptured && this.viewport && typeof this.viewport.releasePointerCapture === 'function') {
      try {
        this.viewport.releasePointerCapture(pointerId);
      } catch (_) {
        // Ignore if browser already released capture.
      }
    }

    if (wasHorizontal) {
      if (Math.abs(dx) > CLICK_SUPPRESS_DX) {
        this.suppressClickUntil = performance.now() + CLICK_SUPPRESS_MS;
      }
      if (e.type === 'pointerup' || (e.type === 'pointercancel' && (Math.abs(dx) >= 26 || Math.abs(vx) > 0.18))) {
        let nextIdx = startIdx;
        if (Math.abs(vx) > 0.18 || Math.abs(dx) >= 28) {
          const dir = Math.abs(vx) > 0.18 ? (vx < 0 ? 1 : -1) : (dx < 0 ? 1 : -1);
          nextIdx = clamp(startIdx + dir, 0, this.maxIdx);
        }
        // Anchor seamlessly at current scroll position — NEVER call lenis.scrollTo() or reset offset to 0!
        this.commandedIdx = null;
        this.commandedUntil = 0;
        this.panOffset = 0;
        this.manualAnchor = { s0: this.lastScrollP, i0: nextIdx };
      }
    }
  }

  _handleTrackClick(e) {
    if (performance.now() < this.suppressClickUntil) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const card = e.target && typeof e.target.closest === 'function'
      ? e.target.closest('.orbital-card')
      : null;
    if (!card) return;

    const idx = Number(card.dataset.idx);
    if (!Number.isInteger(idx) || idx < 0 || idx >= this.total) return;

    const activeIdx = this._getActiveIndex();
    if (idx === activeIdx) {
      this.onInspect?.(this.works[idx], idx);
    } else {
      this.goTo(idx);
    }
  }

  _updateReadout(snappedIdx) {
    if (snappedIdx === this.prevSnappedIdx) return;
    this.prevSnappedIdx = snappedIdx;

    const work = this.works[snappedIdx];
    if (!work) return;

    if (this.counterEl) {
      this.counterEl.textContent = `${work.index} / ${this.totalLabel}`;
    }
    if (this.titleEl) {
      this.titleEl.textContent = work.title;
    }
    if (this.catEl) {
      this.catEl.textContent = work.category;
    }
  }

  _updateCards(currentIdx, snappedIdx) {
    const { radius, angleStepDeg } = this.metrics;

    for (let i = 0; i < this.total; i++) {
      const card = this.cards[i];
      if (!card) continue;

      const state = this.cardStates[i];
      const rel = i - currentIdx;
      const absRel = Math.abs(rel);
      const hidden = absRel > 3.6;

      if (hidden) {
        if (state.hidden !== true) {
          card.style.visibility = 'hidden';
          card.style.pointerEvents = 'none';
          card.style.opacity = '0';
          state.hidden = true;
          state.opacity = '0';
        }
        if (state.active !== false) {
          card.classList.remove('is-active');
          card.removeAttribute('aria-current');
          state.active = false;
        }
        continue;
      }

      if (state.hidden !== false) {
        card.style.visibility = 'visible';
        card.style.pointerEvents = 'auto';
        const img = this.cardImages[i];
        if (img && img.loading !== 'eager') {
          img.loading = 'eager';
        }
        state.hidden = false;
      }

      const thetaDeg = rel * angleStepDeg;
      const thetaRad = thetaDeg * DEG_TO_RAD;
      const tx = Math.sin(thetaRad) * radius;
      const ty = (1 - Math.cos(thetaRad)) * radius;
      const scale = Math.max(0.78, 1.06 - absRel * 0.11);
      const opacity = clamp(1.16 - absRel * 0.23, 0, 1);
      const zIndex = Math.round(100 - absRel * 16);
      const isActive = i === snappedIdx;

      const transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${(thetaDeg * 0.88).toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      if (state.transform !== transform) {
        card.style.transform = transform;
        state.transform = transform;
      }

      const opacityStr = opacity.toFixed(3);
      if (state.opacity !== opacityStr) {
        card.style.opacity = opacityStr;
        state.opacity = opacityStr;
      }

      if (state.zIndex !== zIndex) {
        card.style.zIndex = String(zIndex);
        state.zIndex = zIndex;
      }

      if (state.active !== isActive) {
        card.classList.toggle('is-active', isActive);
        if (isActive) {
          card.setAttribute('aria-current', 'true');
        } else {
          card.removeAttribute('aria-current');
        }
        state.active = isActive;
      }
    }
  }

  _updateAmbient(timeMs, scrollP, currentIdx) {
    const { reducedMotion, marqueeSolidStride, marqueeOutlineStride } = this.metrics;

    if (this.marqueeSolid || this.marqueeOutline) {
      let solidX;
      let outlineX;

      if (marqueeSolidStride > 0 && marqueeOutlineStride > 0) {
        const drift = reducedMotion ? 0 : timeMs * MARQUEE_DRIFT_PX_PER_MS;
        solidX = wrapNegativeStride(-scrollP * 180 - drift, marqueeSolidStride);
        outlineX = wrapNegativeStride(scrollP * 180 + drift - 120, marqueeOutlineStride);
      } else {
        const drift = reducedMotion ? 0 : Math.sin(timeMs * 0.0004) * 48;
        solidX = -scrollP * 180 - drift;
        outlineX = scrollP * 180 + drift - 120;
      }

      if (this.marqueeSolid) {
        const solidTransform = `translate3d(${solidX.toFixed(2)}px, 0, 0)`;
        if (this.prevSolidTransform !== solidTransform) {
          this.marqueeSolid.style.transform = solidTransform;
          this.prevSolidTransform = solidTransform;
        }
      }

      if (this.marqueeOutline) {
        const outlineTransform = `translate3d(${outlineX.toFixed(2)}px, 0, 0)`;
        if (this.prevOutlineTransform !== outlineTransform) {
          this.marqueeOutline.style.transform = outlineTransform;
          this.prevOutlineTransform = outlineTransform;
        }
      }
    }

    if (this.ringSvg) {
      const ambientDeg = reducedMotion ? 0 : (timeMs * AMBIENT_RING_DEG_PER_MS) % 360;
      const ringTransform = `rotate(${(-currentIdx * 24 - ambientDeg).toFixed(2)}deg)`;
      if (this.prevRingTransform !== ringTransform) {
        this.ringSvg.style.transform = ringTransform;
        this.prevRingTransform = ringTransform;
      }
    }
  }

  renderFrame(timeMs, scrollY) {
    if (this.destroyed || this.total === 0) return;

    const t = Number.isFinite(timeMs) ? timeMs : 0;
    const y = Number.isFinite(scrollY) ? scrollY : 0;
    const dt = Number.isFinite(this.lastTimeMs)
      ? clamp((t - this.lastTimeMs) / 1000, 0.001, 0.05)
      : 1 / 60;
    this.lastTimeMs = t;

    const { runwayTop, runwayHeight, viewH, reducedMotion, isStaticBand } = this.metrics;
    const scrollable = Math.max(1, runwayHeight - viewH);
    const scrollP = isStaticBand
      ? (this.maxIdx > 0 ? clamp(this.currentIdx / this.maxIdx, 0, 1) : 0)
      : clamp((Math.round(y) - runwayTop) / scrollable, 0, 1);
    this.lastScrollP = scrollP;

    // Reset manual swipe anchor cleanly once user has scrolled far past the section
    if (!this.dragging && this.manualAnchor && !isStaticBand) {
      if (y < runwayTop - viewH * 0.9 || y > runwayTop + runwayHeight + viewH * 0.9) {
        this.manualAnchor = null;
      }
    }

    const scrollTarget = isStaticBand
      ? (this.manualAnchor ? this.manualAnchor.i0 : 0)
      : mapScrollToIdx(scrollP, this.maxIdx, this.manualAnchor);
    this.lastScrollTarget = scrollTarget;

    let targetIdx = this.dragging
      ? this.dragFloat
      : clamp(scrollTarget, 0, this.maxIdx);
    if (!this.dragging && !this.manualAnchor && this.commandedIdx !== null) {
      if (performance.now() >= this.commandedUntil || Math.abs(scrollTarget - this.commandedIdx) < 0.02) {
        this.commandedIdx = null;
        this.commandedUntil = 0;
      } else if (Math.abs(scrollTarget - this.commandedIdx) > Math.abs(this.currentIdx - this.commandedIdx)) {
        targetIdx = this.commandedIdx;
      }
    }
    const inRange = y >= runwayTop - viewH && y <= runwayTop + runwayHeight + viewH;

    if (this.hasRendered && !inRange) {
      const settledAtTarget =
        Math.abs(targetIdx - this.prevRenderedIdx) < EPSILON &&
        Math.abs(scrollP - this.prevRenderedScrollP) < EPSILON;

      if (this.wasOffscreen && settledAtTarget) {
        return;
      }

      // Settle cleanly to the runway endpoint before going idle off-screen.
      this.currentIdx = targetIdx;
      const snappedIdx = this._getActiveIndex();
      this._updateCards(this.currentIdx, snappedIdx);
      this._updateAmbient(t, scrollP, this.currentIdx);
      this._updateReadout(snappedIdx);
      this.prevRenderedIdx = this.currentIdx;
      this.prevRenderedScrollP = scrollP;
      this.wasOffscreen = true;
      return;
    }

    this.wasOffscreen = false;

    if (!this.hasRendered || reducedMotion || this.dragging) {
      // 1:1 instant fingertip lock while dragging horizontally
      this.currentIdx = targetIdx;
    } else {
      const diff = targetIdx - this.currentIdx;
      if (Math.abs(diff) < EPSILON) {
        this.currentIdx = targetIdx;
      } else {
        this.currentIdx += diff * (1 - Math.exp(-dt * 14));
      }
    }

    const snappedIdx = this._getActiveIndex();

    if (
      this.hasRendered &&
      reducedMotion &&
      Math.abs(this.currentIdx - this.prevRenderedIdx) < EPSILON &&
      Math.abs(scrollP - this.prevRenderedScrollP) < EPSILON &&
      this.prevSnappedIdx === snappedIdx
    ) {
      return;
    }

    this._updateCards(this.currentIdx, snappedIdx);
    this._updateAmbient(t, scrollP, this.currentIdx);
    this._updateReadout(snappedIdx);

    this.hasRendered = true;
    this.prevRenderedIdx = this.currentIdx;
    this.prevRenderedScrollP = scrollP;
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

    if (this.prevBtn) this.prevBtn.removeEventListener('click', this._onPrevClick);
    if (this.nextBtn) this.nextBtn.removeEventListener('click', this._onNextClick);
    if (this.inspectBtn) this.inspectBtn.removeEventListener('click', this._onInspectClick);

    const keyHost = this.runway || this.viewport;
    if (keyHost) {
      keyHost.removeEventListener('keydown', this._onKeyDown);
      keyHost.removeEventListener('wheel', this._onWheel);
    }

    if (this.viewport) {
      this.viewport.removeEventListener('pointerdown', this._onPointerDown);
      this.viewport.removeEventListener('pointermove', this._onPointerMove);
      this.viewport.removeEventListener('pointerup', this._onPointerUp);
      this.viewport.removeEventListener('pointercancel', this._onPointerUp);
      this.viewport.removeEventListener('lostpointercapture', this._onPointerUp);
    }

    if (this.track) {
      this.track.removeEventListener('click', this._onTrackClick);
    }

    if (this.motionQuery) {
      if (typeof this.motionQuery.removeEventListener === 'function') {
        this.motionQuery.removeEventListener('change', this._onMotionChange);
      } else if (typeof this.motionQuery.removeListener === 'function') {
        this.motionQuery.removeListener(this._onMotionChange);
      }
    }
  }
}
