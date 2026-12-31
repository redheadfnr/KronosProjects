import { useEffect, useRef, useState } from 'react'
import logo from './assets/logo.png'
import hanken from './assets/hanken-grotesk-latin-700-normal.woff2'
import inter from './assets/inter-latin-400-normal.woff2'
import sound from './assets/discord.m4a'
import { TRACK } from './discordTrack'
import { compose, FxControls, FX_START, type Fx } from './fx'

const TEXT = { name: 'Kronos Projects', online: '9 Online', members: '23 Members', before: 'Join', after: 'Joined' }
const COLOR = { bg: '#00ff00', card: '#1e1f22', banner: '#4392ec', iconBg: '#5865f2', iconFg: '#ffffff', name: '#f2f3f5', stats: '#dbdee1', onlineDot: '#23a55a', memberDot: '#b5bac1', button: '#23a35a', buttonText: '#ffffff', shine: '#ffffff' }
const ANIM = { duration: 3, click: 1.6, size: 100 }
type Pics = { banner?: HTMLImageElement; icon?: HTMLImageElement; logo?: HTMLImageElement }
type State = { fx: Fx; text: typeof TEXT; color: typeof COLOR; anim: typeof ANIM; shine: boolean; sound: boolean; alpha: boolean }
const INITIAL: State = { fx: FX_START, text: TEXT, color: COLOR, anim: ANIM, shine: true, sound: true, alpha: false }
const picture = (src: string) => { const i = new Image(); i.src = src; return i }

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const curve = (points: number[][], x: number) => {
  const i = points.findIndex(p => p[0] >= x)
  if (i < 1) return points[i === 0 ? 0 : points.length - 1][1]
  const [a, b] = [points[i - 1], points[i]]
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
}

// Bild formatfüllend zuschneiden
function cover(c: CanvasRenderingContext2D, i: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / i.width, h / i.height)
  c.drawImage(i, (i.width - w / s) / 2, (i.height - h / s) / 2, w / s, h / s, x, y, w, h)
}

function draw(c: CanvasRenderingContext2D, { text, color, anim: a, shine, alpha, fx }: State, pics: Pics, t: number) {
  const W = c.canvas.width, H = c.canvas.height, k = Math.min(W / 1920, H / 1080)
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H)
  // Anfang und Ende behalten ihr Tempo, die Mitte wird gestreckt
  let u = t <= 2.4 ? t : t >= a.duration - .45 ? 3 - (a.duration - t) : 2.4 + (t - 2.4) * .15 / Math.max(.01, a.duration - 2.85)
  if (fx.in !== 'original') u = Math.max(u, .65)
  if (fx.out !== 'original') u = Math.min(u, 2.5)
  const f = Math.max(0, Math.min(TRACK.length - 1, u * 60)), i = Math.floor(f), n = TRACK[Math.min(i + 1, TRACK.length - 1)]
  const [s, fade] = TRACK[i].map((v, j) => v + (n[j] - v) * (f - i))
  const scale = s * a.size / 100, d = t - a.click
  c.setTransform(k, 0, 0, k, (W - 1920 * k) / 2, (H - 1080 * k) / 2)
  c.translate(960, 540); c.scale(scale, scale); c.translate(-960, -540);

  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill()
  }
  c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 60 * k; c.shadowOffsetY = 22 * k
  box(516, 206, 888, 668, 40, color.card)
  c.shadowColor = 'transparent'
  c.save(); c.clip()
  c.fillStyle = color.banner; c.fillRect(516, 206, 888, 254)
  if (pics.banner?.width) cover(c, pics.banner, 516, 206, 888, 254)
  c.restore()
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke()

  // Icon dreht sich beim Klick zum Logo
  const flip = curve([[-.22, 1], [-.17, .84], [-.12, .45], [-.075, .02], [0, .62], [.05, .92], [.1, 1]], d)
  c.save(); c.translate(667, 464); c.scale(flip, 1)
  box(-111, -111, 222, 222, 52, color.card)
  box(-103, -103, 206, 206, 44, color.iconBg); c.clip()
  const image = d < -.075 ? pics.icon : pics.logo
  if (image?.width) cover(c, image, -103, -103, 206, 206)
  else {
    box(-51, -33, 102, 66, 16, color.iconFg)
    c.beginPath(); c.moveTo(-26, 28); c.lineTo(-26, 50); c.lineTo(2, 28); c.fill()
    for (const x of [-19, 0, 19]) box(x - 8, -9, 16, 16, 8, color.iconBg)
  }
  c.restore()

  const write = (str: string, x: number, y: number, font: string, fill: string, max: number) => {
    c.font = font; c.fillStyle = fill; c.fillText(str, x, y, max); return Math.min(c.measureText(str).width, max)
  }
  write(text.name, 564, 637, '700 57px KHanken, sans-serif', color.name, 790)
  box(563, 667, 16, 16, 8, color.onlineDot)
  const end = 590 + write(text.online, 590, 686, '400 34px KInter, sans-serif', color.stats, 330)
  box(end + 27, 667, 16, 16, 8, color.memberDot)
  write(text.members, end + 54, 686, '400 34px KInter, sans-serif', color.stats, 360)

  const press = curve([[-.03, 1], [.03, .968], [.1, .99], [.17, 1]], d)
  c.translate(960, 780); c.scale(press, press)
  box(-396, -53, 792, 107, 20, color.button)
  c.save(); c.clip()
  c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-396, 49, 792, 5)
  const sweep = (d - .06) / .56
  if (shine && sweep > 0 && sweep < 1) {
    c.translate(-470 + sweep * 940, 0); c.rotate(.45)
    const g = c.createLinearGradient(-75, 0, 75, 0)
    g.addColorStop(0, color.shine + '00'); g.addColorStop(.5, color.shine + '66'); g.addColorStop(1, color.shine + '00')
    c.fillStyle = g; c.fillRect(-75, -160, 150, 320)
  }
  c.restore()
  c.textAlign = 'center'
  write(d < -.03 ? text.before : text.after, 0, 14, '700 40px KHanken, sans-serif', color.buttonText, 740)
  c.textAlign = 'left'

  // Ganze Karte gemeinsam ausblenden, danach den Hintergrund dahinterlegen
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.fillStyle = `rgba(0,0,0,${fade})`; c.fillRect(0, 0, W, H)
  c.globalCompositeOperation = 'destination-over'; c.fillStyle = color.bg; if (!alpha) c.fillRect(0, 0, W, H)
  c.globalCompositeOperation = 'source-over'
}

// Originalton: Einflug, Klick und Ausblenden
let audio: AudioContext | undefined, clip: Promise<AudioBuffer> | undefined, playingNow: AudioBufferSourceNode[] = []
async function playSound(a: typeof ANIM, target?: AudioNode) {
  audio ??= new AudioContext()
  await audio.resume()
  clip ??= fetch(sound).then(r => r.arrayBuffer()).then(b => audio!.decodeAudioData(b))
  const buffer = await clip
  return () => {
    playingNow.forEach(n => n.stop())
    const now = audio!.currentTime
    playingNow = [[0, .7, 0], [1.25, .85, a.click - .35], [2.45, .55, a.duration - .55]].map(([from, length, when]) => {
      const n = audio!.createBufferSource(); n.buffer = buffer; n.connect(target ?? audio!.destination)
      n.start(now + Math.max(0, when), from, length)
      return n
    })
  }
}

const NAMES: Record<keyof typeof COLOR, string> = { bg: 'Hintergrund', card: 'Karte', banner: 'Banner', iconBg: 'Icon hinten', iconFg: 'Icon Zeichen', name: 'Servername', stats: 'Zahlen', onlineDot: 'Online-Punkt', memberDot: 'Mitglieder-Punkt', button: 'Button', buttonText: 'Buttontext', shine: 'Glanz' }
const LABELS = { name: 'Servername', online: 'Online', members: 'Mitglieder', before: 'Button vorher', after: 'Button nachher' }
const SLIDERS = [['duration', 'Länge (s)', 3, 15, .1], ['click', 'Klick bei (s)', .8, 10, .05], ['size', 'Größe (%)', 40, 150, 1]] as const

const render = (main: CanvasRenderingContext2D, s: State, img: Pics, t: number) =>
  compose(main, s.alpha ? null : s.color.bg, s.fx, t, s.anim.duration, c => draw(c, { ...s, alpha: true }, img, t))

export function DiscordCard({ preview = false }: { preview?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const rec = useRef<MediaRecorder | null>(null)
  const [s, setS] = useState(INITIAL)
  const [img, setImg] = useState<Pics>(() => ({ logo: picture(logo) }))
  const [tab, setTab] = useState('Inhalt')
  const [playing, setPlaying] = useState(true)
  const [now, setNow] = useState(0)
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [size, setSize] = useState('1920x1080')

  useEffect(() => {
    for (const [family, url, weight] of [['KHanken', hanken, '700'], ['KInter', inter, '400']])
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
    const replay = async () => { const play = s.sound ? await playSound(s.anim).catch(() => null) : null; restart(); play?.() }
  const download = async () => {
    const types = s.alpha ? ['video/webm;codecs=vp9,opus', 'video/webm'] : ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm']
    const type = window.MediaRecorder && types.find(t => MediaRecorder.isTypeSupported(t))
    if (!type) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const el = canvas.current!
    ;[el.width, el.height] = size.split('x').map(Number)
    render(el.getContext('2d')!, s, img, 0)
    const stream = el.captureStream(60)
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
      l.download = `discord-server-join.${type.includes('mp4') ? 'mp4' : 'webm'}`; l.click()
      el.width = 1920; el.height = 1080; setBusy(false)
    }
    setAsk(false); setBusy(true); restart(); rec.current = r; r.start(); play?.()
  }

  const screen = <canvas ref={canvas} width={1920} height={1080} className={preview ? 'block w-full' : `mx-auto block max-h-[60vh] max-w-full rounded-2xl ${s.alpha ? 'checker' : ''}`} />
  if (preview) return screen
  const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white'
  const toggle = (key: 'alpha' | 'shine' | 'sound', label: string) => <label className="flex items-center justify-between">{label}<input type="checkbox" className="switch" checked={s[key]} onChange={e => setS({ ...s, [key]: e.target.checked })} /></label>
  return <section className="space-y-4 py-6">
    <div className="panel flex flex-wrap items-center gap-3 px-5 py-3">
      <h1 className="title3d mr-auto text-3xl font-extrabold">Discord-Beitritt</h1>
      <button className="chip px-4" onClick={() => { setS(INITIAL); setImg({ logo: picture(logo) }); restart() }}>Zurücksetzen</button>
      <button className="btn" disabled={busy} onClick={() => setAsk(true)}>{busy ? 'Nimmt auf…' : 'Exportieren'}</button>
    </div>
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <aside className="panel order-2 space-y-4 p-4 lg:order-1">
        <div className="grid grid-cols-3 gap-2">{['Inhalt', 'Animation', 'Design'].map(n => <button key={n} className={`chip text-sm ${tab === n ? 'chip-on' : ''}`} onClick={() => setTab(n)}>{n}</button>)}</div>
        <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-2">
          {tab === 'Inhalt' && <>
            {([['logo', 'Logo ändern'], ['icon', 'Icon vor dem Klick'], ['banner', 'Banner-Bild']] as const).map(([key, label]) => <label key={key} className="drop block">{label}<input type="file" accept="image/*" className="sr-only" onChange={e => {
              const f = e.target.files?.[0]; if (!f) return
              const i = new Image(); i.onload = () => setImg(v => ({ ...v, [key]: i })); i.src = URL.createObjectURL(f) }} /></label>)}
            {(Object.keys(TEXT) as (keyof typeof TEXT)[]).map(k => <label key={k} className="block text-sm text-mist">{LABELS[k]}
              <input className={input} value={s.text[k]} onChange={e => setS({ ...s, text: { ...s.text, [k]: e.target.value } })} /></label>)}
          </>}
          {tab === 'Animation' && <>
            <FxControls fx={s.fx} onChange={fx => { setS({ ...s, fx }); restart() }} />
            {SLIDERS.map(([k, label, min, max, step]) => <label key={k} className="block text-sm text-mist">{label}: {s.anim[k]}
              <input type="range" className="slider" min={min} max={max} step={step} value={s.anim[k]} style={{ '--p': `${(s.anim[k] - min) / (max - min) * 100}%` } as React.CSSProperties} onChange={e => setS({ ...s, anim: { ...s.anim, [k]: +e.target.value } })} /></label>)}
            {toggle('shine', 'Glanz')}{toggle('sound', 'Ton')}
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
