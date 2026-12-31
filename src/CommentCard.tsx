import { useEffect, useRef, useState } from 'react'
import russo from './assets/russo-one-latin-400-normal.woff2'
import semi from './assets/open-sans-latin-600-normal.woff2'
import bold from './assets/open-sans-latin-700-normal.woff2'
import { TRACK } from './commentTrack'
import { compose, FxControls, FX_START, type Fx } from './fx'

const TEXT = { meta: 'Name • vor 14 Minuten', comment: 'Dein Custom Text', button: 'KOMMENTIEREN' }
const COLOR = { bg: '#000000', card: '#101010', border: '#2a2a2a', meta: '#aeaeae', comment: '#ffffff', line: '#ffffff', avatarBg: '#9bb7f5', avatarFg: '#4173e0', button: '#f3f3f3', buttonText: '#121212', active: '#3c6fe0', activeLight: '#8ab8f4', activeText: '#ffffff', shine: '#ffffff' }
const ANIM = { duration: 3.3, typing: .73, speed: 100, click: 1.85, float: 100, size: 100 }
type State = { fx: Fx; text: typeof TEXT; color: typeof COLOR; anim: typeof ANIM; shine: boolean; avatar: boolean; alpha: boolean }
const INITIAL: State = { fx: FX_START, text: TEXT, color: COLOR, anim: ANIM, shine: true, avatar: false, alpha: false }

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const curve = (points: number[][], x: number) => {
  const i = points.findIndex(p => p[0] >= x)
  if (i < 1) return points[i === 0 ? 0 : points.length - 1][1]
  const [a, b] = [points[i - 1], points[i]]
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
}

function draw(c: CanvasRenderingContext2D, { text, color, anim: a, shine, avatar, alpha, fx }: State, img: HTMLImageElement, t: number) {
  const W = c.canvas.width, H = c.canvas.height, k = Math.min(W / 1920, H / 1080)
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H)
  if (!alpha) { c.fillStyle = color.bg; c.fillRect(0, 0, W, H) }
  // Anfang und Ende behalten ihr Tempo, die Mitte wird gestreckt
  const u = t <= 2.4 ? t : t >= a.duration - .5 ? 3.3 - (a.duration - t) : 2.4 + (t - 2.4) * .4 / Math.max(.01, a.duration - 2.9)
  // Eigene Animation: Karte steht ruhig und ist schon vollständig
  const pose = Math.min(fx.out !== 'original' ? 2.9 : 9, Math.max(fx.in !== 'original' ? .8 : 0, u))
  const f = Math.max(0, Math.min(TRACK.length - 1, pose * 60)), i = Math.floor(f), n = TRACK[Math.min(i + 1, TRACK.length - 1)]
  const [s, dy, fade] = TRACK[i].map((v, j) => v + (n[j] - v) * (f - i))
  const scale = s * a.size / 100
  c.setTransform(k, 0, 0, k, (W - 1920 * k) / 2, (H - 1080 * k) / 2)
  c.translate(960, 544 + dy * a.float / 100); c.scale(scale, scale); c.translate(-960, -544)
  const show = (from: number, to: number) => { c.globalAlpha = fade * clamp(((fx.in !== 'original' ? Math.max(u, .8) : u) - from) / (to - from)) }
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
    c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill()
  }
  const circle = (x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }

  c.globalAlpha = fade
  box(509, 340, 902, 408, 32, color.card)
  c.strokeStyle = color.border; c.lineWidth = 2; c.stroke()

  show(.28, .52)
  c.save(); c.beginPath(); c.arc(655.5, 497, 88, 0, 7); c.clip()
  if (avatar) c.drawImage(img, 567.5, 409, 176, 176)
  else {
    c.fillStyle = color.avatarBg; c.fillRect(567, 409, 178, 176)
    circle(656, 478, 33, color.avatarFg)
    c.beginPath(); c.ellipse(656, 578, 68, 63, 0, 0, 7); c.fill()
  }
  c.restore()

  // Breite wird am Originaltext ausgerichtet, damit es zum Video passt
  const write = (str: string, sample: string, width: number, y: number, font: string, fill: string, count = str.length) => {
    c.font = font; c.fillStyle = fill
    const sx = width / c.measureText(sample).width, fit = Math.min(1, 570 / (c.measureText(str).width * sx || 1))
    c.save(); c.translate(791, y); c.scale(sx * fit, 1); c.fillText(str.slice(0, count), 0, 0); c.restore()
  }
  show(.35, .52); write(text.meta, TEXT.meta, 403, 435, '600 36px "Segoe UI", KOpen, sans-serif', color.meta)
  const typed = Math.max(0, Math.floor((u - a.typing) * 18.5 * a.speed / 100 + 1))
  c.globalAlpha = fade; write(text.comment, TEXT.comment, 400, 512, '700 46px "Segoe UI", KOpen, sans-serif', color.comment, typed)
  const grow = 1 - (1 - clamp((u - .39) / .4)) ** 3
  if (grow > 0) box(791, 552, 569 * grow, 10, 5, color.line)

  const d = t - a.click
  const press = curve([[-.1, 1], [-.067, .988], [-.033, .932], [0, .907], [.033, .92], [.067, .95], [.1, .975], [.167, 1]], d)
  const open = 1 - (1 - clamp((u - .35) / .2)) ** 2
  c.save(); show(.3, .45)
  c.translate(960, 639); c.scale(press * (.9 + .1 * open), press * (.9 + .1 * open))
  box(-409, -43, 818, 86, 43, color.button)
  const wipe = clamp((d + .02) / .2)
  if (wipe > 0) {
    c.save(); c.clip()
    const half = wipe * 500
    const g = c.createLinearGradient(-half - 50, 0, half + 50, 0), edge = 50 / (half + 50)
    g.addColorStop(0, color.active + '00'); g.addColorStop(Math.min(.5, edge), color.active); g.addColorStop(Math.max(.5, 1 - edge), color.active); g.addColorStop(1, color.active + '00')
    c.fillStyle = g; c.fillRect(-half - 50, -43, 2 * half + 100, 86)
    c.globalAlpha *= .55 * wipe
    for (const [x, y, r, v] of [[-360, 62, 62, 14], [-150, 70, 55, -10], [90, 66, 60, 12], [330, 58, 58, -16], [-260, -78, 46, 9], [210, -76, 44, -8]])
      circle(x + v * d * 3, y, r, color.activeLight)
    c.restore()
  }
  const ink = d > .04 ? color.activeText : color.buttonText
  c.font = '400 66px KRusso, sans-serif'; c.fillStyle = ink
  const sx = 572 / c.measureText(TEXT.button).width
  const width = Math.min(c.measureText(text.button).width * sx, 640), left = -(width + 75) / 2
  c.fillText(text.button, left, 23, width)
  const ix = left + width + 53
  circle(ix, -1, 22, ink)
  c.beginPath(); c.moveTo(ix - 18, 9); c.lineTo(ix - 23, 22); c.lineTo(ix - 5, 19); c.fill()
  c.strokeStyle = d > .04 ? color.active : color.button; c.lineWidth = 6
  c.stroke(new Path2D(`M${ix - 11} -1h22M${ix} -12v22`))
  c.restore()

  const sweep = (d - .4) / .3
  if (shine && sweep > 0 && sweep < 1) {
    c.save(); c.globalAlpha = fade
    c.beginPath(); c.roundRect(509, 340, 902, 408, 32); c.clip()
    c.translate(420 + sweep * 1100, 544); c.rotate(.45)
    const g = c.createLinearGradient(-110, 0, 70, 0)
    g.addColorStop(0, color.shine + '00'); g.addColorStop(.62, color.shine + '55'); g.addColorStop(.75, color.shine + 'ee'); g.addColorStop(.85, color.shine + '44'); g.addColorStop(1, color.shine + '00')
    c.fillStyle = g; c.fillRect(-110, -300, 180, 600)
    c.restore()
  }
}

const render = (main: CanvasRenderingContext2D, s: State, img: HTMLImageElement, t: number) =>
  compose(main, s.alpha ? null : s.color.bg, s.fx, t, s.anim.duration, c => draw(c, { ...s, alpha: true }, img, t))

const NAMES: Record<keyof typeof COLOR, string> = { bg: 'Hintergrund', card: 'Karte', border: 'Rahmen', meta: 'Namenszeile', comment: 'Kommentar', line: 'Linie', avatarBg: 'Profilbild hinten', avatarFg: 'Profilbild Figur', button: 'Button', buttonText: 'Buttontext', active: 'Button geklickt', activeLight: 'Button Blasen', activeText: 'Text geklickt', shine: 'Glanz' }
const LABELS = { meta: 'Namenszeile', comment: 'Kommentar', button: 'Button' }
const SLIDERS = [['duration', 'Länge (s)', 3, 15, .1], ['typing', 'Tippen ab (s)', .3, 2, .01], ['speed', 'Tipptempo (%)', 40, 300, 5], ['click', 'Klick bei (s)', 1, 10, .01], ['float', 'Schweben (%)', 0, 300, 10], ['size', 'Größe (%)', 40, 160, 1]] as const

export function CommentCard({ preview = false }: { preview?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const rec = useRef<MediaRecorder | null>(null)
  const [s, setS] = useState(INITIAL)
  const [img, setImg] = useState(() => { return new Image() })
  const [tab, setTab] = useState('Inhalt')
  const [playing, setPlaying] = useState(true)
  const [now, setNow] = useState(0)
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [size, setSize] = useState('1920x1080')

  useEffect(() => {
    for (const [family, url, weight] of [['KRusso', russo, '400'], ['KOpen', semi, '600'], ['KOpen', bold, '700']])
      new FontFace(family, `url(${url})`, { weight }).load().then(f => (document.fonts as unknown as Set<FontFace>).add(f))
  }, [])

  useEffect(() => {
    let id = 0, last = performance.now()
    const tick = (stamp: number) => {
      if (playing) time.current += Math.max(0, stamp - last) / 1000
      last = stamp
      if (time.current > s.anim.duration) {
        if (rec.current) { rec.current.stop(); rec.current = null; time.current = s.anim.duration } else time.current = 0
      }
      render(canvas.current!.getContext('2d')!, s, img, time.current); setNow(time.current)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [s, img, playing])

  const restart = () => { time.current = 0; setPlaying(true) }
    const download = async () => {
    const types = s.alpha ? ['video/webm;codecs=vp9', 'video/webm'] : ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm']
    const type = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t))
    if (!type) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const el = canvas.current!
    ;[el.width, el.height] = size.split('x').map(Number)
    render(el.getContext('2d')!, s, img, 0)
    const stream = el.captureStream(60)
    const r = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12_000_000 })
    const parts: Blob[] = []
    r.ondataavailable = e => parts.push(e.data)
    r.onstop = () => {
      const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(parts, { type }))
      l.download = `comment-down-below.${type.includes('mp4') ? 'mp4' : 'webm'}`; l.click()
      el.width = 1920; el.height = 1080; setBusy(false)
    }
    setAsk(false); setBusy(true); restart(); rec.current = r; r.start()
  }

  const screen = <canvas ref={canvas} width={1920} height={1080} className={preview ? 'block w-full' : `mx-auto block max-h-[60vh] max-w-full rounded-2xl ${s.alpha ? 'checker' : ''}`} />
  if (preview) return screen
  const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white'
  const toggle = (key: 'alpha' | 'shine' | 'avatar', label: string) => <label className="flex items-center justify-between">{label}<input type="checkbox" className="switch" checked={s[key]} onChange={e => setS({ ...s, [key]: e.target.checked })} /></label>
  return <section className="space-y-4 py-6">
    <div className="panel flex flex-wrap items-center gap-3 px-5 py-3">
      <h1 className="title3d mr-auto text-3xl font-extrabold">Kommentar-Karte</h1>
      <button className="chip px-4" onClick={() => { setS(INITIAL); setImg(new Image()); restart() }}>Zurücksetzen</button>
      <button className="btn" disabled={busy} onClick={() => setAsk(true)}>{busy ? 'Nimmt auf…' : 'Exportieren'}</button>
    </div>
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <aside className="panel order-2 space-y-4 p-4 lg:order-1">
        <div className="grid grid-cols-3 gap-2">{['Inhalt', 'Animation', 'Design'].map(n => <button key={n} className={`chip text-sm ${tab === n ? 'chip-on' : ''}`} onClick={() => setTab(n)}>{n}</button>)}</div>
        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-2">
          {tab === 'Inhalt' && <>
            <label className="drop block">Profilbild ändern<input type="file" accept="image/*" className="sr-only" onChange={e => {
              const f = e.target.files?.[0]; if (!f) return
              const i = new Image(); i.onload = () => { setImg(i); setS(v => ({ ...v, avatar: true })) }; i.src = URL.createObjectURL(f) }} /></label>
            {(Object.keys(TEXT) as (keyof typeof TEXT)[]).map(k => <label key={k} className="block text-sm text-mist">{LABELS[k]}
              <input className={input} value={s.text[k]} onChange={e => setS({ ...s, text: { ...s.text, [k]: e.target.value } })} /></label>)}
          </>}
          {tab === 'Animation' && <>
            <FxControls fx={s.fx} onChange={fx => { setS({ ...s, fx }); restart() }} />
            {SLIDERS.map(([k, label, min, max, step]) => <label key={k} className="block text-sm text-mist">{label}: {s.anim[k]}
              <input type="range" className="slider" min={min} max={max} step={step} value={s.anim[k]} style={{ '--p': `${(s.anim[k] - min) / (max - min) * 100}%` } as React.CSSProperties} onChange={e => setS({ ...s, anim: { ...s.anim, [k]: +e.target.value } })} /></label>)}
            {toggle('shine', 'Glanz')}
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
