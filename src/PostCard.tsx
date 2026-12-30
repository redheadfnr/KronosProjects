import { useEffect, useRef, useState } from 'react'

const START = {
  name: 'Kronos Projects', handle: '@kronos.projects', date: '30 Dezember 2026', text: 'Helft uns, damit wir euch helfen können!',
  replies: '24 replies', reposts: '310 reposts', likes: '2.1K likes', views: '88.5K views',
}
type Data = typeof START
const ANIM = { duration: 5.3, slide: 50, zoom: 3, fade: 0.4, alpha: false }
type Anim = typeof ANIM

// Maße aus dem Originalclip, Fläche 1920 x 1080
function draw(c: CanvasRenderingContext2D, d: Data, a: Anim, img: HTMLImageElement | null, t: number) {
  c.clearRect(0, 0, 1920, 1080)
  if (!a.alpha) {
    const bg = c.createLinearGradient(0, 300, 0, 1080)
    bg.addColorStop(0, '#000'); bg.addColorStop(1, '#1b1b1e')
    c.fillStyle = bg; c.fillRect(0, 0, 1920, 1080)
  }
  const fade = Math.max(a.fade, 0.01)
  const enter = 1 - Math.pow(1 - Math.min(t / fade, 1), 3)
  const scale = 1 + (a.zoom / 100) * (t / a.duration - 0.5)
  c.save()
  c.globalAlpha = Math.max(0, Math.min(enter, (a.duration - t) / fade))
  c.translate(960, 498 + a.slide * (1 - enter)); c.scale(scale, scale); c.translate(-880, -175)
  c.beginPath(); c.roundRect(0, 0, 1760, 350, 32)
  c.fillStyle = '#050505'; c.fill(); c.strokeStyle = '#242426'; c.lineWidth = 3; c.stroke()

  c.save(); c.beginPath(); c.arc(118, 118, 58, 0, Math.PI * 2); c.clip()
  c.fillStyle = '#2b7fd4'; c.fillRect(60, 60, 116, 116)
  if (img) {
    const s = Math.min(img.width, img.height)
    c.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 60, 60, 116, 116)
  }
  c.restore()

  const write = (text: string, x: number, y: number, size: number, color: string, max: number, weight = 400) => {
    c.font = `${weight} ${size}px "Segoe UI", Figtree, sans-serif`; c.fillStyle = color
    c.textBaseline = 'middle'; c.fillText(text, x, y, max)
    return Math.min(c.measureText(text).width, max)
  }
  const w = write(d.name, 213, 92, 37, '#fff', 700, 700)
  write(`${d.handle} · ${d.date}`, 213 + w + 14, 92, 35, '#68686c', 1500 - w)
  write(d.text, 213, 159, 43, '#e4e4e6', 1500)
  ;[d.replies, d.reposts, d.likes, d.views].forEach((s, i) => write(s, 213 + i * 371, 267, 33, '#68686c', 340))
  c.restore()
}

export function PostCard({ preview = false }: { preview?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const start = useRef(performance.now())
  const [data, setData] = useState(START)
  const [anim, setAnim] = useState(ANIM)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const c = canvas.current!.getContext('2d')!
    let id = 0
    const loop = (now: number) => {
      const t = (now - start.current) / 1000
      draw(c, data, anim, img, busy ? Math.min(t, anim.duration) : t % anim.duration)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [data, anim, img, busy])

  const download = () => {
    if (!window.MediaRecorder) return alert('Dein Browser kann nicht exportieren. Nutze Chrome.')
    const types = anim.alpha ? ['video/webm;codecs=vp9', 'video/webm'] : ['video/mp4', 'video/webm']
    const type = types.find(t => MediaRecorder.isTypeSupported(t))
    if (!type) return alert('Dieses Format kann dein Browser nicht. Nutze Chrome.')
    const stream = canvas.current!.captureStream(60)
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12_000_000 })
    const parts: Blob[] = []
    rec.ondataavailable = e => parts.push(e.data)
    rec.onstop = () => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob(parts, { type }))
      link.download = `kronos-post.${type.includes('mp4') ? 'mp4' : 'webm'}`
      link.click(); setBusy(false)
    }
    start.current = performance.now(); setBusy(true); rec.start()
    setTimeout(() => rec.stop(), anim.duration * 1000 + 100)
  }

  const labels: Record<keyof Data, string> = { name: 'Name', handle: 'Benutzername', date: 'Datum', text: 'Text', replies: 'Antworten', reposts: 'Reposts', likes: 'Likes', views: 'Views' }
  const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2'
  if (preview) return <canvas ref={canvas} width={1920} height={1080} className="block w-full" />
  return <section className="space-y-6 py-10">
    <h1 className="text-5xl font-extrabold tracking-tight">Post-Karte</h1>
    <canvas ref={canvas} width={1920} height={1080} className="stage w-full rounded-2xl" />
    <div className="panel grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
      <label className="text-sm text-mist sm:col-span-2 lg:col-span-4">Profilbild
        <input type="file" accept="image/*" className="mt-1 block w-full" onChange={e => {
          const f = e.target.files?.[0]; if (!f) return
          const i = new Image(); i.onload = () => setImg(i); i.src = URL.createObjectURL(f) }} /></label>
      {(Object.keys(labels) as (keyof Data)[]).map(k => <label key={k} className="text-sm text-mist">{labels[k]}
        <input className={`${input} text-white`} value={data[k]} onChange={e => setData({ ...data, [k]: e.target.value })} /></label>)}
      {([['duration', 'Dauer (Sekunden)', 2, 15, 0.1], ['slide', 'Einfliegen', 0, 400, 10], ['zoom', 'Zoom', 0, 20, 1], ['fade', 'Ein-/Ausblenden', 0, 1.5, 0.1]] as const).map(([k, label, min, max, step]) =>
        <label key={k} className="text-sm text-mist">{label}: {anim[k]}
          <input type="range" min={min} max={max} step={step} className="w-full accent-violet-400" value={anim[k]} onChange={e => setAnim({ ...anim, [k]: +e.target.value })} /></label>)}
      <label className="flex gap-2 sm:col-span-2"><input type="checkbox" checked={anim.alpha} onChange={e => setAnim({ ...anim, alpha: e.target.checked })} />Transparenter Hintergrund</label>
      <button className="btn sm:col-span-2" disabled={busy} onClick={download}>{busy ? 'Video wird aufgenommen…' : 'Video herunterladen'}</button>
    </div>
  </section>
}
