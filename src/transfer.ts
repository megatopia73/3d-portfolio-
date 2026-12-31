import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { printTexture } from './warehouse-ink'
import { createTransferPaper } from './transfer-paper'
import { ease } from './story'
import type { Journey } from './journey'

const red = 0xff3920,
  ink = 0x111114,
  graphite = 0x323235,
  silver = 0xbebebc,
  ivory = 0xe9e6dc

function outline(path: T.Path, w: number, h: number, r: number) {
  path.moveTo(-w + r, h)
  path.lineTo(w - r, h)
  path.lineTo(w, h - r)
  path.lineTo(w, -h + r)
  path.lineTo(w - r, -h)
  path.lineTo(-w + r, -h)
  path.lineTo(-w, -h + r)
  path.lineTo(-w, h - r)
  path.closePath()
}
function frame(outer: number, inner: number, z: number, depth: number) {
  const path = new T.Shape(),
    hole = new T.Path()
  outline(path, 3.42 + outer, 1.96 + outer, 0.44 + outer * 0.55)
  outline(hole, 3.42 + inner, 1.96 + inner, 0.44 + inner * 0.55)
  path.holes.push(hole)
  const bevel = Math.min(0.038, (outer - inner) * 0.17, depth * 0.2)
  return new T.ExtrudeGeometry(path, {
    depth,
    bevelSegments: 2,
    bevelThickness: bevel,
    bevelSize: bevel,
  }).translate(0, 0, z - depth / 2)
}

// Recessed fasteners, machined bevels, vents and enamel share a single
// merged casting. Only the inset emitters use a second draw.
function casting(color: number, thick: boolean) {
  const enclosure: T.BufferGeometry[] = [],
    emitters: T.BufferGeometry[] = []
  const shade = new T.Color()
  function part(g: T.BufferGeometry, hex: number, lit = false) {
    const mesh = g.index ? g.toNonIndexed() : g
    if (g.index) g.dispose()
    const count = mesh.attributes.position.count
    const tint = new Float32Array(count * 3)
    shade.set(hex)
    for (let i = 0; i < count; i++) shade.toArray(tint, 3 * i)
    mesh.setAttribute('color', new T.BufferAttribute(tint, 3))
    ;(lit ? emitters : enclosure).push(mesh)
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    r = 0,
    lit = false,
  ) {
    part(
      (r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)).translate(x, y, z),
      c,
      lit,
    )
  }
  const face = thick ? 0.54 : 0.34
  part(frame(face + 0.065, -0.028, -0.17, 0.34), graphite)
  part(frame(face + 0.085, -0.02, -0.275, 0.042), silver)
  part(frame(face + 0.038, 0.035, 0.006, 0.036), ink)
  part(frame(face, 0.092, 0.105, 0.123), color)
  part(frame(0.078, 0.047, 0.097, 0.087), silver)
  part(frame(0.034, -0.016, 0.073, 0.052), ink)
  part(frame(0.008, -0.018, 0.102, 0.014), red, true)
  part(frame(-0.013, -0.042, -0.16, 0.045), red, true)
  for (const s of [-1, 1]) {
    const x = s * (3.42 + (face + 0.092) / 2)
    block(x, 0, 0.182, face * 0.58, 1.31, 0.067, ink, 0.02)
    block(x, 0, 0.219, face * 0.19, 1.07, 0.012, red, 0, true)
    for (const y of [-1, 1]) {
      for (let i = 0; i < 9; i++)
        block(x, y * (0.801 + i * 0.056), 0.194, face * 0.57, 0.026, 0.012, ink)
      for (let i = 0; i < 16; i++)
        block(
          s * (1.04 + i * 0.079),
          y * (1.96 + face * 0.57),
          0.194,
          0.04,
          face * 0.46,
          0.015,
          graphite,
        )
      block(s * 2.697, y * (1.96 + face * 0.57), 0.195, 0.432, 0.07, 0.02, ivory, 0, true)
      for (const [radius, z, c, sides] of [
        [0.084, 0.191, ink, 18],
        [0.063, 0.203, silver, 16],
        [0.036, 0.214, ink, 6],
      ]) {
        part(
          new T.CylinderGeometry(radius, radius, 0.018, sides)
            .rotateX(Math.PI / 2)
            .translate(x, 1.468 * y, z),
          c,
        )
      }
    }
  }
  const group = new T.Group()
  for (const pieces of [enclosure, emitters]) {
    const g = mergeGeometries(pieces)
    pieces.forEach((p) => p.dispose())
    const m =
      pieces === enclosure
        ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.47 })
        : new T.MeshBasicMaterial({ vertexColors: true })
    group.add(new T.Mesh(g, m))
  }
  return group
}
function nameplate(section: number) {
  const tex = printTexture(
    (c) => {
      c.fillStyle = '#111113'
      c.fillRect(0, 0, 1280, 196)
      c.fillStyle = '#ff3b21'
      c.fillRect(15, 16, 192, 164)
      c.fillStyle = '#171719'
      c.font = '400 112px Anton,sans-serif'
      c.fillText('0' + (section + 1), 48, 144)
      c.fillStyle = '#f9f7f0'
      c.textAlign = 'center'
      c.font = '500 96px "IBM Plex Mono",monospace'
      c.fillText(['W O R K', 'A B O U T', 'C O N T A C T'][section], 653, 131)
      for (let i = 0; i < 9; i++) c.fillRect(1090 + i * 18, 47, 6 + (i % 3) * 3, 103)
    },
    1280,
    196,
  )
  tex.colorSpace = T.SRGBColorSpace
  const plate = new T.Mesh(new T.PlaneGeometry(1.92, 0.294), new T.MeshBasicMaterial({ map: tex }))
  plate.position.set(0, 2.277, 0.202)
  return plate
}

// Counter-moving contacts in the dark middle bay. A single progression
// uniform moves the pulse along all sixteen copper lanes.
function traces() {
  const m = new T.ShaderMaterial({
    uniforms: { pulse: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 st;uniform float pulse;
      void main(){
        float x=abs(st.x-.5)*2.;
        float spread=1.-smoothstep(.26,.43,st.y)+smoothstep(.62,.79,st.y);
        float u=x*10.+spread*1.45;
        float lane=floor(u),g=abs(fract(u)-.5),aa=max(fwidth(u),.002);
        float copper=1.-smoothstep(.095-aa,.095+aa,g);
        float leading=st.y-pulse+.095*sin(lane*1.1);
        float hot=exp(-abs(leading)*16.);
        vec3 col=vec3(.059,.058,.06)+.025*cos(st.y*150.)+copper*vec3(.17,.16,.15);
        col+=vec3(1.,.073,.018)*(.55*exp(-g*6.)+.58*copper)*(.3+1.85*hot);
        col+=vec3(1.,.84,.55)*smoothstep(.75,.99,hot)*copper;
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(5.85, 10.3), m)
  plane.rotation.x = -Math.PI / 2
  const track = new T.Group()
  const base = new T.Mesh(
    new RoundedBoxGeometry(6.13, 0.215, 10.42, 1, 0.05),
    new T.MeshStandardMaterial({ color: graphite, metalness: 0.52, roughness: 0.37 }),
  )
  base.position.y = -0.12
  const contacts = new T.InstancedMesh(
    new T.BoxGeometry(0.11, 0.026, 0.122),
    new T.MeshStandardMaterial({ color: silver, metalness: 0.58, roughness: 0.28 }),
    80,
  )
  const matrix = new T.Matrix4()
  for (let i = 0; i < 80; i++) {
    contacts.setMatrixAt(
      i,
      matrix.makeTranslation(i % 2 === 0 ? 2.991 : -2.991, 0, (Math.floor(i / 2) - 19.5) * 0.258),
    )
  }
  track.add(plane, base, contacts)
  track.position.z = -3.34
  return { track, pulse: m.uniforms.pulse }
}

export function createTransfer(environment: T.Texture) {
  const bay = new T.Scene()
  bay.environment = environment
  bay.environmentIntensity = 0.84
  const key = new T.DirectionalLight(0xfff8ef, 2.7)
  key.position.set(-4, 6, 5)
  const rim = new T.DirectionalLight(0xdbe5ff, 3.2)
  rim.position.set(3, 5, -7)
  const pulse = new T.PointLight(red, 14, 8.8)
  bay.add(key, rim, pulse, new T.HemisphereLight(0xfff9f0, 0x696460, 0.6))
  const paper = createTransferPaper()
  const { track: pcb, pulse: signal } = traces()
  const entries = [red, graphite, ivory].map((color, i) => {
    const gate = casting(color, true)
    gate.add(nameplate(i))
    bay.add(gate)
    return gate
  })
  const fins = casting(ink, false)
  const ribs = Array.from({ length: 5 }, (_, i) => (i === 0 ? fins : fins.clone()))
  bay.add(paper.group, pcb, ...ribs)
  function update(section: number, t: number, time: number, aspect: number) {
    const circuit = section === 1
    const width = 0.57 + 0.43 * ease(0.45, 1.35, aspect)
    // The far end of the track must clear even the tall portrait frustum
    // before this crossing can be culled on a reverse scrub.
    const drop = 10 * (1 - ease(0.043, 0.343, t)) + 16 * (1 - ease(0.03, 0.19, t))
    entries.forEach((gate, i) => {
      gate.visible = i === section
      if (!gate.visible) return
      gate.position.set(0, -drop, section === 2 ? -4.7 : 0.28)
      gate.scale.set(width, 1, 1)
    })
    ribs.forEach((rib, i) => {
      const count = circuit ? 5 : section === 2 ? 1 : 2
      rib.visible = i < count
      if (!rib.visible) return
      rib.position.set(0, -drop, section === 2 ? -1.4 : -0.05 - (i + 1) * (circuit ? 1.58 : 3.4))
      rib.rotation.z = circuit ? Math.sin((i + 1) * 0.72 + 2 * t) * 0.055 : 0
      rib.scale.set(width, 1, 1)
    })
    paper.group.visible = !circuit
    paper.group.position.y = -drop
    paper.group.scale.x = Math.max(width, 0.76)
    pcb.visible = circuit
    pcb.position.y = -1.63 - drop
    pcb.scale.x = width
    signal.value = ease(0.28, 0.72, t)
    if (!circuit) paper.update(section, t, time)
    pulse.position.set(1.35 * Math.sin(t * 11), 0.38, -10 * ease(0.29, 0.75, t))
    bay.environmentRotation.y = t * 0.59
  }
  return {
    draw(gl: T.WebGLRenderer, flight: Journey, time: number) {
      const { section, t, camera } = flight
      if (t <= 0.07 || t > 0.77) return
      update(section, t, time, camera.aspect)
      gl.render(bay, camera)
    },
    warm(gl: T.WebGLRenderer, lens: T.Camera) {
      paper.warm(gl)
      gl.render(bay, lens)
    },
    dispose() {
      paper.dispose()
      const unique = new Set<T.Mesh>()
      for (const item of [...entries, pcb, fins])
        item.traverse((o) => {
          if (o instanceof T.Mesh) unique.add(o)
        })
      for (const mesh of unique) {
        if (mesh instanceof T.InstancedMesh) mesh.dispose()
        mesh.geometry.dispose()
        const material = mesh.material as T.MeshBasicMaterial
        material.map?.dispose()
        material.dispose()
      }
      bay.clear()
    },
  }
}
