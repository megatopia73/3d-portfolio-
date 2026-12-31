import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { email } from './profile'
import { ease } from './story'

type Paint = (ctx: CanvasRenderingContext2D) => void
const mono = '"IBM Plex Mono", monospace'
const display = 'Anton, sans-serif'
const graphite = '#171716'

function surface(w: number, h: number, draw: Paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}

function serial(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  for (let j = 0; j < 180;) {
    const stroke = 1 + ((j * j + 5 * j + 11) % 4)
    c.fillRect(x + (j * w) / 180, y, (w * stroke) / 180, h)
    j += stroke + 1 + (j % 3)
  }
}

function contactInk() {
  return surface(1200, 1100, (c) => {
    c.fillStyle = '#fffdf6'
    c.fillRect(0, 0, 1200, 1100)
    c.fillStyle = graphite
    const dash = (y: number) => {
      for (let i = 82; i < 1120; i += 25) c.fillRect(i, y, 16, 4)
    }
    c.font = '500 39px ' + mono
    c.fillText('CONTACT   /   01', 82, 103)
    c.fillText('TKT. 00023', 880, 103)
    dash(143)
    c.font = '400 181px ' + display
    c.fillText('ROHIT SHARMA', 75, 353, 1040)
    c.font = '500 44px ' + mono
    c.fillText('S O F T W A R E   E N G I N E E R', 83, 430, 1035)
    dash(475)
    c.font = '650 98px "Inter Variable", sans-serif'
    c.fillText(email, 79, 605, 1040)
    c.font = '500 42px ' + mono
    c.fillText('GHAZIABAD, INDIA', 83, 703)
    dash(758)
    serial(c, 84, 816, 1035, 124)
    c.font = '500 34px ' + mono
    c.fillText('0  2 3 0 7 1 8  4 2 0 0 2 3  9', 88, 995)
    // A deliberately imperfect ink impression, separate from the thermal print.
    c.save()
    c.translate(920, 706)
    c.rotate(-0.163)
    c.fillStyle = c.strokeStyle = '#e03215'
    c.lineWidth = 10
    c.strokeRect(-184, -65, 368, 130)
    c.lineWidth = 3
    c.strokeRect(-171, -52, 342, 104)
    c.font = '400 81px ' + display
    c.textAlign = 'center'
    c.fillText('OPEN', 0, 35)
    for (const d of [-1, 1]) {
      c.beginPath()
      c.arc(d * 131, 0, 14, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
  })
}

// Map the paper's physical arc length to a ribbon. Printing reveals additional
// material at the slot, so letters keep their scale throughout each feed.
function ticket(map: T.Texture) {
  const paper = new T.PlaneGeometry(2.88, 2.65, 128, 56)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      ink: { value: map },
      seconds: { value: 0 },
      feed: { value: 1 },
      tear: { value: 0 },
      kick: { value: 0 },
    },
    vertexShader: `
      uniform float seconds,feed,tear,kick;
      varying vec2 st;
      varying float shadow;
      varying vec3 point;
      void main(){
        float s=uv.y*feed;
        float x=position.x;
        float teeth=mod(floor(uv.x*128.+.5),2.);
        float tip=(teeth-.5)*.027*step(.999,uv.y);
        float breath=sin(seconds*1.6+x*.64)*.026;
        // Sweep the cutter from right to left before lifting the last corner.
        float released=smoothstep(0.,.36,tear+uv.x*.24-.235);
        float top=s*s;
        float curl=top*(.66+.23*x+breath+.08*kick)-.36*sin(s*4.)*s;
        float lifted=released*(1.-s);
        vec3 p=vec3(x-.09*top, s*2.62-curl*.15+tip, -curl);
        p.y+=top*(x*.052+breath*.67)+lifted*.19;
        p.z-=lifted*.36+sin(tear*3.14159)*top*.55;
        p.z+=.013*sin(x*5.3+seconds*.79)*s+.019*x*x*s;
        p.y+=.043*sin(s*3.14159)*sin(x*1.8);
        st=vec2(uv.x,1.-feed+s);
        shadow=(1.-exp(-s*24.)*.62)*(.98-.04*x+.014*sin(x*8.));
        point=(modelViewMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*vec4(point,1.);
      }
    `,
    fragmentShader: `
      varying vec2 st;
      varying float shadow;
      varying vec3 point;
      uniform sampler2D ink;
      float fibers(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 n=normalize(cross(dFdx(point),dFdy(point)));
        vec3 paper=texture2D(ink,st).rgb;
        if(!gl_FrontFacing)paper=vec3(.78,.758,.706)+paper*.065;
        float tooth=(fibers(floor(st*vec2(1050.,980.)))-.5)*.073;
        float speck=(fibers(gl_FragCoord.xy)-.5)*.046;
        float light=.63+.36*dot(n,normalize(vec3(-.35,.5,.79)));
        paper*=light*shadow+tooth+speck;
        paper+=.031*vec3(1.,.87,.71)*(1.-shadow);
        gl_FragColor=vec4(paper,1.);
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(paper, material)
  mesh.frustumCulled = false
  return mesh
}

// Turn the ridges directly into the dial surface, avoiding a separate mesh per tooth.
function knurl(radius: number, length: number) {
  const count = 72
  const g = new T.CylinderGeometry(radius, radius, length, count * 3, 1, true)
  const p = g.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const u = i % (count * 3 + 1)
    const depth = u % 3 === 0 ? 0.966 : 1
    p.setXYZ(i, p.getX(i) * depth, p.getY(i), p.getZ(i) * depth)
  }
  g.computeVertexNormals()
  return g
}

export function createContactModel() {
  const group = new T.Group()
  group.name = 'RS-023 / Ticket press'
  const fixed = new T.Group()
  group.add(fixed)
  const finish = (color: T.ColorRepresentation, roughness = 0.46, metalness = 0.08) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const vermilion = finish('#f33817', 0.285, 0.18)
  const lid = finish('#ff421e', 0.31, 0.17)
  const seam = finish('#68150b', 0.6)
  const resin = finish('#212023', 0.37, 0.25)
  const rubber = finish('#0b0c0c', 0.71, 0.03)
  const silver = finish('#d7d4cb', 0.245, 0.86)
  const darkSteel = finish('#4b4c4b', 0.35, 0.75)
  const ivory = finish('#eeeae1', 0.3)
  const whiteLed = new T.MeshBasicMaterial({ color: '#fff6db' })
  const redLed = new T.MeshBasicMaterial({ color: '#ff3b21' })
  const textures: T.Texture[] = []
  function mark(w: number, h: number, draw: Paint) {
    const tex = surface(w, h, draw)
    textures.push(tex)
    return new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  }
  function add(
    parent: T.Object3D,
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(g, m)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function box(
    parent: T.Object3D,
    m: T.Material,
    w: number,
    h: number,
    d: number,
    r: number,
    x: number,
    y: number,
    z: number,
  ) {
    return add(
      parent,
      r > 0 ? new RoundedBoxGeometry(w, h, d, r > 0.07 ? 3 : 1, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    )
  }
  function drum(
    parent: T.Object3D,
    m: T.Material,
    r: number,
    len: number,
    x: number,
    y: number,
    z: number,
  ) {
    const item = add(parent, new T.CylinderGeometry(r, r, len, 56), m, x, y, z)
    item.rotation.z = -Math.PI / 2
    return item
  }
  function decal(
    parent: T.Object3D,
    m: T.Material,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    flat = false,
  ) {
    const item = add(parent, new T.PlaneGeometry(w, h), m, x, y, z)
    if (flat) item.rotation.x = -Math.PI / 2
    return item
  }

  // The enclosure has a pitched service deck and a separate sprung lid.
  const pitch = 0.22
  const deckHeight = -0.51
  const deck = new T.Group()
  deck.position.y = deckHeight
  deck.rotation.x = pitch
  fixed.add(deck)
  const shape = new T.Shape()
  const rise = Math.tan(pitch)
  shape.moveTo(-1.36, -1.69)
  shape.lineTo(1.36, -1.69)
  shape.lineTo(1.36, deckHeight + rise * 1.36 - 0.097)
  shape.lineTo(-1.36, deckHeight - rise * 1.36 - 0.097)
  shape.closePath()
  const shell = new T.ExtrudeGeometry(shape, {
    depth: 4.02,
    bevelSize: 0.089,
    bevelThickness: 0.095,
    bevelSegments: 7,
  })
  shell.rotateY(Math.PI / 2)
  add(fixed, shell, vermilion, -2.01, 0, 0)
  box(fixed, rubber, 3.94, 0.26, 2.75, 0.12, 0, -1.82, 0)
  box(fixed, resin, 4.11, 0.11, 2.81, 0.05, 0, -1.786, 0)
  for (const x of [-1.59, 1.59]) {
    for (const z of [-1.06, 1.06]) box(fixed, rubber, 0.53, 0.15, 0.47, 0.07, x, -1.96, z)
  }
  box(deck, seam, 4.115, 0.062, 2.877, 0.029, 0, -0.003, -0.095)
  box(deck, lid, 4.18, 0.166, 2.935, 0.079, 0, 0.081, -0.1)
  // Recessed paper channel, exposed stainless drum, guide flanges and cutter rail.
  const slot = -0.442
  box(deck, seam, 3.771, 0.067, 0.711, 0.031, 0, 0.161, slot)
  box(deck, resin, 3.711, 0.113, 0.685, 0.05, 0, 0.195, slot)
  box(deck, rubber, 3.48, 0.071, 0.522, 0.035, 0, 0.239, slot)
  drum(deck, darkSteel, 0.117, 3.35, 0, 0.253, slot - 0.134)
  drum(deck, silver, 0.069, 3.3, 0, 0.272, slot + 0.113)
  box(deck, resin, 3.39, 0.094, 0.076, 0.023, 0, 0.282, slot + 0.202)
  box(deck, silver, 3.23, 0.017, 0.056, 0.008, 0, 0.332, slot + 0.201)
  for (const d of [-1, 1]) {
    box(deck, resin, 0.23, 0.19, 0.55, 0.061, d * 1.692, 0.263, slot - 0.02)
    box(deck, darkSteel, 0.056, 0.156, 0.426, 0.021, d * 1.549, 0.265, slot - 0.03)
    box(deck, silver, 0.045, 0.053, 0.178, 0.012, d * 1.707, 0.34, slot - 0.02)
    for (let j = 0; j < 3; j++) {
      const x = d * (1.491 + j * 0.043)
      drum(deck, resin, 0.119, 0.019, x, 0.253, slot - 0.134)
    }
  }
  // Linear vents and metal screw heads on the top panel.
  for (let j = 0; j < 22; j++)
    box(deck, seam, 0.056, 0.023, 0.331, 0.011, (j - 10.5) * 0.108, 0.163, -1.181)
  for (const d of [-1, 1]) {
    for (const z of [-1.314, 1.145]) {
      const x = d * 1.846
      add(deck, new T.CylinderGeometry(0.06, 0.06, 0.018, 20), seam, x, 0.168, z)
      add(deck, new T.CylinderGeometry(0.044, 0.044, 0.022, 20), silver, x, 0.171, z)
      box(deck, darkSteel, 0.064, 0.009, 0.012, 0, x, 0.182, z).rotation.y = d * 0.79
    }
  }

  // Red-on-charcoal dot matrix. The display uses its own emission, independent of studio lighting.
  const readout = mark(1024, 320, (c) => {
    c.fillStyle = '#10100f'
    c.fillRect(0, 0, 1024, 320)
    for (let j = 0; j < 21; j++) {
      for (let i = 0; i < 64; i++) {
        c.fillStyle = '#33201d'
        c.fillRect(i * 16, j * 16, 9, 9)
      }
    }
    c.fillStyle = c.shadowColor = '#ff5632'
    c.shadowBlur = 18
    c.font = '500 136px ' + mono
    c.fillText('READY', 50, 176)
    c.font = '500 65px ' + mono
    c.fillText('RS / 023', 57, 265)
    c.lineWidth = 14
    c.strokeStyle = '#ff5632'
    c.strokeRect(624, 68, 324, 184)
    c.beginPath()
    c.moveTo(624, 68)
    c.lineTo(786, 177)
    c.lineTo(948, 68)
    c.stroke()
  })
  box(deck, seam, 1.74, 0.067, 0.742, 0.031, -0.862, 0.173, 0.572)
  box(deck, resin, 1.678, 0.085, 0.69, 0.042, -0.862, 0.206, 0.572)
  box(deck, rubber, 1.547, 0.027, 0.537, 0.013, -0.862, 0.246, 0.572)
  decal(deck, readout, 1.48, 0.463, -0.862, 0.261, 0.572, true)
  for (const x of [0.346, 0.851, 1.398]) {
    box(deck, seam, 0.483, 0.066, 0.679, 0.032, x, 0.172, 0.571)
    box(deck, resin, 0.45, 0.098, 0.634, 0.042, x, 0.198, 0.571)
  }
  const press = new T.Group()
  deck.add(press)
  press.position.set(1.398, 0.284, 0.571)
  box(press, ivory, 0.411, 0.19, 0.566, 0.044, 0, 0, 0)
  const arrow = mark(176, 212, (c) => {
    c.fillStyle = graphite
    c.beginPath()
    c.moveTo(24, 108)
    c.lineTo(88, 31)
    c.lineTo(152, 108)
    c.fill()
    c.fillRect(65, 107, 46, 62)
  })
  decal(press, arrow, 0.258, 0.31, 0, 0.098, 0, true)
  for (const x of [0.346, 0.851]) {
    box(deck, darkSteel, 0.398, 0.158, 0.543, 0.04, x, 0.288, 0.571)
    box(deck, resin, 0.39, 0.123, 0.527, 0.036, x, 0.322, 0.571)
    for (let i = -3; i <= 3; i++)
      box(deck, rubber, 0.301, 0.011, 0.022, 0.005, x, 0.385, 0.57 + i * 0.044)
  }
  for (let i = 0; i < 3; i++)
    box(deck, rubber, 0.081, 0.029, 0.065, 0.014, 0.218 + i * 0.18, 0.166, 0.026)
  box(deck, whiteLed, 0.055, 0.015, 0.034, 0.007, 0.218, 0.184, 0.026)
  box(deck, redLed, 0.055, 0.015, 0.034, 0.007, 0.398, 0.184, 0.026)
  const controls = mark(1440, 84, (c) => {
    c.fillStyle = '#520b04'
    c.font = '500 63px ' + mono
    c.textAlign = 'center'
    c.fillText('THERMAL OUTPUT', 359, 64)
    c.fillText('−', 856, 64)
    c.fillText('+', 1065, 64)
    c.fillText('FEED', 1292, 64)
  })
  decal(deck, controls, 3.35, 0.194, 0, 0.168, 1.091, true)

  // Front steel badge, scanner window and recessed light pipe.
  const badge = mark(1300, 424, (c) => {
    c.fillStyle = graphite
    c.font = 'italic 950 297px "Inter Variable",sans-serif'
    c.fillText('RS', 31, 324)
    c.fillRect(505, 69, 8, 247)
    c.font = '400 112px ' + display
    c.fillText('TICKET PRESS', 572, 203)
    c.font = '500 69px ' + mono
    c.fillText('T–023  /  IN', 575, 314)
  })
  decal(fixed, badge, 1.828, 0.596, -0.961, -1.284, 1.455)
  box(fixed, seam, 1.594, 0.47, 0.03, 0.015, 0.934, -1.286, 1.448)
  box(fixed, resin, 1.534, 0.425, 0.055, 0.027, 0.934, -1.286, 1.461)
  box(fixed, rubber, 1.433, 0.307, 0.048, 0.023, 0.934, -1.286, 1.486)
  box(fixed, seam, 1.28, 0.047, 0.027, 0.013, 0.934, -1.29, 1.51)
  const beacon = box(fixed, redLed, 0.29, 0.029, 0.017, 0.007, 0.934, -1.29, 1.527)
  const halo = mark(248, 128, (c) => {
    const light = c.createRadialGradient(124, 64, 0, 124, 64, 118)
    light.addColorStop(0, '#ff3b21dd')
    light.addColorStop(0.28, '#ff3b2155')
    light.addColorStop(1, '#ff3b2100')
    c.fillStyle = light
    c.fillRect(0, 0, 248, 128)
  })
  halo.blending = T.AdditiveBlending
  const glow = decal(fixed, halo, 0.779, 0.33, 0.934, -1.29, 1.541)
  // Milled right-side wheel and indexed lock. The operator sees the displacement
  // of the wheel as the paper advances.
  const wheel = new T.Group()
  wheel.position.set(2.102, -0.942, -0.537)
  fixed.add(wheel)
  drum(wheel, seam, 0.536, 0.052, 0.002, 0, 0)
  drum(wheel, rubber, 0.495, 0.08, 0.03, 0, 0)
  drum(wheel, silver, 0.43, 0.095, 0.081, 0, 0)
  drum(wheel, resin, 0.376, 0.108, 0.143, 0, 0)
  const rotor = new T.Group()
  wheel.add(rotor)
  add(rotor, knurl(0.393, 0.142), silver, 0.17, 0, 0).rotation.z = -Math.PI / 2
  drum(rotor, silver, 0.381, 0.036, 0.25, 0, 0)
  drum(rotor, darkSteel, 0.333, 0.024, 0.269, 0, 0)
  drum(rotor, resin, 0.325, 0.035, 0.284, 0, 0)
  box(rotor, ivory, 0.018, 0.113, 0.026, 0.005, 0.303, 0.21, 0)
  drum(rotor, darkSteel, 0.095, 0.024, 0.306, 0, 0)
  drum(rotor, rubber, 0.067, 0.022, 0.322, 0, 0)
  for (let i = 0; i < 8; i++) {
    const z = 0.221 + 0.133 * i
    box(fixed, seam, 0.032, 0.463, 0.081, 0.015, 2.105, -1.302, z)
    box(fixed, rubber, 0.031, 0.408, 0.057, 0.015, 2.113, -1.297, z)
  }
  const rear = mark(1280, 344, (c) => {
    c.fillStyle = '#cccac3'
    c.fillRect(0, 0, 1280, 344)
    c.fillStyle = graphite
    serial(c, 50, 44, 520, 215)
    c.font = '500 78px ' + mono
    c.fillText('RS–023', 665, 134)
    c.fillText('TYPE 01', 665, 247)
  })
  decal(fixed, rear, 1.83, 0.485, -0.554, -1.072, -1.454).rotation.y = Math.PI

  // Batch the stationary parts by finish, preserving articulated controls as separate meshes.
  const moving = [rotor, press, beacon, glow]
  fixed.updateMatrixWorld(true)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  const statics: T.Mesh[] = []
  fixed.traverse((part) => {
    if (
      !(part instanceof T.Mesh) ||
      moving.includes(part) ||
      part.parent === rotor ||
      part.parent === press
    )
      return
    const source = part.geometry
    const geometry = source.index ? source.toNonIndexed() : source
    geometry.applyMatrix4(part.matrixWorld)
    if (!batches.has(part.material)) batches.set(part.material, [])
    batches.get(part.material)!.push(geometry)
    statics.push(part)
  })
  statics.forEach((mesh) => mesh.removeFromParent())
  for (const [material, list] of batches) {
    const merged = mergeGeometries(list)
    add(fixed, merged, material, 0, 0, 0)
    list.forEach((g) => g.dispose())
  }
  // A second sheet makes the torn-off ticket independent of the fresh feed.
  const ink = contactInk()
  textures.push(ink)
  const first = ticket(ink),
    fresh = ticket(ink)
  group.add(first, fresh)
  const origin = new T.Vector3(0, 0.26, slot - 0.025).applyMatrix4(deck.matrixWorld)
  function update(time: number, enter: number, print: number) {
    const trigger = ease(0, 0.093, print) * (1 - ease(0.093, 0.174, print))
    const release = ease(0.077, 0.486, print)
    const fall = ease(0.249, 0.596, print)
    const reveal = ease(0.283, 0.886, print)
    const emerge = ease(0.08, 0.975, enter)
    const kick = Math.sin(Math.PI * 22 * print) * reveal * (1 - reveal)
    const motor = 1 - emerge + reveal
    rotor.rotation.x = motor * Math.PI * 2
    press.position.y = 0.284 - trigger * 0.071
    const track = 0.934 + 0.448 * Math.sin(2.12 * time + reveal * Math.PI * 4)
    beacon.position.x = glow.position.x = track
    glow.material.opacity = 0.69 + 0.22 * Math.cos(3.22 * time) + trigger * 0.17
    first.position.copy(origin)
    first.position.z -= release * 0.94
    first.position.y += release * 0.568 - fall * 1.82
    first.position.x -= release * 0.42
    first.rotation.set(-fall * 1.724, release * 0.3, release * 0.198)
    first.scale.setScalar(1 - ease(0.457, 0.61, print))
    first.visible = print < 0.6 && emerge > 0.001
    fresh.visible = reveal > 0.001 && emerge > 0.001
    fresh.position.copy(origin)
    first.material.uniforms.seconds.value = time
    first.material.uniforms.feed.value = emerge
    first.material.uniforms.tear.value = release
    first.material.uniforms.kick.value = 0
    fresh.material.uniforms.seconds.value = time
    fresh.material.uniforms.feed.value = emerge * reveal
    fresh.material.uniforms.tear.value = 0
    fresh.material.uniforms.kick.value = kick * 0.7
  }
  update(0, 1, 0)
  return {
    group,
    update,
    dispose() {
      const materials = new Set<T.Material>()
      group.traverse((node) => {
        if (node instanceof T.Mesh) {
          node.geometry.dispose()
          materials.add(node.material)
        }
      })
      textures.forEach((texture) => texture.dispose())
      materials.forEach((material) => material.dispose())
    },
  }
}
