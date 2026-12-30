import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { SITE_NAME } from './config'
import { useAuth } from './lib/useAuth'

function Logo() {
  return <svg viewBox="0 0 8 8" className="h-8 w-8" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#2fe083" d="M2 0h4v1h1v1h1v4H7v1H6v1H2V7H1V6H0V2h1V1h1z" /><path fill="#b7ffd6" d="M2 2h2v1H3v1H2z" />
  </svg>
}

function Nav() {
  const { user, profile, login, logout } = useAuth()
  return <header className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-5">
    <Link to="/" className="flex items-center gap-3 font-pixel text-2xl"><Logo />{SITE_NAME}</Link>
    <nav><NavLink to="/animations" className={({ isActive }) =>
      `border-b-4 pb-1 font-semibold transition-colors hover:text-emerald ${isActive ? 'border-emerald' : 'border-transparent'}`}>Animationen</NavLink></nav>
    <div className="ml-auto flex items-center gap-3">
      {user ? <>
        {profile?.avatar_url && <img src={profile.avatar_url} alt="" className="h-10 w-10" />}
        <span className="max-w-[10rem] truncate font-semibold">{profile?.username ?? 'Angemeldet'}</span>
        <button onClick={logout} className="text-mist underline hover:text-white">Abmelden</button>
      </> : <button onClick={login} className="btn text-sm">Mit Discord anmelden</button>}
    </div>
  </header>
}

function Home() {
  return <section className="py-20 sm:py-32">
    <h1 className="max-w-4xl font-pixel text-5xl leading-tight sm:text-7xl lg:text-8xl">Bring Bewegung in deine Videos.</h1>
    <p className="my-8 max-w-xl text-lg text-mist sm:text-xl">Ein kostenloses Tool für Minecraft-Creator. Bald passt du Animations-Overlays direkt im Browser an: Vorlage wählen, Text und Bilder ändern, exportieren.</p>
    <Link to="/animations" className="btn text-lg">Zu den Animationen</Link>
    <div className="relative mt-24 h-10" aria-hidden="true">
      <div className="absolute inset-x-0 top-4 h-2 bg-slab" />
      {[0, 25, 50, 75, 100].map(p => <span key={p} className="absolute top-3.5 h-3 w-3 rotate-45 bg-mist" style={{ left: `calc(${p}% - ${p * 0.12}px)` }} />)}
      <span className="head absolute top-0 h-10 w-10 border-4 border-b-8 border-emerald border-b-emerald/50 bg-emerald" />
    </div>
  </section>
}

function Animations() {
  return <section className="grid min-h-[65vh] place-content-center text-center">
    <h1 className="font-pixel text-[15vw] leading-none text-emerald lg:text-[10rem]" style={{ textShadow: '.06em .06em 0 #0e5c38' }}>COMING SOON</h1>
    <p className="mt-10 text-lg text-mist sm:text-2xl">Bald kannst du hier Animationen bearbeiten und exportieren.</p>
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
  return <div className="flex min-h-screen flex-col overflow-x-clip">
    <div className="blocks" />
    <Nav />
    <main key={pathname} className="page mx-auto w-full max-w-6xl flex-1 px-5">
      <Routes>
        <Route path="/animations" element={<Animations />} />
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
