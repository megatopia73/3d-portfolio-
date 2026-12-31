// The three exhibits use the same material vocabulary and base casting.
// Parts sharing a material are merged once, keeping the live scene inexpensive.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { printTexture } from './warehouse-ink'

export type Vec = [number, number, number]
export type Ink = CanvasRenderingContext2D
export const black = 0x202125,
  coal = 0x101115,
  shell = 0x49494a,
  red = 0xff3920,
  steel = 0xd1d0ca,
  ivory = 0xf1eee4
const angles = new T.Euler()
const tint = new T.Color()
const z = new T.Vector3(0, 0, 1)

export function text(
  c: Ink,
  value: string,
  x: number,
  y: number,
  size: number,
  color = '#151619',
  face = 'mono',
) {
  c.fillStyle = color
  c.font =
    face === 'mono'
      ? '500 ' + size + 'px "IBM Plex Mono", monospace'
      : '800 ' + size + 'px "Inter Variable", Arial, sans-serif'
  c.fillText(value, x, y)
}
export function bars(c: Ink, x: number, y: number, w: number, h: number) {
  c.fillStyle = '#141414'
  for (let i = 0; i < 56; i++) {
    const n = 1 + ((i * 31 + (i >> 1) * 11) % 4)
    c.fillRect(x + (i * w) / 56, y, (w * n) / 280, h)
  }
}

export function link(at: Vec, to: Vec, ...through: Vec[]) {
  return new T.CatmullRomCurve3([at, ...through, to].map((v) => new T.Vector3(...v)))
}

const physical = (roughness: number, metalness: number) =>
  new T.MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
  })

export function kit() {
  const group = new T.Group()
  const payload = new T.Group()
  group.add(payload)
  const paint = physical(0.36, 0.23)
  const metal = physical(0.285, 0.78)
  const plastic = physical(0.55, 0.03)
  const luminous = new T.MeshBasicMaterial({ vertexColors: true })
  const textures: T.Texture[] = []
  const materials = new Set<T.Material>([paint, metal, plastic, luminous])
  const batches = new Map<T.Group, Map<T.Material, T.BufferGeometry[]>>()
  function label(w: number, h: number, draw: (ctx: Ink) => void, unlit = false) {
    const map = printTexture(draw, w, h)
    map.colorSpace = T.SRGBColorSpace
    textures.push(map)
    const material = unlit
      ? new T.MeshBasicMaterial({ map, vertexColors: true })
      : new T.MeshStandardMaterial({ map, vertexColors: true, metalness: 0.02, roughness: 0.74 })
    materials.add(material)
    return material
  }
  function assembly() {
    const root = new T.Group()
    payload.add(root)
    const batchesHere = new Map<T.Material, T.BufferGeometry[]>()
    batches.set(root, batchesHere)
    function put(g: T.BufferGeometry, at: Vec, mat: T.Material, color: number, rotate?: Vec) {
      const mesh = g.index ? g.toNonIndexed() : g
      if (g.index) g.dispose()
      if (rotate) mesh.applyQuaternion(new T.Quaternion().setFromEuler(angles.set(...rotate)))
      mesh.translate(...at)
      const n = mesh.getAttribute('position').count
      const vertexTint = new Float32Array(n * 3)
      tint.set(color)
      for (let i = 0; i < n; i++) tint.toArray(vertexTint, i * 3)
      mesh.setAttribute('color', new T.BufferAttribute(vertexTint, 3))
      if (!batchesHere.has(mat)) batchesHere.set(mat, [])
      batchesHere.get(mat)!.push(mesh)
      return mesh
    }
    function box(at: Vec, size: Vec, color: number, r = 0.0, mat: T.Material = paint, rot?: Vec) {
      const g = r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size)
      return put(g, at, mat, color, rot)
    }
    function stamp(
      at: Vec,
      w: number,
      h: number,
      mat: T.Material,
      face: 'front' | 'top' | 'side' = 'front',
      tone = 0xffffff,
    ) {
      const rot: Vec =
        face === 'top' ? [-Math.PI / 2, 0, 0] : face === 'side' ? [0, Math.PI / 2, 0] : [0, 0, 0]
      put(new T.PlaneGeometry(w, h), at, mat, tone, rot)
    }
    function cyl(
      at: Vec,
      r: number,
      h: number,
      color: number,
      axis: 'x' | 'y' | 'z' = 'y',
      mat: T.Material = metal,
      sides = 16,
    ) {
      const rot: Vec =
        axis === 'y' ? [0, 0, 0] : axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]
      put(new T.CylinderGeometry(r, r, h, sides), at, mat, color, rot)
    }
    function beam(a: Vec, b: Vec, w: number, color: number, mat: T.Material = paint) {
      const dir = new T.Vector3(...a).sub(new T.Vector3(...b))
      const geom = new T.BoxGeometry(w, w, dir.length())
      geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(z, dir.normalize()))
      put(geom, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], mat, color)
    }
    function cord(path: T.Curve<T.Vector3>, r: number, color: number) {
      put(new T.TubeGeometry(path, 30, r, 8, false), [0, 0, 0], paint, color)
    }
    return { root, put, box, stamp, cyl, beam, cord }
  }
  function finish(update: (time: number, enter: number, action: number) => void) {
    for (const [root, parts] of batches)
      for (const [material, pieces] of parts) {
        const joined = mergeGeometries(pieces)
        for (const p of pieces) p.dispose()
        root.add(new T.Mesh(joined, material))
      }
    batches.clear()
    return {
      group,
      payload,
      update,
      dispose() {
        group.traverse((item) => {
          if (item instanceof T.Mesh) item.geometry.dispose()
        })
        for (const m of materials) m.dispose()
        for (const t of textures) t.dispose()
      },
    }
  }
  return { group, assembly, paint, plastic, metal, luminous, label, finish }
}

export type Kit = ReturnType<typeof kit>
export type Parts = ReturnType<Kit['assembly']>

// A continuous machined lip, casting seam and countersunk fasteners.
export function chassis(k: Kit, title: string, serial: string) {
  const base = k.assembly()
  k.group.add(base.root)
  const { box, cyl, stamp } = base
  const { metal, paint, luminous } = k
  for (const x of [-1.77, 1.77])
    for (const z of [-1.18, 1.18]) {
      cyl([x, -1.75, z], 0.185, 0.12, coal, 'y', paint, 24)
      cyl([x, -1.706, z], 0.174, 0.033, steel, 'y', metal, 24)
    }
  box([0, -1.655, 0], [4.19, 0.115, 3.12], shell, 0.045, metal)
  box([0, -1.596, 0], [4.11, 0.07, 3.05], coal, 0.024)
  box([0, -1.448, 0], [4.29, 0.275, 3.18], black, 0.058)
  box([0, -1.309, 0], [4.25, 0.04, 3.15], steel, 0.019, metal)
  box([0, -1.292, 0], [4.14, 0.03, 3.04], shell, 0.013, metal)
  for (const sign of [-1, 1]) {
    for (const x of [-1.96, 1.96]) {
      cyl([x, -1.268, sign * 1.403], 0.052, 0.027, steel, 'y', metal, 12)
      cyl([x, -1.253, sign * 1.403], 0.022, 0.009, coal, 'y', paint, 6)
    }
    for (let i = 0; i < 28; i++)
      box([sign * 2.146, -1.445, -1.21 + 0.077 * i], [0.008, 0.156, 0.038], 0x060609)
    box([sign * 2.15, -1.448, 1.19], [0.018, 0.133, 0.274], red, 0.005)
  }
  const plate = k.label(1024, 96, (c) => {
    c.fillStyle = '#deded9'
    c.fillRect(0, 0, 1024, 96)
    text(c, 'RS', 20, 74, 68, '#151515', 'bold')
    c.fillStyle = '#ff3b21'
    c.fillRect(127, 52, 19, 19)
    text(c, title, 186, 68, 50)
    bars(c, 763, 17, 238, 60)
  })
  stamp([-0.745, -1.452, 1.592], 2.26, 0.19, plate)
  const id = k.label(380, 96, (c) => {
    c.fillStyle = '#ff3b21'
    c.fillRect(0, 0, 380, 96)
    text(c, serial, 26, 71, 63)
  })
  stamp([1.49, -1.448, 1.592], 0.805, 0.19, id)
  for (let i = 0; i < 4; i++)
    box(
      [0.58 + i * 0.093, -1.448, 1.597],
      [0.044, 0.043, 0.016],
      i === 0 ? red : shell,
      0.006,
      i === 0 ? luminous : metal,
    )
  return base.root
}
