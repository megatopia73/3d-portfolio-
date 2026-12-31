import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as T from 'three'
import { createReceipt } from './receipt'
import { createWarehouse } from './warehouse'
import type { Controls } from './gallery'
import { createStudio } from './studio'
import { createJourney } from './journey'
import { ease, type Playhead } from './story'

type Props = { controls: Controls; playhead: Playhead; onReady: () => void; onFail: () => void }
const mix = T.MathUtils.lerp
const scaleLimit = () => Math.min(devicePixelRatio, window.innerWidth < 800 ? 2 : 1.65)

function FilmScene({ controls, playhead, onReady, onFail }: Props) {
  const receipt = useMemo(createReceipt, [])
  const interior = useMemo(createWarehouse, [])
  const { size, setDpr, gl, scene, camera } = useThree()
  const studio = useRef<ReturnType<typeof createStudio> | null>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      studio.current = createStudio(gl, controls)
    })
    return () => {
      cancelAnimationFrame(frame)
      studio.current?.dispose()
      studio.current = null
    }
  }, [gl, controls])
  const flight = useMemo(() => createJourney(controls), [controls])
  const pointer = useRef(new T.Vector2())
  const cameraRig = useMemo(
    () => ({
      hero: new T.PerspectiveCamera(),
      inside: new T.PerspectiveCamera(),
      aim: new T.Vector3(),
      up: new T.Vector3(),
      dir: new T.Vector3(),
    }),
    [],
  )
  const runtime = useRef({ started: false, seconds: 0, frameTime: 0, count: 0, quality: 1 })
  useEffect(() => {
    gl.domElement.addEventListener('webglcontextlost', onFail)
    return () => gl.domElement.removeEventListener('webglcontextlost', onFail)
  }, [gl, onFail])
  useEffect(() => {
    return () => {
      receipt.dispose()
      interior.dispose()
    }
  }, [receipt, interior])
  // Stage the room shaders and printed textures while the opening shot is on
  // screen. Spreading the uploads avoids a hitch on the first trip through.
  useEffect(() => {
    const queue = [...interior.textures, ...receipt.textures]
    let frame = requestAnimationFrame(() => {
      gl.compile(interior.group, camera, scene)
      function upload() {
        const texture = queue.shift()
        if (texture) gl.initTexture(texture)
        if (queue.length) frame = requestAnimationFrame(upload)
      }
      frame = requestAnimationFrame(upload)
    })
    return () => cancelAnimationFrame(frame)
  }, [gl, scene, camera, interior, receipt])
  useFrame(({ pointer: cursor }, dt) => {
    if (document.hidden) return
    const state = runtime.current
    const view = camera as T.PerspectiveCamera
    const a = size.width / size.height
    const portrait = a < 10 / 11 || (size.width <= 700 && a < 1)
    const step = Math.min(dt, 0.055)
    const t = playhead.target
    const diff = t - playhead.current
    if (t !== playhead.current) {
      playhead.current =
        Math.abs(diff) < 0.000015
          ? t
          : playhead.current + diff * (1 - Math.exp(-step * (15 + Math.abs(diff) * 11)))
      playhead.refresh?.()
    }
    state.seconds += step
    const time = state.seconds,
      p = playhead.current
    pointer.current.lerp(cursor, 1 - Math.exp(-step * 3.8))
    const { x, y } = pointer.current
    const { hero, inside, dir, up, aim } = cameraRig
    const returning = p > 0.5
    const insideBlend = ease(0.132, 0.209, p) * (1 - ease(0.865, 0.975, p))
    const macro = returning ? 1 - ease(0.865, 0.975, p) : ease(0.008, 0.134, p)
    // A condensed single line heading frees more vertical space on short screens.
    const singleLine = size.height <= 795 || size.width >= 550
    const portraitHeight = returning ? 32 : singleLine ? 40 : 43
    const wide = portrait
      ? Math.max(portraitHeight, 17 / a)
      : Math.max(size.height <= 550 ? 23.6 : 20.6, 28 / a)
    const coverage = portrait ? 0.85 : 0.737
    const macroH = 8.4 / (coverage * a)
    const height = mix(wide, macroH, macro)
    hero.aspect = inside.aspect = a
    hero.fov = mix(29, 42, macro)
    const dist = height / (2 * Math.tan(T.MathUtils.degToRad(hero.fov * 0.5)))
    const side = portrait ? (returning ? 0 : 0.085) : returning ? 0.12 : 0.224
    const across = mix(side, portrait ? 0.02 : 0.055, macro)
    const verticalOffset = portrait
      ? returning
        ? 0.043
        : singleLine
          ? 0.125
          : 0.159
      : size.height <= 550
        ? -0.019
        : -0.043
    const down = mix(verticalOffset, portrait ? 0.06 : 0, macro)
    dir
      .set(
        mix(-0.505 + x * 0.033, -0.04, macro),
        mix(0.79 + y * 0.035, 0.993, macro),
        mix(0.4, 0.106, macro),
      )
      .normalize()
    up.set(mix(-0.302 + x * 0.012, -0.037, macro), mix(0.235, 0.118, macro), -0.92)
    aim.set(0, 0, 0.4 * (1 - macro))
    hero.position.copy(aim).addScaledVector(dir, dist)
    hero.up.copy(up)
    hero.lookAt(aim)
    hero.translateX(-across * a * height)
    hero.translateY(down * height)
    // A single camera, continuous pose and focal length across the change of scale.
    const shot = interior.camera(p, a)
    inside.position.copy(shot.position)
    inside.lookAt(shot.target)
    view.near = mix(0.13, 0.005, ease(0.153, 0.227, p) * (1 - ease(0.75, 0.827, p)))
    view.fov = mix(hero.fov, shot.fov, insideBlend)
    view.position.lerpVectors(hero.position, inside.position, insideBlend)
    view.quaternion.slerpQuaternions(hero.quaternion, inside.quaternion, insideBlend)
    flight.update(size.width, size.height, step)
    if (flight.position > 0 && flight.position < 0.55) {
      flight.project(view, 0, dist / 11.2)
    } else {
      view.far = 240
      if (view.view?.enabled) view.clearViewOffset()
      view.updateProjectionMatrix()
    }
    receipt.group.visible = p < 0.209 || p > 0.77
    if (Number.isInteger(flight.position)) studio.current?.warm()
    if (flight.position < 0.55) {
      if (receipt.group.visible) receipt.update(p, time, x, y)
      interior.update(p, time, a, state.quality < 0.72)
      gl.render(scene, view)
    } else gl.clear()
    studio.current?.render(flight, step, time)
    if (!state.started && (controls.route === 0 || studio.current)) {
      state.started = true
      onReady()
    }
    if (dt < 0.12 && time > 1) {
      state.frameTime += dt
      state.count++
      if (state.count === 50) {
        const ms = state.frameTime * 20
        const next =
          ms > 23
            ? Math.max(0.58, state.quality - 0.15)
            : ms < 17.6
              ? Math.min(1, state.quality + 0.06)
              : state.quality
        if (next !== state.quality) {
          setDpr(scaleLimit() * next)
          state.quality = next
        }
        state.count = state.frameTime = 0
      }
    }
  }, 1)
  return (
    <>
      <primitive object={receipt.group} />
      <primitive object={interior.group} />
    </>
  )
}
export default function Stage(props: Props) {
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let active = true
    document.fonts.ready.then(() => {
      if (active) setLoaded(true)
    })
    return () => {
      active = false
    }
  }, [])
  return loaded ? (
    <Canvas
      dpr={scaleLimit()}
      camera={{ near: 0.005, far: 240 }}
      gl={{
        alpha: true,
        antialias: true,
        toneMapping: T.NoToneMapping,
        powerPreference: 'high-performance',
      }}
      eventSource={document.body}
      eventPrefix="client"
      flat
    >
      <FilmScene {...props} />
    </Canvas>
  ) : null
}
