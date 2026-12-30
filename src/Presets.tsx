import { useEffect, useRef, useState } from 'react'

type Ctx = CanvasRenderingContext2D
type Look = { texts: string[]; colors: string[]; image?: HTMLImageElement }
export type Preset = {
  id: string; title: string; duration: number; labels: string[]; colorLabels: string[]; start: Look; avatar?: boolean
  draw: (c: Ctx, look: Look, t: number, length: number) => void
}

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => 1 - (1 - clamp(v)) ** 3
const write = (c: Ctx, s: string, x: number, y: number, size: number, color: string, max = 1600, font = 'Figtree') => {
  c.font = `800 ${size}px ${font}, sans-serif`; c.fillStyle = color
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, max)
}
const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) => {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = color; c.fill()
}

// Alle Zeichnungen: Mittelpunkt ist (0, 0) auf einer 1920 x 1080 Fläche
export const PRESETS: Preset[] = [
  { id: 'zaehler', title: 'Zähler-Ring', duration: 3, labels: ['Startzahl', 'Stoppzahl', 'Unterzeile'], colorLabels: ['Ring', 'Zahl', 'Fläche'],
    start: { texts: ['0', '100', 'Level'], colors: ['#ffb02e', '#ffffff', '#14213d'] },
    draw: (c, { texts, colors }, t, length) => {
      const p = ease(t / (length * .65))
      c.beginPath(); c.arc(0, 0, 250, 0, Math.PI * 2); c.fillStyle = colors[2]; c.fill()
      c.beginPath(); c.arc(0, 0, 250, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p)
      c.strokeStyle = colors[0]; c.lineWidth = 34; c.lineCap = 'round'; c.stroke()
      write(c, String(Math.round((Number(texts[0]) || 0) + ((Number(texts[1]) || 0) - (Number(texts[0]) || 0)) * p)), 0, -20, 170, colors[1], 400, '"Pixelify Sans"')
      write(c, texts[2], 0, 110, 52, colors[0], 380)
    } },
  { id: 'abo', title: 'Abo-Karte', duration: 4.5, avatar: true, labels: ['Name', 'Abonnenten', 'Knopf vorher', 'Knopf nachher'], colorLabels: ['Karte', 'Schrift', 'Knopf', 'Akzent'],
    start: { texts: ['Kronos', '1.200 Abonnenten', 'Abonnieren', 'Dabei ✓'], colors: ['#f4f1ff', '#1b1038', '#6c3bf4', '#19b98b'] },
    draw: (c, { texts, colors, image }, t, length) => {
      const click = length * .4, done = t > click
      box(c, -360, -310, 720, 620, 56, colors[0])
      box(c, -90, -260, 180, 180, 40, colors[2])
      if (image) {
        const side = Math.min(image.width, image.height)
        c.save(); c.beginPath(); c.roundRect(-90, -260, 180, 180, 40); c.clip()
        c.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, -90, -260, 180, 180); c.restore()
      } else write(c, texts[0].charAt(0).toUpperCase(), 0, -167, 100, colors[0])
      write(c, texts[0], 0, -15, 80, colors[1], 640)
      write(c, texts[1], 0, 62, 40, colors[1], 640)
      c.save(); c.translate(0, 195); const s = 1 - Math.sin(clamp((t - click + .15) / .3) * Math.PI) * .1; c.scale(s, s)
      box(c, -270, -60, 540, 120, 60, done ? colors[3] : colors[2])
      write(c, done ? texts[3] : texts[2], 0, 2, 54, '#ffffff', 480); c.restore()
      c.save(); c.translate(318, 190)
      if (done) c.rotate(Math.sin((t - click) * 25) * .35 * Math.max(0, 1 - (t - click)))
      c.fillStyle = done ? colors[3] : colors[1]
      c.beginPath(); c.moveTo(-30, 22); c.quadraticCurveTo(-22, 14, -22, -6); c.arc(0, -6, 22, Math.PI, 0)
      c.quadraticCurveTo(22, 14, 30, 22); c.closePath(); c.fill()
      c.beginPath(); c.arc(0, 29, 8, 0, Math.PI); c.fill(); c.restore()
    } },
  { id: 'titel', title: 'Block-Titel', duration: 3.5, labels: ['Titel', 'Unterzeile'], colorLabels: ['Titel', 'Schatten', 'Unterzeile'],
    start: { texts: ['DIE ARENA', 'Staffel 1'], colors: ['#ff5d5d', '#5b1020', '#ffe9c7'] },
    draw: (c, { texts, colors }, t) => {
      const letters = [...texts[0]]
      c.font = '600 220px "Pixelify Sans", sans-serif'
      const widths = letters.map(l => c.measureText(l).width), total = widths.reduce((a, b) => a + b, 0)
      const fit = Math.min(1, 1600 / Math.max(total, 1))
      c.save(); c.scale(fit, fit); let x = -total / 2
      letters.forEach((l, i) => {
        const p = ease((t - i * .07) / .4), y = -(1 - p) * 300
        c.save(); c.globalAlpha *= p
        for (let d = 18; d >= 0; d -= 3) write(c, l, x + widths[i] / 2 + d, y + d, 220, d ? colors[1] : colors[0], 400, '"Pixelify Sans"')
        c.restore(); x += widths[i]
      })
      c.restore()
      const p = ease((t - .8) / .5)
      box(c, -300 * p, 150, 600 * p, 8, 4, colors[0])
      c.globalAlpha *= p; write(c, texts[1], 0, 230, 70, colors[2])
    } },
  { id: 'intro', title: 'Zwei-Wort-Intro', duration: 3, labels: ['Erste Zeile', 'Großes Wort'], colorLabels: ['Erste Zeile', 'Großes Wort', 'Balken'],
    start: { texts: ['Willkommen bei', 'KRONOS'], colors: ['#ffffff', '#111111', '#ffd23f'] },
    draw: (c, { texts, colors }, t, length) => {
      const split = length * .4
      if (t < split) return write(c, texts[0].slice(0, Math.ceil(texts[0].length * clamp(t / (split * .7)))), 0, 0, 110, colors[0])
      const p = ease((t - split) / .35)
      c.scale(1.6 - .6 * p, 1.6 - .6 * p); c.rotate(-.04)
      box(c, -700 * p, -130, 1400 * p, 260, 12, colors[2])
      write(c, texts[1], 0, 8, 190, colors[1], 1300)
    } },
]

const EFFECTS = [['pop', 'Pop'], ['unten', 'Von unten'], ['links', 'Von links'], ['blur', 'Blur'], ['fade', 'Einblenden'], ['keine', 'Keine']]
const BASE = { in: 'pop', out: 'fade', speed: .4, size: 100, x: 0, y: 0, alpha: true, bg: '#0d0a16' }

function render(c: Ctx, preset: Preset, look: Look, o: typeof BASE, length: number, t: number) {
  const W = c.canvas.width, H = c.canvas.height, k = Math.min(W / 1920, H / 1080)
  c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'none'; c.globalAlpha = 1; c.clearRect(0, 0, W, H)
  if (!o.alpha) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H) }
  const leaving = t > length - o.speed, effect = leaving ? o.out : o.in
  const p = effect === 'keine' ? 1 : ease((leaving ? length - t : t) / o.speed)
  c.save()
  c.setTransform(k, 0, 0, k, W / 2, H / 2)
  c.translate(o.x + (effect === 'links' ? (p - 1) * 500 : 0), o.y + (effect === 'unten' ? (1 - p) * 400 : 0))
  const s = o.size / 100 * (effect === 'pop' ? .6 + .4 * p : 1); c.scale(s, s)
  c.globalAlpha = p
  if (effect === 'blur' && p < 1) c.filter = `blur(${(1 - p) * 30 * k}px)`
  preset.draw(c, look, t, length)
  c.restore()
}

export function PresetEditor({ preset, preview = false }: { preset: Preset; preview?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const start = useRef(performance.now())
  const recorder = useRef<MediaRecorder | null>(null)
  const [look, setLook] = useState(preset.start)
  const [o, setO] = useState(BASE)
  const [length, setLength] = useState(preset.duration)
  const [size, setSize] = useState('1920x1080')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let id = 0
    const tick = (now: number) => {
      let t = Math.max(0, now - start.current) / 1000
      if (recorder.current && t >= length) { recorder.current.stop(); recorder.current = null }
      t = recorder.current || busy ? Math.min(t, length) : t % length
      render(canvas.current!.getContext('2d')!, preset, look, o, length, t)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [preset, look, o, length, size, busy])

  const [w, h] = size.split('x').map(Number)
  const restart = () => { start.current = performance.now() }
  const download = () => {
    const types = o.alpha ? ['video/webm;codecs=vp9', 'video/webm'] : ['video/mp4', 'video/webm']
    const type = window.MediaRecorder && types.find(x => MediaRecorder.isTypeSupported(x))
    if (!type) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const rec = new MediaRecorder(canvas.current!.captureStream(60), { mimeType: type, videoBitsPerSecond: 12_000_000 })
    const parts: Blob[] = []
    rec.ondataavailable = e => parts.push(e.data)
    rec.onstop = () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type }))
      a.download = `kronos-${preset.id}.${type.includes('mp4') ? 'mp4' : 'webm'}`; a.click(); setBusy(false); restart()
    }
    restart(); render(canvas.current!.getContext('2d')!, preset, look, o, length, 0)
    recorder.current = rec; setBusy(true); rec.start()
  }

  const screen = <canvas ref={canvas} width={preview ? 1920 : w} height={preview ? 1080 : h} className={preview ? 'checker block w-full' : `mx-auto block max-h-[60vh] max-w-full rounded-2xl ${o.alpha ? 'checker' : ''}`} />
  if (preview) return screen

  const field = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white'
  const set = (patch: Partial<typeof BASE>) => { setO({ ...o, ...patch }); restart() }
  const edit = (key: 'texts' | 'colors', i: number, v: string) => setLook({ ...look, [key]: look[key].map((x, n) => n === i ? v : x) })
  const slider = (label: string, value: number, min: number, max: number, step: number, change: (v: number) => void) =>
    <label className="block text-sm text-mist">{label}: {value}<input type="range" className="slider" min={min} max={max} step={step} value={value} onChange={e => change(+e.target.value)} /></label>
  const color = (label: string, value: string, change: (v: string) => void) =>
    <label key={label} className="flex items-center justify-between">{label}<input type="color" className="h-9 w-14" value={value} onChange={e => change(e.target.value)} /></label>

  return <section className="grid gap-4 py-6 lg:grid-cols-[1fr_340px]">
    <div className="space-y-4">
      <h1 className="title3d text-3xl font-extrabold">{preset.title}</h1>
      <div className="panel p-3">{screen}</div>
      <div className="flex justify-center gap-3">
        <button className="chip px-5" disabled={busy} onClick={restart}>↺ Neu starten</button>
        <button className="btn" disabled={busy} onClick={download}>{busy ? 'Nimmt auf…' : 'Video herunterladen'}</button>
      </div>
    </div>
    <fieldset disabled={busy} className="panel space-y-4 p-4">
      {preset.labels.map((l, i) => <label key={l} className="block text-sm text-mist">{l}<input className={field} value={look.texts[i]} maxLength={40} onChange={e => edit('texts', i, e.target.value)} /></label>)}
      {preset.avatar && <label className="block text-sm text-mist">Profilbild<input type="file" accept="image/*" className="mt-1 block w-full" onChange={e => {
        const file = e.target.files?.[0]; if (!file) return
        const image = new Image()
        image.onload = () => { setLook(l => ({ ...l, image })); restart() }
        image.src = URL.createObjectURL(file)
      }} /></label>}
      {preset.colorLabels.map((l, i) => color(l, look.colors[i], v => edit('colors', i, v)))}
      {(['in', 'out'] as const).map(key => <label key={key} className="block text-sm text-mist">{key === 'in' ? 'Erscheinen' : 'Verschwinden'}
        <select className={field} value={o[key]} onChange={e => set({ [key]: e.target.value })}>{EFFECTS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>)}
      {slider('Dauer (s)', length, 2, 12, .5, v => { setLength(v); restart() })}
      {slider('Übergang (s)', o.speed, .1, 1, .1, v => set({ speed: v }))}
      {slider('Größe (%)', o.size, 40, 140, 5, v => set({ size: v }))}
      {slider('Links / Rechts', o.x, -700, 700, 10, v => set({ x: v }))}
      {slider('Oben / Unten', o.y, -400, 400, 10, v => set({ y: v }))}
      <label className="flex justify-between">Transparent<input type="checkbox" className="switch" checked={o.alpha} onChange={e => set({ alpha: e.target.checked })} /></label>
      {!o.alpha && color('Hintergrund', o.bg, v => set({ bg: v }))}
      <select aria-label="Größe des Videos" className={field} value={size} onChange={e => setSize(e.target.value)}>{['3840x2160', '1920x1080', '1280x720', '1080x1920'].map(s => <option key={s}>{s}</option>)}</select>
    </fieldset>
  </section>
}
