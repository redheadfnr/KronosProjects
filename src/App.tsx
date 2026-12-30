import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { SITE_NAME } from './config'
import { useAuth } from './lib/useAuth'
import { supabase } from './lib/supabase'
import { Animations, Manage } from './Studio'
import { useEffect, useState } from 'react'

function Logo() {
  return <svg viewBox="0 0 8 8" className="h-8 w-8" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#2fe083" d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1z" /><path fill="#b7ffd6" d="M2 2h2v1H3v1H2z" />
  </svg>
}

function Nav({ staff }: { staff: boolean }) {
  const { user, profile, login, logout } = useAuth()
  return <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-5">
    <Link to="/" className="flex items-center gap-3 font-pixel text-2xl"><Logo />{SITE_NAME}</Link>
    <nav><NavLink to="/animations" className={({ isActive }) =>
      `border-b-4 pb-1 font-semibold transition-colors hover:text-emerald ${isActive ? 'border-emerald' : 'border-transparent'}`}>Animationen</NavLink></nav>
    {staff && <Link to="/verwaltung" className="text-mist hover:text-emerald">Verwaltung</Link>}
    <div className="ml-auto flex items-center gap-3">
      {user ? <>
        {profile?.avatar_url && <img src={profile.avatar_url} alt="" className="h-10 w-10" />}
        <span className="max-w-[10rem] truncate font-semibold">{profile?.username ?? 'Angemeldet'}</span>
        <button onClick={logout} className="text-mist underline hover:text-white">Abmelden</button>
      </> : <button onClick={login} className="btn text-sm">Mit Discord anmelden</button>}
    </div>
  </header>
}

function Block({ className }: { className: string }) {
  return <div className={`cube ${className}`} aria-hidden="true">{[1, 2, 3, 4, 5, 6].map(i => <i key={i} />)}</div>
}

function Home() {
  return <section className="grid items-center gap-16 py-16 lg:min-h-[75vh] lg:grid-cols-[3fr_2fr]">
    <div>
      <h1 className="title3d font-pixel text-6xl leading-[1.05] sm:text-8xl">Bring Bewegung in deine Videos.</h1>
      <p className="my-10 max-w-xl text-lg text-mist sm:text-xl">Kostenlose Animations-Overlays für Minecraft-Creator. Vorlage wählen, deinen Text einsetzen und direkt im Browser ansehen.</p>
      <Link to="/animations" className="btn text-xl">Zu den Animationen</Link>
    </div>
    <div className="relative grid h-80 place-items-center [perspective:900px]">
      <div className="absolute h-64 w-64 rounded-full bg-emerald/30 blur-3xl" />
      <Block className="big" /><Block className="small left-2 top-2" /><Block className="small bottom-0 right-4" />
    </div>
  </section>
}

function Legal({ title, items }: { title: string; items: string[] }) {
  return <article className="max-w-2xl py-16">
    <h1 className="mb-10 font-pixel text-5xl">{title}</h1>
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
        <Route path="/animations" element={<Animations />} />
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
