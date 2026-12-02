<script setup>
// Animated background around the home page hero content.
//
// Two layers of dots in the colors of the FFmate logo float slowly around
// their own spot. The back layer is blurred for depth. Dots fade out near
// the logo, the title, the tagline and the buttons, so they gather around
// the content and never sit on top of it.
import { onMounted, onBeforeUnmount, ref } from "vue"

const back = ref(null)
const front = ref(null)
const root = ref(null)
const ready = ref(false)
let cleanup = () => {}

// logo colors: left circle, center circles, top circle
const RED = [255, 68, 80]
const PINK = [255, 0, 95]
const MAGENTA = [182, 22, 108]

onMounted(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const main = root.value.parentElement
  const rand = (a, b) => a + Math.random() * (b - a)
  const EDGE = 60 // dots leave and re-enter this far outside the canvas
  const wrap = (v, size) => ((((v + EDGE) % (size + 2 * EDGE)) + size + 2 * EDGE) % (size + 2 * EDGE)) - EDGE
  const isDark = () => document.documentElement.classList.contains("dark")

  let w = 0
  let h = 0
  let keepOut = [] // boxes around the content, relative to the canvas
  const pointer = { x: -1e4, y: -1e4 }

  const layers = [
    { el: back.value, drift: 0.6, density: 14000, max: 60, size: [2.4, 4.6], amp: [20, 44], alpha: 0.8, nodes: [] },
    { el: front.value, drift: 1, density: 7000, max: 100, size: [1.2, 2.4], amp: [12, 30], alpha: 1, nodes: [] },
  ]
  for (const l of layers) l.ctx = l.el.getContext("2d")

  // red at the bottom left, magenta at the top right, like the logo
  function colorAt(x, y) {
    const t = Math.min(1, Math.max(0, (x / w) * 0.65 + (1 - y / h) * 0.35))
    const [c1, c2, k] = t < 0.5 ? [RED, PINK, t * 2] : [PINK, MAGENTA, (t - 0.5) * 2]
    return c1.map((v, i) => Math.round(v + (c2[i] - v) * k))
  }

  const makeNode = (l) => {
    // a slow, steady drift in a random direction: 6 to 14 px per second
    const angle = rand(0, Math.PI * 2)
    const speed = rand(0.006, 0.014) * l.drift
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      hx: Math.random(),
      hy: Math.random(),
      ax: rand(...l.amp),
      ay: rand(...l.amp),
      fx: rand(0.00003, 0.00007),
      fy: rand(0.00003, 0.00007),
      px: rand(0, Math.PI * 2),
      py: rand(0, Math.PI * 2),
      r: rand(...l.size),
      ox: 0,
      oy: 0,
      x: 0,
      y: 0,
      clear: 1,
      color: RED,
    }
  }

  // 0 inside a content box, rising to 1 at FEATHER px away from it
  const PAD = 12
  const FEATHER = 48
  function clearance(x, y) {
    let c = 1
    for (const r of keepOut) {
      const dx = Math.max(r.l - PAD - x, 0, x - r.r - PAD)
      const dy = Math.max(r.t - PAD - y, 0, y - r.b - PAD)
      const d = Math.hypot(dx, dy)
      if (d === 0) return 0
      const s = Math.min(1, d / FEATHER)
      c = Math.min(c, s * s * (3 - 2 * s))
    }
    return c
  }

  function measure() {
    const base = layers[0].el.getBoundingClientRect()
    const boxes = []
    const add = (r) => r.width && boxes.push({ l: r.left - base.left, t: r.top - base.top, r: r.right - base.left, b: r.bottom - base.top })
    for (const sel of [".name", ".text", ".tagline"]) {
      const node = main.querySelector(sel)
      if (!node) continue
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const r of range.getClientRects()) add(r) // one tight box per line of text
    }
    for (const node of main.querySelectorAll(".hero-logo, .actions .VPButton")) add(node.getBoundingClientRect())
    keepOut = boxes
  }

  function resize() {
    const rect = layers[0].el.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    w = rect.width
    h = rect.height
    for (const l of layers) {
      l.el.width = Math.round(w * dpr)
      l.el.height = Math.round(h * dpr)
      l.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const target = Math.round(Math.min(l.max, Math.max(10, (w * h) / l.density)))
      while (l.nodes.length < target) l.nodes.push(makeNode(l))
      l.nodes.length = target
    }
    measure()
    if (reduceMotion) frame(0)
  }

  function drawLayer(l, t, dt, dark) {
    const { ctx, nodes } = l
    const strength = l.alpha * (dark ? 1 : 0.8)
    ctx.clearRect(0, 0, w, h)

    for (const n of nodes) {
      // drift across and wrap around at the faded-out edges, plus a gentle wobble
      const x = wrap(n.hx * w + n.vx * t, w) + Math.sin(t * n.fx + n.px) * n.ax + Math.sin(t * n.fx * 0.43 + n.py) * n.ax * 0.5
      const y = wrap(n.hy * h + n.vy * t, h) + Math.cos(t * n.fy + n.py) * n.ay + Math.sin(t * n.fy * 0.51 + n.px) * n.ay * 0.5
      const dx = pointer.x - x
      const dy = pointer.y - y
      const d = Math.hypot(dx, dy)
      const pull = d < 200 ? (1 - d / 200) * 10 : 0
      const ease = Math.min(1, dt * 0.002)
      n.ox += ((d ? (dx / d) * pull : 0) - n.ox) * ease
      n.oy += ((d ? (dy / d) * pull : 0) - n.oy) * ease
      n.x = x + n.ox
      n.y = y + n.oy
      n.clear = clearance(n.x, n.y)
      n.color = colorAt(n.x, n.y)
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i]
      if (n.clear < 0.02) continue
      const twinkle = 0.75 + 0.25 * Math.sin(t * 0.0007 + i)
      const [r, g, b] = n.color
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${twinkle * n.clear * strength})`
      ctx.beginPath()
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  let raf = 0
  let last = 0
  let visible = true

  function frame(t) {
    const dt = last ? Math.min(t - last, 50) : 16
    last = t
    const dark = isDark()
    for (const l of layers) drawLayer(l, t, dt, dark)
  }
  function loop(t) {
    frame(t)
    raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0
  }
  function start() {
    if (reduceMotion || raf || !visible || document.hidden) return
    last = 0
    raf = requestAnimationFrame(loop)
  }

  const onPointer = (e) => {
    const rect = layers[0].el.getBoundingClientRect()
    pointer.x = e.clientX - rect.left
    pointer.y = e.clientY - rect.top
  }

  const ro = new ResizeObserver(resize)
  ro.observe(root.value)
  ro.observe(main)
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    start()
  })
  io.observe(root.value)
  const mo = new MutationObserver(() => reduceMotion && frame(0))
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })

  window.addEventListener("pointermove", onPointer, { passive: true })
  document.addEventListener("visibilitychange", start)
  // text boxes change once the web font has loaded
  document.fonts?.ready.then(measure)

  resize()
  start()
  requestAnimationFrame(() => (ready.value = true))

  cleanup = () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    mo.disconnect()
    window.removeEventListener("pointermove", onPointer)
    document.removeEventListener("visibilitychange", start)
  }
})

onBeforeUnmount(() => cleanup())
</script>

<template>
  <div ref="root" class="hero-dots" :class="{ ready }" aria-hidden="true">
    <div class="hero-glow" />
    <canvas ref="back" class="back" />
    <canvas ref="front" class="front" />
  </div>
</template>

<style scoped>
/* sits behind the hero content only and fades out towards its edges */
.hero-dots {
  position: absolute;
  inset: -90px -240px -70px;
  z-index: -1;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1.6s ease;
  -webkit-mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 65%, transparent 100%);
  mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 65%, transparent 100%);
}

.hero-dots.ready {
  opacity: 1;
}

canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/* depth: the back layer is out of focus, the front one only slightly soft */
.back {
  filter: blur(3px);
}

.front {
  filter: blur(0.7px);
}

/* soft glow in the logo colors behind the title */
.hero-glow {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 60%;
  height: 60%;
  transform: translate(-50%, -50%);
  background: radial-gradient(closest-side, rgba(255, 0, 95, 0.2), rgba(182, 22, 108, 0.08) 60%, transparent);
  filter: blur(50px);
  animation: breathe 12s ease-in-out infinite;
}

@keyframes breathe {
  0%, 100% { opacity: 0.7; transform: translate(-50%, -50%) scale(1); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.06); }
}

@media (max-width: 640px) {
  .hero-dots {
    inset: -60px -24px -50px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-glow { animation: none; }
  .hero-dots { transition: none; }
}
</style>
