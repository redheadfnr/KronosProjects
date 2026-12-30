import { useEffect, useRef, useState } from 'react'

const START = {
  data: { name: 'Kronos Projects', handle: '@kronos.projects', date: '30 Dezember 2026', text: 'Helft uns, damit wir euch helfen können!', replies: '24 replies', reposts: '310 reposts', likes: '2.1K likes', views: '88.5K views' },
  opt: { in: 'unten', out: 'fade', duration: 5.3, speed: 0.4, way: 80, zoom: 3, typing: false, typeSpeed: 25, size: 100, x: 0, y: 0, radius: 32, card: '#050505', border: '#242426', name: '#ffffff', text: '#e4e4e6', muted: '#68686c', bg: '#1b1b1e', stats: true, alpha: false },
}
type Data = typeof START.data
type Opt = typeof START.opt
type Key = keyof Opt

const EFFECTS = [['unten', 'Slide von unten'], ['oben', 'Slide von oben'], ['links', 'Slide von links'], ['rechts', 'Slide von rechts'], ['blur', 'Blur'], ['pop', 'Pop'], ['zoom', 'Zoom'], ['fade', 'Einblenden'], ['keine', 'Keine']]
const LABELS: Record<keyof Data, string> = { name: 'Name', handle: 'Benutzername', date: 'Datum', text: 'Text', replies: 'Antworten', reposts: 'Reposts', likes: 'Likes', views: 'Views' }

function draw(c: CanvasRenderingContext2D, d: Data, o: Opt, img: HTMLImageElement | null, t: number) {
  const W = c.canvas.width, H = c.canvas.height, k = Math.min(W / 1920, H / 1080)
  c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'none'; c.globalAlpha = 1; c.clearRect(0, 0, W, H)
  if (!o.alpha) {
    const g = c.createLinearGradient(0, H * .28, 0, H)
    g.addColorStop(0, '#000'); g.addColorStop(1, o.bg)
    c.fillStyle = g; c.fillRect(0, 0, W, H)
  }
  const speed = Math.max(o.speed, .01)
  const leaving = t > o.duration - speed
  const effect = leaving ? o.out : o.in
  const raw = Math.max(0, Math.min(1, (leaving ? o.duration - t : t) / speed))
  const p = effect === 'keine' ? 1 : 1 - (1 - raw) ** 3
  const off = (1 - p) * o.way * 4
  const dx = effect === 'links' ? -off : effect === 'rechts' ? off : 0
  const dy = effect === 'unten' ? off : effect === 'oben' ? -off : 0
  let scale = (o.size / 100) * (1 + (o.zoom / 100) * (t / o.duration - .5))
  if (effect === 'zoom') scale *= .5 + p / 2
  if (effect === 'pop') scale *= .6 + .4 * p + Math.sin(p * Math.PI) * .12

  c.setTransform(k, 0, 0, k, (W - 1920 * k) / 2, (H - 1080 * k) / 2)
  c.globalAlpha = p
  if (effect === 'blur' && p < 1) c.filter = `blur(${(1 - p) * 30 * k}px)`
  c.translate(960 + o.x + dx, 540 + o.y + dy); c.scale(scale, scale); c.translate(-880, -175)
  const height = o.stats ? 350 : 240
  c.beginPath(); c.roundRect(0, 0, 1760, height, o.radius)
  c.fillStyle = o.card; c.fill(); c.strokeStyle = o.border; c.lineWidth = 3; c.stroke()

  c.save(); c.beginPath(); c.arc(118, 118, 58, 0, Math.PI * 2); c.clip()
  c.fillStyle = '#2b7fd4'; c.fillRect(60, 60, 116, 116)
  if (img) {
    const s = Math.min(img.width, img.height)
    c.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 60, 60, 116, 116)
  }
  c.restore()

  const write = (s: string, x: number, y: number, size: number, color: string, max: number, weight = 400) => {
    c.font = `${weight} ${size}px "Segoe UI", Figtree, sans-serif`; c.fillStyle = color
    c.textBaseline = 'middle'; c.fillText(s, x, y, max)
    return Math.min(c.measureText(s).width, max)
  }
  const w = write(d.name, 213, 92, 37, o.name, 700, 700)
  write(`${d.handle} · ${d.date}`, 227 + w, 92, 35, o.muted, 1500 - w)
  write(o.typing ? d.text.slice(0, Math.max(0, Math.floor((t - speed) * o.typeSpeed))) : d.text, 213, 159, 43, o.text, 1500)
  if (o.stats) [d.replies, d.reposts, d.likes, d.views].forEach((s, i) => write(s, 213 + i * 371, 267, 33, o.muted, 340))
}

export function PostCard({ preview = false }: { preview?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const recorder = useRef<MediaRecorder | null>(null)
  const [data, setData] = useState(START.data)
  const [opt, setOpt] = useState(START.opt)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [tab, setTab] = useState('Inhalt')
  const [now, setNow] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [loop, setLoop] = useState(true)
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [size, setSize] = useState({ w: 1920, h: 1080 })

  useEffect(() => {
    let id = 0, last = performance.now()
    const tick = (stamp: number) => {
      if (playing) time.current += Math.max(0, stamp - last) / 1000
      last = stamp
      if (time.current > opt.duration) {
        if (recorder.current) { recorder.current.stop(); recorder.current = null; time.current = opt.duration }
        else if (loop || preview) time.current = 0
        else { time.current = opt.duration; setPlaying(false) }
      }
      draw(canvas.current!.getContext('2d')!, data, opt, img, time.current)
      setNow(time.current)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [data, opt, img, playing, loop, preview])

  const restart = () => { time.current = 0; setPlaying(true) }
  const set = (key: Key, value: string | number | boolean) => setOpt(o => ({ ...o, [key]: value }))

  const download = () => {
    const w = Math.round(size.w / 2) * 2, h = Math.round(size.h / 2) * 2
    if (!(w >= 200 && h >= 200 && w <= 3840 && h <= 3840)) return alert('Bitte 200 bis 3840 Pixel wählen.')
    const types = opt.alpha ? ['video/webm;codecs=vp9', 'video/webm'] : ['video/mp4', 'video/webm']
    const type = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t))
    if (!type) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const el = canvas.current!
    el.width = w; el.height = h
    draw(el.getContext('2d')!, data, opt, img, 0)
    const rec = new MediaRecorder(el.captureStream(60), { mimeType: type, videoBitsPerSecond: 12_000_000 })
    const parts: Blob[] = []
    rec.ondataavailable = e => parts.push(e.data)
    rec.onstop = () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob(parts, { type }))
      a.download = `kronos-post.${type.includes('mp4') ? 'mp4' : 'webm'}`
      a.click(); setBusy(false); el.width = 1920; el.height = 1080
    }
    setAsk(false); setBusy(true); restart(); recorder.current = rec; rec.start()
  }

  const screen = <canvas ref={canvas} width={1920} height={1080} className={preview ? 'block w-full' : `mx-auto block max-h-[60vh] max-w-full rounded-2xl ${opt.alpha ? 'checker' : ''}`} />
  if (preview) return screen

  const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white'
  const slider = (key: Key, label: string, min: number, max: number, step = 1) => <label key={key} className="block text-sm text-mist">{label}: {String(opt[key])}
    <input type="range" min={min} max={max} step={step} className="slider" value={Number(opt[key])} style={{ '--p': `${(Number(opt[key]) - min) / (max - min) * 100}%` } as React.CSSProperties} onChange={e => set(key, +e.target.value)} /></label>
  const toggle = (key: Key, label: string) => <label className="flex items-center justify-between gap-3">{label}<input type="checkbox" className="switch" checked={Boolean(opt[key])} onChange={e => set(key, e.target.checked)} /></label>
  const effects = (key: 'in' | 'out', label: string) => <div><p className="mb-2 text-sm text-mist">{label}</p><div className="grid grid-cols-2 gap-2">
    {EFFECTS.map(([id, name]) => <button key={id} className={`chip text-sm ${opt[key] === id ? 'chip-on' : ''}`} onClick={() => { set(key, id); time.current = key === 'in' ? 0 : Math.max(0, opt.duration - opt.speed - .5); setPlaying(true) }}>{name}</button>)}</div></div>

  return <section className="py-6" style={{ width: '96vw', marginLeft: 'calc(50% - 48vw)' }}>
    <div className="panel mb-4 flex flex-wrap items-center gap-3 px-5 py-3">
      <h1 className="title3d mr-auto text-3xl font-extrabold">Post-Karte</h1>
      <button className="chip px-4" onClick={() => { setData(START.data); setOpt(START.opt); setImg(null); restart() }}>Zurücksetzen</button>
      <button className="btn" disabled={busy} onClick={() => setAsk(true)}>{busy ? 'Nimmt auf…' : 'Exportieren'}</button>
    </div>
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      <aside className="panel order-2 p-4 lg:order-1">
        <div className="mb-4 grid grid-cols-3 gap-2">{['Inhalt', 'Animation', 'Design'].map(n => <button key={n} className={`chip text-sm ${tab === n ? 'chip-on' : ''}`} onClick={() => setTab(n)}>{n}</button>)}</div>
        <div className="max-h-[68vh] space-y-4 overflow-y-auto pr-2">
          {tab === 'Inhalt' && <>
            <label className="drop block">{img ? 'Profilbild ändern' : 'Profilbild hochladen'}<input type="file" accept="image/*" className="sr-only" onChange={e => {
              const f = e.target.files?.[0]; if (!f) return
              const i = new Image(); i.onload = () => setImg(i); i.src = URL.createObjectURL(f) }} /></label>
            {(Object.keys(LABELS) as (keyof Data)[]).map(k => <label key={k} className="block text-sm text-mist">{LABELS[k]}
              <input className={input} value={data[k]} onChange={e => setData({ ...data, [k]: e.target.value })} /></label>)}
            {toggle('stats', 'Zahlen anzeigen')}
          </>}
          {tab === 'Animation' && <>
            {effects('in', 'Erscheinen')}{effects('out', 'Verschwinden')}
            {slider('duration', 'Dauer (s)', 2, 15, .1)}{slider('speed', 'Übergang (s)', .1, 1.5, .1)}{slider('way', 'Slide-Weg', 0, 200, 5)}{slider('zoom', 'Langsamer Zoom', 0, 20)}
            {toggle('typing', 'Text tippt sich ein')}{opt.typing && slider('typeSpeed', 'Zeichen pro Sekunde', 5, 60)}
          </>}
          {tab === 'Design' && <>
            {slider('size', 'Größe (%)', 40, 110)}{slider('x', 'Links / Rechts', -600, 600, 10)}{slider('y', 'Oben / Unten', -400, 400, 10)}{slider('radius', 'Ecken', 0, 100)}
            {([['card', 'Karte'], ['border', 'Rahmen'], ['name', 'Name'], ['text', 'Text'], ['muted', 'Zahlen und Datum'], ['bg', 'Hintergrund']] as const).map(([k, l]) =>
              <label key={k} className="flex items-center justify-between">{l}<input type="color" className="h-9 w-14" value={opt[k]} onChange={e => set(k, e.target.value)} /></label>)}
            {toggle('alpha', 'Transparenter Hintergrund')}
          </>}
        </div>
      </aside>
      <div className="order-1 space-y-4 lg:order-2">
        <div className="panel p-3">{screen}</div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button className="chip px-5" disabled={busy} onClick={restart}>↺ Neu starten</button>
          <button className="btn w-36" disabled={busy} onClick={() => { if (time.current >= opt.duration) time.current = 0; setPlaying(!playing) }}>{playing ? '❚❚ Pause' : '▶ Start'}</button>
          <button className={`chip px-5 ${loop ? 'chip-on' : ''}`} onClick={() => setLoop(!loop)}>⟳ Schleife</button>
        </div>
        <div className="panel p-4">
          <p className="text-sm text-mist">Zeitleiste {now.toFixed(1)} s / {opt.duration.toFixed(1)} s</p>
          <input aria-label="Zeitleiste" type="range" min="0" max={opt.duration} step=".01" disabled={busy} className="slider" value={now} style={{ '--p': `${now / opt.duration * 100}%` } as React.CSSProperties} onChange={e => { time.current = +e.target.value; setPlaying(false) }} />
        </div>
      </div>
    </div>
    {ask && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Video exportieren">
      <div className="pop w-full max-w-md space-y-5 rounded-3xl border border-violet-400/50 bg-[#0d0a16] p-6">
        <h2 className="text-3xl font-extrabold">Wie soll dein Video sein?</h2>
        {toggle('alpha', 'Transparenter Hintergrund')}
        <div className="grid grid-cols-2 gap-3">{[[3840, 2160], [1920, 1080], [1280, 720], [1080, 1920]].map(([w, h]) =>
          <button key={`${w}x${h}`} onClick={() => setSize({ w, h })} className={`chip ${size.w === w && size.h === h ? 'chip-on' : ''}`}>{w} × {h}</button>)}</div>
        <div className="flex items-center gap-3">
          <input aria-label="Breite in Pixeln" type="number" className={input} value={size.w} onChange={e => setSize({ ...size, w: +e.target.value })} />×
          <input aria-label="Höhe in Pixeln" type="number" className={input} value={size.h} onChange={e => setSize({ ...size, h: +e.target.value })} /></div>
        <p className="text-sm text-mist">{opt.alpha ? 'Transparent wird als WebM gespeichert.' : 'MP4 oder WebM, je nach Browser.'}</p>
        <div className="flex justify-between"><button className="text-mist underline" onClick={() => setAsk(false)}>Abbrechen</button><button className="btn" onClick={download}>Herunterladen</button></div>
      </div>
    </div>}
  </section>
}
