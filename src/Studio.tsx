import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'

type Field = { text: string; x: number; y: number; size: number; color: string }
type Clip = { id: string; name: string; path: string; fields: Field[] }
const input = 'w-full border-2 border-slab bg-stone px-3 py-2'
const url = (path: string) => supabase!.storage.from('clips').getPublicUrl(path).data.publicUrl

function useClips() {
  const [clips, setClips] = useState<Clip[]>([])
  const load = () => { supabase?.from('templates').select('*').order('created_at', { ascending: false }).then(({ data }) => setClips(data ?? [])) }
  useEffect(load, [])
  return { clips, load }
}

function Preview({ src, fields }: { src: string; fields: Field[] }) {
  return <div className="checker relative overflow-hidden" style={{ containerType: 'inline-size' }}>
    <video key={src} src={src} autoPlay loop muted playsInline className="block w-full" />
    {fields.map((f, i) => <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-pixel"
      style={{ left: `${f.x}%`, top: `${f.y}%`, fontSize: `${f.size}cqw`, color: f.color, textShadow: '.08em .08em 0 #000a' }}>{f.text}</span>)}
  </div>
}

export function Animations() {
  const { clips } = useClips()
  const [active, setActive] = useState<Clip | null>(null)
  const set = (i: number, patch: Partial<Field>) => setActive(a => a && { ...a, fields: a.fields.map((f, n) => n === i ? { ...f, ...patch } : f) })
  if (!clips.length) return <section className="grid min-h-[65vh] place-content-center text-center">
    <h1 className="title3d font-pixel text-[15vw] leading-none lg:text-[10rem]">COMING SOON</h1>
    <p className="mt-10 text-lg text-mist sm:text-2xl">Bald kannst du hier Animationen bearbeiten und exportieren.</p>
  </section>
  return <section className="py-10">
    <h1 className="mb-8 font-pixel text-5xl">Animationen</h1>
    {active && <div className="mb-12 grid gap-6 lg:grid-cols-[2fr_1fr]">
      <Preview src={url(active.path)} fields={active.fields} />
      <div className="space-y-4">{active.fields.map((f, i) => <div key={i} className="flex gap-2">
        <input aria-label={`Text ${i + 1}`} className={input} value={f.text} maxLength={40} onChange={e => set(i, { text: e.target.value })} />
        <input aria-label={`Farbe ${i + 1}`} type="color" className="h-11 w-14" value={f.color} onChange={e => set(i, { color: e.target.value })} />
      </div>)}<p className="text-mist">Der Export als Video folgt bald.</p></div>
    </div>}
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{clips.map(c =>
      <button key={c.id} onClick={() => setActive(c)} className="card text-left">
        <Preview src={url(c.path)} fields={c.fields} /><span className="block p-4 font-semibold">{c.name}</span>
      </button>)}</div>
  </section>
}

export function Manage({ role }: { role: string }) {
  const { clips, load } = useClips()
  const [file, setFile] = useState<File | null>(null)
  const [src, setSrc] = useState('')
  const [name, setName] = useState('')
  const [fields, setFields] = useState<Field[]>([{ text: 'Dein Text', x: 50, y: 50, size: 7, color: '#ffffff' }])
  const [users, setUsers] = useState<{ id: string; username: string; discord_id: string; role: string }[]>([])
  const [busy, setBusy] = useState(false)
  const loadUsers = () => { if (role === 'admin') supabase?.rpc('list_users').then(({ data }) => setUsers(data ?? [])) }
  useEffect(loadUsers, [role])
  if (!supabase || (role !== 'admin' && role !== 'editor')) return <p className="py-20 text-mist">Kein Zugriff. Melde dich mit einem berechtigten Konto an.</p>

  const save = async () => {
    if (!file || !name.trim()) return alert('Bitte Clip und Namen wählen.')
    setBusy(true)
    const path = `${crypto.randomUUID()}.${file.name.split('.').pop()}`
    let error: { message: string } | null = (await supabase!.storage.from('clips').upload(path, file)).error
    if (!error) error = (await supabase!.from('templates').insert({ name, path, fields })).error
    setBusy(false)
    if (error) return alert(error.message)
    setName(''); setFile(null); setSrc(''); load()
  }
  const remove = async (c: Clip) => {
    if (!confirm(`„${c.name}“ löschen?`)) return
    const { error } = await supabase!.from('templates').delete().eq('id', c.id)
    if (!error) await supabase!.storage.from('clips').remove([c.path])
    load()
  }
  return <section className="space-y-10 py-10">
    <h1 className="font-pixel text-5xl">Verwaltung</h1>
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <input type="file" accept="video/webm,video/mp4" onChange={e => { const f = e.target.files?.[0]; if (f) { setFile(f); setSrc(URL.createObjectURL(f)) } }} />
        <input className={input} placeholder="Name der Vorlage" value={name} onChange={e => setName(e.target.value)} />
        {fields.map((f, i) => <div key={i} className="space-y-1 border-2 border-slab p-3">
          <input aria-label="Standardtext" className={input} value={f.text} onChange={e => setFields(fields.map((g, n) => n === i ? { ...g, text: e.target.value } : g))} />
          {([['x', 'Links/Rechts', 100], ['y', 'Oben/Unten', 100], ['size', 'Größe', 20]] as const).map(([k, label, max]) =>
            <label key={k} className="flex gap-3 text-sm"><span className="w-28">{label}</span>
              <input type="range" min="1" max={max} className="flex-1 accent-emerald" value={f[k]} onChange={e => setFields(fields.map((g, n) => n === i ? { ...g, [k]: +e.target.value } : g))} /></label>)}
        </div>)}
        <button className="text-emerald underline" onClick={() => setFields([...fields, { ...fields[0], text: 'Neuer Text', y: 70 }])}>Textfeld hinzufügen</button><br />
        <button className="btn" disabled={busy} onClick={save}>{busy ? 'Lädt hoch…' : 'Vorlage speichern'}</button>
      </div>
      {src && <Preview src={src} fields={fields} />}
    </div>
    {clips.map(c => <div key={c.id} className="flex justify-between border-b border-slab py-2">{c.name}<button className="text-red-400" onClick={() => remove(c)}>Löschen</button></div>)}
    {role === 'admin' && <div><h2 className="mb-3 font-pixel text-3xl">Rechte</h2>
      {users.map(u => <div key={u.id} className="flex flex-wrap items-center gap-3 border-b border-slab py-2">
        <span className="font-semibold">{u.username}</span><span className="text-sm text-mist">{u.discord_id}</span>
        {u.discord_id !== '1488091352804888626' && <button className="ml-auto text-emerald underline" onClick={async () => {
          const { error } = await supabase!.rpc('set_role', { target: u.id, new_role: u.role === 'editor' ? 'user' : 'editor' })
          if (error) alert(error.message); loadUsers() }}>{u.role === 'editor' ? 'Editor-Rechte entziehen' : 'Zum Editor machen'}</button>}
      </div>)}</div>}
  </section>
}
