import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as T from 'three'
import { createReceipt } from './receipt'
import { createWarehouse } from './warehouse'
import type { Controls } from './gallery'
import { createStudio } from './studio'
import { createJourney } from './journey'
import { createOpening } from './opening'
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
  const opening = useMemo(() => createOpening(playhead), [playhead])
  useEffect(() => opening.listen(), [opening])
  const cameraRig = useMemo(
    () => ({
      hero: new T.PerspectiveCamera(),
      inside: new T.PerspectiveCamera(),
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
  useFrame((_, dt) => {
    if (document.hidden) return
    const state = runtime.current
    const view = camera as T.PerspectiveCamera
    const a = size.width / size.height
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
    opening.tick(Math.min(step, 0.033), state.started)
    const { x, y } = opening.eye
    const { hero, inside } = cameraRig
    const insideBlend = ease(0.132, 0.209, p) * (1 - ease(0.865, 0.975, p))
    inside.aspect = a
    const dist = opening.frame(hero, size.width, size.height, p, time)
    // A single camera, continuous pose and focal length across the change of scale.
    const shot = interior.camera(p, a)
    inside.position.copy(shot.position)
    inside.lookAt(shot.target)
    view.near = mix(0.13, 0.005, ease(0.153, 0.227, p) * (1 - ease(0.75, 0.827, p)))
    view.filmOffset = hero.filmOffset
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
      if (receipt.group.visible) receipt.update(p, time, x, y, playhead.opening)
      interior.update(p, time, a, state.quality < 0.72)
      gl.render(scene, view)
    } else gl.clear()
    studio.current?.render(flight, step, time)
    if (!state.started && studio.current && (playhead.opening === 1 || studio.current.prepared())) {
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
