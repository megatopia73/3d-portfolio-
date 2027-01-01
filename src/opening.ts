import * as T from 'three'
import { ease, type Playhead } from './story'

const mix = T.MathUtils.lerp
const duration = 3.1

/** One continuous lens move from the bearing to the barcode. The home
 * camera and the scroll sequence meet at the same angle and focal length. */
export function createOpening(playhead: Playhead) {
  const target = new T.Vector2(),
    filtered = new T.Vector2(),
    eye = new T.Vector2()
  const axis = new T.Vector3(),
    focus = new T.Vector3()
  const hub = new T.Vector3(-6.62, -2.193, -4.4)
  const start = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().lookAt(
      new T.Vector3(-1, 0.29, -0.09),
      new T.Vector3(),
      new T.Vector3(0, 0.89, -0.47),
    ),
  )
  let returning = false,
    release = 0,
    rewind = 0
  let presented = -1

  function listen() {
    function follow(event: PointerEvent) {
      if (event.pointerType === 'touch' || !event.isPrimary) return
      target
        .set((2 * event.clientX) / innerWidth - 1, 1 - (2 * event.clientY) / innerHeight)
        .clampScalar(-1, 1)
    }
    const rest = () => target.set(0, 0)
    window.addEventListener('pointermove', follow, { passive: true })
    document.documentElement.addEventListener('pointerleave', rest)
    window.addEventListener('blur', rest)
    return () => {
      window.removeEventListener('pointermove', follow)
      document.documentElement.removeEventListener('pointerleave', rest)
      window.removeEventListener('blur', rest)
    }
  }
  function tick(dt: number, ready: boolean) {
    // Two exponential filters damp both the position and the rate of change.
    filtered.lerp(target, 1 - Math.exp(-dt * 21))
    eye.lerp(filtered, 1 - Math.exp(-dt * 11))
    if (playhead.replay) {
      playhead.replay = false
      returning = true
      rewind = 0
    }
    if (playhead.skip || playhead.target > 0.0005 || scrollY > 2) {
      returning = false
      release = 1
      playhead.skip = false
    }
    let value = playhead.opening
    if (release) {
      value = Math.min(1, value + dt * 3.8)
      if (value === 1) release = 0
    } else if (returning) {
      rewind = Math.min(1, rewind + dt / 0.86)
      value = 1 - ease(0, 1, rewind)
      if (rewind === 1) returning = false
    } else if (ready && value < 1) {
      value = Math.min(1, value + dt / duration)
    }
    // The first scroll gesture takes precedence, even if the user jumps
    // straight to a different chapter while WebGL is still starting.
    playhead.opening = Math.max(value, ease(0, 0.06, playhead.current))
    if (presented !== playhead.opening) {
      presented = playhead.opening
      playhead.presentOpening?.(presented)
    }
  }
  function frame(hero: T.PerspectiveCamera, width: number, height: number, p: number, time: number) {
    const a = width / height
    const portrait = a <= 10 / 11 || (width <= 700 && a <= 1)
    const report = p > 0.5
    const macro = report ? 1 - ease(0.865, 0.975, p) : ease(0.008, 0.134, p)
    const singleLine = height <= 795 || width >= 550 || a >= 0.5
    const portraitHeight = report ? 32 : singleLine && height > 700 ? 40 : 43
    const wide = portrait
      ? Math.max(portraitHeight, 17 / a)
      : Math.max(height <= 550 ? 23.6 : 21.65, 28 / a)
    const macroH = 8.4 / ((portrait ? 0.85 : 0.737) * a)

    const u = playhead.opening
    const reveal = ease(0.045, 0.905, u)
    const glide = ease(0.025, 0.84, u)
    const swing = Math.sin(Math.PI * ease(0, 0.99, u))
    const settle = Math.sin(Math.PI * ease(0.59, 1, u))
    const respond = ease(0.24, 0.92, u) * (1 - ease(0.002, 0.09, p))
    const x = eye.x * respond,
      y = eye.y * respond
    const strength = portrait ? 0.53 : 1
    const idle = Math.sin(time * 0.69) * 0.012 * respond
    const launchHeight = portrait ? Math.max(14.5, 6.9 / a) : Math.max(6.83, 9.7 / a)
    const framing = mix(wide, macroH, macro)
    const span =
      mix(launchHeight, framing, reveal) *
      (1 + 0.033 * settle - 0.027 * strength * y - 0.013 * strength * x)
    hero.aspect = a
    hero.fov = mix(36, mix(29, 42, macro), glide) - 4.5 * swing
    const dist = span / (2 * Math.tan(T.MathUtils.degToRad(hero.fov * 0.5)))

    const side = portrait ? (report ? 0 : 0.085) : report ? 0.12 : 0.224
    const across =
      mix(portrait ? 0.042 : 0.239, mix(side, portrait ? 0.02 : 0.055, macro), glide) -
      x * 0.012 * strength
    const baseline = portrait
      ? report
        ? 0.043
        : singleLine
          ? 0.125
          : 0.159
      : height <= 550
        ? -0.019
        : -0.026
    const down =
      mix(portrait ? 0.159 : 0.002, mix(baseline, portrait ? 0.06 : 0, macro), glide) +
      y * 0.012 * strength
    axis
      .set(
        mix(-0.505 + strength * (x * 0.19 + idle), -0.04, macro),
        mix(0.79 + y * 0.135 * strength, 0.993, macro),
        mix(0.4 - y * 0.119 * strength, 0.106, macro),
      )
      .normalize()
    hero.up.set(
      mix(-0.302 + 0.063 * x * strength, -0.037, macro),
      mix(0.235 + 0.062 * y * strength, 0.118, macro),
      -0.92,
    )
    hero.position.copy(axis)
    hero.lookAt(0, 0, 0)
    hero.quaternion.slerp(start, 1 - glide)
    hero.rotateZ(-0.084 * swing + 0.042 * settle - 0.025 * x * strength)
    focus.set(0, 0, 0.4 * (1 - macro)).lerp(hub, 1 - glide)
    focus.y += 0.52 * swing
    focus.z += 1.22 * swing
    hero.position.copy(focus)
    hero.translateZ(dist)
    // Frame wide screens with a lens shift. Moving the whole camera outward
    // would skew the hub relative to the loading still on each aspect ratio.
    const cameraAspect = report ? a : mix(portrait ? 0.47 : 1.6, a, macro)
    hero.translateX(-across * cameraAspect * span)
    // Keep the end cap clear of the name as it arcs across a narrower display.
    const clearance =
      portrait || report
        ? 0
        : (1 - macro) *
          (0.067 * (1 - ease(1.3, 1.9, a)) * ease(0.08, 0.34, u) * (1 - ease(0.42, 0.74, u)) +
            0.054 * (1 - ease(1.31, 1.62, a)) * ease(0.1, 0.46, u))
    const shift = (cameraAspect - a) * across - clearance * a
    hero.filmOffset = ((shift * span) / dist) * hero.getFilmWidth()
    hero.translateY(down * span)
    return dist
  }
  return { eye, listen, tick, frame }
}
