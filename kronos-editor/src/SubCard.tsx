import { useEffect, useRef, useState } from 'react'
import logo from './assets/logo.png'
import regular from './assets/sora-latin-400-normal.woff2'
import bold from './assets/sora-latin-700-normal.woff2'
import sound from './assets/sound.m4a'
import { CARD, HAND } from './track'

for (const [url, weight] of [[regular, '400'], [bold, '700']]) new FontFace('Sora', `url(${url})`, { weight }).load().then(f => (document.fonts as unknown as Set<FontFace>).add(f)).catch(() => {})
import { compose, FxControls, FX_START, type Fx } from './fx'

const TEXT = { name: 'Kronos', subs: '??? subscribers', before: 'Abonnieren', after: 'Abonniert!' }
const COLOR = { card: '#171717', card2: '#000000', name: '#ffffff', subs: '#aaaaaa', button: '#ff3b38', beforeText: '#111111', afterText: '#ffffff', bg: '#00ff00', hand: '#141414', handLine: '#e4e4e4' }
const ANIM = { duration: 3.8, start: .3, speed: 100, click: 1.82, way: 100, float: 100, tilt: 100, size: 100 }
type State = { fx: Fx; text: typeof TEXT; color: typeof COLOR; anim: typeof ANIM; effect: string; cursor: boolean; sound: boolean; alpha: boolean }
const INITIAL: State = { fx: FX_START, text: TEXT, color: COLOR, anim: ANIM, effect: 'original', cursor: true, sound: true, alpha: false }
const clamp = (v: number) => Math.max(0, Math.min(1, v))

// Wert zwischen zwei vermessenen Bildern
function at(track: number[][], first: number, t: number) {
  const f = Math.max(0, Math.min(track.length - 1, t * 30 + 1 - first)), i = Math.floor(f), next = track[Math.min(i + 1, track.length - 1)]
  return track[i].map((v, n) => v + (next[n] - v) * (f - i))
}
const curve = (points: number[][], x: number) => {
  const i = points.findIndex(p => p[0] >= x)
  if (i < 1) return points[i === 0 ? 0 : points.length - 1][1]
  const [a, b] = [points[i - 1], points[i]]
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
}
const TILT = [[.3, 7], [.5, 7], [.7, 9], [.9, 12], [1.1, 13], [1.3, 14], [1.43, 16], [1.97, 16], [2.23, 15], [2.5, 12], [2.77, 9], [3.03, 5], [3.3, 2], [3.53, 0]]

// Videozeit -> Zeit im Original: Anfang und Ende behalten ihr Tempo, die Mitte wird gestreckt
function cardTime(t: number, a: typeof ANIM) {
  const u = .3 + (t - a.start) * a.speed / 100
  const end = a.duration - .6
  if (t >= end) return 3.8 - (a.duration - t)
  return u <= 1.5 ? u : 1.5 + (u - 1.5) * 1.7 / Math.max(.1, .3 + (end - a.start) * a.speed / 100 - 1.5)
}

const layer = document.createElement('canvas')

// Fläche 1920 x 1080
function draw(out: CanvasRenderingContext2D, { text, color, anim: a, effect, cursor, alpha, fx }: State, img: HTMLImageElement, t: number) {
  const W = out.canvas.width, H = out.canvas.height, k = Math.min(W / 1920, H / 1080), ox = (W - 1920 * k) / 2, oy = (H - 1080 * k) / 2
  out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = 1; out.filter = 'none'; out.clearRect(0, 0, W, H)
  if (!alpha) { out.fillStyle = color.bg; out.fillRect(0, 0, W, H) }
  let u = cardTime(t, a)
  if (fx.in !== 'original') u = Math.max(u, .9)
  if (fx.out !== 'original') u = Math.min(u, 3.2)
  const [mx, my, ms, ma] = at(CARD, 10, u)
  const fade = u < .3 ? 0 : ma
  const p = 1 - clamp(mx / 1003), off = mx * a.way / 100
  const dx = effect === 'original' ? off : effect === 'links' ? -off : 0
  const dy = effect === 'unten' ? off : effect === 'oben' ? -off : 0
  const scale = ms * a.size / 100 * (effect === 'pop' ? .6 + .4 * p + Math.sin(p * Math.PI) * .12 : 1)
  const x = 945 + dx, y = 523 + my * a.float / 100 + dy

  // Karte auf eigene Ebene zeichnen, danach perspektivisch kippen
  if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H }
  const c = layer.getContext('2d')!
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H)
  c.setTransform(k, 0, 0, k, ox, oy); c.translate(x, y); c.scale(scale, scale); c.translate(-945, -523)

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

  const d = t - a.click
  const press = curve([[-.15, 1], [-.07, .97], [.06, 1.02], [.2, 1]], d)
  c.save(); c.translate(1232, 524); c.scale(press, press)
  c.fillStyle = color.button; c.beginPath(); c.roundRect(-185, -53, 370, 106, 53); c.fill()
  const label = (s: string, fill: string, bell: number, size: number, opacity: number) => {
    if (opacity <= 0) return
    c.globalAlpha = opacity; c.font = `700 ${size}px Sora, sans-serif`
    const width = Math.min(c.measureText(s).width, 300 - bell), x = -(width + bell) / 2
    write(s, x + bell, 1, size, fill, width)
    if (bell) {
      c.strokeStyle = fill; c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'
      c.stroke(new Path2D(`M${x} 9c6-5 3-22 14-24 11 2 8 19 14 24z M${x + 9} 15q5 5 10 0`))
    }
  }
  label(text.before, color.beforeText, 0, 42, clamp(-d / .075))
  label(text.after, color.afterText, 52, 39, clamp((d + .02) / .085))
  c.restore()

  const px = ox + x * k, py = oy + y * k, tilt = curve(TILT, u) / 247 / 860 * a.tilt / 100
  out.globalAlpha = fade
  if (effect === 'blur' && p < 1) out.filter = `blur(${(1 - p) * 30 * k}px)`
  for (let sx = 0; sx < W; sx += 4) {
    const f = 1 - tilt * (sx + 2 - px) / (k * scale)
    out.drawImage(layer, sx, 0, 4, H, sx, py * (1 - f), 4, H * f)
  }
  out.filter = 'none'

  // Zeiger hängt am Klickzeitpunkt
  const h = t - (a.click - ANIM.click)
  if (cursor && h >= 25 / 30) {
    const [hx, hy, hs, ha] = at(HAND, 26, h)
    out.setTransform(k, 0, 0, k, ox, oy)
    out.translate(x + hx * a.size / 100, y + hy * a.size / 100); out.scale(hs * a.size / 100, hs * a.size / 100)
    out.globalAlpha = h < 1.5 ? Math.min(ha, fade) : fade
    const hand = new Path2D('M-3.3 3Q-3.3-.8 0-.8T3.3 3V18Q7 14.5 10.2 19Q14 16 17.3 21Q22 18 25.2 24.5V38Q24.5 51.5 12 52H7Q1 51.5-3 45L-12.5 31Q-15 26.5-10.5 26.5Q-7 27-3.3 31Z')
    out.shadowColor = 'rgba(0,0,0,.35)'; out.shadowBlur = 5 * k; out.shadowOffsetY = 2 * k
    out.strokeStyle = color.handLine; out.lineWidth = 3.4; out.lineJoin = 'round'; out.stroke(hand)
    out.shadowColor = 'transparent'; out.fillStyle = color.hand; out.fill(hand)
  }
}

// Originalton: Einflug an den Start, Klick und Glocke an den Klick gehängt
let audio: AudioContext | undefined, clip: Promise<AudioBuffer> | undefined, playingNow: AudioBufferSourceNode[] = []
async function playSound(a: typeof ANIM, target?: AudioNode) {
  audio ??= new AudioContext()
  await audio.resume()
  clip ??= fetch(sound).then(r => r.arrayBuffer()).then(b => audio!.decodeAudioData(b))
  const buffer = await clip
  return () => {
    playingNow.forEach(n => n.stop())
    const now = audio!.currentTime
    playingNow = [[0, 1.2, a.start - .3], [1.5, 2.3, a.click - .32]].map(([from, length, when]) => {
      const n = audio!.createBufferSource(); n.buffer = buffer; n.connect(target ?? audio!.destination)
      n.start(now + Math.max(0, when), from + Math.max(0, -when), length)
      return n
    })
  }
}

const render = (main: CanvasRenderingContext2D, s: State, img: HTMLImageElement, t: number) =>
  compose(main, s.alpha ? null : s.color.bg, s.fx, t, s.anim.duration, c => draw(c, { ...s, alpha: true }, img, t))

const NAMES: Record<string, string> = { name: 'Name', subs: 'Abonnentenzeile', before: 'Button vorher', after: 'Button nachher', hand: 'Zeiger', handLine: 'Zeigerrand', card: 'Karte links', card2: 'Karte rechts', button: 'Button', beforeText: 'Buttontext vorher', afterText: 'Buttontext nachher', bg: 'Hintergrund' }
const SLIDERS = [['duration', 'Länge (s)', 2.5, 15, .1], ['start', 'Start (s)', 0, 2, .05], ['speed', 'Einflugtempo (%)', 50, 200, 5], ['click', 'Klick bei (s)', 1.2, 10, .01], ['way', 'Einflugweg (%)', 0, 160, 5], ['float', 'Schweben (%)', 0, 300, 10], ['tilt', 'Neigung (%)', 0, 300, 10], ['size', 'Größe (%)', 40, 160, 1]] as const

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
      render(canvas.current!.getContext('2d')!, s, img, time.current); setNow(time.current)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [s, img, playing])

  const restart = () => { time.current = 0; setPlaying(true) }
  const replay = async () => { const play = s.sound ? await playSound(s.anim).catch(() => null) : null; restart(); play?.() }
  const download = async () => {
    const types = s.alpha ? ['video/webm;codecs=vp9,opus', 'video/webm'] : ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm']
    const type = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t))
    if (!type) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const el = canvas.current!
    ;[el.width, el.height] = size.split('x').map(Number)
    render(el.getContext('2d')!, s, img, 0)
    const stream = el.captureStream(30)
    let play: (() => void) | null = null
    if (s.sound) {
      audio ??= new AudioContext()
      const target = audio.createMediaStreamDestination()
      play = await playSound(s.anim, target).catch(() => null)
      if (play) stream.addTrack(target.stream.getAudioTracks()[0])
    }
    const r = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12_000_000 })
    const parts: Blob[] = []
    r.ondataavailable = e => parts.push(e.data)
    r.onstop = () => {
      const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(parts, { type }))
      l.download = `subscribe_click.${type.includes('mp4') ? 'mp4' : 'webm'}`; l.click()
      el.width = 1920; el.height = 1080; setBusy(false)
    }
    setAsk(false); setBusy(true); restart(); rec.current = r; r.start(); play?.()
  }

  const screen = <canvas ref={canvas} width={1920} height={1080} className={preview ? 'block w-full' : `mx-auto block max-h-[60vh] max-w-full rounded-2xl ${s.alpha ? 'checker' : ''}`} />
  if (preview) return screen
  const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white'
  const toggle = (key: 'alpha' | 'cursor' | 'sound', label: string) => <label className="flex items-center justify-between">{label}<input type="checkbox" className="switch" checked={s[key]} onChange={e => setS({ ...s, [key]: e.target.checked })} /></label>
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
            <FxControls fx={s.fx} onChange={fx => { setS({ ...s, fx }); restart() }} />
            {SLIDERS.map(([k, label, min, max, step]) => <label key={k} className="block text-sm text-mist">{label}: {s.anim[k]}
              <input type="range" className="slider" min={min} max={max} step={step} value={s.anim[k]} style={{ '--p': `${(s.anim[k] - min) / (max - min) * 100}%` } as React.CSSProperties} onChange={e => setS({ ...s, anim: { ...s.anim, [k]: +e.target.value } })} /></label>)}
            {toggle('cursor', 'Mauszeiger')}{toggle('sound', 'Ton')}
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
          <button className="chip px-5" disabled={busy} onClick={replay}>↺ Neu starten</button>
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
