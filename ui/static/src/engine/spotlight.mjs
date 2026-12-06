/** Persistent spotlight, with one frame loop for semantic motion and live geometry. */

const EASE = t => 1 - Math.pow(1 - t, 3.6);
const clamp = (v, min, max) => Math.max(min, Math.min(v, Math.max(min, max)));

function intersects(a, b, pad = 0) {
  return !(
    a.right + pad <= b.left ||
    a.left - pad >= b.right ||
    a.bottom + pad <= b.top ||
    a.top - pad >= b.bottom
  );
}

function visibleRect(el, pad = 8, customTopBound = null, customBottomBound = null) {
  if (!el || !el.isConnected) return null;
  return clipRect(el.getBoundingClientRect(), pad, customTopBound, customBottomBound);
}

function clipRect(r, pad, customTopBound, customBottomBound) {
  if (r.width < 4 || r.height < 4) return null;
  const vv = window.visualViewport;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const vLeft = vw <= 760 && vv ? vv.offsetLeft : 0;
  const vRight = vw <= 760 && vv ? vLeft + vv.width : vw;
  const vTop = vw <= 760 && vv ? vv.offsetTop : 0;
  const vBottom = vw <= 760 && vv ? vTop + vv.height : vh;
  const topBound = customTopBound !== null ? customTopBound : (vw <= 760 ? Math.max(104, vTop) : 62);
  const bottomBound = customBottomBound ?? vBottom - 6;
  if (customBottomBound !== null && (r.bottom <= topBound || r.top >= bottomBound)) return null;
  const left = clamp(r.left - pad, vLeft + 6, vRight - 6);
  const top = clamp(r.top - pad, topBound, bottomBound);
  const right = clamp(r.right + pad, left + 4, vRight - 6);
  const bottom = clamp(r.bottom + pad, top + 4, bottomBound);
  if (right - left < 8 || bottom - top < 8) return null;
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

// Keep the line attached to a visible edge while a selected endpoint is
// outside the reading area. A collapsed or hidden source has no geometry.
function sightlineRect(r, topLimit = 62, bottomLimit = window.innerHeight - 6) {
  const top = clamp(r.top, topLimit, bottomLimit);
  const bottom = clamp(r.bottom, topLimit, bottomLimit);
  return { left: r.left, right: r.right, width: r.width, top, bottom, height: bottom - top };
}

function lerpRect(a, b, t) {
  const left = a.left + (b.left - a.left) * t;
  const top = a.top + (b.top - a.top) * t;
  const width = a.width + (b.width - a.width) * t;
  const height = a.height + (b.height - a.height) * t;
  return { left, top, width, height, right: left + width, bottom: top + height };
}

// Keep the starting offset relative to the destination so scrolling can move
// the destination without restarting an in-flight semantic transition.
function followRect(origin, initialTarget, target, progress) {
  if (!origin || !initialTarget || !target) return target;
  const movingOrigin = {
    left: origin.left + target.left - initialTarget.left,
    top: origin.top + target.top - initialTarget.top,
    width: Math.max(0, origin.width + target.width - initialTarget.width),
    height: Math.max(0, origin.height + target.height - initialTarget.height),
  };
  return lerpRect(movingOrigin, target, progress);
}

export class SpotlightEngine {
  constructor(scrimRoot, uiRoot) {
    this.scrimRoot = scrimRoot;
    this.uiRoot = uiRoot;

    this.layer = null;
    this.svg = null;
    this.maskRect1 = null;
    this.maskRect2 = null;
    this.maskRectRail = null;
    this.ring1 = null;
    this.ring2 = null;
    this.ringRail = null;
    this.sightline = null;
    this.dotA = null;
    this.dotB = null;
    this.beacon = null;
    this.beaconTarget = null;
    this.lastBeaconState = null;
    this.beaconGlide = null;

    this.painted = [];
    this.motion = null;
    this.geometry = null;
    this.geometryDirty = true;
    this.layoutFrame = 0;
    this.settleFrame = 0;
    this.model = null;
    this.lastKey = '';
    this.lastRoute = '';
    this.selectionCount = 0;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.boundSchedule = () => this.scheduleLayout();
    this.boundScroll = () => this.syncOnScroll();
    this.coanchored = false;
    this.mobileMedia = window.matchMedia('(max-width: 760px)');
    this.dockObserver = new ResizeObserver(this.boundSchedule);
    window.visualViewport?.addEventListener('resize', this.boundSchedule, { passive: true });
    window.visualViewport?.addEventListener('scroll', this.boundScroll, { passive: true });

    this.reducedMotion.addEventListener('change', this.boundSchedule);
    window.addEventListener('resize', this.boundSchedule, { passive: true });
    window.addEventListener('scroll', this.boundScroll, { passive: true, capture: true });
  }

  ensureDOM() {
    if (this.layer && this.layer.isConnected) return;
    const layer = document.createElement('div');
    layer.className = 'director-spotlight-layer';
    layer.innerHTML = `
      <svg class="director-scrim-svg" aria-hidden="true">
        <defs>
          <mask id="director-cutout-mask">
            <rect width="100%" height="100%" fill="white"></rect>
            <rect class="cutout-hole hole-rail" x="0" y="0" width="0" height="0" rx="9" ry="9" fill="black"></rect>
            <rect class="cutout-hole hole-1" x="0" y="0" width="0" height="0" rx="12" ry="12" fill="black"></rect>
            <rect class="cutout-hole hole-2" x="0" y="0" width="0" height="0" rx="10" ry="10" fill="black"></rect>
          </mask>
        </defs>
        <rect class="scrim-backdrop" width="100%" height="100%" mask="url(#director-cutout-mask)"></rect>
        <rect class="aperture-frame frame-rail" x="0" y="0" width="0" height="0" rx="9" ry="9" fill="none"></rect>
        <rect class="aperture-frame frame-1" x="0" y="0" width="0" height="0" rx="12" ry="12" fill="none"></rect>
        <rect class="aperture-frame frame-2" x="0" y="0" width="0" height="0" rx="10" ry="10" fill="none"></rect>
        <path class="evidence-sightline" d="" fill="none"></path>
        <circle class="sightline-dot dot-a" cx="-20" cy="-20" r="4.5"></circle>
        <circle class="sightline-dot dot-b" cx="-20" cy="-20" r="4.5"></circle>
      </svg>
      <div class="director-beacon" aria-hidden="true" hidden>
        <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 3l15 10-7 1.1-3.3 6.3Z" fill="currentColor" stroke="#fff8e7" stroke-width="1.5" stroke-linejoin="round"/></svg>
      </div>
    `;
    this.scrimRoot.appendChild(layer);
    this.layer = layer;
    this.svg = layer.querySelector('.director-scrim-svg');
    this.maskRectRail = layer.querySelector('.hole-rail');
    this.maskRect1 = layer.querySelector('.hole-1');
    this.maskRect2 = layer.querySelector('.hole-2');
    this.ringRail = layer.querySelector('.frame-rail');
    this.ring1 = layer.querySelector('.frame-1');
    this.ring2 = layer.querySelector('.frame-2');
    this.sightline = layer.querySelector('.evidence-sightline');
    this.dotA = layer.querySelector('.dot-a');
    this.dotB = layer.querySelector('.dot-b');
    this.beacon = layer.querySelector('.director-beacon');
  }

  cancelPending() {
    cancelAnimationFrame(this.layoutFrame);
    this.layoutFrame = 0;
    this.motion = null;
    this.geometry = null;
    this.geometryDirty = true;
    cancelAnimationFrame(this.settleFrame);
  }

  dimForRouteChange() {
    this.cancelPending();
    this.painted = [];
    this.lastBeaconState = null;
    if (this.layer) {
      this.layer.classList.add('is-route-transitioning');
    }
    this.hideBeacon();
    const card = this.uiRoot.querySelector('.director-story-card');
    if (card) card.classList.add('is-settling');
  }

  hide() {
    this.cancelPending();
    this.dockObserver.disconnect();
    this.uiRoot.style.removeProperty('--director-nav-clearance');
    document.documentElement.style.removeProperty('--director-card-clearance');
    this.lastBeaconState = null;
    this.hideBeacon();
    if (this.beacon) this.beacon.remove();
    this.coanchored = false;
    this.model = null;
    this.lastKey = '';
    this.lastRoute = '';
    this.painted = [];
    if (this.layer) {
      this.layer.remove();
      this.layer = null;
      this.svg = null;
    }
    for (const el of document.querySelectorAll('[data-director-active], [data-director-ring]')) {
      el.removeAttribute('data-director-active');
      el.removeAttribute('data-director-ring');
    }
  }

  update(model) {
    if (!model) {
      this.hide();
      return;
    }
    const stepChanged = this.model?.id !== model.id;
    this.model = model;
    this.ensureDOM();
    this.layer.classList.remove('is-route-transitioning');

    for (const el of document.querySelectorAll('[data-director-active], [data-director-ring]')) {
      el.removeAttribute('data-director-active');
      el.removeAttribute('data-director-ring');
    }
    const mobileViewport = window.innerWidth <= 760;
    const targetSel = mobileViewport && model.mobileTarget ? model.mobileTarget : model.target;
    const primaryEl = targetSel ? document.querySelector(targetSel) : null;
    const regionSel = mobileViewport && model.mobileRegion ? model.mobileRegion : model.region;
    this.coanchored = mobileViewport
      && Boolean(primaryEl)
      && !model.drawSightline
      && primaryEl.matches('button, a, .board-row')
      && !model.readingRegion
      && !(model.allowTallRegion && regionSel && regionSel !== targetSel);
    if (primaryEl && !model.drawSightline) {
      primaryEl.setAttribute('data-director-active', 'true');
      if (this.coanchored) primaryEl.setAttribute('data-director-ring', 'coanchored');
    }

    const routeChanged = this.lastRoute !== model.route;
    const scrollEl = (mobileViewport && model.mobileScrollTarget ? document.querySelector(mobileViewport && model.mobileScrollTarget ? model.mobileScrollTarget : '') : null)
      || (model.scrollTarget ? document.querySelector(model.scrollTarget) : null)
      || primaryEl;

    this.dockObserver.disconnect();
    if (mobileViewport) {
      for (const selector of ['.director-story-card', '.director-stage-pill', '.app-shell .mobile-nav']) {
        const element = document.querySelector(selector);
        if (element) this.dockObserver.observe(element);
      }
    } else {
      this.uiRoot.style.removeProperty('--director-nav-clearance');
      document.documentElement.style.removeProperty('--director-card-clearance');
      document.querySelector('.app-shell')?.style.removeProperty('--director-card-clearance');
    }

    let initiatedScroll = false;
    if (stepChanged && scrollEl && !model.skipAutoScroll && mobileViewport) {
      const { top, bottom } = this.mobileReadingBounds();
      const safeTop = top + 10;
      const safeBot = Math.max(safeTop + 20, bottom - 14);
      const r = scrollEl.getBoundingClientRect();
      const fits = r.height <= safeBot - safeTop;
      const delta = r.top < safeTop || (!fits && r.top >= safeBot)
        ? r.top - safeTop : fits && r.bottom > safeBot ? r.bottom - safeBot : 0;
      if (Math.abs(delta) >= 1) {
        initiatedScroll = true;
        window.scrollBy({ top: delta, behavior: this.reducedMotion.matches ? 'instant' : 'smooth' });
      }
    } else if (stepChanged && scrollEl && !model.skipAutoScroll) {
      const r = scrollEl.getBoundingClientRect();
      const topSafe = 70;
      const botSafe = window.innerHeight - 92;
      if (r.top < topSafe || r.bottom > botSafe) {
        initiatedScroll = true;
        const block = model.readingRegion
          ? (r.height > botSafe - topSafe ? 'start' : 'center')
          : 'center';
        scrollEl.scrollIntoView({
          block,
          inline: 'nearest',
          behavior: this.reducedMotion.matches ? 'instant' : 'smooth',
        });
      }
    }

    const card = this.uiRoot.querySelector('.director-story-card');
    cancelAnimationFrame(this.settleFrame);
    if ((initiatedScroll || routeChanged) && !this.reducedMotion.matches) {
      if (card) card.classList.add('is-settling');
      this.waitForScrollSettle(model.key, primaryEl, () => {
        card?.classList.remove('is-settling');
        this.scheduleLayout();
      });
    } else {
      card?.classList.remove('is-settling');
    }
    if (routeChanged || !this.lastKey) {
      cancelAnimationFrame(this.layoutFrame);
      this.layoutFrame = 0;
      this.geometryDirty = false;
      this.geometry = this.measureGeometry();
      if (this.geometry) this.paintFrame(performance.now(), this.geometry);
    } else {
      this.scheduleLayout();
    }
  }

  waitForScrollSettle(expectedKey, el, onSettled) {
    cancelAnimationFrame(this.settleFrame);
    const startAt = performance.now();
    let prevTop = el ? el.getBoundingClientRect().top : window.scrollY;
    let prevScroll = window.scrollY;
    let stableFrames = 0;

    const check = () => {
      if (this.model?.key !== expectedKey) return;
      const nowTop = el && el.isConnected ? el.getBoundingClientRect().top : window.scrollY;
      const nowScroll = window.scrollY;
      const elapsed = performance.now() - startAt;
      if (Math.abs(nowTop - prevTop) < 0.75 && Math.abs(nowScroll - prevScroll) < 0.75) {
        stableFrames += 1;
      } else {
        stableFrames = 0;
        prevTop = nowTop;
        prevScroll = nowScroll;
      }
      if (stableFrames >= 3 || elapsed >= 380) {
        onSettled();
      } else {
        this.settleFrame = requestAnimationFrame(check);
      }
    };
    this.settleFrame = requestAnimationFrame(check);
  }

  scheduleLayout() {
    this.geometryDirty = true;
    this.queuePaint();
  }

  syncOnScroll() {
    if (!this.model || !this.svg) return;
    cancelAnimationFrame(this.layoutFrame);
    this.layoutFrame = 0;
    this.geometryDirty = false;
    this.geometry = this.measureGeometry();
    if (this.geometry) this.paintFrame(performance.now(), this.geometry);
  }

  queuePaint() {
    if (this.layoutFrame || !this.model) return;
    this.layoutFrame = requestAnimationFrame(now => {
      this.layoutFrame = 0;
      if (this.geometryDirty) {
        this.geometryDirty = false;
        this.geometry = this.measureGeometry();
      }
      if (this.geometry) this.paintFrame(now, this.geometry);
    });
  }

  setRect(el, r) {
    if (!el) return;
    if (!r) {
      el.setAttribute('width', '0');
      el.setAttribute('height', '0');
      el.style.opacity = '0';
      return;
    }
    el.setAttribute('x', String(r.left));
    el.setAttribute('y', String(r.top));
    el.setAttribute('width', String(r.width));
    el.setAttribute('height', String(r.height));
    el.style.opacity = '1';
  }

  paintSightline(srcBox, dstBox) {
    if (!srcBox || !dstBox) {
      this.sightline.setAttribute('d', '');
      this.sightline.style.opacity = '0';
      this.dotA.style.opacity = '0';
      this.dotB.style.opacity = '0';
      return;
    }
    const x1 = srcBox.left;
    const y1 = srcBox.top + Math.min(srcBox.height * 0.44, 46);
    const x2 = dstBox.right;
    const y2 = dstBox.top + dstBox.height * 0.5;
    const dx = Math.max(22, (x1 - x2) * 0.45);
    const d = `M ${x1} ${y1} C ${x1 - dx} ${y1}, ${x2 + dx} ${y2}, ${x2} ${y2}`;

    this.sightline.setAttribute('d', d);
    this.sightline.style.opacity = '1';
    this.dotA.setAttribute('cx', String(x1));
    this.dotA.setAttribute('cy', String(y1));
    this.dotB.setAttribute('cx', String(x2));
    this.dotB.setAttribute('cy', String(y2));
    this.dotA.style.opacity = '1';
    this.dotB.style.opacity = '1';

  }

  positionCard(hole1, hole2, holeRail, preferredSide, sightSrc, sightDst) {
    const card = this.uiRoot.querySelector('.director-story-card');
    if (!card) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const mobile = vw <= 760;

    if (mobile) {
      card.dataset.placement = 'mobile-dock';
      card.style.left = '';
      card.style.top = '';
      card.style.right = '';
      card.style.bottom = '';
      return;
    }

    const cardRect = card.getBoundingClientRect();
    const cw = cardRect.width;
    const ch = cardRect.height || 184;
    const margin = 16;
    const topSafe = 16;
    const botSafe = vh - 18;
    const gap = 16;

    const avoid = [];
    if (hole1) avoid.push(hole1);
    if (hole2) avoid.push(hole2);
    if (holeRail) avoid.push(holeRail);

    const stagePill = this.uiRoot.querySelector('.director-stage-pill');
    if (stagePill) {
      const pr = stagePill.getBoundingClientRect();
      if (pr.width > 10 && pr.height > 10) {
        avoid.push({
          left: pr.left - 8,
          top: pr.top - 8,
          right: pr.right + 8,
          bottom: pr.bottom + 8,
        });
      }
    }

    for (const prot of document.querySelectorAll('[data-tour-protect]')) {
      const vr = visibleRect(prot, 6);
      if (vr) avoid.push(vr);
    }

    const railEl = vw > 760 ? document.querySelector('.rail') : null;
    if (railEl) {
      const rr = railEl.getBoundingClientRect();
      if (rr.width > 10) {
        avoid.push({
          left: 0,
          top: 0,
          right: rr.right + 8,
          bottom: vh,
        });
      }
    }

    if (this.model?.drawSightline) {
      const sA = sightSrc || hole1;
      const sB = sightDst || hole2;
      if (sA && sB) {
        const leftBox = sA.left < sB.left ? sA : sB;
        const rightBox = sA.left < sB.left ? sB : sA;
        if (rightBox.left > leftBox.right) {
          avoid.push({
            left: leftBox.right - 20,
            right: rightBox.left + 20,
            top: Math.min(leftBox.top, rightBox.top) - 10,
            bottom: Math.max(leftBox.bottom, rightBox.bottom) + 10,
          });
        }
      }
    }

    if (!hole1) {
      card.dataset.placement = 'floating';
      card.style.left = `${vw - cw - 24}px`;
      card.style.top = `${vh - ch - 24}px`;
      return;
    }

    const candidates = [];
    const pushCand = (name, x, y, bonus = 0) => {
      const cx = clamp(x, margin, vw - cw - margin);
      const cy = clamp(y, topSafe, botSafe - ch);
      const box = { left: cx, top: cy, right: cx + cw, bottom: cy + ch };
      let overlapArea = 0;
      for (const a of avoid) {
        if (intersects(box, a, 4)) {
          const ox = Math.max(0, Math.min(box.right + 4, a.right) - Math.max(box.left - 4, a.left));
          const oy = Math.max(0, Math.min(box.bottom + 4, a.bottom) - Math.max(box.top - 4, a.top));
          overlapArea += ox * oy;
        }
      }
      candidates.push({ name, x: cx, y: cy, overlapArea, bonus });
    };

    const leftDockX = railEl ? Math.round(railEl.getBoundingClientRect().right + 12) : 232;
    const pref = preferredSide || 'right';
    const rightX = this.model?.allowNavTarget ? Math.max(hole1.right + gap, leftDockX) : hole1.right + gap;
    const rightY = this.model?.allowNavTarget
      ? Math.round(hole1.top + hole1.height / 2 - ch / 2)
      : Math.max(68, hole1.top);
    pushCand('right', rightX, rightY, pref === 'right' ? 44 : 12);
    pushCand('left', hole1.left - gap - cw, Math.max(68, hole1.top), pref === 'left' ? 44 : 12);
    pushCand('below', hole1.left, hole1.bottom + gap, pref === 'below' ? 44 : 10);
    pushCand('above', hole1.left, hole1.top - gap - ch, pref === 'above' ? 35 : 8);
    pushCand('below-right', vw - cw - 26, Math.max(hole1.bottom + gap, vh - ch - 24), pref === 'below-right' ? 46 : 14);
    pushCand('below-left', leftDockX, vh - ch - 22, pref === 'below-left' ? 58 : 10);
    // Upper-left fallback (especially helpful when bottom JD anchor c9 is active!)
    pushCand('top-left-content', leftDockX, 74, pref === 'below-left' ? 28 : 6);
    pushCand('top-right', vw - cw - 26, 74, 4);

    // When the preferred dock is crowded, try the edges of protected regions.
    if (candidates.every(candidate => candidate.overlapArea > 0)) {
      const xs = [margin, vw - cw - margin];
      const ys = [topSafe, botSafe - ch];
      for (const box of avoid) {
        xs.push(box.left - cw - gap, box.right + gap);
        ys.push(box.top - ch - gap, box.bottom + gap);
      }
      for (const x of xs) {
        for (const y of ys) pushCand('clear-space', x, y);
      }
    }
    candidates.sort((a, b) => {
      if (a.overlapArea !== b.overlapArea) return a.overlapArea - b.overlapArea;
      return b.bonus - a.bonus;
    });

    const best = candidates[0];
    const x = `${Math.round(best.x)}px`;
    const y = `${Math.round(best.y)}px`;
    const hasPositioned = card.dataset.positioned === this.model.id;
    const sameRouteGlide = card.dataset.positionedRoute === this.model.route && Boolean(card.style.left);
    if (hasPositioned && card.style.left === x && card.style.top === y) return;
    if (!sameRouteGlide && !this.reducedMotion.matches && this.model.route !== 'detail') {
      card.classList.add('no-glide');
      card.style.left = x;
      card.style.top = y;
      card.getBoundingClientRect();
      card.classList.remove('no-glide');
    } else {
      card.style.left = x;
      card.style.top = y;
    }
    card.dataset.positioned = this.model.id;
    card.dataset.positionedRoute = this.model.route;
    card.dataset.placement = best.name;
  }

  mobileReadingBounds() {
    const shell = document.querySelector('.app-shell');
    const nav = shell?.querySelector('.mobile-nav');
    const navHeight = nav?.getBoundingClientRect().height || 0;
    const navClearance = navHeight ? `${navHeight}px` : '';
    if (this.uiRoot.style.getPropertyValue('--director-nav-clearance') !== navClearance) {
      this.uiRoot.style.setProperty('--director-nav-clearance', navClearance);
    }

    const viewport = window.visualViewport;
    const viewTop = viewport?.offsetTop ?? 0;
    const viewBottom = viewTop + (viewport?.height ?? window.innerHeight);
    const stage = this.uiRoot.querySelector('.director-stage-pill')?.getBoundingClientRect();
    const tabs = shell?.querySelector('.mobile-detail-tabs')?.getBoundingClientRect();
    const card = this.uiRoot.querySelector('.director-story-card')?.getBoundingClientRect();
    const dockClearance = Math.max(180, Math.ceil((card?.height ?? 84) + navHeight + 36));
    const padding = `${dockClearance}px`;
    if (document.documentElement.style.getPropertyValue('--director-card-clearance') !== padding) {
      document.documentElement.style.setProperty('--director-card-clearance', padding);
    }
    if (shell && shell.style.getPropertyValue('--director-card-clearance') !== padding) {
      shell.style.setProperty('--director-card-clearance', padding);
    }
    const stageBottom = Math.max(viewTop, stage?.bottom ?? 0);
    const tabsBottom = tabs && tabs.top <= stageBottom + 12 ? tabs.bottom : 0;
    const top = Math.max(stageBottom, tabsBottom) + 8;
    const bottom = Math.min(viewBottom, card?.top ?? viewBottom) - 8;
    return { top, bottom };
  }

  measureGeometry() {
    if (!this.model || !this.svg) return;
    const mobileViewport = this.mobileMedia.matches;
    const targetSel = mobileViewport && this.model.mobileTarget ? this.model.mobileTarget : this.model.target;
    const regionSel = mobileViewport && this.model.mobileRegion ? this.model.mobileRegion : this.model.region;
    const primaryEl = targetSel ? document.querySelector(targetSel) : null;
    const regionEl = regionSel ? document.querySelector(regionSel) : null;
    const secondaryEl = this.model.secondaryTarget
      ? document.querySelector(this.model.secondaryTarget)
      : null;
    const railStageEl = null;

    const bounds = mobileViewport ? this.mobileReadingBounds() : null;
    const topBound = mobileViewport && this.model.allowNavTarget ? 4 : bounds?.top;
    const bottomBound = mobileViewport && this.model.allowNavTarget ? window.innerHeight - 4 : bounds?.bottom;
    const targetBox = visibleRect(primaryEl, 8, topBound, bottomBound);
    let hole1 = targetBox;
    if (regionEl && (primaryEl || this.model.allowTallRegion || this.model.readingRegion) && regionEl !== primaryEl) {
      const regBox = visibleRect(regionEl, 10, topBound, bottomBound);
      if (this.model.readingRegion) {
        if (regBox) hole1 = regBox;
      } else {
        const maxH = this.model.allowTallRegion ? window.innerHeight * 0.92 : window.innerHeight * 0.72;
        if (regBox && regBox.height < maxH && regBox.width < window.innerWidth * 0.72) {
          hole1 = regBox;
        }
      }
    }
    const hole2 = visibleRect(secondaryEl, 10, bounds?.top, bounds?.bottom);
    const holeRail = railStageEl ? visibleRect(railStageEl, 4, 8) : null;

    // Sightline endpoints: exact active card -> exact JD mark (decoupled from whole-section hole1!)
    const sightSrcEl = this.model.sightlineSource ? document.querySelector(this.model.sightlineSource) : null;
    const sightDstEl = this.model.sightlineTarget ? document.querySelector(this.model.sightlineTarget) : null;
    const sourceRects = sightSrcEl?.getClientRects();
    const sightSrc = this.model.drawSightline && sourceRects?.length ? sightlineRect(sourceRects[0]) : null;
    // A wrapped mark is several inline fragments. Connect to a text edge
    // while the aperture continues to cover the full quote.
    const fragments = sightDstEl ? [...sightDstEl.getClientRects()] : [];
    const body = sightDstEl?.closest('.jd-body').getBoundingClientRect();
    const topLimit = Math.max(62, body?.top ?? 62);
    const bottomLimit = Math.min(window.innerHeight - 6, body?.bottom ?? window.innerHeight - 6);
    const visible = fragments.filter(rect => rect.bottom > topLimit && rect.top < bottomLimit);
    const anchor = (visible.length ? visible : fragments).reduce(
      (best, rect) => !best || rect.right > best.right ? rect : best, null
    );
    const sightDst = this.model.drawSightline && anchor ? sightlineRect(anchor, topLimit, bottomLimit) : null;

    if (this.ring1) {
      this.ring1.classList.toggle('is-section-frame', Boolean(this.model.allowTallRegion && !this.model.readingRegion));
    }

    const svgRect = this.svg.getBoundingClientRect();
    const toSvgRect = box => {
      if (!box || (svgRect.left === 0 && svgRect.top === 0)) return box;
      const left = box.left - svgRect.left;
      const top = box.top - svgRect.top;
      return { left, top, right: left + box.width, bottom: top + box.height, width: box.width, height: box.height };
    };

    if (targetBox && primaryEl && !this.model.drawSightline && this.model.id !== 'analysis-running') {
      const pointerSelectors = {
        'analysis-run': '[data-tour-id="analysis-start-btn"]',
        'analysis-receipt': '[data-tour-id="analysis-to-board-btn"]',
        'workbench-open': '.row-primary strong',
        'chat-fact': 'input[type="checkbox"]',
      };
      const selector = pointerSelectors[this.model.id];
      const anchor = selector && (primaryEl.querySelector(selector) || document.querySelector(selector));
      const anchorEl = anchor || primaryEl;
      const rect = anchorEl.getBoundingClientRect();
      const topVis = mobileViewport && !this.model.allowNavTarget ? (bounds?.top ?? 0) - 10 : 0;
      const botVis = mobileViewport && !this.model.allowNavTarget ? (bounds?.bottom ?? innerHeight) + 10 : innerHeight;
      if (rect.bottom <= topVis || rect.top >= botVis || !rect.width || !rect.height) {
        this.hideBeacon();
      } else {
        this.placeBeacon(rect, anchorEl);
      }
    } else {
      this.hideBeacon();
    }

    this.positionCard(hole1, hole2, holeRail, this.model.preferredSide, sightSrc, sightDst);
    return [toSvgRect(hole1), toSvgRect(hole2), toSvgRect(holeRail), toSvgRect(sightSrc), toSvgRect(sightDst)];
  }

  hideBeacon() {
    if (this.beacon) {
      this.beacon.hidden = true;
      this.beacon.classList.remove('is-scroll-anchored');
      this.beacon.style.removeProperty('translate');
      if (this.layer && this.beacon.parentElement !== this.layer) {
        this.layer.appendChild(this.beacon);
      }
    }
    this.beaconGlide?.cancel();
    this.beaconGlide = null;
    this.beaconTarget = null;
  }

  placeBeacon(rect, anchorEl = null) {
    const mobileViewport = this.mobileMedia.matches;
    const isFixedAnchor = Boolean(anchorEl?.closest('.mobile-nav, .director-stage-pill, .director-story-card'));
    const scrollAnchored = mobileViewport && !isFixedAnchor;
    const hostTarget = scrollAnchored ? document.body : this.layer;
    if (hostTarget && this.beacon.parentElement !== hostTarget) {
      hostTarget.appendChild(this.beacon);
    }
    this.beacon.classList.toggle('is-scroll-anchored', scrollAnchored);

    const x = Math.round(clamp(rect.right - Math.min(18, rect.width / 3), 12, innerWidth - (isFixedAnchor ? 18 : 6)));
    const y = Math.round(clamp(isFixedAnchor ? rect.bottom - 8 : rect.bottom - 4, 12, innerHeight - (isFixedAnchor ? 10 : 5)));
    const previous = this.beaconTarget;
    const { act, route, key } = this.model;
    const prevKey = mobileViewport
      ? (previous?.key ?? this.lastBeaconState?.key)
      : previous?.key;
    this.beacon.hidden = false;
    if (this.reducedMotion.matches) {
      this.beaconGlide?.cancel();
      this.beaconGlide = null;
    } else if (key !== prevKey) {
      const sameScene = previous && previous.act === act && previous.route === route;
      const [offsetX = 0, offsetY = 0] = getComputedStyle(this.beacon).translate
        .split(' ').map(value => parseFloat(value) || 0);
      const dx = sameScene ? previous.x + offsetX - x : (x > innerWidth - 54 ? -34 : 34);
      const dy = sameScene ? previous.y + offsetY - y : (y > innerHeight - 42 ? -24 : 24);
      this.beaconGlide?.cancel();
      const keyframes = sameScene
        ? [
          { translate: dx + 'px ' + dy + 'px' },
          { translate: '0px 0px' },
        ]
        : [
          { translate: dx + 'px ' + dy + 'px', opacity: 0 },
          { translate: Math.round(dx * 0.45) + 'px ' + Math.round(dy * 0.45) + 'px', opacity: 1, offset: 0.34 },
          { translate: '0px 0px', opacity: 1 },
        ];
      this.beaconGlide = this.beacon.animate(keyframes, {
        duration: 560,
        easing: 'cubic-bezier(.24,.72,.32,1)',
      });
    }
    // Scroll and resize move the endpoint without restarting the semantic glide.
    this.lastBeaconState = { act, route, key };
    this.beaconTarget = { x, y, act, route, key };
    this.beacon.style.setProperty('--flip-x', x > innerWidth - 30 ? '-1' : '1');
    this.beacon.style.setProperty('--flip-y', rect.bottom > innerHeight - 32 ? '-1' : '1');
    this.beacon.style.left = (scrollAnchored ? x + window.scrollX : x) + 'px';
    this.beacon.style.top = (scrollAnchored ? y + window.scrollY : y) + 'px';
  }

  paintFrame(now, target) {
    if (this.lastKey !== this.model.key) {
      // A scroll or resize only changes the destination geometry. It never
      // creates a new selection or resets the elapsed time of a transition.
      const canAnimate = this.lastRoute === this.model.route && !this.reducedMotion.matches;
      this.motion = canAnimate ? { from: this.painted, target, start: now } : null;
      if (this.model.drawSightline) this.selectionCount++;
      this.lastKey = this.model.key;
      this.lastRoute = this.model.route;
    }

    const motion = this.motion;
    const elapsed = motion && !this.reducedMotion.matches ? clamp((now - motion.start) / 360, 0, 1) : 1;
    this.painted = elapsed < 1
      ? target.map((box, i) => followRect(motion.from[i], motion.target[i], box, EASE(elapsed)))
      : target;
    const [cur1, cur2, curRail, curSrc, curDst] = this.painted;
    const hideSvgRing1 = this.mobileMedia.matches && this.coanchored;
    this.setRect(this.maskRect1, hideSvgRing1 ? null : cur1);
    this.setRect(this.ring1, hideSvgRing1 ? null : cur1);
    this.setRect(this.maskRect2, cur2);
    this.setRect(this.ring2, cur2);
    this.setRect(this.maskRectRail, curRail);
    this.setRect(this.ringRail, curRail);
    this.paintSightline(curSrc, curDst);

    if (elapsed < 1) this.queuePaint();
    else this.motion = null;
  }
}
