const NOTES = [
  {
    id: 'hey',
    src: './assets/reactions/note-01-hey.webp',
    alt: 'Hey, you are scrolling too fast — I spent hours creating this.',
    aspect: '1746 / 1745',
    closeX: '90%',
    closeY: '12.1%',
    tilt: '-5deg',
  },
  {
    id: 'angry',
    src: './assets/reactions/note-02-angry.webp?v=2',
    alt: 'Seriously, take a breath — you are scrolling too fast.',
    aspect: '1745 / 1581',
    closeX: '90%',
    closeY: '13.4%',
    tilt: '4deg',
  },
  {
    id: 'okay',
    src: './assets/reactions/note-03-okay.webp',
    alt: 'Okay, it is your wish — please consider my work.',
    aspect: '1666 / 1535',
    closeX: '90%',
    closeY: '13.3%',
    tilt: '-3.5deg',
  },
];

const FAST_TRIGGER_VEL = 45;
const BLAZING_VEL = 145;
const BLAZING_BEAT_MS = 1500;
const WAIT_MS = 5000;
const HIDE_ANIM_MS = 280;

/**
 * Velocity-driven fast-scroll reaction notes (Quang Studio inspired).
 * - Driven straight from Lenis velocity inside the single rafLoop (zero layout reads).
 * - Suppressed on Page 1 (Home), inside lightboxes, and on Contact.
 * - Returning to Page 1 hides any active note and resets back to Card 1 ("Hey") with no cooldown.
 * - Loops 1 -> 2 -> 3 -> 1... continuously whenever scrolling fast from Page 2 onward.
 * - Continuous blazing-fast scroll escalates after ~1.5s per card.
 * - Normal burst scroll waits 5s before hiding / allowing the next note.
 * - Clicking the × close hitbox hides immediately and applies a 5s cooldown.
 */
export class FastScrollNotes {
  constructor(options = {}) {
    this.root = options.root;
    this.frame = options.frame;
    this.img = options.img;
    this.closeBtn = options.closeBtn;

    this.nextIdx = 0;
    this.isOpen = false;
    this.shownAt = 0;
    this.cooldownUntil = 0;
    this.lastVel = 0;
    this.hideTimer = null;
    this.swapRaf = null;

    if (!this.root || !this.img || !this.closeBtn) return;

    this.closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.dismiss(performance.now());
    });

    // Warm up tiny WebP reaction cards after initial load so pop-in is instant
    const preload = () => {
      for (const note of NOTES) {
        const pre = new Image();
        pre.src = note.src;
      }
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(preload, { timeout: 2000 });
    } else {
      window.setTimeout(preload, 800);
    }
  }

  _showNext(nowMs) {
    const note = NOTES[this.nextIdx];
    this.nextIdx = (this.nextIdx + 1) % NOTES.length;
    this.shownAt = nowMs;

    if (this.hideTimer !== null) {
      window.clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }

    this.img.src = note.src;
    this.img.alt = note.alt;
    this.root.dataset.noteId = note.id;
    this.root.style.setProperty('--note-tilt', note.tilt || '-4deg');

    if (this.frame) {
      this.frame.style.aspectRatio = note.aspect;
    }
    this.closeBtn.style.left = note.closeX;
    this.closeBtn.style.top = note.closeY;

    this.root.hidden = false;
    // Trigger enter animation on next frame cleanly
    if (!this.isOpen) {
      this.isOpen = true;
      window.requestAnimationFrame(() => {
        if (this.isOpen) {
          this.root.classList.add('is-visible');
        }
      });
    } else {
      // Layout-read-free swap pop pulse when cycling continuously
      if (this.swapRaf !== null) {
        window.cancelAnimationFrame(this.swapRaf);
      }
      this.root.classList.remove('is-swapping');
      this.swapRaf = window.requestAnimationFrame(() => {
        this.swapRaf = null;
        if (this.isOpen) {
          this.root.classList.add('is-swapping');
        }
      });
    }
  }

  _hide(nowMs, withCooldown = false) {
    if (this.swapRaf !== null) {
      window.cancelAnimationFrame(this.swapRaf);
      this.swapRaf = null;
    }
    if (!this.isOpen && this.root.hidden) return;
    this.isOpen = false;
    this.root.classList.remove('is-visible', 'is-swapping');

    if (withCooldown) {
      this.cooldownUntil = nowMs + WAIT_MS;
    }

    if (this.hideTimer !== null) {
      window.clearTimeout(this.hideTimer);
    }
    this.hideTimer = window.setTimeout(() => {
      this.hideTimer = null;
      if (!this.isOpen) {
        this.root.hidden = true;
      }
    }, HIDE_ANIM_MS);
  }

  dismiss(nowMs = performance.now()) {
    this._hide(nowMs, true);
  }

  update(velocity, nowMs, state = {}) {
    if (!this.root) return;

    const isHome = typeof state === 'object' ? Boolean(state.isHome) : false;
    const isSuppressed = typeof state === 'object' ? Boolean(state.isSuppressed) : Boolean(state);

    const absVel = Math.abs(velocity || 0);
    this.lastVel = absVel;

    // On Page 1 (Home): hide any active note, reset sequence to Card 1 ("Hey"), and clear cooldown
    if (isHome) {
      if (this.isOpen) {
        this._hide(nowMs, false);
      }
      this.nextIdx = 0;
      this.cooldownUntil = 0;
      return;
    }

    // Hide immediately inside lightboxes or while on Contact (preserve nextIdx)
    if (isSuppressed) {
      if (this.isOpen) {
        this._hide(nowMs, false);
      }
      return;
    }

    if (this.isOpen) {
      const age = nowMs - this.shownAt;
      const isCompact = (window.innerWidth || 1280) <= 560;
      const holdMs = isCompact ? 2600 : WAIT_MS;
      const canEscalate = !isCompact && absVel >= BLAZING_VEL && age >= BLAZING_BEAT_MS;
      if (canEscalate) {
        this._showNext(nowMs);
        return;
      }

      if (age >= holdMs) {
        // After visible window: if still scrolling fast, cycle to next; otherwise tuck away
        if (!isCompact && absVel >= FAST_TRIGGER_VEL) {
          this._showNext(nowMs);
        } else {
          this._hide(nowMs, true);
        }
      }
      return;
    }

    // Closed state: on compact phones require a stronger fling so reading isn't interrupted
    const triggerVel = (window.innerWidth || 1280) <= 560 ? 95 : FAST_TRIGGER_VEL;
    if (absVel >= triggerVel && nowMs >= this.cooldownUntil) {
      this._showNext(nowMs);
    }
  }
}
