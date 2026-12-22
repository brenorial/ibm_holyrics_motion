// Adapted from propresenter-lyrics, Josh Nassar (MIT). See third-party/.
function layout(instant, distance = 1) {
  const lines = view.lines;
  if (!lines.length) return;
  const active = lines[view.lineIndex] || lines[0];
  const style = currentStyle();
  const is3d = style !== 'column';
  const camZ = is3d ? place3d(style, view.lineIndex).z : 0;

  // per-line look
  // Previous (above) and upcoming (below) slides use the same rules, each with its own settings:
  // show `count` of them; the nearest has `opacity`, each further one is `fade` dimmer, never below `min`.
  const side = (count, opacity, fade, min, blurPx, scale, a) => ({
    o: a <= Number(count) ? Math.max(Number(min) || 0, opacity * Math.pow(1 - clamp01(fade), a - 1)) : 0,
    blur: blurPx * Math.min(a, 3),
    scale: Number(scale),
  });
  lines.forEach((ln, i) => {
    const d = i - view.lineIndex;
    const a = Math.abs(d);
    let o, blur, scale;
    if (d === 0) {
      o = view.dimAll ? C.belowOpacity : 1; blur = 0; scale = view.dimAll ? Number(C.belowScale) : 1;
    } else {
      ({ o, blur, scale } = d < 0
        ? side(C.aboveCount, C.aboveOpacity, C.aboveFade, C.aboveMinOpacity, C.blurPx, C.aboveScale, a)
        : side(C.belowCount, C.belowOpacity, C.belowFade, C.belowMinOpacity, C.belowBlurPx, C.belowScale, a));
    }
    ln.el.classList.toggle('active', d === 0 && !view.dimAll);
    ln.el.classList.toggle('above', d < 0);
    ln.el.classList.toggle('below', d > 0 || (d === 0 && view.dimAll));
    if (is3d) {
      const pl = place3d(style, i);
      // fade out lines that come toward the camera, before they pass behind it
      if (pl.z != null) {
        const relZ = pl.z - camZ;
        // (in the tunnel the line just sung is always gone by the time the camera reaches the next one)
        const fadeBy = style === 'tunnel' ? Math.min(vh(C.tunnelDepth) * 0.5, vh(C.spacePerspective) * 0.85) : vh(C.spacePerspective) * 0.85;
        if (relZ > 0) o *= clamp01(1 - relZ / fadeBy);
      }
      ln.el.style.transform = pl.line + ` translate(-50%, -50%) scale(${scale})`;
    } else {
      ln.el.style.transform = scale === 1 ? 'none' : `scale(${scale})`;
    }
    ln.el.style.opacity = o.toFixed(3);
    ln.el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
  });

  if (is3d) {
    // the camera: move the whole world so the active line sits at the anchor, facing the viewer
    const ms = Math.min(C.scrollMs + 60 * Math.max(0, distance - 1), C.scrollMs * 2);
    column.style.setProperty('--scroll-ms', ms + 'ms');
    const cam = place3d(style, view.lineIndex).cam;
    if (instant) { column.classList.remove('animate'); column.style.transform = cam; void column.offsetHeight; }
    column.classList.add('animate');
    column.style.transform = cam;
    return;
  }

  // column position (offsetTop/Height ignore the scale transform, so measurements are stable)
  const target = stage.clientHeight * Number(C.anchor) - (active.el.offsetTop + active.el.offsetHeight / 2);
  const ms = Math.min(C.scrollMs + 20 * Math.max(0, distance - 1), C.scrollMs + 80); // long jumps a touch slower
  column.style.setProperty('--scroll-ms', ms + 'ms');
  if (instant) {
    column.classList.remove('animate');
    column.style.transform = `translate3d(0, ${target}px, 0)`;
    void column.offsetHeight; // commit without animating
    column.classList.add('animate');
  } else {
    column.classList.add('animate');
    column.style.transform = `translate3d(0, ${target}px, 0)`;
  }
}

/* 3D space: where line i lives. A gentle, never-repeating path: each line is a little deeper,
   swung left or right, a little lower, and turned to face slightly inward. */
function spacePoint(i) {
  const n = (k) => Math.sin(k * 12.9898 + 4.1414) * 0.5 + Math.sin(k * 3.7 + 1.3) * 0.5;   // smooth-ish -1..1
  return {
    x: vw(C.spaceSpread) * n(i),
    y: vh(C.spaceRise) * i + vh(C.spaceSpread) * 0.25 * n(i + 50),
    z: -vh(C.spaceDepth) * i,
    turn: Number(C.spaceTurn) * n(i + 100),     // degrees around the vertical axis
    tilt: Number(C.spaceTurn) * 0.3 * n(i + 150),
    roll: Number(C.spaceRoll) * n(i + 200),
  };
}
function spaceTransform(i) {
  const p = spacePoint(i);
  return `translate3d(${p.x}px, ${p.y}px, ${p.z}px) rotateY(${p.turn}deg) rotateX(${p.tilt}deg) rotateZ(${p.roll}deg)`;
}

/* Where line i sits in each 3D style:
   line = its transform in the world, cam = the world transform that brings it to the viewer,
   z = its depth (used to fade lines out before they fly behind the camera; null = never). */
function place3d(style, i) {
  if (style === 'tunnel') {
    // Zoom tunnel: each line further down the same axis; the camera flies forward through them.
    const z = -vh(C.tunnelDepth) * i, y = vh(C.tunnelDrop) * i, roll = Number(C.tunnelTwist) * i;
    return {
      line: `translate3d(0px, ${y}px, ${z}px) rotateZ(${roll}deg)`,
      cam: `rotateZ(${-roll}deg) translate3d(0px, ${-y}px, ${-z}px)`,
      z,
    };
  }
  const p = spacePoint(i);
  return {
    line: spaceTransform(i),
    cam: `rotateZ(${-p.roll}deg) rotateX(${-p.tilt}deg) rotateY(${-p.turn}deg) translate3d(${-p.x}px, ${-p.y}px, ${-p.z}px)`,
    z: p.z,
  };
}

const stage = document.querySelector('#stage')
const column = document.querySelector('#column')
const view = { lines: [], lineIndex: 0 }
const C = {
  anchor: .5, scrollMs: 520, aboveCount: 2, aboveOpacity: .38, aboveFade: .32,
  blurPx: 1.7, aboveScale: .95, belowCount: 2, belowOpacity: .54,
  belowFade: .45, belowBlurPx: .5, belowScale: .96,
  spacePerspective: 110, spaceDepth: 55, spaceSpread: 20, spaceRise: 30,
  spaceTurn: 12, spaceRoll: 2, tunnelDepth: 160, tunnelDrop: 24, tunnelTwist: 0
}
const clamp01 = x => Math.max(0, Math.min(1, Number(x) || 0))
const vh = x => stage.clientHeight * x / 100
const vw = x => stage.clientWidth * x / 100
const currentStyle = () => {
  const effect = document.querySelector('#effect').value
  return effect === 'none' ? 'column' : effect
}

export function configure(t) {
  document.querySelector('#effect').value = t.effect
  Object.assign(C, {
    scrollMs: t.effect === 'none' ? 0 : t.duration,
    blurPx: t.blur / 10, belowBlurPx: t.nextBlur / 10,
    aboveCount: t.before, belowCount: t.after,
    aboveOpacity: t.pastOpacity / 100, belowOpacity: t.nextOpacity / 100
  })
  refresh()
}

function fit() {
  if (!view.lines.length) return
  stage.style.setProperty('--persp', vh(C.spacePerspective) + 'px')
  const active = view.lines[view.lineIndex].el
  column.style.removeProperty('--size')
  // Keep complete groups together, including long slides.
  for (let i = 0; i < 5 && active.offsetHeight > vh(78); i++) {
    const size = parseFloat(getComputedStyle(active).fontSize)
    column.style.setProperty('--size', size * vh(76) / active.offsetHeight + 'px')
  }
}
export function render(state, change) {
  if (change === 'clear') {
    column.replaceChildren()
    view.lines = []
    return
  }
  if (change === 'load') {
    view.lines = state.texts.map(text => {
      const el = document.createElement('div')
      el.className = text.trim() ? 'line' : 'line spacer'
      el.textContent = text
      return { el }
    })
    column.replaceChildren(...view.lines.map(line => line.el))
  }
  const distance = Math.abs(state.index - view.lineIndex)
  view.lineIndex = state.index
  fit()
  layout(change === 'load' || !C.scrollMs, distance)
}
export function refresh() {
  document.body.classList.toggle('is-3d', currentStyle() !== 'column')
  fit()
  layout(true)
}
new ResizeObserver(refresh).observe(stage)
document.querySelector('#effect').onchange = refresh
