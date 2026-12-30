import { useEffect, useRef, useState } from 'react'

type V = [number, number, number]
type Img = HTMLImageElement | HTMLCanvasElement

const make = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
  const e = document.createElement('canvas'); e.width = w; e.height = h; paint(e.getContext('2d')!); return e
}
// Platzhalter, bis eigene Skins und Items hochgeladen werden
const skin = (color: string, crown: string) => make(64, 64, c => {
  c.fillStyle = color
  for (const [x, y, w, h] of [[0, 0, 32, 16], [0, 16, 56, 16], [16, 48, 32, 16]]) c.fillRect(x, y, w, h)
  c.fillStyle = '#111'; for (const [x, y, w, h] of [[9, 11, 2, 2], [13, 11, 2, 2], [10, 14, 4, 1]]) c.fillRect(x, y, w, h)
  c.fillStyle = crown; c.fillRect(32, 9, 32, 2); for (let x = 32; x < 64; x += 2) c.fillRect(x, 8, 1, 1)
})
const item = (color: string, fork: boolean) => make(16, 16, c => {
  c.fillStyle = '#8a5a2b'; for (let i = 1; i < 6; i++) c.fillRect(i, 15 - i, 2, 1)
  c.fillStyle = color; for (let i = 5; i < 14; i++) c.fillRect(i, 14 - i, 2, 2)
  if (fork) for (const [x, y] of [[9, 1], [13, 5]]) for (let i = 0; i < 4; i++) c.fillRect(x + i, y - (i > 1 ? 1 : 0), 1, 2)
  else for (let i = -2; i < 3; i++) c.fillRect(5 + i, 10 + i, 2, 2)
})

const turn = ([x, y, z]: V, rx: number, ry: number, rz: number): V => {
  ;[y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)]
  ;[x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)]
  return [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz), z]
}

// Zeichnet eine Figur: jede Würfelfläche ist ein verzerrter Ausschnitt des Skins
function figure(c: CanvasRenderingContext2D, k: number, tex: Img, held: Img | null, cx: number, cy: number, u: number, yaw: number, roll: number, arm: number) {
  const old = tex.height === 32
  // Breite, Höhe, Tiefe, Gelenk, Versatz, Armdrehung, Beindrehung, Skin x, y, Aufschlag
  const parts: [number, number, number, V, V, number, number, number, number, number][] = [
    [8, 8, 8, [0, 0, 0], [0, 0, 0], 0, 0, 0, 0, 0], [8, 8, 8, [0, 0, 0], [0, 0, 0], 0, 0, 32, 0, .5],
    [8, 12, 4, [0, -10, 0], [0, 0, 0], 0, 0, 16, 16, 0],
    [4, 12, 4, [-6, -6, 0], [0, -4, 0], -arm, 0, 40, 16, 0], [4, 12, 4, [6, -6, 0], [0, -4, 0], .7, 0, old ? 40 : 32, old ? 16 : 48, 0],
    [4, 12, 4, [-2, -16, 0], [0, -6, 0], -.25, .5, 0, 16, 0], [4, 12, 4, [2, -16, 0], [0, -6, 0], .2, -.6, old ? 0 : 16, old ? 16 : 48, 0],
  ]
  const faces: { p: V[]; s: number[]; shade: number; z: number }[] = []
  for (const [w, h, d, pivot, off, rz, rx, su, sv, grow] of parts) {
    const a = w / 2 + grow, b = h / 2 + grow, e = d / 2 + grow
    const world = (v: V): V => {
      const l = turn([v[0] + off[0], v[1] + off[1], v[2] + off[2]], rx, 0, rz)
      const [x, y, z] = turn([l[0] + pivot[0], l[1] + pivot[1], l[2] + pivot[2]], .15, yaw, roll)
      return [cx + x * u, cy - y * u, z]
    }
    const list: [V, V, V, number[], number][] = [
      [[-a, b, e], [a, b, e], [-a, -b, e], [su + d, sv + d, w, h], 0],
      [[a, b, -e], [-a, b, -e], [a, -b, -e], [su + 2 * d + w, sv + d, w, h], .4],
      [[-a, b, -e], [-a, b, e], [-a, -b, -e], [su, sv + d, d, h], .25],
      [[a, b, e], [a, b, -e], [a, -b, e], [su + d + w, sv + d, d, h], .25],
      [[-a, b, -e], [a, b, -e], [-a, b, e], [su + d, sv, w, d], 0],
      [[-a, -b, e], [a, -b, e], [-a, -b, -e], [su + d + w, sv, w, d], .5],
    ]
    for (const [o, r, dn, s, shade] of list) {
      const p = [o, r, dn].map(world)
      if ((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) > 0)
        faces.push({ p, s, shade: grow ? 0 : shade, z: (p[1][2] + p[2][2]) / 2 })
    }
  }
  if (held) {
    const hand = turn([0, -10, 2], 0, 0, -arm)
    const [x, y] = turn([hand[0] - 6, hand[1] - 6, hand[2]], .15, yaw, roll)
    const s = u * 17
    c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.translate(cx + x * u, cy - y * u); c.rotate(arm > 0 && cx > 640 ? .15 : -.6)
    c.drawImage(held, -s * .2, -s * .8, s, s); c.restore()
  }
  for (const { p: [o, r, d], s: [sx, sy, sw, sh], shade } of faces.sort((m, n) => m.z - n.z)) {
    c.setTransform(k * (r[0] - o[0]) / sw, k * (r[1] - o[1]) / sw, k * (d[0] - o[0]) / sh, k * (d[1] - o[1]) / sh, k * o[0], k * o[1])
    c.drawImage(tex, sx, sy, sw, sh, 0, 0, sw + .04, sh + .04)
    if (shade) { c.fillStyle = `rgba(0,0,0,${shade})`; c.fillRect(0, 0, sw + .04, sh + .04) }
  }
}

const LENGTH = 2.13
const ease = (v: number) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3
const SLOTS = ['Skin vorne', 'Skin links', 'Skin rechts', 'Item links', 'Item rechts', 'Hintergrundbild']
const defaults = (): (Img | null)[] => [skin('#2fe0d0', '#fff'), skin('#9b1fe8', '#ffd84a'), skin('#d81f30', '#8d1520'), item('#4df0e0', false), item('#8fe8d0', true), null]

function draw(c: CanvasRenderingContext2D, name: string, a: (Img | null)[], alpha: boolean, t: number) {
  const k = c.canvas.width / 1280, H = c.canvas.height / k
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.imageSmoothingEnabled = false
  c.setTransform(k, 0, 0, k, 0, 0)
  const top = (H - 720) / 2
  if (!alpha) {
    const g = c.createRadialGradient(640, H * .3, 50, 640, H / 2, 900)
    g.addColorStop(0, '#2c332c'); g.addColorStop(1, '#030303'); c.fillStyle = g; c.fillRect(0, 0, 1280, H)
    const bg = a[5]
    if (bg) {
      const s = Math.max(1280 / bg.width, H / bg.height) * (1.08 - .08 * t / LENGTH)
      c.globalAlpha = ease(t / .9) * .65
      c.drawImage(bg, 640 - bg.width * s / 2, H / 2 - bg.height * s / 2, bg.width * s, bg.height * s)
      c.globalAlpha = 1
    }
  }
  const fly = ease((t - .55) / .6), drift = t * 14
  figure(c, k, a[1]!, a[3], 300 - (1 - fly) * 600, top + 260 - drift, 14, .45, .3, 2.5)
  figure(c, k, a[2]!, a[4], 990 + (1 - fly) * 600, top + 250 - drift, 13, -.5, -.3, 2)
  const zoom = 1 + (1 - ease(t / .55)) * 1.3 - t * .03
  const y = top + 720 - 250 * zoom + (t > .9 ? (t - .9) * 30 : 0)
  c.setTransform(k, 0, 0, k, 0, 0)
  const glow = c.createRadialGradient(640, y, 20, 640, y, 360 * zoom)
  glow.addColorStop(0, 'rgba(60,255,200,.45)'); glow.addColorStop(1, 'rgba(60,255,200,0)')
  c.fillStyle = glow; c.fillRect(0, 0, 1280, H)
  c.filter = `brightness(${1.15 + (1 - ease(t / .4)) * 1.5})`
  figure(c, k, a[0]!, null, 640, y, 37 * zoom, 0, 0, .3)
  c.filter = 'none'
  c.setTransform(k, 0, 0, k, 0, 0)
  c.globalAlpha = 1 - ease((t - 1) / .35)
  c.font = '700 54px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'
  const w = c.measureText(name).width, ny = y - 210 * zoom
  c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(640 - w / 2 - 14, ny - 34, w + 28, 68)
  c.fillStyle = '#fff'; c.fillText(name, 640, ny)
  c.globalAlpha = 1
}

export function SkinIntro({ preview = false }: { preview?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const start = useRef(performance.now())
  const rec = useRef(false)
  const [name, setName] = useState('Username')
  const [assets, setAssets] = useState(defaults)
  const [alpha, setAlpha] = useState(false)
  const [height, setHeight] = useState(720)
  const [width, setWidth] = useState(1280)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let id = 0
    const tick = (now: number) => {
      const t = Math.max(0, now - start.current) / 1000
      // nach dem Ende kurz stehen bleiben, dann von vorne
      draw(canvas.current!.getContext('2d')!, name, assets, alpha, Math.min(LENGTH, rec.current ? t : t % (LENGTH + .8)))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [name, assets, alpha, width, height])

  const restart = () => { start.current = performance.now() }
  const download = () => {
    const types = alpha ? ['video/webm;codecs=vp9', 'video/webm'] : ['video/mp4', 'video/webm']
    const type = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t))
    if (!type) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const r = new MediaRecorder(canvas.current!.captureStream(60), { mimeType: type, videoBitsPerSecond: 12_000_000 })
    const data: Blob[] = []
    r.ondataavailable = e => data.push(e.data)
    r.onstop = () => {
      const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(data, { type }))
      l.download = `kronos-intro.${type.includes('mp4') ? 'mp4' : 'webm'}`; l.click(); rec.current = false; setBusy(false)
    }
    rec.current = true; setBusy(true); restart(); r.start(); setTimeout(() => r.stop(), LENGTH * 1000 + 100)
  }

  const screen = <canvas ref={canvas} width={width} height={height} className={preview ? 'block w-full' : `mx-auto block max-h-[60vh] max-w-full rounded-2xl ${alpha ? 'checker' : ''}`} />
  if (preview) return screen
  return <section className="space-y-4 py-6">
    <h1 className="title3d text-4xl font-extrabold">Username-Intro</h1>
    <div className="panel p-3">{screen}</div>
    <div className="panel grid gap-4 p-5 sm:grid-cols-3">
      <label className="text-sm text-mist sm:col-span-3">Playername-Tag
        <input className="w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white" value={name} maxLength={16} onChange={e => setName(e.target.value)} /></label>
      {SLOTS.map((label, i) => <label key={label} className="drop text-sm">{label}<input type="file" accept="image/png,image/jpeg" className="sr-only" onChange={e => {
        const f = e.target.files?.[0]; if (!f) return
        const img = new Image(); img.onload = () => {
          if (i < 3 && (img.width !== 64 || (img.height !== 64 && img.height !== 32))) return alert('Ein Skin muss 64×64 Pixel groß sein.')
          setAssets(all => all.map((v, n) => n === i ? img : v)); restart()
        }; img.src = URL.createObjectURL(f) }} /></label>)}
      <label className="flex items-center justify-between gap-3">Transparent<input type="checkbox" className="switch" checked={alpha} onChange={e => setAlpha(e.target.checked)} /></label>
      <select aria-label="Größe" className="chip bg-black px-3" value={`${width}x${height}`} disabled={busy} onChange={e => { const [w, h] = e.target.value.split('x').map(Number); setWidth(w); setHeight(h) }}>
        {['3840x2160', '1920x1080', '1280x720'].map(s => <option key={s}>{s}</option>)}</select>
      <button className="chip" disabled={busy} onClick={restart}>↺ Neu starten</button>
      <button className="btn sm:col-span-3" disabled={busy} onClick={download}>{busy ? 'Nimmt auf…' : 'Video herunterladen'}</button>
    </div>
  </section>
}
