import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { badgeInk, boardInk, frontInk } from './about-ink'
import { ease } from './story'

const width = 3.82,
  depth = 3.28
const contacts = [
  [-1.64, -1.37],
  [1.64, -1.37],
  [-1.64, 1.37],
  [1.64, 1.37],
]
const red = 0xff3b21

// A chamfer around the plan and a second, much smaller bevel around the
// depth catch different studio lights as the stack rotates.
function cut(w: number, h: number, d: number, corner: number) {
  const bevel = Math.min(0.018, h * 0.21)
  const x = w / 2 - bevel,
    z = d / 2 - bevel
  const path = new T.Shape()
  path.moveTo(-x + corner, z)
  path.lineTo(x - corner, z)
  path.lineTo(x, z - corner)
  path.lineTo(x, -z + corner)
  path.lineTo(x - corner, -z)
  path.lineTo(-x + corner, -z)
  path.lineTo(-x, -z + corner)
  path.lineTo(-x, z - corner)
  path.closePath()
  return new T.ExtrudeGeometry(path, {
    depth: h - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    steps: 1,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, bevel - h / 2, 0)
}

// Batch the enclosure, milled edges, pads and feet by finish. Each board is
// a separate rigid body so the draw cost is independent of the number of pins.
function fabrication(group: T.Group) {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  function place(mat: T.Material, g: T.BufferGeometry, x: number, y: number, z: number) {
    let batch = parts.get(mat)
    if (!batch) parts.set(mat, (batch = []))
    batch.push((g.index ? g.toNonIndexed() : g).translate(x, y, z))
  }
  return {
    plate(m: T.Material, w: number, h: number, d: number, y: number, c = 0.118, x = 0, z = 0) {
      place(m, cut(w, h, d, c), x, y, z)
    },
    block(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
      place(m, new T.BoxGeometry(w, h, d), x, y, z)
    },
    disk(m: T.Material, x: number, y: number, z: number, r: number, h: number, segments = 20) {
      place(m, new T.CylinderGeometry(r, r, h, segments), x, y, z)
    },
    finish() {
      for (const [material, items] of parts) {
        const merged = mergeGeometries(items)
        group.add(new T.Mesh(merged, material))
        items.forEach((item) => item.dispose())
      }
      parts.clear()
    },
  }
}

const flatVertex = /*glsl*/ `
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

// A continuous highlight follows the selected layer. The two components
// model a very thin luminous strip and its broader spill onto the casing.
function scanner(t: { value: number }, active: { value: number }) {
  const mat = new T.ShaderMaterial({
    uniforms: { t, strength: active },
    vertexShader: flatVertex,
    fragmentShader: /*glsl*/ `
      varying vec2 vUv;
      uniform float t,strength;
      void main(){
        float x=vUv.x;
        float d=abs(vUv.y-.5);
        float f=fract(t*.21);
        float glow=exp(-d*8.);
        float edge=smoothstep(0.,.085,x)*(1.-smoothstep(.915,1.,x));
        float hot=exp(-abs(x-(f*1.32-.16))*22.);
        vec3 color=vec3(1.,.074,.007)+hot*vec3(.0,.33,.18);
        float light=glow*.49+exp(-d*46.)+.57*hot*exp(-d*12.);
        gl_FragColor=vec4(color,edge*light*(.025+.975*strength));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(3.75, 0.38), mat)
  mesh.position.set(0, -0.154, depth / 2 + 0.017)
  return mesh
}

// Each optical link is a camera-facing ribbon spanning two actual terminals.
// The shader extrudes the narrow core and halo in view space, without a full
// screen post-processing pass or a transparent cylinder sorting problem.
function lightGuides(time: { value: number }) {
  const vertices = new T.BufferAttribute(new Float32Array(8 * 4 * 3), 3)
  vertices.setUsage(T.DynamicDrawUsage)
  const indices: number[] = [],
    uv: number[] = []
  for (let i = 0; i < 8; i++) {
    const j = i * 4
    indices.push(j, j + 1, j + 2, j + 1, j + 3, j + 2)
    uv.push(-1, i, 1, i, -1, i + 1, 1, i + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(indices)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('position', vertices)
  const uniforms = { t: time, bright: { value: 0 } }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        pos.x+=uv.x*.16;
        vUv=uv;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float t,bright;
      void main(){
        float x=abs(vUv.x);
        float y=fract(vUv.y);
        float z=fract(vUv.y*1.13-t*.56);
        float wave=exp(-abs(z-.5)*28.);
        float transition=smoothstep(.61,.98,abs(2.*y-1.));
        float highlight=transition*.64+wave;
        float shaft=exp(-x*x*220.);
        float halo=exp(-x*4.);
        float value=bright*(.68*shaft+halo*(.18+.53*highlight)+wave*shaft);
        vec3 color=vec3(1.,.068,.006)+vec3(.0,.48,.34)*highlight*shaft;
        gl_FragColor=vec4(color,value);
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  const p = new T.Vector3()
  function update(layers: T.Group[], intensity: number) {
    uniforms.bright.value = intensity
    layers.forEach((layer) => layer.updateMatrix())
    for (let i = 0; i < 8; i++) {
      const level = i >> 2
      const [x, z] = contacts[i % 4]
      for (let side = 0; side < 2; side++) {
        const v = i * 4 + 2 * side
        p.set(x, side === 0 ? -0.2 : 0.257, z).applyMatrix4(layers[level + side].matrix)
        vertices.setXYZ(v, p.x, p.y, p.z)
        vertices.setXYZ(v + 1, p.x, p.y, p.z)
      }
    }
    vertices.needsUpdate = true
  }
  return { mesh, update }
}

export function createAboutModel() {
  const group = new T.Group()
  group.name = 'Rohit Sharma / software stack'
  const mount = new T.Group()
  group.add(mount)
  const textures: T.Texture[] = []
  const time = { value: 0 }
  const guides = lightGuides(time)
  mount.add(guides.mesh)

  function metal(color: number, metalness: number, roughness: number) {
    return new T.MeshStandardMaterial({ color, metalness, roughness })
  }
  const silver = metal(0xeeeeeb, 0.75, 0.235)
  const graphite = metal(0x494947, 0.7, 0.32)
  const carbon = metal(0x171718, 0.46, 0.31)
  const rubber = metal(0x090908, 0.12, 0.6)
  const redMetal = metal(0xf4351e, 0.32, 0.235)
  redMetal.emissive.setHex(0xb11100)
  redMetal.emissiveIntensity = 0.48
  const leds = new T.MeshBasicMaterial({ color: red })

  function panel(
    owner: T.Group,
    map: T.Texture,
    w: number,
    h: number,
    y: number,
    z: number,
    top = true,
  ) {
    textures.push(map)
    const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
    if (top) face.rotation.x = -Math.PI / 2
    face.position.set(0, y, z)
    owner.add(face)
  }

  const levels = Array.from({ length: 3 }, (_, i) => {
    const tray = new T.Group()
    tray.name = ['Interface', 'Services', 'Data'][i]
    mount.add(tray)
    const active = { value: 0 }
    const rail = metal(0x8d1609, 0.42, 0.32)
    rail.emissive.setHex(red)
    tray.add(scanner(time, active))
    const { plate, block, disk, finish } = fabrication(tray)

    // Milled sandwich with an insulating gasket. Visible from the back as
    // well as the front when the visitor turns the assembly around.
    plate(carbon, width, 0.25, depth, 0)
    plate(i === 0 ? silver : graphite, width + 0.02, 0.059, depth + 0.02, 0.154)
    plate(rail, width - 0.036, 0.035, depth - 0.036, -0.142)
    plate(graphite, width - 0.024, 0.054, depth - 0.024, -0.186)
    plate(rubber, width - 0.19, 0.057, depth - 0.19, -0.233)
    plate(carbon, width - 0.13, 0.04, depth - 0.13, 0.197)
    panel(tray, boardInk(i), 3.517, 3.02, 0.219, 0)
    panel(tray, frontInk(i), 2.49, 0.1945, 0.001, depth / 2 + 0.0025, false)
    for (const s of [-1, 1]) {
      // Mirror the vents and the end stops.
      for (let n = 0; n < 28; n++) {
        const z = (n - 13.5) * 0.098
        block(n % 7 === 0 ? silver : graphite, s * (width / 2 + 0.003), 0, z, 0.041, 0.184, 0.049)
      }
      block(graphite, s * 1.5, 0, depth / 2, 0.378, 0.17, 0.021)
      block(rubber, s * 1.5, 0, depth / 2 + 0.013, 0.342, 0.126, 0.014)
      for (let k = 0; k < 5; k++) {
        block(
          k % 3 === 0 ? leds : silver,
          s * 1.5 + 0.062 * (k - 2),
          0,
          depth / 2 + 0.024,
          0.024,
          0.058,
          0.011,
        )
      }
      for (let n = 0; n < 14; n++) {
        const x = (n - 6.5) * 0.213
        block(graphite, x, -0.002, -depth / 2, 0.103, 0.145, 0.021)
        block(silver, x, 0.234, s * 1.451, 0.112, 0.026, 0.036)
      }
    }
    for (const [x, z] of contacts) {
      disk(rubber, x, 0.226, z, 0.141, 0.03)
      disk(silver, x, 0.248, z, 0.109, 0.025)
      disk(carbon, x, 0.261, z, 0.078, 0.014, 6)
      disk(i === 0 ? graphite : leds, x, 0.271, z, 0.041, 0.01)
      disk(graphite, x, -0.251, z, 0.108, 0.043)
      disk(i === 2 ? rubber : leds, x, -0.275, z, 0.048, 0.012)
    }

    if (i === 0) {
      plate(graphite, 2.054, 0.069, 2.015, 0.257, 0.086)
      plate(silver, 1.912, 0.052, 1.882, 0.312, 0.075)
      plate(redMetal, 1.817, 0.116, 1.787, 0.39, 0.068)
      panel(tray, badgeInk(), 1.694, 1.662, 0.449, 0)
      for (const s of [-1, 1]) {
        for (let n = 0; n < 18; n++) {
          const p = (n - 8.5) * 0.101
          block(silver, p, 0.242, s * 1.05, 0.042, 0.03, 0.149)
          block(silver, s * 1.075, 0.242, p, 0.145, 0.03, 0.039)
        }
        for (let n = 0; n < 6; n++) {
          block(rubber, s * 1.377, 0.244, (n - 2.5) * 0.326, 0.223, 0.054, 0.201)
          block(graphite, s * 1.377, 0.273, (n - 2.5) * 0.326, 0.209, 0.023, 0.18)
        }
      }
      // The top glass reflects a long light strip at glancing angles.
      const glass = new T.Mesh(
        cut(3.55, 0.058, 3.043, 0.094),
        new T.MeshStandardMaterial({
          color: 0xcfcfcd,
          metalness: 0.72,
          roughness: 0.14,
          opacity: 0.135,
          transparent: true,
          depthWrite: false,
        }),
      )
      glass.position.y = 0.493
      tray.add(glass)
    } else if (i === 1) {
      plate(carbon, 1.54, 0.081, 1.435, 0.261, 0.065)
      plate(silver, 1.413, 0.086, 1.312, 0.33, 0.077)
      plate(graphite, 1.325, 0.036, 1.235, 0.391, 0.098)
      for (const s of [-1, 1]) {
        for (let n = 0; n < 14; n++) {
          const p = (n - 6.5) * 0.094
          block(silver, p, 0.232, s * 0.76, 0.041, 0.019, 0.151)
          block(silver, s * 0.815, 0.232, p, 0.146, 0.019, 0.038)
        }
        for (let n = 0; n < 6; n++) {
          const z = (n - 2.5) * 0.397
          block(graphite, s * 1.239, 0.244, z, 0.464, 0.047, 0.289)
          block(carbon, s * 1.239, 0.302, z, 0.425, 0.072, 0.245)
          block(n === 1 ? leds : silver, s * 1.27, 0.342, z, 0.26, 0.009, 0.021)
        }
        for (let n = 0; n < 12; n++) {
          const x = (n - 5.5) * 0.146
          block(rubber, x, 0.26, s * 1.146, 0.102, 0.089, 0.214)
          block(silver, x, 0.307, s * 1.146, 0.097, 0.009, 0.2)
        }
      }
      for (let j = 0; j < 12; j++) {
        block(j % 4 === 0 ? redMetal : silver, (j - 5.5) * 0.097, 0.418, 0, 0.049, 0.046, 1.045)
      }
    } else {
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.728
        plate(graphite, 0.654, 0.078, 2.44, 0.261, 0.042, x)
        for (let k = 0; k < 6; k++) {
          const z = (k - 2.5) * 0.38
          block(rubber, x, 0.316, z, 0.578, 0.058, 0.331)
          block(carbon, x, 0.345, z, 0.546, 0.031, 0.311)
          block(silver, x, 0.362, z, 0.261, 0.006, 0.022)
          block(leds, x + 0.205, 0.363, z, 0.04, 0.008, 0.04)
        }
      }
      plate(carbon, 3.42, 0.125, 2.975, -0.307, 0.073)
      for (let j = 0; j < 35; j++) {
        block(graphite, (j - 17) * 0.094, -0.382, 0, 0.057, 0.14, 2.837)
      }
    }
    finish()
    return { tray, active, rail }
  })

  const trays = levels.map((level) => level.tray)
  function update(seconds: number, enter: number, selection: number) {
    time.value = seconds
    mount.rotation.x = 0.144 + 0.011 * Math.sin(seconds * 0.64)
    mount.rotation.z = -0.054 + 0.012 * Math.sin(seconds * 0.52)
    levels.forEach(({ tray, active, rail }, i) => {
      const selected = 1 - ease(0, 1, Math.abs(selection - i))
      const open = ease(0, 0.88, enter - (2 - i) * 0.06)
      const bob = Math.sin(seconds * 1.35 + i * 0.64)
      active.value = selected * open
      rail.emissiveIntensity = 0.021 + active.value * (0.85 + 0.12 * bob)
      tray.position.set(
        0.157 * selected * open,
        (1 - i) * (0.875 + open * 0.425) + 0.029 * open * bob + 0.044 * selected * open,
        (0.385 * selected - 0.113) * open,
      )
      tray.rotation.y = (1 - open) * (i - 1) * 0.48 - 0.06 * selected * open
      tray.scale.setScalar(0.83 + 0.17 * open)
    })
    guides.update(trays, ease(0.25, 0.87, enter))
  }
  update(0, 1, 0)
  function dispose() {
    const materials = new Set<T.Material>()
    group.traverse((child) => {
      if (child instanceof T.Mesh) {
        child.geometry.dispose()
        materials.add(child.material)
      }
    })
    materials.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
  }
  return { group, update, dispose }
}
