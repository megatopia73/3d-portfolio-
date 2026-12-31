import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { email, jobs, skills } from './profile'
import { observeGallery, type Room, type Controls } from './gallery'
import './editorial.css'

type GalleryProps = { controls: Controls; live: boolean }
const actions = [
  ['Dispatch parcel', 'Return parcel'],
  ['Sort columns', 'Reset order'],
  ['Separate layers', 'Stack layers'],
]
const titles = ['Warehouse', 'Data warehouse', 'Web application']
const shortNames = ['Lenskart', 'IVP', 'Pristine']

function SymbolIcon({
  name,
}: {
  name: 'move' | 'play' | 'reset' | 'email' | 'save' | 'cycle' | 'printer' | 'tick' | 'copy' | 'up'
}) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {name === 'play' ? (
        <path fill="currentColor" stroke="none" d="M6 3.5v17l14-8.5Z" />
      ) : name === 'cycle' ? (
        <path d="M20 10a8 8 0 1 0-.6 6M20 4v6h-6" />
      ) : name === 'reset' ? (
        <path d="M4 10a8 8 0 1 1 .6 6M4 4v6h6" />
      ) : name === 'move' ? (
        <path d="M4 15c-6-4 0-9 8-9 13 0 14 11 0 11H8m3-3-3 3 3 3" />
      ) : name === 'email' ? (
        <path d="M4 20 20 4M5 4h15v15" />
      ) : name === 'up' ? (
        <path d="M12 22V3M4 11l8-8 8 8" />
      ) : name === 'save' ? (
        <path d="M12 1v14m-6-6 6 6 6-6M3 16v5h18v-5" />
      ) : name === 'tick' ? (
        <path d="M3 12l6 6L21 5" />
      ) : name === 'printer' ? (
        <path d="M6 17H2V7h20v10h-4M6 7V2h12v5M6 13h12v9H6zM17 10h2" />
      ) : (
        <>
          <rect x="8" y="8" width="13" height="13" rx="1.8" />
          <path d="M15 5V3H3v12h2" />
        </>
      )}
    </svg>
  )
}

type ModelProps = GalleryProps & {
  room: Room
  poster: string
  title: string
  onActivate: () => void
  children: ReactNode
}

function Model({ controls, live, room, title, poster, onActivate, children }: ModelProps) {
  const slot = controls[room]
  const [turned, setTurned] = useState(false)
  const drag = useRef({ x: 0, y: 0, yaw: 0, pitch: 0, moved: false })
  useEffect(() => {
    if (!live) {
      slot.dragging = false
      slot.spin = slot.tilt = slot.pointerX = slot.pointerY = 0
      setTurned(false)
    }
  }, [live, slot])
  useEffect(() => {
    if (room === 'contact' && controls.feed > 0 && !slot.spin && !slot.tilt) setTurned(false)
  }, [controls.feed, room, slot])
  function reset() {
    slot.spin = 0
    slot.tilt = 0
    slot.pointerX = slot.pointerY = 0
    setTurned(false)
  }
  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!live || event.button !== 0 || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    slot.dragging = true
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      yaw: slot.spin,
      pitch: slot.tilt,
      moved: false,
    }
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || !live) return
    const data = drag.current
    if (!slot.dragging) {
      if (event.pointerType === 'mouse') {
        slot.pointerX = (event.clientX - slot.left) / slot.width - 0.5
        slot.pointerY = (event.clientY - slot.top) / slot.height - 0.5
      }
      return
    }
    const dx = event.clientX - data.x,
      dy = event.clientY - data.y
    if (!data.moved && Math.hypot(dx, dy) < 5) return
    if (!data.moved) {
      data.moved = true
      setTurned(true)
    }
    slot.spin = data.yaw + (dx * 5.4) / slot.width
    slot.tilt = Math.max(-0.58, Math.min(0.53, data.pitch + (dy * 2) / slot.height))
    slot.pointerX = slot.pointerY = 0
  }
  return (
    <div className={'exhibit exhibit-' + room}>
      <div className="model-stage">
        <img
          className="model-poster"
          src={'/stills/' + poster + '.webp'}
          alt=""
          loading="lazy"
          draggable={false}
        />
        <button
          type="button"
          className="orbit"
          aria-label={
            title +
            '. ' +
            (live
              ? 'Drag or use arrow keys to rotate. Press Enter to interact.'
              : 'Press Enter to interact.')
          }
          onPointerDown={start}
          onPointerMove={move}
          onPointerLeave={() => {
            slot.pointerX = slot.pointerY = 0
          }}
          onLostPointerCapture={() => {
            slot.dragging = false
          }}
          onKeyDown={(e) => {
            if (!live) return
            if (e.key === 'Home') {
              e.preventDefault()
              reset()
              return
            }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              slot.spin += e.key === 'ArrowLeft' ? -0.38 : 0.38
              setTurned(true)
            }
          }}
          onClick={(e) => {
            if (!live || e.detail === 0 || !drag.current.moved) onActivate()
          }}
        />
      </div>
      <div className="machine-actions">
        {children}
        {live &&
          (turned ? (
            <button className="rotate-hint reset-angle" type="button" onClick={reset}>
              <SymbolIcon name="reset" /> Reset view
            </button>
          ) : (
            <span className="rotate-hint">
              <SymbolIcon name="move" /> Drag to rotate
            </span>
          ))}
      </div>
    </div>
  )
}

function Experience({
  controls,
  live,
  job,
  select,
}: { job: number; select: (i: number) => void } & GalleryProps) {
  const [moved, setMoved] = useState([false, false, false])
  function operate() {
    const next = moved.map((v, i) => (i === job ? !v : v))
    controls.actions = next
    setMoved(next)
  }
  return (
    <section id="work" className="work-section" aria-labelledby="work-title">
      <div className="spread work-spread">
        <h2 id="work-title">
          Work experience<span>.</span>
        </h2>
        <div className="positions">
          <div className="job-tabs">
            {jobs.map((j, i) => (
              <button type="button" key={j.company} aria-pressed={i === job} onClick={() => select(i)}>
                <span>0{i + 1}</span>
                {shortNames[i]}
              </button>
            ))}
          </div>
          {jobs.map((item, i) => (
            <article key={item.company} className="work-row" data-active={job === i}>
              <div className="work-date">
                {item.dates} <span>/</span> {item.city}
              </div>
              <h3>
                <button
                  type="button"
                  className="choose-job"
                  aria-pressed={job === i}
                  onPointerMove={(e) => {
                    if (e.pointerType === 'mouse' && job !== i && (e.movementX || e.movementY))
                      select(i)
                  }}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(':focus-visible')) select(i)
                  }}
                  onClick={() => select(i)}
                >
                  {item.company}
                  <span className="job-index">0{i + 1}</span>
                </button>
              </h3>
              <p className="work-role">
                {item.role}
                {item.arrangement && <span> {item.arrangement}</span>}
              </p>
              <p className="description">{item.contribution}</p>
            </article>
          ))}
        </div>
        <Model
          controls={controls}
          room="work"
          live={live}
          title={titles[job]}
          poster={'work-' + job + (moved[job] ? '-open' : '')}
          onActivate={operate}
        >
          <button
            type="button"
            className="machine-action work-action"
            onClick={operate}
            aria-pressed={moved[job]}
          >
            <SymbolIcon name={moved[job] ? 'reset' : 'play'} />
            {actions[job][Number(moved[job])]}
          </button>
        </Model>
      </div>
      <div aria-hidden="true" className="work-travel" />
    </section>
  )
}

function About({ controls, live }: GalleryProps) {
  const [skill, setSkill] = useState(0)
  function choose(i: number) {
    setSkill(i)
    controls.selection = i
  }
  return (
    <section id="about" className="about-section" aria-labelledby="about-title">
      <div className="spread about-spread">
        <div className="about-intro">
          <h2 id="about-title">
            About me<span>.</span>
          </h2>
          <p>
            I’m Rohit, a full stack .NET developer with <strong>3+ years</strong> of experience. I build
            software for people at the checkout, on the warehouse floor and behind the reports.
          </p>
        </div>
        <Model
          controls={controls}
          room="about"
          live={live}
          title={'System layers, ' + skills[skill][0] + ' selected'}
          poster={'about-' + skill}
          onActivate={() => choose((skill + 1) % 3)}
        >
          <button
            className="machine-action layer-action"
            type="button"
            onClick={() => choose((skill + 1) % 3)}
          >
            <SymbolIcon name="cycle" /> Next layer
          </button>
        </Model>
        <div className="about-skills">
          {skills.map(([name, list], i) => (
            <button
              key={name}
              type="button"
              aria-label={name + ', ' + list}
              aria-pressed={skill === i}
              onClick={() => choose(i)}
            >
              <span className="layer-index">0{i + 1}</span>
              <span className="layer-details">
                <b>{name}</b>
                <span>{list}</span>
              </span>
              <span className="layer-indicator" />
            </button>
          ))}
          <p className="active-stack" aria-live="polite">
            {skills[skill][1]}
          </p>
        </div>
        <div className="about-education">
          <h3>Education</h3>
          <p>
            Bachelor’s in Computer Science and Engineering
            <span>Hi-Tech Institute of Engineering and Technology · 2023</span>
          </p>
          <p>
            Diploma in Information Technology<span>Board of Technical Education, Lucknow · 2020</span>
          </p>
        </div>
      </div>
    </section>
  )
}

function CopyEmail() {
  const [label, setLabel] = useState('Copy email')
  const reset = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(reset.current), [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setLabel('Copied!')
    } catch {
      const address = document.getElementById('email-address')
      const selection = window.getSelection()
      setLabel('Select and copy')
      if (address && selection) {
        selection.selectAllChildren(address)
        if (document.queryCommandSupported?.('copy') && document.execCommand('copy')) {
          selection.removeAllRanges()
          setLabel('Copied!')
        }
      }
    }
    window.clearTimeout(reset.current)
    reset.current = window.setTimeout(() => setLabel('Copy email'), 2400)
  }
  return (
    <button className="contact-copy" type="button" onClick={copy}>
      <SymbolIcon name={label === 'Copied!' ? 'tick' : 'copy'} />
      <span aria-live="polite">{label}</span>
    </button>
  )
}
const vcard =
  'data:text/vcard;charset=utf-8,' +
  encodeURIComponent(
    [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Sharma;Rohit;;;',
      'FN:Rohit Sharma',
      'EMAIL;TYPE=INTERNET:' + email,
      'END:VCARD',
      '',
    ].join('\r\n'),
  )

function Contact({ controls, live }: GalleryProps) {
  const [printing, setPrinting] = useState(false)
  const [back, setBack] = useState(false)
  useEffect(() => {
    controls.printed = () => setPrinting(false)
    if (!live) setPrinting(false)
    return () => {
      controls.printed = () => {}
    }
  }, [live, controls])
  function print() {
    if (!live) {
      setBack((v) => !v)
      return
    }
    if (printing) return
    controls.contact.spin = 0
    controls.contact.tilt = 0
    controls.feed++
    setPrinting(true)
  }
  return (
    <footer id="contact" className="contact-section" aria-labelledby="contact-title">
      <div className="spread contact-spread">
        <div className="contact-lead">
          <h2 id="contact-title">
            Let’s work
            <br />
            together<span>.</span>
          </h2>
          <p>Ghaziabad, India · Open to relocation</p>
          <a href={'mailto:' + email} className="contact-address">
            <span id="email-address">{email}</span>
            <SymbolIcon name="email" />
          </a>
          <div className="contact-buttons">
            <CopyEmail />
            <a
              className="save-card"
              download="Rohit-Sharma.vcf"
              href={vcard}
              onClick={() => {
                if (live) print()
              }}
            >
              <SymbolIcon name="save" />
              Save contact
            </a>
          </div>
        </div>
        <Model
          controls={controls}
          room="contact"
          live={live}
          title="Thermal contact printer"
          poster={back ? 'contact-feed' : 'contact'}
          onActivate={print}
        >
          <button
            type="button"
            className="machine-action print-action"
            aria-live="polite"
            onClick={print}
            disabled={printing}
          >
            <SymbolIcon name="printer" />
            {live
              ? printing
                ? 'Printing…'
                : 'Print ticket'
              : back
                ? 'Show ticket'
                : 'Inspect printer'}
          </button>
        </Model>
        <div className="contact-end">
          <span>© {new Date().getFullYear()} Rohit Sharma</span>
          <a href="#home">
            Back to top <SymbolIcon name="up" />
          </a>
        </div>
      </div>
    </footer>
  )
}

export default function Editorial(props: GalleryProps) {
  const [job, setJob] = useState(0)
  const choose = (id: number) => {
    props.controls.job = id
    setJob(id)
  }
  useEffect(() => observeGallery(props.controls, choose), [props.controls, props.live])
  return (
    <div className="editorial">
      <Experience {...props} job={job} select={choose} />
      <About {...props} />
      <Contact {...props} />
    </div>
  )
}
