import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createWorkModels } from './work-models'
import { createAboutModel } from './about-model'
import { createContactModel } from './contact-model'
import { rooms, type Controls, type Room } from './gallery'
import { ease } from './story'
import { createTransfer } from './transfer'
import type { Journey } from './journey'

// Two penumbras under the chassis, attached to the turntable rather than the
// screen so that the footprint changes with the viewing angle.
function grounding() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { weight: { value: 1 } },
    vertexShader: `varying vec2 st;
    void main(){st=(uv-.5)*10.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
    uniform float weight;
    void main(){
      vec2 edge=abs(st)-vec2(1.68,1.07);
      float d=length(max(edge,0.)) + min(max(edge.x,edge.y),0.)-.34;
      vec2 spill=(st-vec2(.33,.26))*vec2(.48,.62);
      float a=.38*exp(-dot(spill,spill)*.72)+.32*(1.-smoothstep(-.2,.53,d))+.27*(1.-smoothstep(-.12,.15,d));
      gl_FragColor=vec4(.071,.048,.025,a*weight);
    }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(10, 10), mat)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

function rig() {
  const mount = new T.Group(),
    turntable = new T.Group(),
    shade = grounding()
  turntable.add(mount, shade)
  return { mount, turntable, shade, yaw: 0, pitch: 0 }
}

function scanner() {
  const beam = new T.Mesh(
    new T.PlaneGeometry(4.13, 3.04),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { sweep: { value: 0 } },
      vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;
      uniform float sweep;
      void main(){
        float d=abs(st.y-sweep);
        float line=1.-smoothstep(.002,.012,d);
        float bloom=.55*exp(-19.*d);
        gl_FragColor=vec4(1.,.065+.29*line,.025+.16*line,line+bloom);
      }`,
    }),
  )
  beam.position.y = -1.256
  beam.rotation.x = -Math.PI / 2
  return beam
}

export function createStudio(gl: T.WebGLRenderer, controls: Controls) {
  const stage = new T.Scene()
  const lens = new T.PerspectiveCamera(34, 1, 0.1, 80)
  const environment = new RoomEnvironment()
  const filter = new T.PMREMGenerator(gl)
  const probe = filter.fromScene(environment, 0.025, 0.1, 60, { size: 128 })
  environment.dispose()
  filter.dispose()
  const transfer = createTransfer(probe.texture)
  stage.environment = probe.texture
  stage.environmentIntensity = 0.6
  const softbox = new T.DirectionalLight(0xfff8f1, 2.38)
  softbox.position.set(-4, 7, 5)
  softbox.castShadow = true
  softbox.shadow.mapSize.set(1024, 1024)
  Object.assign(softbox.shadow.camera, {
    left: -3.9,
    right: 3.9,
    top: 3.9,
    bottom: -3.9,
    near: 2,
    far: 18,
  })
  softbox.shadow.camera.updateProjectionMatrix()
  softbox.shadow.normalBias = 0.012
  softbox.shadow.bias = -0.0002
  const rim = new T.DirectionalLight(0xf4f7ff, 2.7)
  rim.position.set(3.1, 3, -4)
  const sky = new T.HemisphereLight(0xffffff, 0x847f75, 0.53)
  const red = new T.PointLight(0xff3722, 0, 7)
  red.position.set(-2.3, -0.2, 1.7)
  stage.add(softbox, sky, rim, red)
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFSoftShadowMap

  const work = createWorkModels(),
    about = createAboutModel(),
    contact = createContactModel()
  const rigs = { work: rig(), about: rig(), contact: rig() }
  const models = [...work, about, contact]
  rigs.work.mount.add(...work.map((m) => m.group))
  rigs.about.mount.add(about.group)
  rigs.contact.mount.add(contact.group)
  for (const key of rooms) {
    const { turntable, shade, mount } = rigs[key]
    stage.add(turntable)
    shade.position.y = key === 'contact' ? -2.08 : key === 'about' ? -2.37 : -1.819
    mount.traverse((item) => {
      if (
        item instanceof T.Mesh &&
        item.material instanceof T.MeshStandardMaterial &&
        !item.material.transparent
      ) {
        item.castShadow = true
        item.receiveShadow = true
      }
    })
  }
  const beam = scanner()
  rigs.work.mount.add(beam)
  let job = controls.job,
    deployed = 1,
    travel = 0
  const act = [0, 0, 0]
  let selected = 0,
    start: number | null = null
  const printDuration = 2.08
  const direction = {
    work: new T.Vector3(4, 3.1, 7),
    about: new T.Vector3(4, 3.5, 7),
    contact: new T.Vector3(3.35, 3.16, 7),
  }
  const distance = 11.2
  const damp = T.MathUtils.damp
  const viewport = new T.Vector4()
  const warmup = new Set(models)
  let warmed = false
  function draw(key: Room, flight: Journey, dt: number, time: number) {
    const slot = controls[key]
    const { turntable, mount, shade } = rigs[key]
    const id = rooms.indexOf(key) + 1
    const relative = flight.position - id
    if (relative < -0.865 || relative > 0.53 || slot.height < 1) return
    const t = 1 + Math.min(0, relative)
    const enter = ease(0.29, 0.75, t)
    const size = ease(0.29, 0.455, t)
    if (size < 0.001) return
    const dark = key === 'about'
    const printer = key === 'contact'
    for (const k of rooms) rigs[k].turntable.visible = k === key
    const r = rigs[key]
    const hover = slot.dragging ? 42 : 10
    r.yaw = damp(r.yaw, slot.spin + slot.pointerX * 0.39, hover, dt)
    r.pitch = damp(r.pitch, slot.tilt + slot.pointerY * 0.26, hover, dt)
    const drift = Math.sin(time * 0.71) * 0.047
    turntable.rotation.y = drift + r.yaw
    mount.rotation.x = r.pitch
    mount.position.y =
      (dark ? 0.071 * Math.sin(time * 1.3) : 0.025 * Math.sin(time * 1.1)) - 0.13 * (1 - enter)
    turntable.scale.setScalar(size)
    shade.material.uniforms.weight.value = (dark ? 0.62 : 0.91) * enter * (1 - 0.68 * Math.abs(r.pitch))
    stage.environmentIntensity = dark ? 0.41 : 0.59
    stage.environmentRotation.y = 0.4 + 0.07 * Math.sin(time * 0.59)
    red.intensity = dark ? 4.2 : 0
    rim.intensity = dark ? 3.8 : 2.05
    softbox.intensity = dark ? 1.75 : 2.35
    if (key === 'work') {
      // The casting stays planted. Exchange the mechanisms only when fully
      // retracted, even if a fast scroll changes direction during the lift.
      if (enter < 0.08) {
        job = controls.job
        deployed = 1
      }
      deployed = T.MathUtils.clamp(deployed + dt * (job === controls.job ? 2.05 : -3.2), 0, 1)
      if (deployed === 0) job = controls.job
      const open = ease(0, 1, deployed)
      const extension = enter * open
      const lift = ease(0, 0.55, extension)
      travel = damp(travel, controls.travel, 8, dt)
      turntable.rotation.y += 0.38 * (1 - open) + 0.22 * Math.sin(travel * 2 * Math.PI)
      beam.visible = deployed < 0.85
      beam.material.uniforms.sweep.value = 0.5 + (job === controls.job ? 1 : -1) * deployed
      red.intensity = 6 * (1 - open)
      work.forEach((m, i) => {
        m.group.visible = i === job
      })
      const model = work[job]
      const goal = Number(controls.actions[job])
      act[job] += T.MathUtils.clamp(goal - act[job], -dt * 1.35, dt * 1.35)
      model.payload.visible = lift > 0.002
      model.payload.scale.y = lift
      model.payload.position.y = -1.277 * (1 - lift)
      model.update(time, extension, ease(0, 1, act[job]))
    } else if (dark) {
      selected = damp(selected, controls.selection, 7.5, dt)
      about.update(time, enter, selected)
    } else {
      contact.update(time, enter, start === null ? 0 : (time - start) / printDuration)
    }
    // Crane over the shared casting during a job change. Rejoin the
    // travelling camera before the next crossing.
    const crane =
      key === 'work' ? (1 - ease(0, 1, deployed)) * (1 - ease(0.01, 0.16, Math.abs(relative))) : 0
    lens.position.copy(direction[key]).setLength(distance - 2.15 * crane)
    lens.position.y += 1.65 * crane
    lens.lookAt(0, -1.18 * crane, 0)
    flight.project(lens, id)
    gl.render(stage, lens)
    warmup.delete(key === 'work' ? work[job] : dark ? about : contact)
  }
  return {
    prepared: () => warmed,
    warm() {
      // A compile alone leaves the bitmap uploads and shadow pass until first
      // sight. Draw one model per frame just before the film clears the buffer.
      if (warmup.size === 0 && warmed) return
      if (warmup.size === 0) {
        gl.getViewport(viewport)
        gl.setViewport(0, 0, 2, 2)
        transfer.warm(gl, lens)
        gl.setViewport(viewport)
        warmed = true
        return
      }
      const model = warmup.values().next().value!
      const key = model === about ? 'about' : model === contact ? 'contact' : 'work'
      for (const k of rooms) rigs[k].turntable.visible = k === key
      for (const m of work) m.group.visible = m === model
      lens.position.copy(direction[key]).setLength(distance)
      lens.lookAt(0, 0, 0)
      lens.clearViewOffset()
      gl.getViewport(viewport)
      gl.setViewport(0, 0, 2, 2)
      gl.render(stage, lens)
      gl.setViewport(viewport)
      warmup.delete(model)
    },
    render(flight: Journey, dt: number, time: number) {
      if (controls.consumed !== controls.feed) {
        controls.consumed = controls.feed
        start = time
      }
      if (start !== null && time - start >= printDuration) {
        start = null
        controls.printed()
      }
      if (flight.position === 0) return
      gl.autoClear = false
      for (const key of rooms) draw(key, flight, dt, time)
      transfer.draw(gl, flight, time)
      gl.autoClear = true
    },
    dispose() {
      transfer.dispose()
      beam.geometry.dispose()
      beam.material.dispose()
      softbox.shadow.dispose()
      for (const key of rooms) {
        rigs[key].shade.geometry.dispose()
        rigs[key].shade.material.dispose()
      }
      models.forEach((m) => m.dispose())
      probe.dispose()
      stage.clear()
    },
  }
}
