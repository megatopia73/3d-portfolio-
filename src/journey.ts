import * as T from 'three'
import { rooms, type Controls } from './gallery'
import { ease } from './story'

const { lerp, clamp, radToDeg } = T.MathUtils
const radius = 11.2
const length = 25
const Y = new T.Vector3(0, 1, 0)
const X = new T.Vector3(1, 0, 0)
const Z = new T.Vector3(0, 0, 1)

// In the local coordinates of each crossing, the departing model sits
// above the rail, the opening looks down -Z and the destination is set
// back by 25 units. Only the local coordinate system changes at a stop.
export function createJourney(controls: Controls) {
  const camera = new T.PerspectiveCamera(52, 1, 0.06, 120)
  const offset = new T.Vector3(),
    delta = new T.Vector3()
  const angle = new T.Quaternion(),
    turn = new T.Quaternion(),
    destination = new T.Quaternion()
  const stops = Array.from({ length: 4 }, () => ({ x: 0, y: 0, fov: 29 }))
  const flight = {
    camera,
    position: -1,
    section: 0,
    t: 0,
    update(w: number, h: number, dt: number) {
      const gap = controls.route - flight.position
      // Direct links land immediately. A normal scrub can trail the finger
      // a little, but cannot coast into the next section on a reversal.
      const p =
        flight.position < 0 || Math.abs(gap) > 0.72 || Math.abs(gap) < 0.00025
          ? controls.route
          : controls.route - clamp(gap * Math.exp(-dt * 13), -0.14, 0.14)
      controls.present(p)
      const section = clamp(Math.floor(p), 0, 2),
        t = p - section
      flight.position = p
      flight.section = section
      flight.t = t
      rooms.forEach((key, i) => {
        const slot = controls[key],
          shot = stops[i + 1]
        const unit = Math.max(
          1,
          Math.min(
            slot.width / (i === 1 ? 5.48 : 5.82),
            slot.height / (i === 1 ? 5.43 : i === 2 ? 5.55 : 5.34),
          ),
        )
        shot.fov = 2 * radToDeg(Math.atan(h / (2 * unit * radius)))
        shot.x = w * 0.5 - (slot.left + slot.width * 0.5)
        shot.y = h * 0.5 - (slot.top + slot.height * (i === 0 ? 0.457 : 0.48))
      })
      const from = stops[section],
        to = stops[section + 1]
      const aspect = w / h,
        narrow = 1 - ease(0.57, 1.3, aspect)
      const sign = section === 2 ? -1 : 1
      const align = ease(0.075, 0.48, t),
        approach = ease(0.69, 0.965, t)
      const run = ease(0, 1, t)
      const arc = Math.sin(align * Math.PI)
      const easeIn = ease(0.05, 0.37, t),
        easeOut = ease(0.49, 0.765, t)
      offset.set(sign * (section === 0 ? 2.4 : 4.9), section === 0 ? 5.35 : 3.9, 0)
      camera.position.copy(offset).multiplyScalar(1 - align)
      camera.position.z = radius - length * run
      camera.position.y -= 0.44 * arc
      camera.quaternion.setFromAxisAngle(Y, sign * arc * 0.155)
      camera.quaternion.multiply(angle.setFromAxisAngle(X, -arc * 0.19))
      const bank = sign * (0.24 * arc - 0.115 * Math.sin(Math.PI * ease(0.34, 0.82, t)))
      camera.quaternion.multiply(angle.setFromAxisAngle(Z, bank))
      // The lens widens under the gate, then tightens to frame the mechanism
      // as the track bends out into the next bay.
      const wide = lerp(60, 83, narrow)
      const portraitFov = radToDeg(2 * Math.atan(5.9 / (2 * aspect * 13.3)))
      const detail = Math.max(section === 2 ? 27 : 24.5, portraitFov)
      const expansion = lerp(from.fov, wide, easeIn) - 4.6 * Math.sin(Math.PI * ease(0, 0.27, t))
      camera.fov = lerp(lerp(expansion, detail, easeOut), to.fov, ease(0.765, 0.965, t))
      const shift = 1 - ease(0.06, 0.4, t)
      const clearance =
        section === 2 ? h * 0.052 * (1 - narrow) * Math.sin(Math.PI * ease(0.62, 0.96, t)) : 0
      camera.setViewOffset(
        w,
        h,
        from.x * shift + to.x * approach,
        from.y * shift + to.y * approach - clearance,
        w,
        h,
      )
      destination.setFromAxisAngle(Y, sign * (section === 0 ? 0.92 : section === 1 ? 1.08 : 0.71))
      destination.multiply(angle.setFromAxisAngle(X, section === 2 ? 0.13 : -0.28))
      turn.identity().slerp(destination, ease(0.69, 0.975, t))
      // Orbit on exit. Keep the destination on the optical axis during
      // the turn, including when travelling backwards through the gate.
      camera.position.z += length
      camera.position.applyQuaternion(turn)
      camera.position.z -= length
      camera.quaternion.premultiply(turn)
    },
    // Apply one camera pose in a model's original lighting space. Scale the
    // near/far planes together to preserve the common depth buffer even for
    // the much larger paper roll in the opening film.
    project(view: T.PerspectiveCamera, id: number, scale = 1) {
      const arriving = id === flight.section + 1
      delta.copy(camera.position)
      angle.copy(camera.quaternion)
      if (arriving) {
        delta.z += length
        turn.copy(destination).invert()
        delta.applyQuaternion(turn)
        angle.premultiply(turn)
      } else delta.sub(offset)
      delta.z -= radius
      view.position.addScaledVector(delta.applyQuaternion(view.quaternion), scale)
      view.quaternion.multiply(angle)
      view.near = camera.near * scale
      view.far = camera.far * scale
      view.fov = camera.fov
      const v = camera.view!
      view.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height)
    },
  }
  return flight
}
export type Journey = ReturnType<typeof createJourney>
