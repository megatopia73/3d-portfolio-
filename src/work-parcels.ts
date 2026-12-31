import { ease } from './story'
import {
  kit,
  bars,
  text,
  chassis,
  black,
  coal,
  shell,
  steel,
  red,
  ivory,
  link,
  type Parts,
  type Vec,
} from './work-studio'

export function warehouseMiniature() {
  const k = kit()
  const { metal, paint, plastic, luminous } = k
  const base = chassis(k, 'FULFILLMENT', 'RS / 01')
  const rack = k.assembly(),
    line = k.assembly(),
    cargo = k.assembly()
  const { box, cyl, stamp } = rack
  const header = k.label(1490, 112, (c) => {
    c.fillStyle = '#19191a'
    c.fillRect(0, 0, 1490, 112)
    c.fillStyle = '#ff4220'
    c.fillRect(14, 10, 230, 91)
    text(c, 'A–07', 48, 82, 72, '#131313', 'bold')
    text(c, 'DISPATCH', 320, 79, 67, '#eeeae1')
    text(c, 'ZONE 01', 1160, 76, 53, '#eeeae1')
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#ff4220'
      c.beginPath()
      const x = 840 + i * 45
      c.moveTo(x, 20)
      c.lineTo(x + 22, 20)
      c.lineTo(x + 45, 56)
      c.lineTo(x + 22, 92)
      c.lineTo(x, 92)
      c.lineTo(x + 23, 56)
      c.fill()
    }
  })
  const caseLabel = k.label(512, 245, (c) => {
    c.fillStyle = '#fffdf8'
    c.fillRect(0, 0, 512, 245)
    text(c, 'RS / 01', 16, 61, 57, '#1b1a17', 'bold')
    text(c, 'A-07', 362, 62, 50)
    bars(c, 16, 89, 478, 135)
  })
  const mark = k.label(720, 336, (c) => {
    c.fillStyle = '#ff3920'
    c.fillRect(0, 0, 720, 336)
    text(c, 'RS-023', 24, 176, 170, '#171719', 'bold')
    c.fillStyle = '#121212'
    c.fillRect(30, 200, 650, 7)
    text(c, 'A-07 / 01', 34, 270, 51)
    bars(c, 348, 234, 333, 95)
  })
  const hazard = k.label(512, 66, (c) => {
    c.fillStyle = '#18181a'
    c.fillRect(0, 0, 512, 66)
    c.transform(1, 0, -0.65, 1, 0, 0)
    c.fillStyle = '#ff3b21'
    for (let i = 0; i < 10; i++) c.fillRect(i * 60, 0, 30, 66)
  })
  function carton(body: Parts, at: Vec, size: Vec, paper: number, hot = false) {
    const [x, y, z] = at
    const [w, h, d] = size
    const top = y + h / 2,
      front = z + d / 2
    body.box(at, size, paper, 0.023, plastic)
    body.box([x, top + 0.003, z], [w * 0.218, 0.008, d - 0.014], hot ? 0xef4d2d : 0xb8a889)
    body.box([x, top - 0.049, front], [w * 0.218, 0.1, 0.008], hot ? 0xe84b29 : 0xb8a889)
    body.box([x, top + 0.008, z], [0.009, 0.003, d - 0.014], hot ? 0x90200f : 0x605445)
    if (hot) {
      body.stamp([x, y - 0.036, front + 0.003], 0.955, 0.449, mark)
      body.stamp([x, top + 0.011, z], 0.64, 0.311, caseLabel, 'top')
      body.stamp([x + w / 2 + 0.002, y, z], 0.56, 0.27, caseLabel, 'side')
    } else {
      body.stamp([x - w * 0.218, y - h * 0.088, front + 0.004], w * 0.428, h * 0.282, caseLabel)
      body.stamp([x + w / 2 + 0.003, y - 0.02, z], 0.31, 0.14, caseLabel, 'side')
      for (const offset of [0.265, 0.343]) {
        body.box([x + w * offset, y - 0.136, front + 0.002], [0.018, 0.085, 0.006], shell, 0, plastic)
        body.box([x + w * offset, y - 0.09, front + 0.002], [0.042, 0.023, 0.006], shell, 0, plastic)
      }
    }
  }
  // Perforated steel frame, open side trusses and an overhead light.
  for (const side of [-1, 1]) {
    const x = side * 1.886
    for (const z of [-1.375, -0.23]) {
      box([x, 0.15, z], [0.133, 2.856, 0.112], black, 0.014)
      box([x + side * 0.049, 0.15, z], [0.07, 2.88, 0.127], shell, 0.015, metal)
      for (let i = 0; i < 20; i++)
        box([x, -1.134 + 0.132 * i, z + 0.058], [0.041, 0.071, 0.007], 0x050607)
      box([x, -1.159, z], [0.191, 0.215, 0.175], red, 0.016)
    }
    for (let i = 0; i < 3; i++) {
      for (const j of [-1, 1])
        rack.beam(
          [x, -1.221 + i * 0.9, -0.8 - 0.52 * j],
          [x, -0.355 + i * 0.9, -0.8 + 0.52 * j],
          0.045,
          shell,
          metal,
        )
    }
  }
  for (let i = 0; i < 4; i++) {
    const y = -1.185 + i * 0.892
    box([0, y, -0.816], [3.778, 0.097, 1.224], black, 0.022)
    box([0, y + 0.053, -0.82], [3.62, 0.028, 1.15], 0x313135, 0.008, metal)
    box([0, y, -0.186], [3.84, 0.061, 0.048], shell, 0.013, metal)
    if (i > 0) {
      box([0, y - 0.065, -0.293], [3.49, 0.029, 0.036], ivory, 0.008, luminous)
      for (const x of [-1.878, 1.878]) cyl([x, y, -0.152], 0.039, 0.041, steel, 'z', metal, 10)
    }
  }
  box([0, 1.64, -0.828], [3.961, 0.273, 1.356], black, 0.037)
  stamp([0, 1.64, -0.146], 3.707, 0.241, header)
  box([0, 1.794, -0.844], [3.813, 0.054, 1.178], shell, 0.024, metal)
  for (const x of [-1.24, 0, 1.24]) {
    box([x, 1.826, -0.84], [1.156, 0.021, 1.044], black, 0.009)
    for (let j = 0; j < 11; j++) box([x, 1.838, -1.245 + 0.08 * j], [0.91, 0.009, 0.042], 0x090909)
  }
  const shelves = Array.from({ length: 3 }, (_, row) => {
    const shelf = k.assembly()
    const colors = [0xdbcdb8, 0xeaddc8, 0xb2a58d, 0xece4d3, 0xd9c9ae]
    const widths =
      row === 0
        ? [1.09, 1.31, 1.09]
        : row === 1
          ? [0.85, 0.54, 0.77, 0.51, 0.77]
          : [0.95, 0.72, 0.73, 1.04]
    let cursor = -1.783
    widths.forEach((w, col) => {
      const h = 0.58 + 0.032 * ((row + col * 3) % 5)
      const x = cursor + w / 2
      cursor += w + 0.032
      if (row === 0 && col === 1) return
      const y = -1.117 + row * 0.892
      // Dark slivers under each box give the rack a contact shadow even without a shadow map.
      shelf.box([x, y, -0.786], [w + 0.012, 0.01, 0.99], coal)
      carton(
        shelf,
        [x, y + 0.008 + h / 2, -0.77 + 0.024 * Math.sin(81 * col + row)],
        [w, h, 0.938],
        colors[(row + col) % 5],
      )
    })
    return shelf.root
  })

  // Brushed rollers, a luminous inspection gate and a braided power loop.
  line.box([0, -1.17, 0.635], [1.57, 0.195, 1.737], black, 0.034)
  for (let i = 0; i < 13; i++) {
    line.cyl([0, -1.047, -0.173 + 0.13 * i], 0.06, 1.359, steel, 'x', metal, 16)
  }
  for (const s of [-1, 1]) {
    line.box([s * 0.742, -1.028, 0.628], [0.12, 0.261, 1.789], shell, 0.023, metal)
    line.box([s * 0.742, -0.896, 0.628], [0.046, 0.012, 1.67], red, 0, luminous)
    line.box([s * 0.821, -0.84, 0.037], [0.17, 0.812, 0.22], black, 0.032)
    line.box([s * 0.821, -0.527, 0.037], [0.183, 0.214, 0.231], red, 0.032)
    line.box([s * 0.821, -0.54, 0.162], [0.075, 0.026, 0.028], 0xffffff, 0, luminous)
    line.cord(
      link(
        [s * 0.81, -0.72, 0.065],
        [s * 1.11, -1.23, -0.108],
        [s * 0.997, -0.756, 0.162],
        [s * 1.12, -0.89, 0.082],
      ),
      0.028,
      red,
    )
    line.box([s * 1.455, -1.235, 0.663], [0.953, 0.078, 1.247], black, 0.024)
    for (let i = 0; i < 8; i++)
      line.box([s * 1.44, -1.185, 0.19 + i * 0.13], [0.748, 0.022, 0.044], shell, 0.01, metal)
    line.stamp([s * 1.435, -1.269, 1.378], 0.823, 0.122, hazard, 'top')
  }
  line.stamp([0, -1.131, 1.515], 1.35, 0.13, hazard)
  line.box([0, -0.983, 0.027], [1.136, 0.012, 1.024], coal)
  carton(cargo, [0, -0.587, 0], [1.07, 0.784, 0.982], red, true)
  const glow = k.assembly()
  glow.box([0, -0.18, 0], [1.02, 0.012, 0.04], 0xff8c6a, 0, luminous)
  return k.finish((time, enter, action) => {
    base.position.y = -0.3 * (1 - enter)
    rack.root.scale.y = 0.05 + 0.95 * ease(0, 0.79, enter)
    rack.root.position.y = -1.24 * (1 - rack.root.scale.y)
    shelves.forEach((s, i) => {
      const reveal = ease(0.18 + i * 0.13, 0.72 + i * 0.1, enter)
      s.visible = reveal > 0.01
      s.position.z = -(1 - reveal) * 1.27
      s.scale.x = 0.69 + 0.31 * reveal
      s.position.y = -1.24 * (1 - rack.root.scale.y)
      s.scale.y = rack.root.scale.y
    })
    const gate = ease(0.14, 0.81, enter)
    line.root.scale.z = gate
    line.root.visible = gate > 0.01
    const load = ease(0.34, 0.97, enter)
    cargo.root.visible = load > 0.01
    cargo.root.scale.setScalar(load)
    cargo.root.position.set(0, -0.98 * (1 - load), -0.587 + load * 0.695 + action * 0.999)
    glow.root.visible = load > 0.98
    glow.root.position.z = cargo.root.position.z + 0.325 * Math.sin(time * 1.56)
  })
}
