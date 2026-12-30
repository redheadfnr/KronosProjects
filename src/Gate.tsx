import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { useAuth } from './lib/useAuth'
import { PostCard } from './PostCard'
import { Animations } from './Studio'
import { PRESETS, PresetEditor, type Preset } from './Presets'

export function Gate() {
  const { login } = useAuth()
  const [access, setAccess] = useState<'loading' | 'out' | 'user' | 'staff'>(supabase ? 'loading' : 'out')
  const [open, setOpen] = useState(false)
  const [preset, setPreset] = useState<Preset | null>(null)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) return setAccess('out')
      // außerhalb des Auth-Callbacks abfragen, sonst blockiert Supabase
      setTimeout(async () => {
        const { data: role } = await supabase!.rpc('my_role')
        setAccess(role === 'admin' || role === 'editor' ? 'staff' : 'user')
      })
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (access === 'loading') return <p className="py-32 text-center text-mist">Lädt…</p>
  if (access !== 'staff') return <section className="grid min-h-[65vh] place-content-center justify-items-center gap-8 text-center">
    <h1 className="title3d text-[15vw] font-extrabold leading-none lg:text-[10rem]">COMING SOON</h1>
    <p className="text-lg text-mist sm:text-2xl">Bald kannst du hier Animationen bearbeiten und exportieren.</p>
    {access === 'out' && <button className="btn" onClick={login}>Mit Discord anmelden</button>}
  </section>

  if (preset) return <div>
    <button className="mt-6 text-violet-300 underline" onClick={() => setPreset(null)}>Zurück zu den Presets</button>
    <PresetEditor preset={preset} />
  </div>
  if (open) return <div>
    <button className="mt-6 text-violet-300 underline" onClick={() => setOpen(false)}>Zurück zu den Presets</button>
    <PostCard />
  </div>
  return <>
    <section className="py-10">
      <h1 className="mb-8 text-5xl font-extrabold tracking-tight">Animationen</h1>
      <div className="card max-w-2xl">
        <PostCard preview />
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <h2 className="text-2xl font-extrabold">Post-Karte</h2>
          <button className="btn" onClick={() => setOpen(true)}>Dieses Preset benutzen</button>
        </div>
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {PRESETS.map(p => <div key={p.id} className="card">
          <PresetEditor preset={p} preview />
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <h2 className="text-xl font-extrabold">{p.title}</h2>
            <button className="btn" onClick={() => setPreset(p)}>Dieses Preset benutzen</button>
          </div>
        </div>)}
      </div>
    </section>
    <Animations />
  </>
}
