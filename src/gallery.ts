import { ease } from './story'

export const rooms = ['work', 'about', 'contact'] as const
export type Room = (typeof rooms)[number]
const slot = () => ({
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  spin: 0,
  tilt: 0,
  pointerX: 0,
  pointerY: 0,
  dragging: false,
})

/** The film ends at 0. Each whole number after it is a viewing position,
 * with space between the positions for the camera to travel. */
export function galleryControls() {
  return {
    work: slot(),
    about: slot(),
    contact: slot(),
    job: 0,
    actions: [false, false, false],
    selection: 0,
    feed: 0,
    consumed: 0,
    printed: () => {},
    travel: 0,
    route: 0,
    present: (_position: number) => {},
  }
}
export type Controls = ReturnType<typeof galleryControls>

export function observeGallery(controls: Controls, selectJob: (id: number) => void) {
  const page = document.documentElement
  const header = document.querySelector<HTMLElement>('.masthead')!
  const film = document.querySelector<HTMLElement>('.film')!
  const reel = document.querySelector<HTMLElement>('.reel')!
  const screens = rooms.map((key) => {
    const section = document.getElementById(key)!
    return {
      key,
      section,
      art: section.querySelector<HTMLElement>('.model-stage')!,
      layout: section.querySelector<HTMLElement>('.spread')!,
    }
  })
  let current = -1,
    height = 0,
    inset = 0,
    pin = 0
  const mobile = matchMedia('(max-width:900px),(max-aspect-ratio:11/10)')
  const live = page.dataset.mode === 'film'
  const measure = () => {
    height = film.offsetHeight
    inset = header.offsetHeight
    screens[0].section.classList.toggle(
      'natural-flow',
      screens[0].layout.offsetHeight > height - inset + 42,
    )
    pin = screens[0].section.offsetHeight - screens[0].layout.offsetHeight
    if (pin <= 1) controls.travel = 0
  }
  // Project the typography and the light in the room from the same eased
  // time as the WebGL camera. No CSS animation timers to fight a reversal.
  let previous = -1
  controls.present = (position) => {
    if (!live || previous === position) return
    previous = position
    const t = position % 1
    const lightOff = ease(1.22, 1.53, position) * (1 - ease(2.41, 2.78, position))
    const rush = ease(0.04, 0.34, t) * (1 - ease(0.66, 0.95, t))
    page.classList.toggle('in-about', lightOff > 0.5)
    page.classList.toggle('flying', rush > 0.025)
    page.style.setProperty('--midnight', String(lightOff))
    page.style.setProperty('--rush', String(rush))
    film.style.setProperty('--departure', String(1 - ease(0.01, 0.18, position)))
    screens.forEach(({ section }, i) => {
      const d = position - (i + 1)
      const reveal = mobile.matches
        ? ease(-0.146, -0.027, d) * (1 - ease(0.005, 0.116, d))
        : ease(-0.218, -0.035, d) * (1 - ease(0.025, 0.19, d))
      section.style.setProperty('--reveal', String(reveal))
      section.style.setProperty('--depart', String(ease(0, 0.24, d)))
      section.toggleAttribute('data-away', reveal < 0.12)
    })
  }
  const paint = () => {
    const reportEnd = reel.getBoundingClientRect().bottom
    const shots = screens.map(({ section, art }) => ({
      bounds: section.getBoundingClientRect(),
      box: art.getBoundingClientRect(),
    }))
    if (!live) {
      const dark = shots[1].bounds
      page.classList.toggle('in-about', dark.top < inset * 0.5 && dark.bottom >= inset * 0.5)
    }
    let chapter = '',
      route = 0
    shots.forEach(({ bounds, box }, idx) => {
      const { key, section } = screens[idx]
      const pose = controls[key]
      const landing = idx === 0 ? inset : 0
      const previousBottom = idx === 0 ? reportEnd : shots[idx - 1].bounds.bottom
      const elapsed = height - previousBottom
      const span = elapsed + bounds.top - landing
      if (live && span > 0) {
        const leg = elapsed < 0.75 ? 0 : bounds.top - landing < 0.75 ? 1 : elapsed / span
        route += leg
      }
      if (bounds.top <= inset + height * 0.22 && bounds.bottom > inset + height * 0.22) chapter = key
      // Freeze each target at the exact place its interactive surface will
      // occupy on arrival. Tall spreads retain native scrolling at the stop.
      pose.left = box.left
      const shift = Math.max(0, height - bounds.bottom) - Math.max(0, bounds.top - landing)
      pose.top = box.top + shift
      if (live)
        section.style.setProperty(
          '--track',
          Math.min(height * 0.6, Math.max(-height * 0.6, shift)) + 'px',
        )
      pose.width = box.width
      pose.height = box.height
      if (key === 'work' && pin > 1) {
        const p = Math.max(0, Math.min(1, (inset - bounds.top) / pin))
        const next = p < 0.27 ? 0 : p < 0.73 ? 1 : 2
        if (next !== current) {
          current = next
          selectJob(next)
        }
        controls.travel = p
      }
    })
    if (page.dataset.room !== chapter) page.dataset.room = chapter
    controls.route = route
  }
  const refresh = () => {
    measure()
    paint()
  }
  const observer = new ResizeObserver(refresh)
  screens.forEach(({ layout, art }) => {
    observer.observe(layout)
    observer.observe(art)
  })
  observer.observe(header)
  refresh()
  controls.present(controls.route)
  window.addEventListener('resize', refresh)
  window.addEventListener('scroll', paint, { passive: true })
  return () => {
    observer.disconnect()
    window.removeEventListener('resize', refresh)
    window.removeEventListener('scroll', paint)
    page.classList.remove('flying')
    controls.present = () => {}
    screens.forEach(({ section }) => section.removeAttribute('data-away'))
  }
}
