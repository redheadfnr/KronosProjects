import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

type Field = { text: string; x: number; y: number; size: number; color: string }
type Clip = { id: string; name: string; path: string; fields: Field[] }
const input = 'w-full rounded-xl border border-white/15 bg-black px-3 py-2'
const url = (path: string) => supabase!.storage.from('clips').getPublicUrl(path).data.publicUrl

function useClips() {
  const [clips, setClips] = useState<Clip[]>([])
  const load = () => { supabase?.from('templates').select('*').order('created_at', { ascending: false }).then(({ data }) => setClips(data ?? [])) }
  useEffect(load, [])
  return { clips, load }
}

function Preview({ src, fields, onMove }: { src: string; fields: Field[]; onMove?: (i: number, x: number, y: number) => void }) {
  return <div className="stage relative overflow-hidden rounded-2xl" style={{ containerType: 'inline-size' }}>
    <video key={src} src={src} autoPlay loop muted playsInline className="block w-full" />
    {fields.map((f, i) => <span key={i} onPointerDown={onMove && (e => e.currentTarget.setPointerCapture(e.pointerId))}
      onPointerMove={onMove && (e => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        const r = e.currentTarget.parentElement!.getBoundingClientRect()
        const pct = (v: number) => Math.round(Math.min(100, Math.max(0, v * 100)))
        onMove(i, pct((e.clientX - r.left) / r.width), pct((e.clientY - r.top) / r.height))
      })} className={`${onMove ? 'cursor-move touch-none select-none outline-dashed outline-1 outline-violet-300 ' : ''}absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-extrabold`}
      style={{ left: `${f.x}%`, top: `${f.y}%`, fontSize: `${f.size}cqw`, color: f.color, textShadow: '.08em .08em 0 #000a' }}>{f.text}</span>)}
  </div>
}

// Video und Text zusammen aufnehmen
async function record(src: string, fields: Field[]) {
  const v = document.createElement('video')
  v.crossOrigin = 'anonymous'; v.muted = true; v.playsInline = true; v.src = src
  await new Promise((ok, fail) => { v.onloadeddata = ok; v.onerror = fail })
  const canvas = document.createElement('canvas')
  canvas.width = v.videoWidth; canvas.height = v.videoHeight
  const c = canvas.getContext('2d')!
  const types = src.endsWith('.webm') ? ['video/webm;codecs=vp9', 'video/webm'] : ['video/mp4', 'video/webm']
  const type = types.find(t => MediaRecorder.isTypeSupported(t))!
  const rec = new MediaRecorder(canvas.captureStream(60), { mimeType: type, videoBitsPerSecond: 12_000_000 })
  const parts: Blob[] = []
  rec.ondataavailable = e => parts.push(e.data)
  const done = new Promise(ok => { rec.onstop = ok })
  const frame = () => {
    c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(v, 0, 0)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const f of fields) {
      const size = f.size * canvas.width / 100
      const x = f.x * canvas.width / 100, y = f.y * canvas.height / 100
      c.font = `800 ${size}px Figtree, sans-serif`
      c.fillStyle = '#000a'; c.fillText(f.text, x + size * .08, y + size * .08)
      c.fillStyle = f.color; c.fillText(f.text, x, y)
    }
    if (!v.ended) requestAnimationFrame(frame); else rec.stop()
  }
  await v.play(); rec.start(); frame(); await done
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(parts, { type }))
  a.download = `kronos.${type.includes('mp4') ? 'mp4' : 'webm'}`
  a.click()
}

export function Animations() {
  const [busy, setBusy] = useState(false)
  const { clips } = useClips()
  const [active, setActive] = useState<Clip | null>(null)
  const set = (i: number, patch: Partial<Field>) => setActive(a => a && { ...a, fields: a.fields.map((f, n) => n === i ? { ...f, ...patch } : f) })
  if (!clips.length) return null
  return <section className="py-10">
    <h1 className="mb-8 font-extrabold tracking-tight text-5xl">Weitere Vorlagen</h1>
    {active && <div className="mb-12 grid gap-6 lg:grid-cols-[2fr_1fr]">
      <Preview src={url(active.path)} fields={active.fields} />
      <div className="space-y-4">{active.fields.map((f, i) => <div key={i} className="flex gap-2">
        <input aria-label={`Text ${i + 1}`} className={input} value={f.text} maxLength={40} onChange={e => set(i, { text: e.target.value })} />
        <input aria-label={`Farbe ${i + 1}`} type="color" className="h-11 w-14" value={f.color} onChange={e => set(i, { color: e.target.value })} />
      </div>)}<button className="btn" disabled={busy} onClick={async () => {
        setBusy(true)
        try { await record(url(active.path), active.fields) } catch { alert('Export fehlgeschlagen. Nutze am besten Chrome.') }
        setBusy(false)
      }}>{busy ? 'Video wird aufgenommen…' : 'Video herunterladen'}</button></div>
    </div>}
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{clips.map(c =>
      <button key={c.id} onClick={() => setActive(c)} className="card text-left">
        <Preview src={url(c.path)} fields={c.fields} /><span className="block p-4 font-semibold">{c.name}</span>
      </button>)}</div>
  </section>
}

type Person = { discord_id: string; username: string; avatar_url: string | null }

function PersonRow({ person, id }: { person?: Person; id: string }) {
  return <span className="flex min-w-0 items-center gap-3">
    {person?.avatar_url ? <img src={person.avatar_url} alt="" className="h-10 w-10 rounded-full" />
      : <span className="grid h-10 w-10 shrink-0 place-content-center rounded-full bg-white/10 font-bold">{person?.username[0] ?? '?'}</span>}
    <span className="min-w-0 text-left"><span className="block truncate font-semibold">{person?.username ?? 'Noch nie angemeldet'}</span><span className="block text-sm text-mist">{id}</span></span>
  </span>
}

export function Manage({ role }: { role: string }) {
  const { clips, load } = useClips()
  const [file, setFile] = useState<File | null>(null)
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [fields, setFields] = useState<Field[]>([{ text: 'Dein Text', x: 50, y: 50, size: 7, color: '#ffffff' }])
  const [editId, setEditId] = useState('')
  const [ids, setIds] = useState<string[]>([])
  const [newId, setNewId] = useState('')
  const [busy, setBusy] = useState(false)
  const [found, setFound] = useState<Person[]>([])
  const [known, setKnown] = useState<Record<string, Person>>({})
  const [searchError, setSearchError] = useState('')
  // Treffer zur Eingabe (ID oder Name) und Namen zu den vorhandenen Editoren
  useEffect(() => {
    if (role !== 'admin' || !supabase) return
    let stale = false
    setFound([])
    const timer = setTimeout(async () => {
      const { data, error } = await supabase!.rpc('search_users', { q: newId, ids })
      if (stale) return
      setSearchError(error ? error.message : '')
      const people: Person[] = data ?? []
      setKnown(k => ({ ...k, ...Object.fromEntries(people.map(x => [x.discord_id, x])) }))
      const q = newId.toLowerCase()
      setFound(q ? people.filter(x => x.discord_id.startsWith(q) || x.username.toLowerCase().includes(q)).slice(0, 8) : [])
    }, 250)
    return () => { stale = true; clearTimeout(timer) }
  }, [role, newId, ids])
  const validId = /^[0-9]{15,21}$/.test(newId)
  const loadIds = () => { if (role === 'admin') supabase?.from('editor_ids').select('discord_id').then(({ data, error }) => { if (error) alert(error.message); setIds(data?.map(d => d.discord_id) ?? []) }) }
  useEffect(loadIds, [role])
  const patch = (i: number, p: Partial<Field>) => setFields(all => all.map((f, n) => n === i ? { ...f, ...p } : f))
  const reset = () => { setEditId(''); setName(''); setFile(null); setSrc(''); setFields([{ text: 'Dein Text', x: 50, y: 50, size: 7, color: '#ffffff' }]) }
  const edit = (c: Clip) => { setEditId(c.id); setName(c.name); setFields(c.fields); setFile(null); setSrc(url(c.path)); scrollTo({ top: 0, behavior: 'smooth' }) }
  const rights = async (id: string, add: boolean) => {
    const table = supabase!.from('editor_ids')
    const { error } = add ? await table.insert({ discord_id: id }) : await table.delete().eq('discord_id', id)
    if (error) return alert('Nicht gespeichert: ' + error.message)
    setNewId(''); loadIds()
  }
  if (!supabase || (role !== 'admin' && role !== 'editor')) return <p className="py-20 text-mist">Kein Zugriff. Melde dich mit einem berechtigten Konto an.</p>

  const save = async () => {
    if ((!file && !editId) || !name.trim()) return alert('Bitte Clip und Namen wählen.')
    setBusy(true)
    let error: { message: string } | null = null
    const row: { name: string; fields: Field[]; path?: string } = { name, fields }
    if (file) {
      row.path = `${crypto.randomUUID()}.${file.name.split('.').pop()}`
      error = (await supabase!.storage.from('clips').upload(row.path, file)).error
    }
    if (!error) error = (editId ? await supabase!.from('templates').update(row).eq('id', editId) : await supabase!.from('templates').insert(row)).error
    setBusy(false)
    if (error) return alert(error.message)
    reset(); load()
  }
  const remove = async (c: Clip) => {
    if (!confirm(`„${c.name}“ löschen?`)) return
    const { error } = await supabase!.from('templates').delete().eq('id', c.id)
    if (!error) await supabase!.storage.from('clips').remove([c.path])
    load()
  }
  return <section className="space-y-10 py-10">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-5xl font-extrabold tracking-tight">{editId ? 'Vorlage bearbeiten' : 'Neue Vorlage'}</h1>
      {editId && <button className="btn" onClick={reset}>Neue Vorlage</button>}
    </div>
    <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <div>{src ? <><Preview src={src} fields={fields} onMove={(i, x, y) => patch(i, { x, y })} /><p className="mt-3 text-mist">Zieh den Text direkt an die gewünschte Stelle.</p></>
        : <div className="panel grid aspect-video place-content-center text-mist">Wähle rechts einen Clip aus.</div>}</div>
      <div className="panel space-y-3 p-5">
        <label className="block text-sm text-mist">{editId ? 'Clip ersetzen (optional)' : 'Clip (WebM oder MP4)'}
          <input key={editId} type="file" className="mt-1 block w-full" accept="video/webm,video/mp4" onChange={e => { const f = e.target.files?.[0]; if (f) { setFile(f); setSrc(URL.createObjectURL(f)) } }} /></label>
        <input className={input} placeholder="Name der Vorlage" value={name} onChange={e => setName(e.target.value)} />
        {fields.map((f, i) => <div key={i} className="space-y-2 border-t border-white/10 pt-3">
          <div className="flex gap-2"><input aria-label="Text" className={input} value={f.text} onChange={e => patch(i, { text: e.target.value })} />
            <input aria-label="Farbe" type="color" className="h-11 w-14" value={f.color} onChange={e => patch(i, { color: e.target.value })} /></div>
          <label className="flex items-center gap-3 text-sm">Größe<input type="range" min="2" max="20" className="flex-1 accent-violet-400" value={f.size} onChange={e => patch(i, { size: +e.target.value })} />
            <button className="text-red-400" onClick={() => setFields(fields.filter((_, n) => n !== i))}>Entfernen</button></label>
        </div>)}
        <button className="block text-violet-300 underline" onClick={() => setFields([...fields, { text: 'Neuer Text', x: 50, y: 70, size: 7, color: '#ffffff' }])}>Textfeld hinzufügen</button>
        <button className="btn" disabled={busy} onClick={save}>{busy ? 'Speichert…' : 'Speichern'}</button>
      </div>
    </div>
    <div>{clips.map(c => <div key={c.id} className="flex gap-4 border-b border-white/10 py-3"><span className="mr-auto">{c.name}</span>
      <button className="text-violet-300" onClick={() => edit(c)}>Bearbeiten</button><button className="text-red-400" onClick={() => remove(c)}>Löschen</button></div>)}</div>
    {role === 'admin' && <div className="panel space-y-3 p-5"><h2 className="text-3xl font-extrabold">Editor-Rechte</h2>
      <div className="flex gap-2"><input className={input} placeholder="Discord-ID oder Name" value={newId} onChange={e => setNewId(e.target.value.trimStart())} />
        <button className="btn whitespace-nowrap" disabled={!validId} onClick={() => rights(newId, true)}>Rechte geben</button></div>
      {searchError && <p className="text-red-400">Nutzersuche nicht verfügbar: {searchError}</p>}
      {validId ? <div className="rounded-xl border border-violet-400/50 p-3"><PersonRow id={newId} person={known[newId]} /></div>
        : found.map(x => <button key={x.discord_id} className="block w-full rounded-xl border border-white/15 p-3 hover:border-violet-300" onClick={() => setNewId(x.discord_id)}><PersonRow id={x.discord_id} person={x} /></button>)}
      {ids.map(id => <div key={id} className="flex items-center justify-between gap-3 border-t border-white/10 pt-3"><PersonRow id={id} person={known[id]} /><button className="text-red-400" onClick={() => rights(id, false)}>Entziehen</button></div>)}
    </div>}
  </section>
}
