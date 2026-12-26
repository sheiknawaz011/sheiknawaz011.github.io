import Lenis from 'lenis';
import { PortfolioStage3D } from './scene3d.js?v=10';
import { HatStage3D } from './hatstage3d.js?v=2';
import { WorksShowcase } from './works.js?v=14';
import { OrbitalPosterDial } from './orbitaldial.js?v=6';
import { CertLinearRail } from './certsrail.js?v=11';
import { CodeDossierTyper } from './codeterminal.js?v=5';
import { FastScrollNotes } from './scrollnotes.js?v=5';

const canvas = document.getElementById('stage-3d');
const pageHome = document.getElementById('page-home');
const pageAbout = document.getElementById('page-about');
const pageJourney = document.getElementById('page-journey');
const pageWorks = document.getElementById('page-works');
const pageCerts = document.getElementById('page-certs');
const pageCode = document.getElementById('page-code');
const codeHoleBg = pageCode?.querySelector('.code-hole-bg') || null;
const pageContact = document.getElementById('page-contact');
let prevCodeInView = null;
let prevCodeParallaxStr = '';
const bhPointer = { tx: 0, ty: 0, x: 0, y: 0, active: false };
const prefersReducedMotion =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const homeAnchor = document.getElementById('character-anchor');
const aboutAnchor = document.getElementById('about-character-anchor');

const homeFallback = document.getElementById('stage-fallback');
const aboutFallback = document.getElementById('about-fallback');
const homeHitZone = document.getElementById('portrait-hit-zone');
const aboutHitZone = document.getElementById('about-hit-zone');

const siteHeader = document.getElementById('site-header');
const navDock = document.getElementById('primary-nav');
const navHighlight = document.getElementById('nav-highlight');
const navLinks = Array.from(document.querySelectorAll('.nav-item'));
const mobileLinks = Array.from(document.querySelectorAll('.mobile-nav-link'));

const quickContactBtn = document.getElementById('quick-contact-btn');
const quickContactPopover = document.getElementById('quick-contact-popover');
const heroContactTrigger = document.getElementById('hero-contact-trigger');
const mobileNavBtn = document.getElementById('mobile-nav-btn');
const mobileDrawer = document.getElementById('mobile-drawer');

const interactiveLookTargets = Array.from(
  document.querySelectorAll(
    '.brand-pill, .nav-item, .cta-pill, .mobile-toggle, .page-home .btn-primary, .page-home .text-action, .page-about .btn-primary'
  )
);

const activeZones = { home: false, about: false };
let hoveredButton = null;
let touchDragging = null;
let gyroEnabled = false;
let gyroPermissionRequested = false;
let gyroBaseline = null;
let scrollT = 0;
let pastAboutT = 0;
let activeScope = 'Brand identity';

const lenis = new Lenis({
  autoRaf: false,
  lerp: 0.085,
  wheelMultiplier: 0.95,
  stopInertiaOnNavigate: true,
});

const layoutCache = {
  aboutTop: window.innerHeight || 900,
  journeyTop: (window.innerHeight || 900) * 2,
  codeTop: 0,
  contactTop: Infinity,
  viewH: window.innerHeight || 900,
  isDesktop: (window.innerWidth || 1280) > 900,
  sections: [],
};

let prevP2Str = '';
let prevP3Str = '';
let prevNavId = '';
let prevHitKey = '';
let prevDarkSurface = false;
let isProgrammaticScroll = false;
let programmaticScrollTimer = null;
let lastExternalFocus = null;

function clearProgrammaticScroll() {
  isProgrammaticScroll = false;
  if (programmaticScrollTimer !== null) {
    window.clearTimeout(programmaticScrollTimer);
    programmaticScrollTimer = null;
  }
}

window.addEventListener('wheel', clearProgrammaticScroll, { passive: true });
window.addEventListener('touchstart', clearProgrammaticScroll, { passive: true });

const stage = new PortfolioStage3D(canvas, {
  autoRaf: false,
  homeAnchor,
  aboutAnchor,
  onHomeReady: () => {
    if (homeFallback) homeFallback.hidden = true;
  },
  onAboutReady: () => {
    if (aboutFallback) aboutFallback.hidden = true;
  },
  onFallback: (which) => {
    if (!which || which === 'home') {
      if (homeFallback) homeFallback.hidden = false;
    }
    if (!which || which === 'about') {
      if (aboutFallback) aboutFallback.hidden = false;
    }
    if (!which && canvas) canvas.hidden = true;
  },
});

function clamp(v, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v));
}

function activePageName() {
  return scrollT >= 0.5 ? 'about' : 'home';
}

function moveNavPill(targetLink) {
  if (!navDock || !navHighlight || !targetLink) return;
  const dockRect = navDock.getBoundingClientRect();
  const linkRect = targetLink.getBoundingClientRect();
  if (dockRect.width === 0 || linkRect.width === 0) return;

  const offsetX = linkRect.left - dockRect.left + 8;
  const scaleX = Math.max(0.2, (linkRect.width - 16) / 84);
  navHighlight.style.transform = `translate3d(${offsetX}px, 0, 0) scaleX(${scaleX})`;
}

function setActiveNav(sectionId) {
  let matched = null;
  for (const link of navLinks) {
    const active = link.dataset.section === sectionId;
    link.classList.toggle('is-active', active);
    if (active) matched = link;
  }
  for (const link of mobileLinks) {
    link.classList.toggle('is-active', link.dataset.section === sectionId);
  }
  if (navHighlight) {
    if (matched) {
      navHighlight.style.opacity = '1';
      moveNavPill(matched);
    } else {
      navHighlight.style.opacity = '0';
    }
  }
}

function glanceAtElement(el) {
  if (!el || pastAboutT > 0.35) return;
  const r = el.getBoundingClientRect();
  const rig = stage.getRig(activePageName());
  rig?.setLookClient(r.left + r.width * 0.5, r.top + r.height * 0.5);
}

function measureLayout() {
  const vh = window.innerHeight || 900;
  layoutCache.viewH = vh;
  layoutCache.isDesktop = (window.innerWidth || 1280) > 900;
  layoutCache.aboutTop = pageAbout ? pageAbout.offsetTop : vh;
  layoutCache.journeyTop = pageJourney ? pageJourney.offsetTop : layoutCache.aboutTop + vh;
  layoutCache.codeTop = pageCode ? pageCode.offsetTop : 0;
  layoutCache.contactTop = pageContact ? pageContact.offsetTop : Infinity;
  layoutCache.sections = [pageHome, pageAbout, pageJourney, pageWorks, pageCerts, pageCode, pageContact]
    .filter(Boolean)
    .map((sec) => ({ id: sec.id, top: sec.offsetTop }));
}

function updateScrollState(scrollY = lenis.scroll) {
  const y = Math.round(scrollY);
  const { aboutTop, journeyTop, viewH, isDesktop, sections } = layoutCache;

  scrollT = clamp(y / Math.max(1, aboutTop), 0, 1);
  pastAboutT = clamp((y - aboutTop) / Math.max(1, journeyTop - aboutTop), 0, 1);

  // On mobile, switch background tones cleanly at section seams (zero white halo on Page 1, zero wash on Page 2)
  let p2Vis = scrollT;
  let p3Vis = pastAboutT;
  if (!isDesktop) {
    const sm = (a, b, v) => {
      const t = clamp((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
    p2Vis = sm(0.56, 0.88, scrollT);
    p3Vis = sm(0.68, 0.98, pastAboutT);
  }

  const p2Str = p2Vis.toFixed(4);
  if (p2Str !== prevP2Str) {
    prevP2Str = p2Str;
    document.documentElement.style.setProperty('--p2-vis', p2Str);
  }
  const p3Str = p3Vis.toFixed(4);
  if (p3Str !== prevP3Str) {
    prevP3Str = p3Str;
    document.documentElement.style.setProperty('--p3-vis', p3Str);
  }

  stage.setScrollProgress(scrollT, pastAboutT, y);

  const isTallPortrait = isDesktop && window.innerHeight > (window.innerWidth || 1) * 1.15;
  const homeActive = !isDesktop || isTallPortrait || scrollT < 0.5;
  const aboutActive = !isDesktop || isTallPortrait || (scrollT >= 0.5 && pastAboutT < 0.45);
  const hitKey = `${homeActive ? 1 : 0}${aboutActive ? 1 : 0}`;
  if (hitKey !== prevHitKey) {
    prevHitKey = hitKey;
    if (homeHitZone) homeHitZone.style.pointerEvents = homeActive ? 'auto' : 'none';
    if (aboutHitZone) aboutHitZone.style.pointerEvents = aboutActive ? 'auto' : 'none';
  }

  // Sync active nav pill cleanly across all sections without layout reads
  const probeY = y + viewH * 0.36;
  let currentId = 'page-home';
  for (const sec of sections) {
    if (probeY >= sec.top) {
      currentId = sec.id;
    }
  }
  if (currentId !== prevNavId) {
    prevNavId = currentId;
    setActiveNav(currentId);
  }

  // Switch fixed header to dark translucent glass as soon as #page-code crosses the header
  const headerProbe = y + 56;
  const isDarkSurface =
    layoutCache.codeTop > 0
      ? headerProbe >= layoutCache.codeTop && headerProbe < layoutCache.contactTop
      : currentId === 'page-code';
  if (isDarkSurface !== prevDarkSurface) {
    prevDarkSurface = isDarkSurface;
    siteHeader?.classList.toggle('is-dark-surface', isDarkSurface);
  }

  // Option A: pause cosmic breath offscreen & apply gentle Lenis scroll parallax on #page-code
  if (pageCode && layoutCache.codeTop > 0) {
    const codeEnd = Number.isFinite(layoutCache.contactTop)
      ? layoutCache.contactTop
      : layoutCache.codeTop + viewH;
    const inView = y + viewH > layoutCache.codeTop - 80 && y < codeEnd + 80;
    if (inView !== prevCodeInView) {
      prevCodeInView = inView;
      pageCode.classList.toggle('is-in-view', inView);
    }
    if (inView && codeHoleBg && !prefersReducedMotion) {
      const span = Math.max(1, viewH + (codeEnd - layoutCache.codeTop));
      const p = clamp((y + viewH - layoutCache.codeTop) / span, 0, 1);
      bhPointer.scrollY = (p - 0.5) * 34; // ±17px silky drift inside -28px inset bleed
    }
  }
}

function updateBlackHoleMotion() {
  if (!codeHoleBg || !prevCodeInView || prefersReducedMotion) return;
  bhPointer.x += (bhPointer.tx - bhPointer.x) * 0.08;
  bhPointer.y += (bhPointer.ty - bhPointer.y) * 0.08;
  const baseY = bhPointer.scrollY || 0;
  const txStr = bhPointer.x.toFixed(2);
  const tyStr = (baseY + bhPointer.y).toFixed(2);
  const scaleStr = bhPointer.active ? '1.028' : '1';
  const key = `${txStr},${tyStr},${scaleStr}`;
  if (key !== prevCodeParallaxStr) {
    prevCodeParallaxStr = key;
    codeHoleBg.style.transform = `translate3d(${txStr}px, ${tyStr}px, 0) scale(${scaleStr})`;
  }
}

function bindPortraitZone(hitZone, rigName) {
  if (!hitZone) return;

  hitZone.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    activeZones[rigName] = true;
    stage.getRig(rigName)?.setLookClient(e.clientX, e.clientY);
  });

  hitZone.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    activeZones[rigName] = true;
    stage.getRig(rigName)?.setLookClient(e.clientX, e.clientY);
  });

  hitZone.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    activeZones[rigName] = false;
    if (hoveredButton) {
      glanceAtElement(hoveredButton);
    } else {
      stage.getRig(rigName)?.returnToCenter();
    }
  });

  hitZone.addEventListener(
    'touchstart',
    (e) => {
      requestGyroIfAvailable();
      if (e.touches && e.touches.length > 0) {
        touchDragging = rigName;
        const t = e.touches[0];
        stage.getRig(rigName)?.setLookClient(t.clientX, t.clientY);
      }
    },
    { passive: true }
  );

  hitZone.addEventListener(
    'touchmove',
    (e) => {
      if (touchDragging !== rigName || !e.touches || e.touches.length === 0) return;
      const t = e.touches[0];
      stage.getRig(rigName)?.setLookClient(t.clientX, t.clientY);
    },
    { passive: true }
  );

  const endTouchDrag = () => {
    if (touchDragging === rigName) {
      touchDragging = null;
      if (!gyroEnabled) {
        stage.getRig(rigName)?.returnToCenter();
      }
    }
  };
  hitZone.addEventListener('touchend', endTouchDrag, { passive: true });
  hitZone.addEventListener('touchcancel', endTouchDrag, { passive: true });
}

bindPortraitZone(homeHitZone, 'home');
bindPortraitZone(aboutHitZone, 'about');

// Mobile touch-pop bounce for the 7 real 3D tool logos (pure spring pop + tilt, no name pill)
for (const orb of document.querySelectorAll('.tool-orb')) {
  let popTimer = null;
  const triggerPop = () => {
    if (popTimer !== null) window.clearTimeout(popTimer);
    orb.classList.add('is-popped');
    popTimer = window.setTimeout(() => {
      popTimer = null;
      orb.classList.remove('is-popped');
    }, 420);
  };
  orb.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    triggerPop();
  }, { passive: true });
}

for (const el of interactiveLookTargets) {
  el.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    hoveredButton = el;
    glanceAtElement(el);
  });

  el.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    if (hoveredButton === el) hoveredButton = null;
    const activeName = activePageName();
    if (!activeZones[activeName]) {
      stage.getRig(activeName)?.returnToCenter();
    }
  });

  el.addEventListener('focus', () => {
    hoveredButton = el;
    glanceAtElement(el);
  });

  el.addEventListener('blur', () => {
    if (hoveredButton === el) hoveredButton = null;
    const activeName = activePageName();
    if (!activeZones[activeName]) {
      stage.getRig(activeName)?.returnToCenter();
    }
  });
}



// Gentle Mobile Gyroscope
function handleDeviceOrientation(e) {
  if (e.beta == null || e.gamma == null) return;
  // On mobile Desktop-site portrait view, only move the character inside its allotted touch area
  if (layoutCache.isDesktop && window.innerHeight > (window.innerWidth || 1) * 1.15) return;
  if (touchDragging || hoveredButton || activeZones.home || activeZones.about || pastAboutT > 0.4) return;

  if (!gyroBaseline) {
    gyroBaseline = { beta: e.beta, gamma: e.gamma };
    return;
  }

  const dGamma = e.gamma - gyroBaseline.gamma;
  const dBeta = e.beta - gyroBaseline.beta;
  gyroBaseline.gamma += dGamma * 0.015;
  gyroBaseline.beta += dBeta * 0.015;

  const nx = Math.max(-0.85, Math.min(0.85, dGamma / 22));
  const ny = Math.max(-0.85, Math.min(0.85, -dBeta / 18));
  stage.getRig(activePageName())?.setLookNormalized(nx, ny);
}

function startGyroListener() {
  if (gyroEnabled || !('DeviceOrientationEvent' in window)) return;
  gyroEnabled = true;
  window.addEventListener('deviceorientation', handleDeviceOrientation, true);
}

function requestGyroIfAvailable() {
  if (gyroPermissionRequested || gyroEnabled) return;
  gyroPermissionRequested = true;
  if (
    typeof DeviceOrientationEvent !== 'undefined' &&
    typeof DeviceOrientationEvent.requestPermission === 'function'
  ) {
    DeviceOrientationEvent.requestPermission()
      .then((state) => {
        if (state === 'granted') startGyroListener();
      })
      .catch(() => {});
  } else {
    startGyroListener();
  }
}

if (window.matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window) {
  if (typeof DeviceOrientationEvent.requestPermission !== 'function') {
    startGyroListener();
  }
}

document.addEventListener('mouseleave', () => {
  activeZones.home = false;
  activeZones.about = false;
  hoveredButton = null;
  stage.getRig('home')?.returnToCenter();
  stage.getRig('about')?.returnToCenter();
});

window.addEventListener('blur', () => {
  activeZones.home = false;
  activeZones.about = false;
  hoveredButton = null;
  stage.getRig('home')?.returnToCenter();
  stage.getRig('about')?.returnToCenter();
});

// Page 3: Progressive Lined Journey Reveal + 360-deg Rotating Hat Background
const journeyRunway = document.getElementById('journey-runway');
const hatCanvas = document.getElementById('hat-3d');
const hatFallback = document.getElementById('hat-fallback');
const timelineSpine = document.getElementById('timeline-spine');
const timelineSpineFill = document.getElementById('timeline-spine-fill');
const milestoneRows = Array.from(document.querySelectorAll('.milestone-row'));

const hatStage = hatCanvas
  ? new HatStage3D(hatCanvas, {
      runway: journeyRunway,
      autoRaf: false,
      onFallback: () => {
        if (hatFallback) hatFallback.hidden = false;
        if (hatCanvas) hatCanvas.hidden = true;
      },
    })
  : null;

const timelineCache = {
  spineTop: 0,
  spineHeight: 1,
  viewH: window.innerHeight || 900,
  nodeYs: [],
};
let prevFillStr = '';
let prevActiveMilestone = -1;

function measureTimelineMetrics() {
  timelineCache.viewH = window.innerHeight || 900;
  if (timelineSpine) {
    const r = timelineSpine.getBoundingClientRect();
    timelineCache.spineTop = r.top + window.scrollY;
    timelineCache.spineHeight = Math.max(1, r.height);
  }
  timelineCache.nodeYs = milestoneRows.map((row) => {
    const node = row.querySelector('.milestone-node') || row;
    const r = node.getBoundingClientRect();
    return r.top + r.height * 0.5 + window.scrollY;
  });
}

function updateTimelineReveal(scrollY) {
  const probeY = Math.round(scrollY) + timelineCache.viewH * 0.74;
  const lastNodeY = timelineCache.nodeYs.length
    ? timelineCache.nodeYs[timelineCache.nodeYs.length - 1]
    : timelineCache.spineTop + timelineCache.spineHeight;
  const fillRatio = clamp((probeY - timelineCache.spineTop) / Math.max(1, lastNodeY - timelineCache.spineTop), 0, 1);
  const fillStr = fillRatio.toFixed(4);
  if (fillStr !== prevFillStr && timelineSpineFill) {
    prevFillStr = fillStr;
    timelineSpineFill.style.transform = `scaleY(${fillStr})`;
  }

  let latestIdx = 0;
  timelineCache.nodeYs.forEach((ny, idx) => {
    const row = milestoneRows[idx];
    const revealed = probeY >= ny || idx === 0;
    row.classList.toggle('is-revealed', revealed);
    if (probeY >= ny) latestIdx = idx;
  });

  if (latestIdx !== prevActiveMilestone) {
    prevActiveMilestone = latestIdx;
    milestoneRows.forEach((row, idx) => row.classList.toggle('is-active', idx === latestIdx));
  }
}

journeyRunway?.addEventListener('pointermove', (e) => {
  if (!hatStage || e.pointerType === 'touch') return;
  const r = journeyRunway.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
  const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
  hatStage.setPointerNormalized(nx, Math.max(-1, Math.min(1, ny)));
});

journeyRunway?.addEventListener('pointerleave', () => {
  hatStage?.setPointerNormalized(0, 0);
});



// Page 4: Orbital "My Works" Showcase + Studio Folders + Inquire Handoff to Page 5
const scopeButtons = Array.from(document.querySelectorAll('.scope-btn'));
const contactNoteEl = document.getElementById('contact-note');

const workLightbox = document.getElementById('work-lightbox');
const lightboxMedia = document.getElementById('lightbox-media');
const lightboxCat = document.getElementById('lightbox-cat');
const lightboxTitle = document.getElementById('lightbox-title');
const lightboxCopy = document.getElementById('lightbox-copy');
const lightboxDelivLabel = document.getElementById('lightbox-deliv-label');
const lightboxToolsLabel = document.getElementById('lightbox-tools-label');
const lightboxDeliv = document.getElementById('lightbox-deliv');
const lightboxTools = document.getElementById('lightbox-tools');
const lightboxCloseBtn = document.getElementById('lightbox-close-btn');

if (new URLSearchParams(window.location.search).has('studio')) {
  const studioUploadWrap = document.getElementById('studio-upload-wrap');
  if (studioUploadWrap) studioUploadWrap.hidden = false;
}

function focusLightboxOpen() {
  lastExternalFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  window.requestAnimationFrame(() => lightboxCloseBtn?.focus());
}

function setLightboxLabels(label1 = 'Deliverables', label2 = 'Stack') {
  if (lightboxDelivLabel) lightboxDelivLabel.textContent = label1;
  if (lightboxToolsLabel) lightboxToolsLabel.textContent = label2;
}

function openOrbitalLightbox(work) {
  if (!workLightbox || !lightboxMedia || !work) return;
  setLightboxLabels('Deliverables', 'Stack');
  lightboxMedia.classList.add('is-orbital');
  lightboxMedia.style.background = '';
  lightboxMedia.innerHTML = '';
  const img = document.createElement('img');
  img.src = work.full;
  img.alt = `${work.title} — ${work.category}`;
  img.decoding = 'async';
  lightboxMedia.appendChild(img);

  if (lightboxCat) lightboxCat.textContent = `${work.index} · ${work.category}`;
  if (lightboxTitle) lightboxTitle.textContent = work.title || '';
  if (lightboxCopy) lightboxCopy.textContent = work.description || '';
  if (lightboxDeliv) lightboxDeliv.textContent = work.deliverables || '';
  if (lightboxTools) lightboxTools.textContent = work.tools || '';

  workLightbox.hidden = false;
  lenis.stop();
  focusLightboxOpen();
}

function openCertLightbox(cert) {
  if (!workLightbox || !lightboxMedia || !cert) return;
  setLightboxLabels('Focus', 'Credential');
  lightboxMedia.classList.add('is-orbital');
  lightboxMedia.style.background = cert.bg || '#f2f0ec';
  lightboxMedia.innerHTML = '';
  const img = document.createElement('img');
  img.src = cert.full;
  img.alt = `${cert.title} certificate — ${cert.issuer}`;
  img.decoding = 'async';
  lightboxMedia.appendChild(img);

  if (lightboxCat) lightboxCat.textContent = `${cert.issuer} · ${cert.date}`;
  if (lightboxTitle) lightboxTitle.textContent = cert.title || '';
  if (lightboxCopy) lightboxCopy.textContent = cert.description || '';
  if (lightboxDeliv) lightboxDeliv.textContent = cert.focus || '';
  if (lightboxTools) {
    if (cert.verifyUrl) {
      lightboxTools.innerHTML = '';
      const a = document.createElement('a');
      a.href = cert.verifyUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = cert.credential;
      a.style.textDecoration = 'underline';
      a.style.textUnderlineOffset = '3px';
      lightboxTools.appendChild(a);
    } else {
      lightboxTools.textContent = cert.credential || '';
    }
  }

  workLightbox.hidden = false;
  lenis.stop();
  focusLightboxOpen();
}

document.addEventListener(
  'click',
  (e) => {
    if (e.target instanceof Element && e.target.closest('.folder-sheet')) {
      setLightboxLabels('Deliverables', 'Stack');
      lightboxMedia?.classList.remove('is-orbital');
    }
  },
  true
);

const certsRunway = document.getElementById('certs-runway');
const certRail = certsRunway
  ? new CertLinearRail({
      runway: certsRunway,
      stage: document.getElementById('certs-stage'),
      track: document.getElementById('certs-track'),
      progressBar: document.getElementById('certs-progress-fill'),
      counterEl: document.getElementById('certs-counter'),
      titleEl: document.getElementById('certs-active-title'),
      pillEl: document.getElementById('certs-active-pill'),
      prevBtn: document.getElementById('certs-prev-btn'),
      nextBtn: document.getElementById('certs-next-btn'),
      inspectBtn: document.getElementById('certs-inspect-btn'),
      onRequestScroll: (targetY) => lenis.scrollTo(targetY, { duration: 0.72 }),
      onInspect: (cert) => openCertLightbox(cert),
    })
  : null;

document.getElementById('certs-jump-next-btn')?.addEventListener('click', () => {
  smoothScrollToTarget(pageCode);
});

// Interactive magnetic hover response on the 7 real 3D tool logos
if (!prefersReducedMotion) {
  document.querySelectorAll('.tool-orb').forEach((orb) => {
    orb.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = orb.getBoundingClientRect();
      const nx = (e.clientX - (r.left + r.width * 0.5)) / Math.max(1, r.width * 0.5);
      const ny = (e.clientY - (r.top + r.height * 0.5)) / Math.max(1, r.height * 0.5);
      orb.style.setProperty('--orb-mx', `${(nx * 10).toFixed(1)}px`);
      orb.style.setProperty('--orb-my', `${(ny * 10).toFixed(1)}px`);
      orb.style.setProperty('--orb-tilt', `${(nx * 14).toFixed(1)}deg`);
      orb.style.setProperty('--orb-s', '1.2');
    });
    orb.addEventListener('pointerleave', () => {
      orb.style.removeProperty('--orb-mx');
      orb.style.removeProperty('--orb-my');
      orb.style.removeProperty('--orb-tilt');
      orb.style.removeProperty('--orb-s');
    });
  });
}

// Mouse-driven gravitational drift on the cosmic black-hole (#page-code)
if (pageCode && codeHoleBg && !prefersReducedMotion) {
  pageCode.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = pageCode.getBoundingClientRect();
    const nx = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
    const ny = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
    bhPointer.tx = -nx * 36;
    bhPointer.ty = -ny * 24;
    bhPointer.active = true;
  });
  pageCode.addEventListener('pointerleave', () => {
    bhPointer.tx = 0;
    bhPointer.ty = 0;
    bhPointer.active = false;
  });
}

new CodeDossierTyper({
  section: pageCode,
  restSlot: document.getElementById('code-rest-slot'),
});

const scrollNotes = new FastScrollNotes({
  root: document.getElementById('scroll-note'),
  frame: document.getElementById('scroll-note-frame'),
  img: document.getElementById('scroll-note-img'),
  closeBtn: document.getElementById('scroll-note-close'),
});

const orbitalRunway = document.getElementById('orbital-runway');
const orbitalDial = orbitalRunway
  ? new OrbitalPosterDial({
      runway: orbitalRunway,
      viewport: document.getElementById('orbital-viewport'),
      track: document.getElementById('orbital-track'),
      marqueeSolid: document.getElementById('orbital-marquee-solid'),
      marqueeOutline: document.getElementById('orbital-marquee-outline'),
      ringSvg: document.getElementById('orbital-ring-svg'),
      counterEl: document.getElementById('orbital-counter'),
      titleEl: document.getElementById('orbital-active-title'),
      catEl: document.getElementById('orbital-active-cat'),
      prevBtn: document.getElementById('orbital-prev-btn'),
      nextBtn: document.getElementById('orbital-next-btn'),
      inspectBtn: document.getElementById('orbital-inspect-btn'),
      onRequestScroll: (targetY) => lenis.scrollTo(targetY, { duration: 0.75 }),
      onInspect: (work) => openOrbitalLightbox(work),
    })
  : null;

function setContactScope(scopeName) {
  activeScope = scopeName;
  for (const btn of scopeButtons) {
    btn.classList.toggle('is-active', btn.dataset.scope === scopeName);
  }
}

function smoothScrollToTarget(target) {
  if (target == null) return;
  isProgrammaticScroll = true;
  if (programmaticScrollTimer !== null) window.clearTimeout(programmaticScrollTimer);
  programmaticScrollTimer = window.setTimeout(clearProgrammaticScroll, 1400);
  lenis.scrollTo(target, {
    duration: 1.05,
    onComplete: clearProgrammaticScroll,
  });
}

new WorksShowcase({
  onModalToggle: (isOpen) => {
    if (isOpen) {
      lenis.stop();
    } else {
      lenis.start();
      if (lastExternalFocus) {
        const el = lastExternalFocus;
        lastExternalFocus = null;
        window.requestAnimationFrame(() => el.focus());
      }
    }
  },
  onInquire: (proj) => {
    const scopeMap = {
      advertising: 'Advertising',
      brand: 'Brand identity',
      social: 'Social media',
      motion: 'Motion UI & AI',
    };
    setContactScope(scopeMap[proj.category] || 'Brand identity');
    const drawer = document.getElementById('contact-brief-drawer');
    if (drawer) drawer.open = true;
    if (contactNoteEl && !contactNoteEl.value.trim()) {
      contactNoteEl.value = `Interested in work similar to ${proj.title}.`;
    }
    smoothScrollToTarget(pageContact);
  },
});

// Page 5: Brief Composer & Mailto Launch
for (const btn of scopeButtons) {
  btn.addEventListener('click', () => {
    setContactScope(btn.dataset.scope || 'Brand identity');
  });
}

document.getElementById('brief-composer')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('contact-name')?.value.trim() || 'A prospective client';
  const note = contactNoteEl?.value.trim() || 'Looking to discuss a creative project.';
  const subject = encodeURIComponent(`[Portfolio] ${activeScope} inquiry from ${name}`);
  const body = encodeURIComponent(`Hi Sheik,\n\nScope: ${activeScope}\nName: ${name}\n\n${note}\n`);
  window.location.href = `mailto:nawazshaik00001@gmail.com?subject=${subject}&body=${body}`;
});

// Quick contact popover & mobile menu
function toggleContactPopover(forceState) {
  if (!quickContactBtn || !quickContactPopover) return;
  const nextOpen = typeof forceState === 'boolean' ? forceState : quickContactPopover.hidden;
  quickContactPopover.hidden = !nextOpen;
  quickContactBtn.setAttribute('aria-expanded', String(nextOpen));
}

quickContactBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleContactPopover();
});

heroContactTrigger?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleContactPopover(true);
});

mobileNavBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!mobileDrawer) return;
  const nextOpen = mobileDrawer.hidden;
  mobileDrawer.hidden = !nextOpen;
  mobileNavBtn.setAttribute('aria-expanded', String(nextOpen));
});

document.addEventListener('click', (e) => {
  if (
    quickContactPopover &&
    !quickContactPopover.hidden &&
    !quickContactPopover.contains(e.target) &&
    !quickContactBtn?.contains(e.target) &&
    !heroContactTrigger?.contains(e.target)
  ) {
    toggleContactPopover(false);
  }

  if (
    mobileDrawer &&
    !mobileDrawer.hidden &&
    !mobileDrawer.contains(e.target) &&
    !mobileNavBtn?.contains(e.target)
  ) {
    mobileDrawer.hidden = true;
    mobileNavBtn?.setAttribute('aria-expanded', 'false');
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    toggleContactPopover(false);
    if (mobileDrawer && !mobileDrawer.hidden) {
      mobileDrawer.hidden = true;
      mobileNavBtn?.setAttribute('aria-expanded', 'false');
    }
  }
});

for (const btn of document.querySelectorAll('.copy-chip')) {
  btn.addEventListener('click', async () => {
    const val = btn.dataset.copy;
    if (!val) return;
    const prev = btn.textContent;
    try {
      await navigator.clipboard.writeText(val);
      btn.textContent = 'Copied';
      setTimeout(() => {
        btn.textContent = prev;
      }, 1400);
    } catch {
      btn.textContent = 'Copy failed';
      setTimeout(() => {
        btn.textContent = prev;
      }, 2000);
    }
  });
}

// Smooth Lenis scroll bindings across all 5 pages
document.getElementById('hero-primary-action')?.addEventListener('click', (e) => {
  e.preventDefault();
  smoothScrollToTarget(pageAbout);
});

document.getElementById('about-journey-action')?.addEventListener('click', (e) => {
  e.preventDefault();
  smoothScrollToTarget(pageJourney);
});

document.getElementById('journey-works-link')?.addEventListener('click', (e) => {
  e.preventDefault();
  smoothScrollToTarget(pageWorks);
});

document.getElementById('orbital-skip-folders')?.addEventListener('click', (e) => {
  e.preventDefault();
  smoothScrollToTarget(document.querySelector('.works-folders-shell'));
});

document.getElementById('horizon-tools-link')?.addEventListener('click', (e) => {
  e.preventDefault();
  smoothScrollToTarget(document.getElementById('journey-tools'));
});

document.getElementById('journey-next-contact')?.addEventListener('click', (e) => {
  e.preventDefault();
  smoothScrollToTarget(pageContact);
});

document.querySelector('.brand-pill')?.addEventListener('click', (e) => {
  e.preventDefault();
  smoothScrollToTarget(0);
});

document.getElementById('back-to-top-btn')?.addEventListener('click', () => {
  smoothScrollToTarget(0);
});

for (const link of [...navLinks, ...mobileLinks]) {
  link.addEventListener('click', (e) => {
    const section = link.dataset.section;
    if (section) {
      e.preventDefault();
      if (section === 'page-home') {
        smoothScrollToTarget(0);
      } else {
        smoothScrollToTarget(document.getElementById(section));
      }
    }

    if (mobileDrawer && !mobileDrawer.hidden) {
      mobileDrawer.hidden = true;
      mobileNavBtn?.setAttribute('aria-expanded', 'false');
    }
  });
}

function syncAllMetrics() {
  measureLayout();
  measureTimelineMetrics();
  hatStage?.measureMetrics(lenis.scroll);
  hatStage?.resize();
  orbitalDial?.measureMetrics();
  certRail?.measureMetrics();
  stage.resize(lenis.scroll);
  updateScrollState(lenis.scroll);
  updateTimelineReveal(lenis.scroll);
  certRail?.renderFrame(lenis.scroll, true);
  const active = document.querySelector('.nav-item.is-active');
  if (active) moveNavPill(active);
}

let lastViewportW = window.innerWidth || 0;
let lastViewportH = window.innerHeight || 0;

window.addEventListener('resize', () => {
  const nw = window.innerWidth || 0;
  const nh = window.innerHeight || 0;
  // Prevent full WebGL/layout thrash during mobile URL-bar collapse/expand
  if (nw <= 900 && nw === lastViewportW && Math.abs(nh - lastViewportH) < 120) return;
  lastViewportW = nw;
  lastViewportH = nh;
  syncAllMetrics();
});

if ('ResizeObserver' in window && (window.innerWidth || 1280) > 900) {
  const ro = new ResizeObserver(() => {
    syncAllMetrics();
  });
  ro.observe(document.body);
}

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(syncAllMetrics);
} else {
  syncAllMetrics();
}

// Unified RAF frame order:
// 1. Lenis advances smooth scroll -> 2. Layout-free scroll state & Lined Reveal -> 3. Orbital Dial -> 4. 360 Hat -> 5. Portraits
function rafLoop(timeMs) {
  lenis.raf(timeMs);
  const scrollY = lenis.scroll;
  updateScrollState(scrollY);
  updateBlackHoleMotion();
  updateTimelineReveal(scrollY);
  orbitalDial?.renderFrame(timeMs, scrollY);
  certRail?.renderFrame(scrollY, false, timeMs);
  hatStage?.renderFrame(timeMs, scrollY);
  stage.renderFrame();
  const isLightboxOpen = Boolean(workLightbox && !workLightbox.hidden);
  scrollNotes.update(lenis.velocity, timeMs, {
    isHome: !prevNavId || prevNavId === 'page-home',
    isSuppressed:
      isLightboxOpen ||
      isProgrammaticScroll ||
      prevNavId === 'page-contact' ||
      prevNavId === 'page-code',
  });
  requestAnimationFrame(rafLoop);
}

requestAnimationFrame(rafLoop);

// Subtle mobile-only desktop suggestion toast (once per session, auto-dismisses)
(function initDesktopHint() {
  const hint = document.getElementById('desktop-hint');
  if (!hint || (window.innerWidth || 1280) > 900) return;
  try {
    if (window.sessionStorage.getItem('sn_desktop_hint_seen') === '1') return;
    window.sessionStorage.setItem('sn_desktop_hint_seen', '1');
  } catch {
    // Ignore private-mode storage restrictions
  }

  let hideTimer = null;
  const dismiss = () => {
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
    hint.classList.remove('is-visible');
    window.setTimeout(() => {
      hint.hidden = true;
    }, 320);
  };

  hint.addEventListener('click', dismiss);

  window.setTimeout(() => {
    if ((window.innerWidth || 1280) > 900) return;
    hint.hidden = false;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        hint.classList.add('is-visible');
      });
    });
    hideTimer = window.setTimeout(dismiss, 4500);
  }, 1200);
})();
