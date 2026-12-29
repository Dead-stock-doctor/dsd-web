import { useEffect, useState } from 'react'
import { Backdrop, PHOTO_CREDIT } from '../Backdrop'
import { Logo } from '../Logo'
import { RouterLink } from '../RouterLink'
import { CLIENTS } from './clients'
import { useReveal } from './reveal'
import { Shelf } from './Shelf'
import { Story } from './Story'
import { Team } from './Team'
import { TryRules } from './TryRules'
import './home.css'

const TAGLINE = 'Bust the rot, not the budget'

const SECTIONS = [
  { href: '#story', label: 'The story' },
  { href: '#rules', label: 'Price rules' },
  { href: '#learning', label: 'Learning' },
  { href: '#team', label: 'Team' },
  { href: '#about', label: 'About' },
]

const RULES = [
  { value: '30%', text: 'The deepest cut that can go live without a manager' },
  { value: '50%', text: 'The deepest cut anyone can propose' },
  { value: '6 hours', text: 'How close to expiry a price may drop below cost' },
]

const REPLAY = [
  { label: 'What the store did: 10% off', units: 28, price: 54 },
  { label: 'What the replay found: 30% off', units: 40, price: 42 },
].map((row) => ({ ...row, earned: row.units * row.price }))
const BEST = Math.max(...REPLAY.map((row) => row.earned))
const inr = (value: number) => `₹${value.toLocaleString('en-IN')}`

function Nav() {
  const [isScrolled, setIsScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header className="nav" data-scrolled={isScrolled}>
      <div className="wrap">
        <RouterLink className="brand" href="/"><Logo height={48} /></RouterLink>
        <nav aria-label="Sections">
          {SECTIONS.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <RouterLink className="cta small" href="/login">Sign in</RouterLink>
      </div>
    </header>
  )
}

/** The strip moves by exactly one copy, so the loop has no seam; four of them fill the widest screens. */
const COPIES = [0, 1, 2, 3]

function Clients() {
  return (
    <section className="clients" aria-labelledby="clients-title">
      <div className="wrap">
        <h2 id="clients-title">Built for stores that sell fresh</h2>
      </div>
      <div className="marquee">
        <div className="strip">
          {COPIES.map((copy) => (
            <ul key={copy} aria-hidden={copy > 0}>
              {CLIENTS.map(({ name, icon: ClientIcon }) => (
                <li key={name}><ClientIcon size={28} strokeWidth={1.75} aria-hidden /> {name}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Home() {
  useReveal()
  return (
    <div className="home">
      <Nav />
      <main>
        <section className="hero">
          <Backdrop photo="harvest" />
          <div className="wrap">
            <div className="hero-copy">
              <h1>{TAGLINE}</h1>
              <p>
                RotBusters.ai spots fresh food that is running out of time, finds a price that will
                move it, and checks with a manager before any big cut.
              </p>
              <div className="actions">
                <RouterLink className="cta" href="/today">Open dashboard</RouterLink>
                <RouterLink className="cta quiet" href="/shop">Shop fresh food</RouterLink>
                <RouterLink className="cta quiet" href="/business">Buy for a business</RouterLink>
              </div>
            </div>
            <Shelf />
          </div>
        </section>

        <Story />

        <Clients />

        <section id="rules" className="rules">
          <div className="wrap">
            <div className="rules-head">
              <h2 className="rise">Agents suggest. Your rules decide.</h2>
              <p className="lead rise">
                No model can set a price on its own. Move the slider to see what the rules do with a request.
              </p>
            </div>
            <div className="rise from-right"><TryRules /></div>
            <dl className="limits">
              {RULES.map(({ value, text }) => (
                <div key={value} className="rise"><dt>{value}</dt><dd>{text}</dd></div>
              ))}
            </dl>
            <p className="fine">
              Morning plans, batches worth more than ₹5,000 and low-confidence suggestions also wait for a
              manager. These are the starting values, and each can be changed.
            </p>
          </div>
        </section>

        <section id="learning" className="learning">
          <Backdrop photo="poultry" />
          <div className="wrap">
            <div className="from-left">
              <h2 className="rise">Every night it checks its own work</h2>
              <p className="lead rise">
                The day is replayed at each discount to find the money left on the table. The biggest misses
                become lessons in plain words, which a manager can pin or retire.
              </p>
              <blockquote className="rise">
                When a dairy batch has 6 to 12 hours left, mark it down 30%.
                <footer>Example of a lesson</footer>
              </blockquote>
            </div>
            <figure className="replay rise from-right">
              <figcaption>Another batch of 40 cartons, replayed</figcaption>
              {REPLAY.map(({ label, units, earned }) => (
                <div key={label} className="bar-row" data-best={earned === BEST}>
                  <span>{label}</span>
                  <span className="track"><i style={{ width: `${(earned / BEST) * 100}%` }} /></span>
                  <span><b>{inr(earned)}</b> from {units} sold</span>
                </div>
              ))}
              <p className="fine">Example figures.</p>
            </figure>
          </div>
        </section>

        <Team />

        <section id="about" className="about">
          <Backdrop photo="team" />
          <div className="wrap">
            <div className="from-left">
              <h2 className="rise">See today&rsquo;s prices</h2>
              <p className="lead rise">
                Approve proposals, read what the system has learned, and compare days with learning on and off.
              </p>
              <RouterLink className="cta" href="/today">Open dashboard</RouterLink>
            </div>
            <p className="about-note">
              RotBusters.ai is a capstone project by a team of three. It runs on one simulated store:
              its shoppers, most of its sales and its clock are generated. Orders made in the shop take stock from the same
              shelf, and nothing is charged or delivered.
            </p>
          </div>
        </section>
      </main>
      <footer className="foot">
        <div className="wrap">
          <Logo height={56} />
          <span>{TAGLINE}</span>
          <nav aria-label="Footer">
            {SECTIONS.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <small>{PHOTO_CREDIT}</small>
        </div>
      </footer>
    </div>
  )
}
