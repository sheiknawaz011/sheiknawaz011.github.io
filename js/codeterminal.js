const CHAR_MS = 6.2;
const CMD_CHAR_MS = 16;
const HEADING_CHAR_MS = 12;
const AFTER_CMD_PAUSE_MS = 120;
const AFTER_HEADER_PAUSE_MS = 130;
const BETWEEN_GROUP_PAUSE_MS = 85;
const LINE_PAUSE_MS = 22;
const FINAL_CURSOR_DELAY_MS = 90;

/**
 * Scroll-triggered deterministic typewriter for the #page-code cosmic black-hole dossier.
 * - Runs ONCE when #page-code enters the viewport (IntersectionObserver threshold 0.25).
 * - Driven by performance.now() elapsed time via requestAnimationFrame so completion
 *   reliably lands in ~3.8–4.0s regardless of frame rate or timer clamping.
 * - Zero layout shift: wraps each typed element with an invisible full-text ghost sizer
 *   and an overlaid live text span (CSS inline-grid cell 1/1), preserving exact wrapping
 *   and dimensions before, during, and after typing.
 * - Single zero-width blinking amber cursor travels across lines and parks on #code-rest-slot.
 * - Under prefers-reduced-motion: reduce, reveals all text immediately with no blinking cursor.
 */
export class CodeDossierTyper {
  constructor(options = {}) {
    this.section = options.section;
    this.restSlot = options.restSlot || this.section?.querySelector('#code-rest-slot') || null;
    this.rafId = null;
    this.startTime = 0;
    this.started = false;
    this.finished = false;
    this.destroyed = false;
    this.targets = [];
    this.totalMs = 0;
    this.cursorEl = null;
    this.cursorHost = null;

    this.reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!this.section) return;

    if (this.reducedMotion) {
      this.section.classList.add('is-typing-complete', 'is-reduced-motion');
      return;
    }

    this._prepareTargets();
    if (!this.targets.length) return;

    this._createCursor();
    this.section.classList.add('is-typing-armed');

    if ('IntersectionObserver' in window) {
      this.observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
              this.observer?.disconnect();
              this.observer = null;
              this._start();
              break;
            }
          }
        },
        { threshold: [0.25] }
      );
      this.observer.observe(this.section);
    } else {
      this._start();
    }
  }

  _prepareTargets() {
    const nodes = Array.from(this.section.querySelectorAll('[data-type]'));
    let prevGroup = null;
    let cursorTime = 40;

    for (const el of nodes) {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!text) continue;

      const kind = el.dataset.type || 'skill';
      const groupEl = el.closest('[data-type-group]');
      const groupId = groupEl ? groupEl.dataset.typeGroup : null;

      if (kind === 'heading') {
        cursorTime += AFTER_CMD_PAUSE_MS;
      } else if (groupId && groupId !== prevGroup) {
        cursorTime += prevGroup === null ? AFTER_HEADER_PAUSE_MS : BETWEEN_GROUP_PAUSE_MS;
      } else if (kind === 'skill') {
        cursorTime += LINE_PAUSE_MS;
      }
      prevGroup = groupId;

      let msPerChar = CHAR_MS;
      if (kind === 'cmd') {
        msPerChar = CMD_CHAR_MS;
      } else if (kind === 'heading') {
        msPerChar = HEADING_CHAR_MS;
      }

      const startMs = cursorTime;
      const durMs = Math.max(40, text.length * msPerChar);
      const endMs = startMs + durMs;
      cursorTime = endMs;

      const slot = document.createElement('span');
      slot.className = 'code-type-slot';

      const ghost = document.createElement('span');
      ghost.className = 'code-type-ghost';
      ghost.setAttribute('aria-hidden', 'true');
      ghost.textContent = text;

      const live = document.createElement('span');
      live.className = 'code-type-live';
      live.setAttribute('aria-hidden', 'true');

      const textNode = document.createTextNode('');
      live.appendChild(textNode);

      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = text;

      slot.append(ghost, live, sr);
      el.textContent = '';
      el.appendChild(slot);

      this.targets.push({
        el,
        text,
        textNode,
        live,
        startMs,
        endMs,
        shown: 0,
      });
    }

    this.totalMs = cursorTime + FINAL_CURSOR_DELAY_MS;
  }

  _createCursor() {
    const caret = document.createElement('span');
    caret.className = 'code-caret';
    caret.setAttribute('aria-hidden', 'true');
    this.cursorEl = caret;

    if (this.targets[0]?.live) {
      this.targets[0].live.appendChild(this.cursorEl);
      this.cursorHost = this.targets[0].live;
    }
  }

  _moveCursor(host) {
    if (!this.cursorEl || !host || this.cursorHost === host) return;
    host.appendChild(this.cursorEl);
    this.cursorHost = host;
  }

  _start() {
    if (this.started || this.destroyed) return;
    this.started = true;
    this.startTime = performance.now();
    this.section.classList.add('is-typing-active');
    this._tick(this.startTime);
  }

  _finish() {
    if (this.finished) return;
    this.finished = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    for (const item of this.targets) {
      if (item.shown < item.text.length) {
        item.shown = item.text.length;
        item.textNode.nodeValue = item.text;
      }
    }
    if (this.restSlot) {
      this._moveCursor(this.restSlot);
    } else if (this.cursorEl) {
      this.cursorEl.remove();
      this.cursorEl = null;
      this.cursorHost = null;
    }
    this.section.classList.remove('is-typing-active');
    this.section.classList.add('is-typing-complete');
  }

  _tick = (now) => {
    if (this.destroyed || this.finished) return;

    const elapsed = Math.max(0, now - this.startTime);
    let activeHost = this.targets[0]?.live || null;

    for (const item of this.targets) {
      if (elapsed >= item.endMs) {
        if (item.shown !== item.text.length) {
          item.shown = item.text.length;
          item.textNode.nodeValue = item.text;
        }
        activeHost = item.live;
      } else if (elapsed >= item.startMs) {
        const progress = (elapsed - item.startMs) / Math.max(1, item.endMs - item.startMs);
        const count = Math.min(item.text.length, Math.max(1, Math.floor(progress * item.text.length)));
        if (count !== item.shown) {
          item.shown = count;
          item.textNode.nodeValue = item.text.slice(0, count);
        }
        activeHost = item.live;
        break;
      } else {
        break;
      }
    }

    if (elapsed >= this.totalMs) {
      this._finish();
      return;
    }

    if (activeHost) {
      this._moveCursor(activeHost);
    }
    this.rafId = window.requestAnimationFrame(this._tick);
  };

  destroy() {
    this.destroyed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.observer?.disconnect();
    this.observer = null;
  }
}
