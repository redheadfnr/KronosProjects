// Ein- und Ausblend-Animationen für alle Karten
export const FX = [['original', 'Wie im Video'], ['fade', 'Einblenden'], ['blur', 'Blur'], ['pop', 'Pop'], ['zoom', 'Zoom'], ['links', 'Von links'], ['rechts', 'Von rechts'], ['oben', 'Von oben'], ['unten', 'Von unten'], ['drehen', 'Drehen'], ['flip', 'Flip']] as const
export const FX_START = { in: 'original', out: 'original', inTime: .6, outTime: .45 }
export type Fx = typeof FX_START

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const layer = document.createElement('canvas')

export function compose(main: CanvasRenderingContext2D, bg: string | null, fx: Fx, t: number, duration: number, paint: (c: CanvasRenderingContext2D) => void) {
  const W = main.canvas.width, H = main.canvas.height, k = Math.min(W / 1920, H / 1080)
  if (layer.width !== W || layer.height !== H) { layer.width = W; layer.height = H }
  const pc = layer.getContext('2d')!
  pc.save(); paint(pc); pc.restore()
  main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.filter = 'none'; main.clearRect(0, 0, W, H)
  if (bg) { main.fillStyle = bg; main.fillRect(0, 0, W, H) }
  const pin = clamp(t / fx.inTime), pout = clamp((duration - t) / fx.outTime)
  const [name, p] = fx.in !== 'original' && pin < 1 ? [fx.in, pin] : fx.out !== 'original' && pout < 1 ? [fx.out, pout] : ['original', 1]
  const e = 1 - (1 - p) ** 3, q = 1 - e
  main.save(); main.translate(W / 2, H / 2)
  if (name !== 'original') main.globalAlpha = name === 'fade' || name === 'blur' ? p : clamp(p * 3)
  if (name === 'blur') main.filter = `blur(${q * 45 * k}px)`
  if (name === 'pop') { const s = .5 + .5 * e + Math.sin(p * Math.PI) * .12; main.scale(s, s) }
  if (name === 'zoom') main.scale(1 + q * .8, 1 + q * .8)
  if (name === 'links') main.translate(-q * W, 0)
  if (name === 'rechts') main.translate(q * W, 0)
  if (name === 'oben') main.translate(0, -q * H)
  if (name === 'unten') main.translate(0, q * H)
  if (name === 'drehen') { main.rotate(-q * 1.2); main.scale(e, e) }
  if (name === 'flip') main.scale(Math.max(.01, e), 1)
  main.drawImage(layer, -W / 2, -H / 2)
  main.restore()
}

export function FxControls({ fx, onChange }: { fx: Fx; onChange: (fx: Fx) => void }) {
  const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-white'
  return <>{([['in', 'inTime', 'Animation rein'], ['out', 'outTime', 'Animation raus']] as const).map(([key, time, label]) => <div key={key} className="space-y-2">
    <label className="block text-sm text-mist">{label}<select className={input} value={fx[key]} onChange={e => onChange({ ...fx, [key]: e.target.value })}>
      {FX.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
    {fx[key] !== 'original' && <label className="block text-sm text-mist">Dauer: {fx[time]} s
      <input type="range" className="slider" min=".2" max="1.5" step=".05" value={fx[time]} onChange={e => onChange({ ...fx, [time]: +e.target.value })} /></label>}
  </div>)}</>
}
