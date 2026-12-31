import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { packageInk, panelInk, printTexture } from './warehouse-ink'
import * as shader from './warehouse-surface'
import { ease } from './story'

const mix = T.MathUtils.lerp
const rad = T.MathUtils.degToRad
const unpack = (p: number) => ease(0.486, 0.548, p) * (1 - ease(0.706, 0.766, p))
const travel = (p: number) => 0.81 - 1.378 * ease(0.213, 0.511, p) + 0.568 * ease(0.711, 0.77, p)

// Orbit the moving parcel in the local space of the paper. Use the same
// path for all aspect ratios, framing the subject lower under portrait captions.
function lens() {
  const view = { position: new T.Vector3(), target: new T.Vector3(), fov: 42 }
  const right = new T.Vector3(),
    up = new T.Vector3()
  return (p: number, aspect: number) => {
    const portrait = 1 - ease(0.67, 1.24, aspect)
    const early = ease(0.138, 0.217, p)
    const intoAisle = ease(0.184, 0.298, p)
    const stock = ease(0.275, 0.469, p)
    const open = ease(0.443, 0.568, p)
    const trace = ease(0.547, 0.744, p)
    const rise = ease(0.714, 0.79, p)
    const paper = ease(0.742, 0.833, p)
    let angle = 7 + early * 30 + intoAisle * 33 + stock * 6
    angle = mix(angle, 59 - trace * 3, open) * (1 - rise)
    const clear = ease(0.195, 0.247, p)
    let heading =
      -8 -
      early * 10 +
      clear * 11 -
      ease(0.25, 0.328, p) * (8 - 4 * portrait) -
      stock * (10 - 5 * portrait)
    // Let the camera swing past the parcel as the shelving opens, then
    // sweep back along the service layers as the pulse travels through.
    const orbit = ease(0.428, 0.524, p) * (1 - ease(0.524, 0.644, p))
    heading = (mix(heading, -28 + trace * 13, open) - 4 * orbit) * (1 - rise)
    const tilt = rad(angle + 0.001 * rise),
      yaw = rad(heading)
    view.fov = 42 + early * 4 - intoAisle * 3 - stock * 2 + open * 2 + 7 * portrait
    let distance = 4.28 - 2.22 * early - 1.531 * intoAisle - 0.033 * stock
    // Leave a little printed paper in the frame during the extrusion.
    distance += 1.43 * ease(0.15, 0.192, p) * (1 - ease(0.196, 0.246, p))
    distance = mix(distance, 1.043 + 0.019 * trace, open)
    distance *= 1 + portrait * 0.204 + Math.min(0.64, Math.max(0, 0.53 / aspect - 1))
    distance = mix(distance, 3.3, rise)
    const coverage = 0.6 + portrait * 0.25
    const tangent = Math.tan(rad(view.fov) * 0.5)
    distance = mix(distance, 4.2 / (tangent * aspect * coverage), paper)
    let subjectY = 0.064 + 0.069 * intoAisle + 0.111 * open
    subjectY += 0.17 * (1 - intoAisle) * early
    subjectY *= 1 - rise
    const subjectZ = (0.106 * (1 - intoAisle) + travel(p) * intoAisle) * (1 - rise)
    const side = mix(0.026, 0.133, ease(0.157, 0.315, p))
    const frameWidth = distance * tangent * 2 * aspect
    // Round the join between framing in screen space and the available
    // aisle clearance. A hard minimum changes lateral velocity abruptly.
    const shift = frameWidth * side
    const limit = 0.115 + 0.132 * open
    const blend = 0.024
    const overlap = Math.max(0, 1 - Math.abs(shift - limit) / blend)
    const offset = Math.min(shift, limit) - 0.25 * blend * overlap * overlap
    const offX = mix(offset * (1 - portrait), frameWidth * (0.053 - 0.035 * portrait), rise)
    const offY = distance * tangent * 2 * (-0.006 + portrait * 0.101 - open * 0.009) * (1 - rise)
    view.position.set(Math.sin(tilt) * Math.sin(yaw), Math.cos(tilt), Math.sin(tilt) * Math.cos(yaw))
    right.set(Math.cos(yaw), 0, -Math.sin(yaw))
    up.crossVectors(view.position, right)
    view.position.multiplyScalar(distance)
    view.position.y += subjectY
    view.position.z += subjectZ
    view.target.set(0, subjectY, subjectZ).addScaledVector(right, -offX).addScaledVector(up, offY)
    // Transfer the framing offset to the whole rig before looking straight
    // down. The remaining lateral aim decays faster than the tilt, keeping
    // the horizon stable as the grid lines up with the printed report.
    const pan = rise * (2 - rise)
    view.position.addScaledVector(right, -offX * pan).addScaledVector(up, offY * pan)

    return view
  }
}

class Batch {
  centers: number[] = []
  sizes: number[] = []
  info: number[] = []
  add(
    kind: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    seed = 0.5,
    lane = 0,
    shadow = 0,
  ) {
    this.centers.push(x, y, z)
    this.sizes.push(w, h, d)
    this.info.push(kind, seed, lane, shadow)
  }
  geometry() {
    const geometry = new T.InstancedBufferGeometry()
    const box = new T.BoxGeometry()
    geometry.index = box.index
    geometry.attributes = box.attributes
    geometry.setAttribute('aCenter', new T.InstancedBufferAttribute(new Float32Array(this.centers), 3))
    geometry.setAttribute('aSize', new T.InstancedBufferAttribute(new Float32Array(this.sizes), 3))
    geometry.setAttribute('aInfo', new T.InstancedBufferAttribute(new Float32Array(this.info), 4))
    geometry.instanceCount = this.info.length / 4
    return geometry
  }
}

type ReportPrinter = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void
export function buildInterior(
  lanes: number[],
  bars: { x: number; width: number }[],
  drawReport: ReportPrinter,
) {
  const group = new T.Group()
  group.name = 'Barcode / store / transaction / report'
  const camera = lens()
  const cargoTexture = packageInk()
  const panelsTexture = panelInk()
  const reportTexture = printTexture(
    (c) => {
      c.fillStyle = '#f5f2e9'
      c.fillRect(0, 0, 1680, 480)
      drawReport(c, 0, 0, 1680, 480)
    },
    1680,
    480,
  )
  const shared = {
    uP: { value: 0 },
    uTime: { value: 0 },
    uEye: { value: new T.Vector3() },
    uCargoZ: { value: 0 },
    uOpen: { value: 0 },
    uTrace: { value: 0 },
    uPulse: { value: 0 },
    uBuild: { value: 0 },
    uNight: { value: 0 },
    uReport: { value: reportTexture },
  }
  function add(
    geometry: T.BufferGeometry,
    vertex: string,
    fragment: string,
    extra: Record<string, T.IUniform> = {},
    transparent = false,
  ) {
    const mat = new T.ShaderMaterial({
      uniforms: { ...shared, ...extra },
      vertexShader: shader.uniforms + vertex,
      fragmentShader: '#define INTERIOR_FRAGMENT\n' + shader.uniforms + fragment,
      transparent,
      depthWrite: !transparent,
    })
    const mesh = new T.Mesh(geometry, mat)
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  }

  const concrete = add(
    new T.PlaneGeometry(40, 40, 1, 200).rotateX(-Math.PI / 2).translate(0, 0.0005, 0),
    // Clear the slight paper curl at the leading and trailing edges.
    `void main(){
      vPos=position;
      float curl=1.-smoothstep(.208,.223,uP)+smoothstep(.756,.77,uP);
      vPos.y+=.069*curl*smoothstep(.93,1.63,abs(vPos.z));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);
    }`,
    shader.floorFragment,
    {},
    true,
  )
  concrete.renderOrder = 1
  concrete.material.polygonOffset = true
  concrete.material.polygonOffsetFactor = -1
  concrete.material.polygonOffsetUnits = -2
  const backdrop = add(
    new T.PlaneGeometry(48, 14).translate(0, 6.95, -4.04),
    'void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    /* glsl */ `
    void main(){
      float x=abs(vPos.x),y=vPos.y;
      float halo=spot(length(vec2(x*1.8,(y-.35)*2.)));
      float door=(1.-step(.165,x))*(1.-step(.32,y))*step(.004,x);
      float lamp=band(.39,y,.014)*(1.-step(.087,x));
      vec3 wall=vec3(.26,.255,.24)*(.55+.8*halo)+vec3(.21*door+.56*lamp);
      gl_FragColor=vec4(mix(wall,vec3(.07),uTrace),1.);
    }`,
  )

  const ink = new Batch(),
    shadow = new Batch(),
    near = new Batch(),
    far = new Batch()
  const cells = new Batch(),
    rollers = new Batch(),
    roof = new Batch()
  let seed = 31
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  bars.forEach(({ x, width }, i) => {
    const height = 0.35 + rand() * 0.32
    const lane = lanes[Math.floor(i / 5)]
    const value = rand()
    ink.add(0, x, 0, 0, width, height, 2.4, value, lane)
    shadow.add(0, x, 0, 0, width, height, 2.4, value, lane, 1)
  })
  lanes.forEach((x, lane) => {
    const main = Math.abs(x) < 0.4
    const rack = main ? near : far
    const start = main ? -10 : -4,
      end = main ? 6 : 4
    for (let b = start; b <= end; b++) {
      const z = b * 0.4
      for (const sign of [-1, 1]) rack.add(1, x + sign * 0.093, 0.354, z, 0.014, 0.701, 0.015, rand())
      if (b === end) continue
      for (let j = 0; j <= 5; j++) {
        const y = 0.032 + j * 0.133
        rack.add(2, x, y, z + 0.2, 0.197, 0.014, 0.4, rand())
        if (j === 5) continue
        const count = rand() > 0.55 ? 3 : 2
        for (let k = 0; k < count; k++) {
          if (rand() > 0.91) continue
          const h = 0.072 + 0.04 * rand()
          const d = 0.359 / count
          rack.add(
            3,
            x,
            y + 0.007 + h / 2,
            z + 0.02 + (k + 0.5) * d,
            0.148 + 0.022 * rand(),
            h,
            d - 0.006,
            rand(),
          )
        }
      }
    }
    // A pair of neighbouring lanes meet at the central seam of each cell.
    if (lane % 2 === 0)
      for (let row = 0; row < 6; row++) {
        if (row !== 3)
          cells.add(12, x + 0.35, 0, (row - 2.5) * 0.4, 1.398, 0.061, 0.398, rand(), lane / 2, row)
      }
  })
  rollers.add(5, 0, 0.048, 0, 0.192, 0.034, 8)
  for (const sign of [-1, 1]) {
    rollers.add(6, sign * 0.104, 0.044, 0, 0.016, 0.05, 8)
    rollers.add(7, sign * 0.104, 0.0694, 0, 0.002, 0.001, 8)
    rollers.add(7, sign * 0.112, 0.047, 0, 0.001, 0.003, 8)
    for (let i = -16; i <= 10; i++) rollers.add(8, sign * 0.105, 0.016, i * 0.25, 0.013, 0.032, 0.027)
  }
  roof.add(11, 0, 1.055, 0, 12, 0.1, 12)
  for (let b = -6; b <= 5; b++) {
    roof.add(9, 0, 0.978, b * 0.75, 8, 0.061, 0.024)
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.7
      roof.add(9, x, 0.889, b * 0.75, 0.119, 0.035, 0.526)
      for (const sign of [-1, 1]) {
        roof.add(9, x + sign * 0.04, 0.95, b * 0.75, 0.004, 0.134, 0.004)
        roof.add(10, x + sign * 0.027, 0.87, b * 0.75, 0.036, 0.006, 0.492)
      }
    }
  }
  const batch = (batch: Batch, transparent = false) =>
    add(batch.geometry(), shader.instancesVertex, shader.instancesFragment, {}, transparent)
  const stacks = batch(near),
    distant = batch(far),
    conveyor = batch(rollers),
    shell = batch(roof)
  const print = batch(ink),
    shade = batch(shadow, true),
    table = batch(cells)
  shade.renderOrder = 2
  table.material.transparent = true
  table.renderOrder = 3

  const rounded = new RoundedBoxGeometry(1, 1, 1, 3, 0.022)
  const profile = new RoundedBoxGeometry(1, 1, 1, 3, 0.026)
  const parts = [-1, 0, 1, 2].map((level) => {
    const c = new T.Vector3(),
      s = new T.Vector3()
    const mesh = add(level < 0 ? rounded : profile, shader.localVertex, shader.parcelFragment, {
      uC: { value: c },
      uS: { value: s },
      uLayer: { value: level },
      uInk: { value: level < 0 ? cargoTexture : panelsTexture },
    })
    return { c, s, mesh, level }
  })
  // A central signal running through the indexed contacts. Its height is
  // derived from the playhead, so scrolling backwards undoes the same sale.
  const beamC = new T.Vector3(),
    beamS = new T.Vector3()
  const beam = add(
    new T.PlaneGeometry(1, 1),
    shader.localVertex,
    /* glsl */ `
    varying vec3 vN,vLocal;
    varying vec2 vUv;
    void main(){
      float x=abs(vLocal.x);
      float y=(1.-vUv.y)*2.;
      float hot=spot((y-uPulse)*10.);
      float ray=spot(x*33.);
      float halo=spot(x*6.);
      float point=spot(length(vec2(x*14.,(y-uPulse)*7.)));
      vec3 color=red+vec3(.85,.74,.59)*(ray*hot+point);
      gl_FragColor=vec4(color,(ray+halo*.31+point*.93)*uOpen*(1.-smoothstep(.31,.49,x)));
    }`,
    { uC: { value: beamC }, uS: { value: beamS } },
    true,
  )
  beam.renderOrder = 3

  function update(p: number, time: number, aspect: number, low: boolean) {
    group.visible = p > 0.13 && p < 0.835
    if (!group.visible) return
    const z = travel(p),
      open = unpack(p)
    shared.uP.value = p
    shared.uTime.value = time
    shared.uEye.value.copy(camera(p, aspect).position)
    shared.uCargoZ.value = z
    shared.uOpen.value = open
    shared.uTrace.value = ease(0.421, 0.514, p) * (1 - ease(0.706, 0.775, p))
    shared.uPulse.value = ease(0.533, 0.575, p) + ease(0.593, 0.635, p)
    shared.uBuild.value = ease(0.19, 0.22, p) * (1 - ease(0.754, 0.791, p))
    shared.uNight.value = ease(0.216, 0.261, p) * (1 - ease(0.733, 0.788, p))
    concrete.visible = p > 0.175 && p < 0.828
    backdrop.visible = p > 0.225 && p < 0.738
    print.visible = p < 0.228
    shade.visible = p < 0.226 && !low
    stacks.visible = p > 0.166 && p < 0.796
    distant.visible = stacks.visible && (p < 0.298 || p > 0.715)
    conveyor.visible = p > 0.202 && p < 0.518
    shell.visible = p > 0.228 && p < 0.742
    table.visible = p > 0.738
    const suspend = ease(0.448, 0.534, p) * (1 - ease(0.701, 0.76, p))
    const cy = 0.133 + 0.115 * suspend
    const depth = 0.204 * open
    const scale = ease(0.207, 0.246, p) * (1 - ease(0.497, 0.516, p))
    const archive = ease(0.733, 0.755, p)
    const stretch = ease(0.747, 0.799, p)
    const press = ease(0.759, 0.806, p)
    for (const { mesh, c, s, level } of parts) {
      const cargo = level < 0
      mesh.visible = cargo
        ? p > 0.207 && p < 0.516
        : level === 2
          ? p > 0.486 && p < 0.822
          : open > 0.001 && archive < 1
      if (!mesh.visible) continue
      if (cargo) {
        s.set(0.16, 0.136, 0.18).multiplyScalar(scale)
        c.set(0, cy - 0.068 * (1 - ease(0.207, 0.246, p)), z)
      } else {
        s.set(mix(0.159, 0.417, open), 0.044, mix(0.179, 0.21, open))
        c.set(0, cy + (1 - level) * (0.045 + depth * 0.73), z)
        // Carry the lower layer through the crane shot. It is the same
        // mesh that expands to form the highlighted row on the receipt.
        if (level === 2) {
          s.set(mix(s.x, 8.4, stretch), mix(s.y, 0.001, press), mix(s.z, 0.398, stretch))
          c.y = mix(c.y, 0.012 + 0.69 * (1 - press), ease(0.743, 0.762, p))
          c.z = mix(c.z, 0.2, archive)
        } else s.multiplyScalar(1 - archive)
      }
    }
    beam.visible = open > 0.001 && archive < 1
    beamC.set(0.354 * mix(0.159, 0.417, open), cy + 0.022, z + 0.316 * mix(0.179, 0.21, open))
    beamS.set(0.057, 0.09 + depth * 1.46, 1)
  }
  function dispose() {
    const geometry = new Set<T.BufferGeometry>()
    for (const item of group.children) {
      if (item instanceof T.Mesh) {
        geometry.add(item.geometry)
        item.material.dispose()
      }
    }
    geometry.forEach((g) => g.dispose())
    ;[cargoTexture, panelsTexture, reportTexture].forEach((t) => t.dispose())
  }
  return { group, update, camera, dispose, textures: [cargoTexture, panelsTexture, reportTexture] }
}
