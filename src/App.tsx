import {
  Component,
  lazy,
  Suspense,
  useLayoutEffect,
  useRef,
  useState,
  useEffect,
  type ReactNode,
} from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { chapters, chapterOf, ease, type Playhead } from './story'
import Editorial from './Editorial'
import { galleryControls, rooms } from './gallery'
import './film.css'
import './posters.css'
import './journey.css'

gsap.registerPlugin(ScrollTrigger)
const Stage = lazy(() => import('./Stage'))

function Logo() {
  return (
    <a className="identity" href="#home" aria-label="Rohit Sharma, home">
      <svg width="62" height="36" viewBox="0 0 62 36" fill="currentColor" aria-hidden="true">
        <path
          d="M1 34 6 2h15q12 0 11 10-.5 7-8 10l5 12H18l-4-11h-1.5l-1.8 11ZM14.6 9.5l-1 6h4.3q4 0 4.5-3t-3.6-3Z"
          fillRule="evenodd"
        />
        <path d="M55 12h-9q-.3-3.8-4-3.6-3.4.2-3.5 2.6-.2 2 6 3.6 10.5 2.6 9 10.1Q52 35 38 35q-14 0-13-11h9q.1 4 5.4 3.9 4-.1 4.1-2.8.1-1.8-5-3.1-12-3.1-9.4-12.1Q31.3 1 43.2 1 56 1 55 12Z" />
        <circle cx="57.4" cy="30" r="4.5" fill="var(--red)" />
      </svg>
    </a>
  )
}

function Clock() {
  const getTime = () =>
    new Date().toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
  const [now, setNow] = useState(getTime)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(getTime()), 15000)
    return () => clearInterval(timer)
  }, [])
  return (
    <span className="location">
      Ghaziabad, IN <span>/</span> {now} IST
    </span>
  )
}

function Arrow({ direction = 'down' }: { direction?: string }) {
  return (
    <svg
      width="21"
      height="21"
      className={'arrow ' + direction}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      aria-hidden="true"
    >
      <path d="M12 2v19m-8-8 8 8 8-8" />
    </svg>
  )
}
function BarcodeIcon() {
  return (
    <svg className="codeicon" viewBox="0 0 42 32" aria-hidden="true">
      <path
        stroke="currentColor"
        fill="none"
        strokeWidth="1.7"
        d="M1 9V2h7m26 0h7v7m0 14v7h-7M8 30H1v-7"
      />
      {[1, 3, 1, 2, 1, 4, 2, 1, 2].map((w, i) => (
        <rect
          fill="currentColor"
          width={w}
          height="18"
          x={[6, 9, 14, 17, 21, 24, 29, 32, 35][i]}
          y="7"
          key={i}
        />
      ))}
      <path stroke="var(--red)" strokeWidth="2" d="M0 16h42" />
    </svg>
  )
}

function Header({ motion, toggle }: { motion: boolean; toggle: () => void }) {
  return (
    <header className="masthead">
      <Logo />
      <Clock />
      <nav aria-label="Primary">
        <a href="#work">Work</a>
        <a href="#about">About</a>
        <a href="#contact">
          Contact <Arrow direction="ne" />
        </a>
      </nav>
      <button
        className="motion"
        aria-label="Motion"
        aria-pressed={motion}
        title={motion ? 'Turn off motion' : 'Turn on motion'}
        onClick={toggle}
      >
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          {motion ? <path d="M2 12h3l3-8 5 16 3-12 2 4h4" /> : <path d="M2 12h20" />}
        </svg>
        <span>Motion {motion ? 'on' : 'off'}</span>
      </button>
    </header>
  )
}
function Intro({ live, playhead }: { live: boolean; playhead: Playhead }) {
  const [playing, setPlaying] = useState(playhead.opening < 1)
  const intro = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    let previous = playhead.opening < 1
    setPlaying(previous)
    playhead.presentOpening = (value) => {
      const running = value < 1
      if (previous !== running) {
        previous = running
        setPlaying(running)
      }
      intro.current?.style.setProperty('--played', String(value))
      intro.current?.parentElement?.style.setProperty('--closeup', String(1 - ease(0.44, 0.74, value)))
    }
    playhead.presentOpening(live ? playhead.opening : 1)
    return () => {
      playhead.presentOpening = undefined
    }
  }, [live, playhead])
  return (
    <div className="intro" ref={intro}>
      <h1>
        <span className="name-line">
          <span>Rohit</span>
        </span>{' '}
        <br />
        <span className="name-line">
          <span>Sharma</span>
        </span>
      </h1>
      <p className="profession">
        Software Engineer <i /> Full Stack .NET Developer
      </p>
      <p className="intro-summary">
        I build web applications, APIs and data systems for retail, warehouses and reporting.
      </p>
      <div className="intro-actions">
        <a className="start" href="#scan">
          Follow the scan <Arrow />
        </a>
        {live && (
          <button
            className="opening-control"
            type="button"
            onClick={() => {
              if (playing) playhead.skip = true
              else {
                // The control stays visible for the first part of the scroll.
                // Let the camera ease back to the hero as the rollers reverse.
                window.scrollTo({ top: 0, behavior: 'instant' })
                playhead.target = 0
                playhead.replay = true
              }
            }}
          >
            <svg
              viewBox="0 0 28 28"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              {playing ? (
                <>
                  <circle cx="14" cy="14" r="11.8" opacity=".23" />
                  <circle
                    className="opening-progress"
                    cx="14"
                    cy="14"
                    r="11.8"
                    pathLength="1"
                    stroke="var(--red)"
                    transform="rotate(-90 14 14)"
                  />
                  <path d="m10.5 10 6 4-6 4z" fill="currentColor" stroke="none" />
                  <path d="M17 10v8" />
                </>
              ) : (
                <path
                  d="M5.5 12a9 9 0 1 1 1 7.4M5.5 5.8V12H12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
            {playing ? 'Skip intro' : 'Replay intro'}
          </button>
        )}
      </div>
    </div>
  )
}
function ChapterNav({ active }: { active: number }) {
  return (
    <nav className="chapters" aria-label="Interactive demo">
      <div className="demo-label">
        <BarcodeIcon />
        <span>Interactive demo</span>
      </div>
      <div className="film-links">
        {chapters.map((c, i) => (
          <a key={c.id} href={'#' + c.id} aria-current={active === i ? 'step' : undefined}>
            <small>0{i + 1}</small>
            {c.name}
          </a>
        ))}
      </div>
      <a className="skip" href="#work">
        Skip to work <Arrow direction="se" />
      </a>
    </nav>
  )
}

class RenderGuard extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)')
function canRender() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

export default function App() {
  const [motion, setMotion] = useState(() =>
    localStorage.getItem('rs-motion')
      ? localStorage.getItem('rs-motion') === 'on'
      : !prefersReduced.matches,
  )
  const [gpu, setGpu] = useState(canRender)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(0)
  const [intro, setIntro] = useState(true)
  const [traceStep, setTraceStep] = useState(0)
  const reel = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const live = gpu && motion
  const playhead = useRef<Playhead>({
    target: 0,
    current: 0,
    active: true,
    opening: live && scrollY < 2 && (!location.hash || location.hash === '#home') ? 0 : 1,
    replay: false,
    skip: false,
  }).current
  const [controls] = useState(galleryControls)
  const initialized = useRef(false)

  useEffect(() => {
    const sync = () => {
      if (!localStorage.getItem('rs-motion')) {
        setMotion(!prefersReduced.matches)
        setReady(false)
      }
    }
    prefersReduced.addEventListener('change', sync)
    return () => prefersReduced.removeEventListener('change', sync)
  }, [])
  function toggle() {
    localStorage.setItem('rs-motion', motion ? 'off' : 'on')
    setMotion(!motion)
    setReady(false)
  }
  useLayoutEffect(() => {
    if (!live) {
      playhead.opening = 1
      playhead.replay = playhead.skip = false
    }
    const page = document.documentElement,
      el = reel.current!,
      film = stage.current!
    const hero = film.querySelector<HTMLElement>('.intro')!
    const copy = film.querySelector<HTMLElement>('.scene-copy')!
    // Keep the same chapter or editorial paragraph in view as film length changes.
    const changed = initialized.current && page.dataset.mode !== (live ? 'film' : 'stills')
    const oldEnd = el.offsetHeight - film.offsetHeight
    const oldY = scrollY
    // Disabling motion halfway through a crossing goes to the closer stop.
    // Preserve the reading position if the user is already inside a spread.
    const between = changed && !live && !Number.isInteger(controls.route)
    const room = between ? rooms[Math.round(controls.route) - 1] : page.dataset.room
    const anchor = room ? document.getElementById(room) : null
    // Keep the selected job at the same place when the sticky travel is removed.
    const oldPosition = room === 'work' ? anchor?.querySelector('.spread') : anchor
    const landing = room === 'work' ? document.querySelector('header')!.offsetHeight : 0
    const offset = between ? landing : Math.min(landing, oldPosition?.getBoundingClientRect().top ?? 0)
    const oldChapter = playhead.current < 0.061 ? -1 : chapterOf(playhead.current)
    page.dataset.motion = motion ? 'on' : 'off'
    page.dataset.mode = live ? 'film' : 'stills'
    if (changed) {
      const newEnd = el.offsetHeight - film.offsetHeight
      const progress = oldChapter < 0 ? 0 : live ? chapters[oldChapter].at : (oldChapter + 1) / 4
      const pin =
        room === 'work'
          ? (anchor!.querySelector<HTMLElement>('.work-travel')!.offsetHeight * controls.job) / 2
          : 0
      window.scrollTo({
        top: anchor
          ? anchor.getBoundingClientRect().top + scrollY - offset + pin
          : oldY > oldEnd
            ? newEnd
            : newEnd * progress,
        behavior: 'instant',
      })
    }
    let chapter = -1,
      wasIntro: boolean | undefined,
      step = -1
    const paint = (p: number) => {
      const isIntro = p < 0.061,
        ch = chapterOf(p)
      if (wasIntro !== isIntro) {
        setIntro(isIntro)
        wasIntro = isIntro
        hero.inert = !isIntro
      }
      if (ch !== chapter) {
        setActive(ch)
        chapter = ch
      }
      const pulse = p < 0.554 ? 0 : p < 0.614 ? 1 : 2
      if (pulse !== step) {
        setTraceStep(pulse)
        step = pulse
      }
      const dark = p > 0.21 && p < 0.768
      const lightness = ease(0.197, 0.223, p) * (1 - ease(0.75, 0.778, p))
      const alpha = live ? 1 - ease(0.008, 0.061, p) : Number(isIntro)
      hero.style.opacity = String(alpha)
      hero.style.transform = 'translate3d(0,' + -30 * (1 - alpha) + 'px,0)'
      const fade = live
        ? ease(0.061, 0.092, p) *
          (1 - ease(0.166, 0.192, p) + ease(0.222, 0.254, p)) *
          (1 - ease(0.47, 0.495, p) + ease(0.508, 0.534, p)) *
          (1 - ease(0.729, 0.757, p) + ease(0.8, 0.821, p))
        : Number(!isIntro)
      copy.style.opacity = String(fade)
      film.style.setProperty('--dark', String(lightness))
      film.style.setProperty(
        '--scrim',
        String((1 - lightness) * ease(0.01, 0.051, p) * (1 - ease(0.93, 0.981, p))),
      )
      film.classList.toggle('night', dark)
      page.classList.toggle('in-warehouse', dark)
      film.dataset.frame = isIntro ? 'intro' : chapters[ch].id
    }
    playhead.refresh = () => paint(playhead.current)
    const scroll = () => {
      const y = scrollY,
        end = el.offsetHeight - film.offsetHeight
      if (playhead.active && y > end + film.offsetHeight && live) {
        playhead.current = 1
        paint(1)
      }
      playhead.active = y <= end + film.offsetHeight
      page.classList.toggle('below-film', y > end + 4)
      if (!live) {
        const pos = y / end
        playhead.current = pos < 0.125 ? 0 : chapters[Math.min(3, Math.round(pos * 4) - 1)].at
        paint(playhead.current)
      }
    }
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: () => '+=' + (el.offsetHeight - film.offsetHeight),
      onUpdate: (self) => {
        playhead.target = self.progress
        if (live && !ready) {
          playhead.current = self.progress
          paint(self.progress)
        }
      },
      onRefresh: (self) => {
        playhead.target = self.progress
      },
    })
    const goTo = (hash: string, immediate = false) => {
      const name = hash.slice(1)
      const index = chapters.findIndex((c) => c.id === name)
      if (index < 0 && !['home', 'about', 'work', 'contact'].includes(name)) return false
      const dest =
        index >= 0
          ? (el.offsetHeight - film.offsetHeight) * (live ? chapters[index].at : (index + 1) / 4)
          : name === 'home'
            ? 0
            : document.getElementById(name)!.getBoundingClientRect().top +
              scrollY -
              (name === 'work' ? document.querySelector('header')!.offsetHeight : 0)
      window.scrollTo({ top: dest, behavior: motion && !immediate ? 'smooth' : 'instant' })
      return true
    }
    const link = (e: MouseEvent) => {
      const a = (e.target as Element)?.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (goTo(a.hash)) {
        e.preventDefault()
        if (location.hash !== a.hash) history.pushState(null, '', a.hash)
        if (a.classList.contains('start'))
          film.querySelector<HTMLElement>('.film-links a')?.focus({ preventScroll: true })
        const section = document.getElementById(a.hash.slice(1))
        if (section) {
          section.tabIndex = -1
          section.focus({ preventScroll: true })
        }
      }
    }
    const focusSection = (event: FocusEvent) => {
      const control = event.target
      if (
        !live ||
        !(control instanceof HTMLElement) ||
        !control.matches('button:focus-visible, a:focus-visible')
      )
        return
      const section = control.closest<HTMLElement>('[data-away]')
      if (section) goTo('#' + section.id, true)
    }
    const hashChanged = () => goTo(location.hash, true)
    const resize = () => {
      trigger.refresh()
      scroll()
    }
    playhead.current = playhead.target = trigger.progress
    paint(playhead.current)
    scroll()
    if (location.hash && !initialized.current) hashChanged()
    initialized.current = true
    document.addEventListener('focusin', focusSection)
    document.addEventListener('click', link)
    window.addEventListener('hashchange', hashChanged)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', resize)
    return () => {
      trigger.kill()
      document.removeEventListener('focusin', focusSection)
      document.removeEventListener('click', link)
      window.removeEventListener('hashchange', hashChanged)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', resize)
    }
  }, [live, motion, playhead, ready, controls])
  const scene = chapters[active]
  return (
    <>
      <Header motion={motion} toggle={toggle} />
      <main id="home" className={live && ready ? 'using-stage' : ''}>
        <div className="world" aria-hidden="true">
          {live && (
            <RenderGuard onError={() => setGpu(false)}>
              <Suspense fallback={null}>
                <Stage
                  playhead={playhead}
                  controls={controls}
                  onReady={() => setReady(true)}
                  onFail={() => setGpu(false)}
                />
              </Suspense>
            </RenderGuard>
          )}
        </div>
        <section ref={reel} className="reel" aria-label="Behind the scan">
          <div className="film" ref={stage}>
            <div
              className={
                'graphics' +
                (ready && live ? ' rendered' : live && playhead.opening < 1 ? ' priming' : '')
              }
              aria-hidden="true"
            >
              <div className="poster" />
            </div>
            <Intro live={live} playhead={playhead} />
            <div className="scene-copy" aria-hidden={intro}>
              <div className="label">
                0{active + 1} / {scene.name}
              </div>
              <h2>{scene.title}</h2>
              <p>{scene.detail}</p>
              {active === 2 && (
                <ol>
                  {['Item scanned', 'Sale recorded', 'Stock 24 → 23'].map((item, i) => (
                    <li key={i} className={i <= traceStep ? 'done' : ''}>
                      {item}
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <ChapterNav active={active} />
          </div>
        </section>
        <Editorial controls={controls} live={live} />
      </main>
    </>
  )
}
