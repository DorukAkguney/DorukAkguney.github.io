// A made-up lattice tower and the sheet the program drew from it.
// Every view on the sheet is the same tower seen from one direction, so a view needs only
// a yaw, a pitch and a place on the paper. The slider moves between "all views together"
// (the 3D model) and "each view in its place" (the sheet).
//
//   import { mount } from './tower-sheet.js'
//   const fig = mount(element, await (await fetch('data.json')).json())
//   fig.destroy()

const INK = [29, 29, 27], TEAL = [24, 128, 122], ACCENT = [232, 72, 36], GREY = [126, 122, 112]
const DESK = [235, 231, 221], PAPER = [253, 252, 249]
const CAP = 0.716                       // Arial: capital letter height / font size
const PLAY_MS = 5200, ZOOM_MS = 620

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
const lerp = (a, b, k) => a + (b - a) * k
const mixLog = (a, b, k) => Math.exp(lerp(Math.log(a), Math.log(b), k))
const smooth = k => { k = clamp(k); return k * k * (3 - 2 * k) }
const ease = k => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2 }
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export function mount(root, data, options = {}) {
  const N = data.model.nodes, sheet = data.sheet, S = 1000 / sheet.scale, KIND = sheet.kinds
  const still = options.still ?? matchMedia('(prefers-reduced-motion: reduce)').matches
  const say = options.say || (s => s) // site eki: metinleri başka dile çevirmek için
  const CENTER = [0, 0, data.model.height / 2]

  const towers = data.towers.map(w => data.model.bars.filter(b => Math.max(N[b[0]][2], N[b[1]][2]) > w.top + 0.01 || (Math.abs(N[b[0]][2] - w.top) < 0.01 && Math.abs(N[b[1]][2] - w.top) < 0.01)).concat(w.bars))

  // ---------- views: direction, place on the paper, own lines and texts
  const views = sheet.views.map((v, i) => {
    const ids = [...new Set(v.bars.flatMap(b => [b[0], b[1]]))]
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    for (const n of ids) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], N[n][a]); hi[a] = Math.max(hi[a], N[n][a]) }
    const c = [0, 1, 2].map(a => (lo[a] + hi[a]) / 2)
    const lines = sheet.lines.filter(l => l[5] === i), texts = sheet.texts.filter(t => t[8] === i)
    const box = v.box.slice()
    const grow = (x, y) => { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y) }
    for (const l of lines) { grow(l[0], l[1]); grow(l[2], l[3]) }
    for (const t of texts) { if (Math.abs(t[4]) < 1) { grow(t[0], t[1] - t[2]); grow(t[0] + t[3], t[1]) } else { grow(t[0] - t[2], t[1] - t[3]); grow(t[0], t[1]) } }
    return {
      ...v, i, ids, c, lines, texts, full: box,
      yaw: Math.atan2(v.R[0][1], v.R[0][0]), pitch: Math.asin(clamp(v.R[2][2], -1, 1)),
      sx: S * dot(v.R[0], c) + v.o[0], sy: v.o[1] - S * dot(v.R[1], c),
      // a view of another body or leg belongs to another tower: same head, own lower part
      tower: v.tower < 0 ? data.model.bars : towers[v.tower]
    }
  })
  const front = views.find(v => v.kind === 'front')
  const free = { lines: sheet.lines.filter(l => l[5] < 0), texts: sheet.texts.filter(t => t[8] < 0) }
  const tableK = KIND.indexOf('table')

  // ---------- timetable: front view first, then the side, then the cuts from top to bottom
  {
    let at = 0.17
    const slot = (v, a, d) => { v.a = a; v.b = a + d }
    slot(front, 0, 0.44)
    slot(views.find(v => v.kind === 'side'), 0.07, 0.46)
    for (const v of views.filter(v => v.kind === 'body')) { slot(v, at, 0.42); at += 0.035 }
    for (const v of views.filter(v => v.kind === 'leg')) { slot(v, at, 0.4); at += 0.03 }
    at = 0.24
    for (const v of views.filter(v => v.kind === 'section')) { slot(v, at, 0.4); at += 0.025 }
  }

  // ---------- page elements
  root.classList.add('ts')
  root.innerHTML = `
    <div class="ts-stage"><canvas class="ts-canvas" role="img"></canvas></div>
    <div class="ts-bar">
      <button type="button" class="ts-play"></button>
      <label class="ts-slide"><span>3D model</span><input type="range" min="0" max="1000" step="5" value="0" aria-label="From 3D model to drawing sheet"><span>Sheet</span></label>
    </div>
    <div class="ts-info">
      <p aria-live="polite"></p>
      <div class="ts-nav"><button type="button" aria-label="Previous view">&lsaquo;</button><button type="button" aria-label="Next view">&rsaquo;</button><button type="button" class="ts-all">Whole sheet</button></div>
    </div>`
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d'), stage = root.querySelector('.ts-stage')
  const playBtn = root.querySelector('.ts-play'), slider = root.querySelector('input'), info = root.querySelector('.ts-info p')
  const [prevBtn, nextBtn, allBtn] = root.querySelectorAll('.ts-nav button')

  // ---------- state
  const st = { t: 0, yaw: -0.62, pitch: 0.17, sel: -1, z: 0, q: 1, hover: -1 }
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, goal = null, zGoal = 0, spin = !still, seen = true, dirty = true
  let aim = null, sway = 0                // the small tower turns so that the opened view can be seen on it

  const camera = (yaw, pitch) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
    return [[cy, sy, 0], [-sy * sp, cy * sp, cp], [sy * cp, -cy * cp, sp]]
  }
  const FAR = 150
  const px = new Float32Array(N.length), py = new Float32Array(N.length), pd = new Float32Array(N.length)
  function project(ids, R, k, bx, by, w) {
    for (const n of ids) {
      const p = N[n], x = p[0], y = p[1], z = p[2] - CENTER[2]
      const d = R[2][0] * x + R[2][1] * y + R[2][2] * z, f = k / (1 - w * d / FAR)
      px[n] = bx + f * (R[0][0] * x + R[0][1] * y); py[n] = by - f * (R[1][0] * x + R[1][1] * y + R[1][2] * z); pd[n] = d
    }
  }
  const nodeSets = new Map()
  const nodesOf = bars => nodeSets.get(bars) || (nodeSets.set(bars, [...new Set(bars.flatMap(b => [b[0], b[1]]))]), nodeSets.get(bars))
  const allNodes = nodesOf(data.model.bars)
  const frontSet = new Set(front.bars.map(b => Math.min(b[0], b[1]) + '_' + Math.max(b[0], b[1])))
  const rest = data.model.bars.filter(b => !frontSet.has(Math.min(b[0], b[1]) + '_' + Math.max(b[0], b[1])))

  const WIDTH = [2.1, 1.35, 1.0]
  // bars grouped by type and by distance, so that a frame needs only a few strokes
  function strokeBars(bars, unit, w, alpha, bg, color) {
    if (alpha <= 0.004) return
    const steps = w > 0.02 ? 4 : 1
    for (let type = 2; type >= 0; type--) for (let s = 0; s < steps; s++) {
      let any = false
      ctx.beginPath()
      for (const b of bars) {
        if (b[2] !== type) continue
        if (steps > 1) { const q = clamp(((pd[b[0]] + pd[b[1]]) / 2 / 5.2 + 1) / 2, 0, 0.999); if ((q * steps | 0) !== s) continue }
        ctx.moveTo(px[b[0]], py[b[0]]); ctx.lineTo(px[b[1]], py[b[1]]); any = true
      }
      if (!any) continue
      const fade = steps > 1 ? (1 - s / (steps - 1)) * 0.62 * w : 0
      ctx.strokeStyle = rgb(mix(color || (type === 2 ? TEAL : INK), bg, fade), alpha)
      ctx.lineWidth = WIDTH[type] * unit * (color ? 1.5 : 1) * (1 - fade * 0.45)
      ctx.setLineDash(type === 2 && !color && w < 0.98 ? [5 * unit, 3.2 * unit * (1 - w)] : [])
      ctx.stroke()
    }
    ctx.setLineDash([])
  }

  const LOOK = { frame: [INK, 0.9], dim: [GREY, 0.8], title: [INK, 0.9], mark: [ACCENT, 1], axis: [ACCENT, 0.8], ground: [GREY, 0.8], table: [INK, 0.55], label: [INK, 0.7] }
  function strokeSheet(lines, F, X, Y, alpha, unit) {
    if (alpha <= 0.004) return
    for (let k = 0; k < KIND.length; k++) {
      let any = false
      ctx.beginPath()
      for (const l of lines) if (l[4] === k) { ctx.moveTo(X + F * l[0], Y + F * l[1]); ctx.lineTo(X + F * l[2], Y + F * l[3]); any = true }
      if (!any) continue
      const [c, w] = LOOK[KIND[k]]
      ctx.strokeStyle = rgb(c, alpha * (KIND[k] === 'table' ? 0.55 : 1)); ctx.lineWidth = w * unit
      ctx.setLineDash(KIND[k] === 'axis' ? [16 * unit, 3.5 * unit, 3 * unit, 3.5 * unit] : [])
      ctx.stroke()
    }
    ctx.setLineDash([])
  }
  function writeSheet(texts, F, X, Y, alpha) {
    if (alpha <= 0.004) return
    let small = false
    ctx.beginPath()
    for (const t of texts) if (t[2] * F < 3.1) {      // too small to read: a thin line marks the place
      const up = Math.abs(t[4]) > 1, m = t[2] * F * 0.45
      const x = X + F * t[0], y = Y + F * t[1]
      if (up) { ctx.moveTo(x - m, y); ctx.lineTo(x - m, y - F * t[3]) } else { ctx.moveTo(x, y - m); ctx.lineTo(x + F * t[3], y - m) }
      small = true
    }
    if (small) { ctx.strokeStyle = rgb(INK, alpha * 0.3); ctx.lineWidth = clamp(F * 1.5, 0.6, 1.6); ctx.stroke() }
    ctx.textBaseline = 'alphabetic'
    for (const t of texts) {
      if (t[2] * F < 3.1) continue
      ctx.fillStyle = rgb(LOOK[KIND[t[6]]][0] === GREY ? [92, 89, 81] : LOOK[KIND[t[6]]][0], alpha)
      ctx.font = `${t[7] ? '700 ' : ''}${(t[2] * F / CAP).toFixed(2)}px Arial, Helvetica, sans-serif`
      const x = X + F * t[0], y = Y + F * t[1]
      if (Math.abs(t[4]) > 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(t[4] * Math.PI / 180); ctx.fillText(t[5], 0, 0, F * t[3] * 1.03); ctx.restore() }
      else ctx.fillText(t[5], x, y, F * t[3] * 1.03)
    }
  }

  // ---------- one frame
  function layout() {
    const m = Math.max(6, W * 0.012), f = Math.min((W - 2 * m) / sheet.w, (H - 2 * m) / sheet.h)
    const left = clamp(W * 0.3, 96, 330), pad = clamp(W * 0.03, 10, 34)
    return { f, x: (W - sheet.w * f) / 2, y: (H - sheet.h * f) / 2, left, pad, unit: clamp(W / 980, 0.72, 1.5) }
  }
  // where a view stands: on the sheet (z = 0) or opened next to the tower (z = 1)
  function place(v, L, z) {
    const b = v.full, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2
    if (z <= 0) return { F: L.f, X: L.x, Y: L.y }
    const w = W - L.left - L.pad, h = H - 2 * L.pad
    const f1 = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1]), clamp(W / 130, 4.2, 7)), F = mixLog(L.f, f1, z)
    const X = lerp(L.x + L.f * cx, L.left + w / 2, z) - F * cx, Y = lerp(L.y + L.f * cy, H / 2, z) - F * cy
    return { F, X, Y }
  }

  function draw() {
    const { t, sel } = st, L = layout(), z = ease(st.z), u = L.unit
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    const paper = smooth((t - 0.5) / 0.3), bg = mix(DESK, PAPER, Math.max(z, 0))
    ctx.fillStyle = rgb(bg); ctx.fillRect(0, 0, W, H)
    if (paper > 0 && z < 1) {
      const a = paper * (1 - z)
      ctx.save(); ctx.shadowColor = `rgba(60,52,30,${0.22 * a})`; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 3 * u
      ctx.fillStyle = rgb(PAPER, a); ctx.fillRect(L.x, L.y, sheet.w * L.f, sheet.h * L.f); ctx.restore()
    }

    // the 3D tower: on its own at the start, beside an opened view at the end
    const Rc = camera(st.yaw, st.pitch), k0 = Math.min(H * 0.86 / data.model.height, W * 0.8 / 13.6)
    const mx = W / 2, my = H * 0.505
    if (t < 1) {
      ground(Rc, k0, mx, my, 1 - smooth(t / 0.16))
      const e = ease((t - front.a) / (front.b - front.a)), g = flight(front, e, Rc, k0, mx, my, L)
      project(allNodes, g.R, g.k, g.x, g.y, 1 - e)
      strokeBars(rest, u, 1 - e, 1 - smooth(e * 1.15), bg)
    }

    // the views
    const order = sel >= 0 ? [...views.filter(v => v.i !== sel), views[sel]] : views
    for (const v of order) {
      const own = v.i === sel, e = ease((t - v.a) / (v.b - v.a))
      if (e <= 0 && v !== front) continue
      const P = place(v, L, own ? z : 0), alpha = own ? st.q : 1 - z
      if (alpha <= 0.004) continue
      if (e < 1) { const g = flight(v, e, Rc, k0, mx, my, L); project(v.ids, g.R, g.k, g.x, g.y, 1 - e) }
      else for (const n of v.ids) { const p = N[n]; px[n] = P.X + P.F * (S * dot(v.R[0], p) + v.o[0]); py[n] = P.Y + P.F * (v.o[1] - S * dot(v.R[1], p)); pd[n] = 0 }
      strokeBars(v.bars, u * (own ? lerp(1, 1.25, z) : 1), 1 - e, alpha * (v === front ? 1 : clamp(e * 7)), bg)
      const a = smooth((t - v.b + 0.02) / 0.11) * alpha
      strokeSheet(v.lines, P.F, P.X, P.Y, a, u); writeSheet(v.texts, P.F, P.X, P.Y, a)
      if (st.hover === v.i && sel < 0 && t >= 1) {
        const b = v.full, m = 5 * u
        ctx.strokeStyle = rgb(ACCENT, 0.9); ctx.lineWidth = 1.4 * u
        ctx.strokeRect(P.X + P.F * b[0] - m, P.Y + P.F * b[1] - m, P.F * (b[2] - b[0]) + 2 * m, P.F * (b[3] - b[1]) + 2 * m)
      }
    }
    // frame, title block, material list
    const fa = smooth((t - 0.74) / 0.14) * (1 - z), ta = smooth((t - 0.86) / 0.13) * (1 - z)
    strokeSheet(free.lines.filter(l => l[4] !== tableK), L.f, L.x, L.y, fa, u); writeSheet(free.texts.filter(t => t[6] !== tableK), L.f, L.x, L.y, fa)
    strokeSheet(free.lines.filter(l => l[4] === tableK), L.f, L.x, L.y, ta, u); writeSheet(free.texts.filter(t => t[6] === tableK), L.f, L.x, L.y, ta)

    if (sel >= 0 && z > 0) {
      const v = views[sel], k = Math.min(H * 0.84 / data.model.height, L.left * 0.84 / 13.4), cx = L.left * 0.52, cy = H * 0.505
      project([...nodesOf(v.tower), ...v.ids], Rc, k, cx, cy, 1)
      strokeBars(v.tower, u * 0.62, 1, 0.5 * z, bg)
      strokeBars(v.bars, u, 0.35, z * st.q, bg, ACCENT)
    }
  }

  // a view on its way: turns from the camera's direction to its own, and moves to its place
  function flight(v, e, Rc, k0, mx, my, L) {
    const turn = Math.round((v.yaw - st.yaw) / (2 * Math.PI)) * 2 * Math.PI
    const R = camera(lerp(st.yaw + turn, v.yaw, e), lerp(st.pitch, v.pitch, e)), k = mixLog(k0, S * L.f, e), w = 1 - e
    const q = [v.c[0], v.c[1], v.c[2] - CENTER[2]]
    const f0 = k0 / (1 - dot(Rc[2], q) / FAR), ax = mx + f0 * dot(Rc[0], q), ay = my - f0 * dot(Rc[1], q)
    const lift = Math.sin(Math.PI * e) * H * (v.kind === 'section' ? 0.05 : 0.015)
    const x = lerp(ax, L.x + L.f * v.sx, e), y = lerp(ay, L.y + L.f * v.sy, e) - lift
    const f = k / (1 - w * dot(R[2], q) / FAR)
    return { R, k, x: x - f * dot(R[0], q), y: y + f * dot(R[1], q) }
  }

  function ground(R, k, x0, y0, alpha) {
    if (alpha <= 0.004) return
    const at = (x, y) => { const z = -CENTER[2], d = R[2][0] * x + R[2][1] * y + R[2][2] * z, f = k / (1 - d / FAR); return [x0 + f * (R[0][0] * x + R[0][1] * y), y0 - f * (R[1][0] * x + R[1][1] * y + R[1][2] * z)] }
    ctx.lineWidth = 1; ctx.strokeStyle = rgb(GREY, 0.42 * alpha); ctx.beginPath()
    for (const h of [4.73, 7.5]) [[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]].forEach((p, i) => { const q = at(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]) })
    ctx.stroke()
  }

  // ---------- loop: runs only while something moves
  function tick(now) {
    const dt = Math.min(90, now - last); last = now; raf = 0
    let busy = false
    if (goal !== null) {
      const d = dt / PLAY_MS; st.t = Math.abs(goal - st.t) <= d ? goal : st.t + Math.sign(goal - st.t) * d
      if (st.t === goal) goal = null; else busy = true
      slider.value = Math.round(st.t * 1000); dirty = true; tell()
    }
    if (st.z !== zGoal) {
      const d = dt / ZOOM_MS; st.z = Math.abs(zGoal - st.z) <= d ? zGoal : st.z + Math.sign(zGoal - st.z) * d
      if (st.z === 0 && zGoal === 0) { st.sel = -1; aim = null; tell() }
      busy = busy || st.z !== zGoal; dirty = true
    }
    if (st.q < 1) { st.q = Math.min(1, st.q + dt / 260); busy = true; dirty = true }
    if (aim && st.sel >= 0) {
      if (spin) sway += dt * 0.0007
      const k = 1 - Math.exp(-dt / 190)
      st.yaw += (aim.yaw + 0.24 * Math.sin(sway) - st.yaw) * k; st.pitch += (aim.pitch - st.pitch) * k
      busy = busy || spin || Math.abs(aim.yaw - st.yaw) > 0.002; dirty = true
    } else if (goal !== null && Math.abs(st.pitch - 0.17) > 0.002) { st.pitch += (0.17 - st.pitch) * (1 - Math.exp(-dt / 400)) }
    if (!aim && spin && st.t < 0.3) { st.yaw += dt * 0.00026 * (1 - smooth(st.t / 0.3)); busy = true; dirty = true }
    if (dirty) { dirty = false; draw() }
    if (busy && seen) raf = requestAnimationFrame(tick)
  }
  function wake() { dirty = true; if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(tick) } }

  // ---------- words under the stage
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()
  function describe(v) {
    const own = options.describe && options.describe(v, v.tower !== data.model.bars) // site eki
    if (own) return own
    const n = v.bars.length + ' bars.'
    if (v.kind === 'front') return `Front view. The tower as you see it from the front. ${n}`
    if (v.kind === 'side') return `Side view. The same tower, turned 90 degrees. ${n}`
    if (v.kind === 'body') return `${v.title.replace('BODY', 'body')}. A shorter body from the same model file. ${n}`
    if (v.kind === 'leg') return `${v.title.replace('LEG', 'leg')}. Another leg length, for uneven ground. ${n}`
    const name = 'Section ' + v.title.replace('SECTION ', '')
    if (v.tower !== data.model.bars) return `${name}. The same cut in a shorter body. ${n}`
    return `${name}. A flat cut ${v.z.toFixed(1)} m above the ground, seen from above. ${n}`
  }
  let said = ''
  function tell() {
    const open = st.sel >= 0 && zGoal === 1, done = st.t >= 1
    const text = open ? describe(views[st.sel]) : say(done ? 'Pick a view to see where it comes from.' : st.t > 0.25 ? 'Each view is the same tower, seen from another side.' : 'Drag the tower to turn it.')
    if (text !== said) { said = text; info.textContent = text }
    root.classList.toggle('ts-open', open)
    playBtn.textContent = goal !== null ? 'Stop' : done ? 'Back to the model' : 'Draw the sheet'
    slider.setAttribute('aria-valuetext', done ? 'Drawing sheet' : st.t === 0 ? '3D model' : Math.round(st.t * 100) + ' percent')
    canvas.setAttribute('aria-label', open ? say('The tower with the bars of this view marked, and the view itself.') + ' ' + text
      : say(done ? 'Drawing sheet of a made-up lattice tower with front view, side view, sections and a material list.' : 'A made-up lattice tower as a 3D line model.'))
  }

  // ---------- actions
  function look(v) {                      // direction for the small tower: the view's own side, a little turned
    const to = v.kind === 'section' ? st.yaw : v.yaw - 0.55
    return { yaw: to + Math.round((st.yaw - to) / (2 * Math.PI)) * 2 * Math.PI, pitch: v.kind === 'section' ? 0.34 : 0.17 }
  }
  function select(i) {
    if (i < 0 || st.t < 1) { zGoal = 0; if (still) { st.z = 0; st.sel = -1 } tell(); return wake() }
    st.hover = -1
    if (st.sel >= 0 && zGoal === 1 && st.sel !== i) { st.sel = i; st.q = still ? 1 : 0 } else { if (st.sel !== i) { st.sel = i; st.z = 0 } st.q = 1 }
    zGoal = 1; aim = look(views[i]); sway = 0
    if (still) { st.z = 1; st.yaw = aim.yaw; st.pitch = aim.pitch }
    tell(); wake()
  }
  function go(to) {
    if (st.sel >= 0) { zGoal = 0; st.z = 0; st.sel = -1 }
    aim = null
    if (still) { st.t = to; st.pitch = 0.17; slider.value = to * 1000; goal = null } else goal = to
    tell(); wake()
  }
  const step = d => {
    if (st.t < 1) { goal = null; st.t = 1; slider.value = 1000 }
    select(st.sel < 0 ? (d > 0 ? 0 : views.length - 1) : (st.sel + d + views.length) % views.length)
  }
  // the nearest view within a fingertip
  const hit = (x, y) => {
    const L = layout(), sx = (x - L.x) / L.f, sy = (y - L.y) / L.f
    let best = -1, near = 16 / L.f, area = 1e12
    for (const v of views) {
      const b = v.full, d = Math.hypot(Math.max(b[0] - sx, 0, sx - b[2]), Math.max(b[1] - sy, 0, sy - b[3])), a = (b[2] - b[0]) * (b[3] - b[1])
      if (d < near - 1e-6 || (Math.abs(d - near) <= 1e-6 && a < area)) { near = d; area = a; best = v.i }
    }
    return best
  }
  let drag = null
  // site eki: bölüm ekrana girerken ölçeklenir (transform). Fare konumu çizim ölçüsüne çevrilir, böylece tıklama alanı kaymaz.
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / (r.width || 1), (e.clientY - r.top) * H / (r.height || 1)] }
  const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)) }
  const offs = []
  on(canvas, 'pointerdown', e => { if (e.button) return; const [x, y] = pos(e); drag = { x, y, yaw: st.yaw, pitch: st.pitch, moved: false }; canvas.setPointerCapture(e.pointerId) })
  on(canvas, 'pointermove', e => {
    const [x, y] = pos(e)
    if (!drag) {
      const h = st.t >= 1 && st.sel < 0 && e.pointerType === 'mouse' ? hit(x, y) : -1
      canvas.style.cursor = h >= 0 || st.sel >= 0 ? 'pointer' : st.t < 1 ? 'grab' : 'default'
      if (h !== st.hover) { st.hover = h; wake() }
      return
    }
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 6) return
    drag.moved = true; spin = false; aim = null
    if (st.t >= 1 && st.sel < 0) return
    st.yaw = drag.yaw - (x - drag.x) * 0.0085
    if (e.pointerType === 'mouse') st.pitch = clamp(drag.pitch + (y - drag.y) * 0.004, -0.1, 0.9)
    wake()
  })
  on(canvas, 'pointerup', e => {
    const d = drag; drag = null
    if (!d || d.moved || st.t < 1) return
    if (st.sel >= 0 && zGoal === 1) return select(-1)
    const [x, y] = pos(e), h = hit(x, y)
    if (h >= 0) select(h)
  })
  on(canvas, 'pointercancel', () => { drag = null })
  on(canvas, 'pointerleave', () => { if (st.hover >= 0) { st.hover = -1; wake() } })
  on(playBtn, 'click', () => { if (goal !== null) { goal = null; tell(); wake() } else go(st.t >= 1 ? 0 : 1) })
  on(slider, 'input', () => { goal = null; if (st.sel >= 0) { st.sel = -1; st.z = zGoal = 0 } st.t = slider.value / 1000; tell(); wake() })
  on(prevBtn, 'click', () => step(-1)); on(nextBtn, 'click', () => step(1)); on(allBtn, 'click', () => select(-1))
  on(root, 'keydown', e => { if (e.key === 'Escape' && st.sel >= 0) { select(-1); nextBtn.focus() } })

  function resize() {
    // site eki: düzen ölçüsü okunur (clientWidth). getBoundingClientRect, bölüm ölçekliyken küçük değer veriyordu.
    W = Math.max(1, stage.clientWidth); H = Math.max(1, stage.clientHeight); dpr = Math.min(devicePixelRatio || 1, 2.5)
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); draw()
  }
  const ro = new ResizeObserver(resize); ro.observe(stage)
  const io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) wake() }); io.observe(stage)
  resize(); tell(); wake()

  return {
    state: st, views,
    // one picture at a given moment, for posters and videos
    render(s) { Object.assign(st, s); spin = false; goal = null; zGoal = st.z; draw() },
    size(w, h, d) { ro.disconnect(); W = w; H = h; dpr = d; canvas.width = w * d; canvas.height = h * d; draw() },
    canvas, go, select, look,
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); offs.forEach(f => f()); root.innerHTML = '' }
  }
}
