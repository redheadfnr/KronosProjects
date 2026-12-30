import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { SITE_NAME } from './config'
import { useAuth } from './lib/useAuth'
import { supabase } from './lib/supabase'
import { Manage } from './Studio'
import { Gate } from './Gate'
import { useEffect, useState } from 'react'

function Logo() {
  return <svg viewBox="0 0 8 8" className="h-8 w-8" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#c4a1ff" d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1z" /><path fill="#a8ece8" d="M2 2h2v1H3v1H2z" />
  </svg>
}

function Nav({ staff }: { staff: boolean }) {
  const { user, profile, login, logout } = useAuth()
  return <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-5">
    <Link to="/" className="flex items-center gap-3 font-extrabold tracking-tight text-2xl"><Logo />{SITE_NAME}</Link>
    <nav><NavLink to="/animations" className={({ isActive }) =>
      `border-b-4 pb-1 font-semibold transition-colors hover:text-violet-300 ${isActive ? 'border-violet-300' : 'border-transparent'}`}>Animationen</NavLink></nav>
    {staff && <Link to="/verwaltung" className="rounded-full border border-violet-300 px-4 py-1 font-semibold">Editor</Link>}
    <div className="ml-auto flex items-center gap-3">
      {user ? <>
        {profile?.avatar_url && <img src={profile.avatar_url} alt="" className="h-10 w-10" />}
        <span className="max-w-[10rem] truncate font-semibold">{profile?.username ?? 'Angemeldet'}</span>
        <button onClick={logout} className="text-mist underline hover:text-white">Abmelden</button>
      </> : <button onClick={login} className="btn text-sm">Mit Discord anmelden</button>}
    </div>
  </header>
}

function Blob({ x, y, s, d }: { x: number; y: number; s: number; d: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}><g className="float" style={{ animationDelay: `${d}s` }} strokeLinejoin="round" strokeWidth="22">
    <path d="M0-60 52-30 0 0-52-30Z" fill="#a8ece8" stroke="#a8ece8" />
    <path d="M-52-30 0 0V60L-52 30Z" fill="url(#a)" stroke="url(#a)" />
    <path d="M52-30 0 0V60L52 30Z" fill="url(#b)" stroke="url(#b)" />
  </g></g>
}

function Home() {
  return <><section className="flex min-h-[85vh] flex-col items-center justify-center py-8 text-center">
    <svg viewBox="0 0 500 240" className="w-full max-w-xl" aria-hidden="true">
      <defs>
        <linearGradient id="a" x2="1" y2="1"><stop stopColor="#8fdde0" /><stop offset="1" stopColor="#9d7cf0" /></linearGradient>
        <linearGradient id="b" y2="1"><stop stopColor="#8aa8ee" /><stop offset="1" stopColor="#8a0fe0" /></linearGradient>
      </defs>
      <Blob x={130} y={105} s={1.1} d={0} /><Blob x={255} y={145} s={1.25} d={-2} /><Blob x={380} y={90} s={0.9} d={-4} />
    </svg>
    <h1 className="text-6xl leading-[.95] tracking-tight sm:text-8xl lg:text-9xl">Overlays<br />für <b className="font-extrabold text-violet-300">Creator</b></h1>
    <p className="my-8 max-w-xl text-lg text-mist">Kostenlose Minecraft-Animationen. Vorlage wählen, deinen Text einsetzen, direkt im Browser ansehen.</p>
    <Link to="/animations" className="btn text-lg">Zu den Animationen</Link>
  </section>
  <div className="ticker" aria-hidden="true"><div>{[0, 1].map(i => <span key={i}>Post-Karten ✦ Overlays ✦ Eigene Texte ✦ Transparent ✦ Bis 4K ✦&nbsp;</span>)}</div></div>
  <div className="space-y-6 py-24">
    <h2 className="reveal text-5xl font-extrabold tracking-tight sm:text-7xl">So geht’s</h2>
    {[['Preset wählen', 'Schau dir die Vorschau an und öffne den Editor.'], ['Anpassen', 'Setze Profilbild, Texte, Zahlen und Bewegung.'], ['Herunterladen', 'Wähle Größe und Hintergrund und speichere dein Video.']].map(([t, d], i) =>
      <div key={t} className="reveal panel flex gap-6 p-8"><b className="title3d text-6xl">{i + 1}</b><div><h3 className="text-3xl font-extrabold">{t}</h3><p className="mt-2 text-mist">{d}</p></div></div>)}
    <div className="reveal py-16 text-center"><Link to="/animations" className="btn text-xl">Zu den Animationen</Link></div>
  </div></>
}

function Legal({ title, items }: { title: string; items: string[] }) {
  return <article className="max-w-2xl py-16">
    <h1 className="mb-10 font-extrabold tracking-tight text-5xl">{title}</h1>
    {items.map(i => <section key={i} className="mb-8"><h2 className="text-xl font-semibold">{i}</h2><p className="text-mist">[Platzhalter: bitte ausfüllen]</p></section>)}
  </article>
}

export default function App() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const [role, setRole] = useState('user')
  useEffect(() => {
    setRole('user')
    if (user) supabase?.rpc('my_role').then(({ data }) => setRole(data ?? 'user'))
  }, [user?.id])
  return <div className="flex min-h-screen flex-col overflow-x-clip">
    <div className="blocks" />
    <Nav staff={role !== 'user'} />
    <main key={pathname} className="page mx-auto w-full max-w-6xl flex-1 px-5">
      <Routes>
        <Route path="/animations" element={<Gate />} />
        <Route path="/verwaltung" element={<Manage role={role} />} />
        <Route path="/impressum" element={<Legal title="Impressum" items={['Anbieter (Name und Anschrift)', 'Kontakt', 'Verantwortlich für den Inhalt']} />} />
        <Route path="/datenschutz" element={<Legal title="Datenschutz" items={['Verantwortliche Stelle', 'Hosting (Cloudflare)', 'Login und Datenbank (Discord, Supabase)', 'Deine Rechte']} />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </main>
    <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-6 px-5 py-8 text-sm text-mist">
      <Link to="/impressum">Impressum</Link><Link to="/datenschutz">Datenschutz</Link>
      <span className="ml-auto">Kein offizielles Minecraft-Produkt. Nicht mit Mojang oder Microsoft verbunden.</span>
    </footer>
  </div>
}
