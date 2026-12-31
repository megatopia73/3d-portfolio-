import { ease } from './story'
import {
  kit,
  text,
  bars,
  chassis,
  black,
  coal,
  shell,
  steel,
  red,
  ivory,
  type Ink,
} from './work-studio'

function display(c: Ink) {
  c.fillStyle = '#f7f6ed'
  c.fillRect(0, 0, 1200, 656)
  c.fillStyle = '#19191a'
  c.fillRect(0, 0, 136, 656)
  text(c, 'RS', 20, 89, 66, '#f8f7ef', 'bold')
  c.fillStyle = '#ff3920'
  c.fillRect(113, 73, 16, 16)
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i === 0 ? '#ff3821' : '#575856'
    c.fillRect(24, 151 + i * 89, 83, 52)
    for (let j = 0; j < 3; j++) {
      c.fillStyle = '#f8f6f0'
      c.fillRect(39, 163 + i * 89 + j * 12, 49 - j * 9, 5)
    }
  }
  text(c, 'Overview', 184, 128, 90, '#151516', 'bold')
  text(c, '01   /   03', 893, 110, 29)
  c.fillStyle = '#171719'
  c.fillRect(185, 166, 953, 4)
  c.fillStyle = '#e6e3dc'
  c.fillRect(184, 217, 565, 392)
  text(c, 'RECORDS', 222, 284, 36)
  for (let i = 0; i < 11; i++) {
    const h = 78 + i * 13 + 50 * Math.sin(i * 1.89)
    c.fillStyle = i === 9 ? '#ff3920' : '#1c1c1e'
    c.fillRect(223 + i * 45, 558 - h, 32, h)
  }
  c.fillStyle = '#ff3920'
  c.fillRect(793, 217, 349, 159)
  text(c, 'Activity', 825, 315, 51, '#151516', 'bold')
  text(c, '↗', 1067, 307, 60, '#151516', 'bold')
  for (let j = 0; j < 4; j++) {
    c.fillStyle = '#2c2b29'
    c.fillRect(793, 415 + j * 54, 306 - 20 * j, 12)
    c.fillRect(1121, 411 + j * 54, 21, 21)
  }
}

function circuit(c: Ink) {
  c.fillStyle = '#df2b14'
  c.fillRect(0, 0, 1024, 684)
  c.lineWidth = 3
  for (const side of [-1, 1])
    for (const dir of [-1, 1]) {
      c.save()
      c.translate(512, 342)
      c.scale(side, dir)
      for (let i = 0; i < 18; i++) {
        const dx = 21 + i * 10
        c.strokeStyle = i % 4 === 0 ? '#ffc29a' : '#ff6c4c'
        c.beginPath()
        c.moveTo(99, i * 8)
        c.lineTo(201 + dx, i * 8)
        c.lineTo(291 + dx, i * 8 + 90)
        c.lineTo(459, i * 8 + 90)
        c.stroke()
        c.fillStyle = '#ded9cc'
        c.fillRect(454, 85 + i * 8, 10, 10)
        c.strokeStyle = '#ff7a57'
        c.beginPath()
        c.moveTo(9 * i, 109)
        c.lineTo(9 * i, 138 + i * 7)
        c.lineTo(9 * i + 48, 186 + i * 7)
        c.lineTo(9 * i + 93, 186 + i * 7)
        c.stroke()
      }
      c.restore()
    }
}

export function applicationMiniature() {
  const k = kit()
  const { metal, paint, luminous } = k
  const base = chassis(k, 'APPLICATION', 'RS / 03')
  const data = k.assembly(),
    api = k.assembly(),
    screen = k.assembly(),
    guides = k.assembly()
  const tag = (num: number, name: string) =>
    k.label(680, 100, (c) => {
      c.fillStyle = '#1a1b1d'
      c.fillRect(0, 0, 680, 100)
      text(c, '0' + num, 15, 77, 74, '#ff4220', 'bold')
      text(c, name, 150, 73, 63, '#f5f2e9')
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#ff4220'
        c.fillRect(571 + 25 * j, 13, 11, 74)
      }
    })
  const chipFace = k.label(512, 384, (c) => {
    c.fillStyle = '#d8d6cd'
    c.fillRect(0, 0, 512, 384)
    text(c, 'API', 59, 229, 199, '#19191a', 'bold')
    bars(c, 61, 271, 378, 65)
  })
  // Base module with heat spreaders, memory chips and a front I/O bank.
  data.box([0, -1.126, 0], [3.97, 0.271, 2.877], black, 0.051)
  data.box([0, -0.958, 0], [3.891, 0.104, 2.793], shell, 0.031, metal)
  data.stamp([-1.087, -1.11, 1.443], 1.36, 0.181, tag(3, 'DATA'))
  for (let i = 0; i < 4; i++) {
    data.box([0.23 + i * 0.419, -1.119, 1.439], [0.336, 0.158, 0.049], steel, 0.018, metal)
    data.box([0.23 + i * 0.419, -1.119, 1.472], [0.31, 0.113, 0.021], coal, 0.01)
    data.box([0.23 + i * 0.419, -1.137, 1.483], [0.227, 0.029, 0.007], red)
  }
  for (let i = 0; i < 31; i++) {
    data.box([1.986, -1.126, -1.2 + i * 0.08], [0.014, 0.163, 0.046], coal)
    data.box([-1.986, -1.126, -1.2 + i * 0.08], [0.014, 0.163, 0.046], coal)
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.65
    data.box([x, -0.84, 0], [0.582, 0.139, 2.324], coal, 0.027)
    for (let j = 0; j < 14; j++)
      data.box([x, -0.756, -1.03 + j * 0.16], [0.54, 0.065, 0.058], shell, 0.009, metal)
    data.box(
      [x, -0.802, 1.166],
      [0.282, 0.035, 0.016],
      i === 2 ? red : steel,
      0,
      i === 2 ? luminous : metal,
    )
  }
  // API wafer, silk-screened PCB traces, capacitors and socket pins.
  api.box([0, 0, 0], [3.75, 0.185, 2.534], red, 0.044)
  api.box([0, -0.09, 0], [3.623, 0.066, 2.423], black, 0.017)
  api.stamp([0, 0.094, 0], 3.65, 2.451, k.label(1024, 684, circuit), 'top')
  api.stamp([-1.032, 0, 1.269], 1.22, 0.153, tag(2, 'SERVICE'))
  api.box([0, 0.122, 0], [1.21, 0.068, 0.948], steel, 0.023, metal)
  api.box([0, 0.198, 0], [1.118, 0.144, 0.84], black, 0.024)
  api.stamp([0, 0.273, 0], 0.974, 0.725, chipFace, 'top')
  for (let j = 0; j < 11; j++)
    api.box([0.483 + j * 0.103, 0, 1.268], [0.06, 0.105, 0.014], ivory, 0, metal)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++) {
      api.box([-0.493 + j * 0.082, 0.142, s * 0.482], [0.036, 0.052, 0.116], steel, 0, metal)
      api.box([s * 0.605, 0.142, -0.36 + j * 0.06], [0.12, 0.052, 0.025], steel, 0, metal)
    }
    for (let i = 0; i < 5; i++) {
      const z = -0.817 + i * 0.406
      api.box([1.183 * s, 0.135, z], [0.529, 0.113, 0.246], black, 0.021)
      api.cyl([1.544 * s, 0.172, z], 0.071, 0.144, shell)
      api.cyl([1.544 * s, 0.246, z], 0.056, 0.013, steel)
    }
  }
  // The upper window opens on its rear hinge while the red wafer rises.
  screen.box([0, 0, 0], [3.59, 0.212, 2.172], shell, 0.067, metal)
  screen.box([0, 0.071, 0], [3.534, 0.127, 2.126], black, 0.042)
  screen.stamp([0, 0.138, 0], 3.293, 1.822, k.label(1200, 656, display, true), 'top')
  screen.stamp([-0.984, 0, 1.09], 1.264, 0.156, tag(1, 'INTERFACE'))
  for (let i = 0; i < 19; i++) screen.box([0.42 + i * 0.062, 0, 1.088], [0.024, 0.094, 0.015], black)
  screen.cyl([0, 0.139, -0.984], 0.03, 0.009, red, 'y', luminous)
  for (const x of [-1.7, 1.7])
    for (const z of [-1.123, 1.123]) {
      data.cyl([x, -0.785, z], 0.094, 0.228, black)
      data.cyl([x, -0.674, z], 0.086, 0.04, steel)
      guides.cyl([x, 0.5, z], 0.034, 1, steel)
      api.cyl([x, 0, z], 0.09, 0.267, shell)
      api.cyl([x, 0.136, z], 0.063, 0.04, steel)
      api.cyl([x, 0.156, z], 0.033, 0.011, coal, 'y', paint, 6)
    }
  return k.finish((time, enter, action) => {
    const load = ease(0.09, 0.791, enter)
    const lift = ease(0.222, 1, enter)
    base.position.y = data.root.position.y = -0.25 * (1 - enter)
    const air = Math.sin(time * 1.28) * 0.024
    api.root.position.y = -0.552 + load * (0.201 + 0.477 * action + air)
    guides.root.position.y = -0.692
    guides.root.scale.y = api.root.position.y + 0.694
    screen.root.rotation.x = lift * (0.785 - 0.409 * action)
    screen.root.position.y = api.root.position.y + 0.263 + lift * (0.914 + 0.081 * action + air)
    screen.root.position.z = -0.376 * lift
    screen.root.rotation.y = 0.058 * lift * action
    screen.root.scale.setScalar(0.85 + 0.15 * lift)
  })
}
