import { Fragment, useEffect, useRef, useState } from 'react'
import './WelcomePage.css'

// The four places a visitor can go. `mode` must match a page in state/navigation.js.
const PLACES = [
  { art: 'windmill', mode: 'roll', no: 'I', name: 'Star Tower', for: "For when you can't choose at all", text: 'Set your budget, call a shooting star, and it drops one dish for you. No thinking needed.', cta: 'Climb the tower' },
  { art: 'tent', mode: 'oracle', no: 'II', name: "Oracle's Tent", for: 'For when you sort of know what you like', text: 'Answer 4 quick questions. The Oracle names your top 3 dishes and tells you why.', cta: 'Ask the Oracle' },
  { art: 'tavern', mode: 'group', no: 'III', name: 'Round Table', for: "For when friends can't agree", text: "Everyone adds a dish. The table drops what doesn't fit, then rolls for tonight's winner.", cta: 'Take a seat' },
  { art: 'library', mode: 'codex', no: 'IV', name: 'Library', for: 'For when you just want to browse', text: 'Every dish in the kingdom with its price, spice and how full it gets you.', cta: 'Open the Library' },
]

// Hero buildings: position class + delay before it pops in.
const SCENE = [['tent', 'tl', 0.35], ['tavern', 'tr', 0.5], ['pavilion', 'c', 0.2], ['library', 'bl', 0.65], ['windmill', 'br', 0.8]]

const DISHES = ['Phở Bò', 'Cơm Tấm', 'Bún Bò Huế', 'Bánh Mì', 'Hủ Tiếu', 'Cơm Gà', 'Bánh Tráng Trộn', 'Xôi Mặn', 'Gà Rán', 'Lẩu Thái', 'Bò Nướng', 'Ốc Xào Me']
const PLACE_NAMES = ['Star Tower', "Oracle's Tent", 'Round Table', 'Library', 'Town Square', 'No more “anything is fine”']

const NOTES = [
  { text: <>“What do you want to eat?”<br />“Anything is fine.”</>, who: 'Everyone, every single time', style: { '--r': '-2deg', '--fx': '-80px', '--fy': '40px', '--fr': '-14deg' } },
  { text: 'Scrolled food apps for 20 minutes. Still hungry. Still no idea.', who: 'You, probably last night', style: { '--r': '1.5deg', '--fx': '0px', '--fy': '90px', '--fr': '8deg' } },
  { text: 'Five friends, five different cravings, one group chat that never ends.', who: 'Every group dinner', style: { '--r': '-1deg', '--fx': '80px', '--fy': '40px', '--fr': '14deg' } },
]

function Star({ className, style }) {
  return <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z" /></svg>
}

function Marquee({ items, className }) {
  // The track is rendered twice so the loop has no gap.
  const track = <div className="wl-track">{items.map(item => <span key={item}>{item}<Star /></span>)}</div>
  return <div className={`wl-marq-row ${className}`} aria-hidden="true">{track}{track}</div>
}

// Side navigation: one dot per part of the page, so visitors see how much is left.
const SECTIONS = ['Start', 'Sound familiar?', 'How it works', 'Hungry yet?']
// How each part lines up when you jump to it (same as its scroll-snap position).
const ALIGN = ['start', 'center', 'start', 'end']

const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function WelcomePage({ onNavigate }) {
  const rootRef = useRef(null)
  const heroRef = useRef(null)
  const sceneRef = useRef(null)
  const storyRef = useRef(null)
  const notesRef = useRef(null)
  const heroSheetRef = useRef(null)
  const storyHeadRef = useRef(null)
  const finalRef = useRef(null)
  const [step, setStep] = useState(0)
  const [section, setSection] = useState(0)

  useEffect(() => {
    const root = rootRef.current
    const reduce = prefersReduced()
    const cleanups = []

    // 0. Scroll snapping: a light scroll settles on the next section.
    //    It is switched on for the whole page only while this page is open.
    document.documentElement.classList.add('wl-snap')
    cleanups.push(() => document.documentElement.classList.remove('wl-snap'))

    // Hide the "scroll" hint once the visitor has started scrolling.
    const onFirstScroll = () => root.classList.toggle('is-scrolled', window.scrollY > 80)
    window.addEventListener('scroll', onFirstScroll, { passive: true })
    cleanups.push(() => window.removeEventListener('scroll', onFirstScroll))

    // 1. Reveal elements with class "wl-rv" when they scroll into view.
    const reveals = root.querySelectorAll('.wl-rv')
    if (reduce) reveals.forEach(el => el.classList.add('is-in'))
    else {
      const revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return
          const el = entry.target
          const index = [...el.parentNode.children].indexOf(el)
          el.style.transitionDelay = `${index * 0.12}s`
          el.classList.add('is-in')
          revealObserver.unobserve(el)
        })
      }, { threshold: 0.2 })
      reveals.forEach(el => revealObserver.observe(el))
      cleanups.push(() => revealObserver.disconnect())
    }

    // 2. Story: the step crossing the middle of the screen becomes active.
    const stepObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) setStep(Number(entry.target.dataset.index)) })
    }, { rootMargin: '-45% 0px -45% 0px' })
    root.querySelectorAll('.wl-step').forEach(el => stepObserver.observe(el))
    cleanups.push(() => stepObserver.disconnect())

    // 2b. Side dots: the part crossing the middle of the screen is the current one.
    const parts = [heroSheetRef.current, notesRef.current, storyRef.current, finalRef.current]
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) setSection(parts.indexOf(entry.target)) })
    }, { rootMargin: '-50% 0px -50% 0px' })
    parts.forEach(el => sectionObserver.observe(el))
    cleanups.push(() => sectionObserver.disconnect())

    if (!reduce) {
      // 3. Scroll-linked values, written as CSS variables. CSS turns them into motion.
      let ticking = false
      const onScroll = () => {
        if (ticking) return
        ticking = true
        requestAnimationFrame(() => {
          ticking = false
          if (!storyRef.current) return // page already left
          const y = window.scrollY
          const max = document.documentElement.scrollHeight - window.innerHeight
          root.style.setProperty('--sy', Math.min(y, 900))
          root.style.setProperty('--progress', max > 0 ? Math.min(1, y / max) : 0)
          const box = storyRef.current.getBoundingClientRect()
          const p = (window.innerHeight - box.top) / (box.height + window.innerHeight)
          root.style.setProperty('--story', Math.max(0, Math.min(1, p)).toFixed(3))
        })
      }
      window.addEventListener('scroll', onScroll, { passive: true })
      onScroll()
      cleanups.push(() => window.removeEventListener('scroll', onScroll))

      // 4. Mouse parallax on the hero (only for a real mouse).
      if (window.matchMedia('(pointer: fine)').matches) {
        const hero = heroRef.current
        const scene = sceneRef.current
        const onMove = event => {
          const r = hero.getBoundingClientRect()
          scene.style.setProperty('--mx', ((event.clientX - r.left) / r.width - 0.5) * 2)
          scene.style.setProperty('--my', ((event.clientY - r.top) / r.height - 0.5) * 2)
        }
        const onLeave = () => { scene.style.setProperty('--mx', 0); scene.style.setProperty('--my', 0) }
        hero.addEventListener('pointermove', onMove)
        hero.addEventListener('pointerleave', onLeave)
        cleanups.push(() => { hero.removeEventListener('pointermove', onMove); hero.removeEventListener('pointerleave', onLeave) })
      }
    }

    return () => cleanups.forEach(fn => fn())
  }, [])

  const scrollToPlaces = () => storyRef.current.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth' })
  // Jump to part i of the page (used by the side dots, the "next" arrow and the hero hint).
  const goTo = i => {
    const target = [heroSheetRef, notesRef, storyHeadRef, finalRef][i].current
    target.scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: ALIGN[i] })
  }
  const scrollToNext = () => goTo(1)
  // The "next" arrow also stops at each of the four places inside "How it works".
  const inStory = section === 2 && step < PLACES.length - 1
  const goNext = () => {
    if (inStory) storyRef.current.querySelectorAll('.wl-step')[step + 1].scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'center' })
    else goTo(section + 1)
  }

  return (
    <main className="wl" id="main-content" ref={rootRef}>
      <div className="wl-progress" aria-hidden="true"><i /><Star /></div>

      {/* Side dots: where you are on the page, and how much is left. Click to jump. */}
      <nav className="wl-nav" aria-label="Page sections">
        {SECTIONS.map((label, i) => (
          <button type="button" key={label} className={i === section ? 'is-on' : ''} aria-current={i === section ? 'true' : undefined} onClick={() => goTo(i)}>
            <span>{label}</span>
          </button>
        ))}
        {section < SECTIONS.length - 1 && (
          <button type="button" className="wl-next" aria-label={inStory ? `Next: ${PLACES[step + 1].name}` : `Next: ${SECTIONS[section + 1]}`} onClick={goNext}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        )}
      </nav>

      <section className="wl-sheet wl-snap-start" ref={heroSheetRef}><div className="wl-in wl-hero" ref={heroRef}>
        <div className="wl-hero-text">
          <span className="wl-kick"><Star />The Kingdom of What-to-Eat</span>
          <h1 data-page-title tabIndex={-1}>
            {"Can't decide what to eat?".split(' ').map((word, i) => (
              <Fragment key={i}>{i > 0 && ' '}<span className="wl-word"><span style={{ animationDelay: `${0.1 + i * 0.09}s` }}>{word}</span></span></Fragment>
            ))}
          </h1>
          <span className="wl-sub">Let the kingdom decide.</span>
          <p className="wl-lead">Four places, four ways to pick a meal. Alone or with friends, you walk out knowing what to eat.</p>
          <div className="wl-cta">
            <button type="button" className="wl-btn" onClick={() => onNavigate('home')}>Open the map</button>
            <button type="button" className="wl-link" onClick={scrollToPlaces}>How does it work?</button>
          </div>
          <div className="wl-facts"><span><b>4</b>ways to decide</span><span><b>100</b>dishes recorded</span><span><b>0</b>arguments</span></div>
        </div>
        <div className="wl-scene" ref={sceneRef} aria-hidden="true">
          <span className="wl-ring" />
          {SCENE.map(([art, pos, delay]) => (
            <span className={`wl-b wl-b--${pos}`} key={art}>
              <img src={`/images/art/spot-${art}.webp`} alt="" style={{ animationDelay: `${delay}s, ${delay + 0.8}s` }} />
            </span>
          ))}
          <Star className="wl-sparkle" style={{ left: '40%', top: '6%' }} />
          <Star className="wl-sparkle" style={{ left: '92%', top: '36%', animationDelay: '-1s' }} />
          <Star className="wl-sparkle" style={{ left: '30%', top: '86%', animationDelay: '-2s', width: 16, height: 16 }} />
          <Star className="wl-sparkle" style={{ left: '2%', top: '44%', animationDelay: '-.5s', width: 14, height: 14 }} />
        </div>
        {/* Small hint that the page keeps going. It fades out once you start scrolling. */}
        <button type="button" className="wl-hint" onClick={scrollToNext}>
          <span>Scroll to explore</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </div></section>

      <div className="wl-marq">
        <Marquee items={DISHES} className="wl-marq-row--a" />
        <Marquee items={PLACE_NAMES} className="wl-marq-row--b" />
      </div>

      <section className="wl-sheet wl-snap-center" ref={notesRef}><div className="wl-in wl-sec">
        <div className="wl-head wl-rv"><div><span className="wl-eyebrow">Sound familiar?</span><h2>The hardest question of the day</h2></div><p>Every lunch, every dinner. This is why the kingdom exists.</p></div>
        <div className="wl-notes">
          {NOTES.map(note => (
            <div className="wl-note wl-rv" style={note.style} key={note.who}><span className="wl-tape" />{note.text}<small>{note.who}</small></div>
          ))}
        </div>
      </div></section>

      <section className="wl-sheet" ref={storyRef}><div className="wl-in wl-in--open">
        <div className="wl-story-head wl-snap-start" ref={storyHeadRef}><div className="wl-head wl-rv"><div><span className="wl-eyebrow">How it works</span><h2>Four places, four ways to decide</h2></div><p>Scroll to walk past each place. They all share the same list of dishes.</p></div></div>
        <div className="wl-story">
          <div className="wl-stick"><div className="wl-stage">
            <span className="wl-orbit" />
            {PLACES.map((place, i) => <img key={place.art} src={`/images/art/spot-${place.art}.webp`} alt="" className={i === step ? 'is-on' : ''} />)}
            <span className="wl-big">{PLACES[step].no}</span>
            <div className="wl-dots">{PLACES.map((place, i) => <i key={place.art} className={i === step ? 'is-on' : ''} />)}</div>
          </div></div>
          <div className="wl-steps">
            {PLACES.map((place, i) => (
              <div className={`wl-step ${i === step ? 'is-on' : ''}`} data-index={i} key={place.art}>
                <img className="wl-step-art" src={`/images/art/spot-${place.art}.webp`} alt="" />
                <span className="wl-num">{place.no}</span>
                <h3>{place.name}</h3>
                <span className="wl-for">{place.for}</span>
                <p>{place.text}</p>
                <span><button type="button" className="wl-btn" onClick={() => onNavigate(place.mode)}>{place.cta}</button></span>
              </div>
            ))}
          </div>
        </div>
      </div></section>

      <section className="wl-final wl-rv" style={{ '--fy': '60px' }} ref={finalRef}>
        <div className="wl-parade" aria-hidden="true">
          {['tent', 'tavern', 'pavilion', 'library', 'windmill'].map((art, i) => (
            <img key={art} src={`/images/art/spot-${art}.webp`} alt="" style={{ transitionDelay: `${0.25 + i * 0.1}s` }} className={art === 'pavilion' ? 'is-big' : ''} />
          ))}
        </div>
        <span className="wl-eyebrow">Hungry yet?</span>
        <h2>Your next meal is somewhere on the map</h2>
        <p>Not sure where to start? The Town Square in the middle points the way.</p>
        <button type="button" className="wl-btn" onClick={() => onNavigate('home')}>Open the map</button>
      </section>
    </main>
  )
}
