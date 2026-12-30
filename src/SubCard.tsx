import { useEffect, useRef, useState } from 'react'
import logo from './assets/logo.png'
import regular from './assets/sora-latin-400-normal.woff2'
import bold from './assets/sora-latin-700-normal.woff2'

for (const [url, weight] of [[regular, '400'], [bold, '700']]) new FontFace('Sora', `url(${url})`, { weight }).load().then(f => document.fonts.add(f)).catch(() => {})

const TEXT = { name: 'Kronos', subs: '??? subscribers', before: 'Abonnieren', after: 'Abonniert!' }
const COLOR = { card: '#171717', card2: '#000000', name: '#ffffff', subs: '#aaaaaa', button: '#ff3b38', beforeText: '#111111', afterText: '#ffffff', bg: '#00ff00' }
const ANIM = { duration: 3.8, start: .25, speed: .4, click: 1.85, way: 1400, size: 100, sway: 100 }
type State = { text: typeof TEXT; color: typeof COLOR; anim: typeof ANIM; effect: string; cursor: boolean; alpha: boolean }
const INITIAL: State = { text: TEXT, color: COLOR, anim: ANIM, effect: 'rechts', cursor: true, alpha: false }
const clamp = (v: number) => Math.max(0, Math.min(1, v))

// Maße aus dem Originalvideo, Fläche 1920 x 1080
function draw(c: CanvasRenderingContext2D, { text, color, anim: a, effect, cursor, alpha }: State, img: HTMLImageElement, t: number) {
  const W = c.canvas.width, H = c.canvas.height, k = Math.min(W / 1920, H / 1080)
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'; c.clearRect(0, 0, W, H)
  if (!alpha) { c.fillStyle = color.bg; c.fillRect(0, 0, W, H) }
  const p = 1 - (1 - clamp((t - a.start) / a.speed)) ** 2
  const fade = p * clamp((a.duration - .25 - t) / .3)
  const off = (1 - p) * a.way
  const dx = effect === 'rechts' ? off : effect === 'links' ? -off : 0
  const dy = effect === 'unten' ? off : effect === 'oben' ? -off : 0
  const scale = a.size / 100 * (effect === 'pop' ? .6 + .4 * p + Math.sin(p * Math.PI) * .12 : 1)
  c.setTransform(k, 0, 0, k, (W - 1920 * k) / 2, (H - 1080 * k) / 2)
  c.translate(960, 540); c.scale(scale, scale); c.translate(-960, -540)
  c.globalAlpha = fade
  if (effect === 'blur' && p < 1) c.filter = `blur(${(1 - p) * 30}px)`
  c.save()
  c.translate(945 + dx, 523 + dy); c.rotate(Math.sin(t * 2) * .005 * a.sway / 100); c.translate(-945, -523)

  const g = c.createLinearGradient(430, 0, 1460, 0); g.addColorStop(0, color.card); g.addColorStop(1, color.card2)
  c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 40 * k; c.shadowOffsetY = 14 * k
  c.fillStyle = g; c.beginPath(); c.roundRect(430, 400, 1030, 247, 68); c.fill()
  c.shadowColor = 'transparent'

  c.save(); c.beginPath(); c.arc(559, 524, 79, 0, 7); c.clip()
  if (img.complete && img.width) {
    const s = Math.min(img.width, img.height)
    c.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 480, 445, 158, 158)
  }
  c.restore()

  const write = (s: string, x: number, y: number, size: number, fill: string, max: number, weight = 700) => {
    c.font = `${weight} ${size}px Sora, sans-serif`; c.fillStyle = fill; c.textBaseline = 'middle'; c.fillText(s, x, y, max)
  }
  write(text.name, 677, 492, 62, color.name, 355)
  write(text.subs, 677, 562, 41, color.subs, 355, 400)

  const done = t >= a.click
  const press = 1 - .08 * Math.sin(clamp((t - a.click + .1) / .25) * Math.PI)
  c.save(); c.translate(1232, 524); c.scale(press, press)
  c.fillStyle = color.button; c.beginPath(); c.roundRect(-185, -53, 370, 106, 53); c.fill()
  const label = done ? text.after : text.before
  c.font = '700 42px Sora, sans-serif'
  const bell = done ? 50 : 0, width = Math.min(c.measureText(label).width, 290 - bell), x = -(width + bell) / 2
  write(label, x + bell, 2, 42, done ? color.afterText : color.beforeText, width)
  if (done) {
    c.strokeStyle = color.afterText; c.lineWidth = 3.5; c.lineCap = c.lineJoin = 'round'
    c.stroke(new Path2D(`M${x} 9c6-5 3-22 14-24 11 2 8 19 14 24z M${x + 9} 15q5 5 10 0`))
  }
  c.restore(); c.restore()

  if (cursor && t > .85) {
    const m = 1 - (1 - clamp((t - .9) / .55)) ** 3
    c.globalAlpha = fade * clamp((t - .85) / .15)
    c.translate(1640 - 362 * m, 790 - 251 * m); c.scale(press, press)
    const hand = new Path2D('M-7 0q7-9 14 0v20q6-5 10 1 7-3 9 3 9-2 9 8v12q-2 17-12 22h-22q-9-9-22-27-1-10 12-4l2 3z')
    c.fillStyle = '#111'; c.fill(hand); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(hand)
  }
}

const NAMES: Record<string, string> = { name: 'Name', subs: 'Abonnentenzeile', before: 'Button vorher', after: 'Button nachher', card: 'Karte links', card2: 'Karte rechts', button: 'Button', beforeText: 'Buttontext vorher', afterText: 'Buttontext nachher', bg: 'Hintergrund' }
const SLIDERS = [['duration', 'Länge (s)', 2.5, 15, .1], ['start', 'Start (s)', 0, 2, .05], ['speed', 'Einflugzeit (s)', .1, 1.5, .05], ['click', 'Klick bei (s)', 1, 10, .05], ['way', 'Einflugweg', 0, 1600, 50], ['size', 'Größe (%)', 40, 160, 1], ['sway', 'Wackeln (%)', 0, 300, 10]] as const

export function SubCard({ preview = false }: { preview?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const rec = useRef<MediaRecorder | null>(null)
  const [s, setS] = useState(INITIAL)
  const [img, setImg] = useState(() => { const i = new Image(); i.src = logo; return i })
  const [tab, setTab] = useState('Inhalt')
  const [playing, setPlaying] = useState(true)
  const [now, setNow] = useState(0)
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [size, setSize] = useState('1920x1080')

  useEffect(() => {
    let id = 0, last = performance.now()
    const tick = (stamp: number) => {
      if (playing) time.current += Math.max(0, stamp - last) / 1000
      last = stamp
      if (time.current > s.anim.duration) {
        if (rec.current) { rec.current.stop(); rec.current = null; time.current = s.anim.duration } else time.current = 0
      }
      draw(canvas.current!.getContext('2d')!, s, img, time.current); setNow(time.current)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [s, img, playing])

  const restart = () => { time.current = 0; setPlaying(true) }
  const download = () => {
    const types = s.alpha ? ['video/webm;codecs=vp9', 'video/webm'] : ['video/mp4', 'video/webm']
    const type = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t))
    if (!type) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const el = canvas.current!
    ;[el.width, el.height] = size.split('x').map(Number)
    draw(el.getContext('2d')!, s, img, 0)
    const r = new MediaRecorder(el.captureStream(60), { mimeType: type, videoBitsPerSecond: 12_000_000 })
    const parts: Blob[] = []
    r.ondataavailable = e => parts.push(e.data)
    r.onstop = () => {
      const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(parts, { type }))
      l.download = `kronos-abo.${type.includes('mp4') ? 'mp4' : 'webm'}`; l.click()
      el.width = 1920; el.height = 1080; setBusy(false)
    }
    setAsk(false); setBusy(true); restart(); rec.current = r; r.start()
  }

  const screen = <canvas ref={canvas} width={1920} height={1080} className={preview ? 'block w-full' : `mx-auto block max-h-[60vh] max-w-full rounded-2xl ${s.alpha ? 'checker' : ''}`} />
  if (preview) return screen
  const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white'
  const toggle = (key: 'alpha' | 'cursor', label: string) => <label className="flex items-center justify-between">{label}<input type="checkbox" className="switch" checked={s[key]} onChange={e => setS({ ...s, [key]: e.target.checked })} /></label>
  return <section className="space-y-4 py-6">
    <div className="panel flex flex-wrap items-center gap-3 px-5 py-3">
      <h1 className="title3d mr-auto text-3xl font-extrabold">Abo-Button</h1>
      <button className="chip px-4" onClick={() => { setS(INITIAL); const i = new Image(); i.src = logo; setImg(i); restart() }}>Zurücksetzen</button>
      <button className="btn" disabled={busy} onClick={() => setAsk(true)}>{busy ? 'Nimmt auf…' : 'Exportieren'}</button>
    </div>
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <aside className="panel order-2 space-y-4 p-4 lg:order-1">
        <div className="grid grid-cols-3 gap-2">{['Inhalt', 'Animation', 'Design'].map(n => <button key={n} className={`chip text-sm ${tab === n ? 'chip-on' : ''}`} onClick={() => setTab(n)}>{n}</button>)}</div>
        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-2">
          {tab === 'Inhalt' && <>
            <label className="drop block">Logo ändern<input type="file" accept="image/*" className="sr-only" onChange={e => {
              const f = e.target.files?.[0]; if (!f) return
              const i = new Image(); i.onload = () => setImg(i); i.src = URL.createObjectURL(f) }} /></label>
            {(Object.keys(TEXT) as (keyof typeof TEXT)[]).map(k => <label key={k} className="block text-sm text-mist">{NAMES[k]}
              <input className={input} value={s.text[k]} onChange={e => setS({ ...s, text: { ...s.text, [k]: e.target.value } })} /></label>)}
          </>}
          {tab === 'Animation' && <>
            <label className="block text-sm text-mist">Einflug<select className={input} value={s.effect} onChange={e => { setS({ ...s, effect: e.target.value }); restart() }}>
              {[['rechts', 'Von rechts'], ['links', 'Von links'], ['unten', 'Von unten'], ['oben', 'Von oben'], ['pop', 'Pop'], ['blur', 'Blur'], ['fade', 'Einblenden']].map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
            {SLIDERS.map(([k, label, min, max, step]) => <label key={k} className="block text-sm text-mist">{label}: {s.anim[k]}
              <input type="range" className="slider" min={min} max={max} step={step} value={s.anim[k]} style={{ '--p': `${(s.anim[k] - min) / (max - min) * 100}%` } as React.CSSProperties} onChange={e => setS({ ...s, anim: { ...s.anim, [k]: +e.target.value } })} /></label>)}
            {toggle('cursor', 'Mauszeiger')}
          </>}
          {tab === 'Design' && <>
            {(Object.keys(COLOR) as (keyof typeof COLOR)[]).map(k => <label key={k} className="flex items-center justify-between">{NAMES[k]}<input type="color" className="h-9 w-14" value={s.color[k]} onChange={e => setS({ ...s, color: { ...s.color, [k]: e.target.value } })} /></label>)}
            {toggle('alpha', 'Transparenter Hintergrund')}
          </>}
        </div>
      </aside>
      <div className="order-1 space-y-4 lg:order-2">
        <div className="panel p-3">{screen}</div>
        <div className="flex justify-center gap-3">
          <button className="chip px-5" disabled={busy} onClick={restart}>↺ Neu starten</button>
          <button className="btn w-36" disabled={busy} onClick={() => setPlaying(!playing)}>{playing ? '❚❚ Pause' : '▶ Start'}</button>
        </div>
        <div className="panel p-4"><p className="text-sm text-mist">Zeitleiste {now.toFixed(1)} s / {s.anim.duration.toFixed(1)} s</p>
          <input aria-label="Zeitleiste" type="range" className="slider" min="0" max={s.anim.duration} step=".01" disabled={busy} value={now} style={{ '--p': `${now / s.anim.duration * 100}%` } as React.CSSProperties} onChange={e => { time.current = +e.target.value; setPlaying(false) }} /></div>
      </div>
    </div>
    {ask && <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Video exportieren">
      <div className="pop w-full max-w-md space-y-5 rounded-3xl border border-violet-400/50 bg-[#0d0a16] p-6">
        <h2 className="text-3xl font-extrabold">Wie soll dein Video sein?</h2>
        {toggle('alpha', 'Transparenter Hintergrund')}
        <div className="grid grid-cols-2 gap-3">{['3840x2160', '1920x1080', '1280x720', '1080x1920'].map(v => <button key={v} className={`chip ${size === v ? 'chip-on' : ''}`} onClick={() => setSize(v)}>{v.replace('x', ' × ')}</button>)}</div>
        <div className="flex justify-between"><button className="text-mist underline" onClick={() => setAsk(false)}>Abbrechen</button><button className="btn" onClick={download}>Herunterladen</button></div>
      </div>
    </div>}
  </section>
}
