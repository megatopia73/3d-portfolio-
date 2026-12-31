import { ease } from './story'
import { kit, text, chassis, black, coal, shell, steel, red, ivory, link } from './work-studio'

// Keep the identity, finish and plate count of every tower as the red one
// slides onto a transfer track and the rest index one slot to the left.
export function dataMiniature() {
  const k = kit()
  const { metal, paint, luminous } = k
  const base = chassis(k, 'DATA ARRAY', 'RS / 02')
  const dock = k.assembly()
  const { box, cyl, cord, stamp } = dock
  const duct = k.label(512, 96, (c) => {
    c.fillStyle = '#28282a'
    c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#080808'
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 18; i++) {
        c.beginPath()
        c.arc(18 + 28 * i + (j % 2) * 9, 13 + 23 * j, 8, 0, Math.PI * 2)
        c.fill()
      }
  })
  const fan = k.label(512, 512, (c) => {
    c.fillStyle = '#171819'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    for (let j = 0; j < 12; j++) {
      c.beginPath()
      c.rotate(Math.PI / 6)
      c.moveTo(0, 0)
      c.quadraticCurveTo(70, -52, 218, 20)
      c.lineTo(199, 81)
      c.lineTo(0, 0)
      c.fillStyle = '#434449'
      c.fill()
    }
    c.fillStyle = '#202023'
    c.beginPath()
    c.arc(0, 0, 76, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#999995'
    c.lineWidth = 7
    for (let r = 70; r < 244; r += 34) {
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
  })
  box([0, -1.185, -0.349], [4.04, 0.167, 1.882], coal, 0.04)
  for (const z of [-0.878, -0.081, 0.384, 1.073]) {
    box([0, -1.096, z], [3.985, 0.066, 0.075], steel, 0.025, metal)
  }
  for (const x of [-1.51, -0.755, 0, 0.755, 1.51]) {
    box([x, -1.09, -0.475], [0.716, 0.089, 1.181], shell, 0.036, metal)
    box([x, -1.067, -0.475], [0.646, 0.101, 1.062], black, 0.024)
    box([x, -1.042, 0.232], [0.465, 0.021, 0.078], red, 0.009)
    box([x, -1.108, 0.706], [0.602, 0.064, 0.498], black, 0.022)
    for (const dx of [-0.173, 0, 0.173]) {
      box([x + dx, -1.05, 0.706], [0.128, 0.112, 0.168], 0x141415, 0.02)
      box([x + dx, -0.986, 0.706], [0.089, 0.02, 0.119], steel, 0.008, metal)
      box([x + dx, -0.972, 0.706], [0.06, 0.013, 0.079], coal)
    }
  }

  for (let i = 0; i < 8; i++) {
    const pair = i % 2 === 0
    const x0 = (i < 4 ? -1.51 : 0.755) + (pair ? 0 : 0.755) + (i % 4 > 1 ? -0.173 : 0.173)
    const x1 = x0 * 0.84
    const h = -0.896 + (i % 3) * 0.038
    cord(
      link([x0, -0.973, 0.706], [x1, -1.233, 1.341], [x0, h, 0.836], [x1, h, 1.145]),
      0.032,
      pair ? red : coal,
    )
    cyl([x1, -1.216, 1.341], 0.063, 0.118, steel)
  }
  const port = k.label(512, 128, (c) => {
    c.fillStyle = '#ff3b21'
    c.fillRect(0, 0, 512, 128)
    text(c, 'ETL', 24, 103, 109, '#1c1c1e', 'bold')
    text(c, '01 / 05', 277, 88, 48)
  })
  stamp([0, -1.255, 1.286], 0.779, 0.203, port, 'top')
  const blink = k.assembly()
  const towers = [7, 17, 9, 11, 14].map((count, i) => {
    const tower = k.assembly()
    const { box, cyl, stamp } = tower
    const hot = i === 1
    const casing = hot ? red : i % 2 === 0 ? steel : 0x4b4d51
    const height = 0.308 + count * 0.146
    box([0, 0.034, 0], [0.704, 0.104, 1.142], black, 0.034)
    box([0, height * 0.5, 0], [0.613, height, 0.969], coal, 0.048)
    box([0, height * 0.5, -0.516], [0.628, height, 0.062], shell, 0.019, metal)
    for (const x of [-0.289, 0.289])
      for (const z of [-0.464, 0.473]) {
        cyl([x, height * 0.5, z], 0.031, height - 0.054, steel, 'y', metal, 10)
      }
    for (let j = 0; j < count; j++) {
      const y = 0.193 + j * 0.146
      box([0, y, 0], [0.667, 0.102, 1.043], casing, 0.016, hot ? paint : metal)
      box([0, y, 0.536], [0.586, 0.095, 0.037], black, 0.01)
      box([-0.055, y, 0.558], [0.41, 0.034, 0.014], coal)
      stamp([0.337, y, -0.001], 0.875, 0.083, duct, 'side', hot ? 0xffc1b6 : 0xffffff)
      box([0.238, y, 0.558], [0.04, 0.034, 0.012], hot ? ivory : red, 0, luminous)
      if (hot && j % 4 === 0) blink.box([0.159, y, 0.561], [0.069, 0.033, 0.014], ivory, 0, luminous)
    }
    box([0, height - 0.094, 0], [0.714, 0.228, 1.123], casing, 0.038, hot ? paint : metal)
    const id = k.label(384, 104, (c) => {
      c.fillStyle = hot ? '#ff3b21' : '#e9e8e2'
      c.fillRect(0, 0, 384, 104)
      text(c, String(count).padStart(2, '0'), 14, 85, 91, '#1b1b1d', 'bold')
      text(c, 'DATA', 220, 72, 54)
    })
    stamp([0, height - 0.098, 0.5635], 0.58, 0.165, id)
    stamp([0, height + 0.022, -0.077], 0.509, 0.51, fan, 'top')
    for (const x of [-0.26, 0.26])
      for (const z of [-0.463, 0.463]) {
        cyl([x, height + 0.02, z], 0.03, 0.018, coal, 'y', paint, 8)
      }
    for (let j = 0; j < 3; j++) box([0, height + 0.021, 0.253 + j * 0.055], [0.445, 0.014, 0.026], coal)
    return tower.root
  })
  return k.finish((time, enter, action) => {
    base.position.y = dock.root.position.y = -0.31 * (1 - enter)
    const carried = ease(0, 0.238, action) * (1 - ease(0.778, 1, action))
    const forward = ease(0.15, 0.83, action)
    const slide = ease(0.202, 0.745, action)
    towers.forEach((tower, i) => {
      const show = ease(0.04 + i * 0.092, 0.63 + i * 0.091, enter)
      const x = i === 1 ? 1 + 3 * forward : i > 1 ? i - slide : i
      const step = i === 1 ? carried : 0
      tower.position.set((x - 2) * 0.755, -1.017 + 0.223 * step, -0.471 + 1.229 * step)
      tower.scale.y = show
      tower.visible = show > 0.005
    })
    blink.root.position.copy(towers[1].position)
    blink.root.scale.copy(towers[1].scale)
    blink.root.visible = Math.sin(time * 4.51) > -0.19 && towers[1].visible
  })
}
