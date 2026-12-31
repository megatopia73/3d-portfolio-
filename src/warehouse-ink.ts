import { CanvasTexture } from 'three'

type Context = CanvasRenderingContext2D

export function printTexture(draw: (c: Context) => void, w = 1024, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}

function code(c: Context, x: number, y: number, width: number, height: number) {
  for (let i = 0; i < 48; i++) {
    const n = Math.floor((Math.sin(i * 14.51) + 1) * 1.45)
    c.fillRect(x + (width * i) / 48, y, (width * (n + 1)) / 192, height)
  }
}

const black = '#151514',
  paper = '#f4f0e6',
  signal = '#ff4126'
function type(c: Context, size: number) {
  c.font = 'bold ' + size + 'px "IBM Plex Mono", monospace'
}
function title(c: Context, size: number) {
  c.font = '900 ' + size + 'px Arial, sans-serif'
}

// Printed adhesive labels, matte packing tape and handling marks. Four faces
// are packed in a single canvas so the shell can round over the folds.
export function packageInk() {
  return printTexture((c) => {
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate((i % 2) * 768, Math.floor(i / 2) * 768)
      c.fillStyle = signal
      c.fillRect(0, 0, 768, 768)
      c.fillStyle = '#ff6944'
      c.fillRect(0, 0, 768, 7)
      c.fillRect(0, 0, 6, 768)
      c.fillStyle = '#d9321c'
      c.fillRect(0, 758, 768, 10)
      c.fillRect(760, 0, 8, 768)
      c.fillStyle = '#fc542e'
      c.fillRect(301, 0, 166, i === 0 ? 768 : 144)
      c.fillStyle = '#ad2b15'
      c.fillRect(382, 0, 4, i === 0 ? 768 : 93)
      c.fillStyle = black
      if (i === 0) {
        c.translate(384, 384)
        c.rotate(0.026)
        c.fillStyle = paper
        c.fillRect(-270, -187, 540, 374)
        c.translate(-250, -165)
        c.fillStyle = black
        type(c, 20)
        c.fillText('01 / STANDARD', 0, 20)
        c.fillText('17:42:03', 397, 20)
        c.fillRect(0, 34, 495, 2)
        title(c, 87)
        c.fillText('A-07', 0, 116)
        type(c, 24)
        c.fillText('RS-023  /  01 OF 01', 225, 111, 270)
        c.fillRect(0, 133, 495, 2)
        code(c, 0, 152, 490, 130)
        type(c, 21)
        c.fillText('0 2 3 0 2 6 1 7 4 2 0 3 0 0 1 8 9', 19, 316)
      } else if (i === 1) {
        title(c, 159)
        c.fillText('RS-023', 53, 389, 666)
        c.fillRect(65, 429, 638, 5)
        type(c, 30)
        c.fillText('A-07  /  UNIT 01', 66, 494)
        code(c, 394, 465, 307, 107)
        c.fillRect(62, 665, 80, 14)
        c.fillRect(62, 679, 14, 38)
        c.fillRect(633, 665, 80, 14)
        c.fillRect(699, 679, 14, 38)
      } else {
        c.fillStyle = paper
        c.fillRect(101, 241, 395, 263)
        c.fillStyle = black
        type(c, 34)
        c.fillText('RS-023 / A-07', 129, 298)
        code(c, 129, 335, 335, 134)
        for (let x = 556; x < 700; x += 91) {
          c.fillRect(x + 23, 386, 20, 84)
          c.beginPath()
          c.moveTo(x, 386)
          c.lineTo(x + 66, 386)
          c.lineTo(x + 33, 323)
          c.fill()
        }
        c.fillRect(553, 486, 161, 18)
      }
      c.restore()
    }
  }, 1536)
}

export function panelInk() {
  const titles = ['CHECKOUT', 'API SERVICE', 'INVENTORY']
  const values = ['Scan item', 'Record sale', 'Update stock']
  const refs = ['SKU  /  RS-023', 'POST  /  SALES', 'A-07   /   23']
  return printTexture(
    (c) => {
      for (let i = 0; i < 3; i++) {
        c.save()
        c.translate(0, i * 640)
        c.fillStyle = paper
        c.fillRect(0, 0, 1024, 480)
        c.fillStyle = black
        type(c, 36)
        c.fillText('0' + (i + 1) + '   /   ' + titles[i], 60, 82)
        c.fillRect(60, 115, 904, 3)
        title(c, 96)
        c.fillText(values[i], 56, 268)
        code(c, 60, 340, 191, 65)
        type(c, 34)
        c.fillText(refs[i], 289, 388)
        c.fillStyle = black
        c.fillRect(0, 480, 1024, 160)
        c.fillStyle = paper
        type(c, 62)
        c.fillText(titles[i], 182, 583)
        c.fillStyle = signal
        c.fillText('0' + (i + 1), 60, 583)
        for (let j = 0; j < 5; j++) c.fillRect(855 + j * 22, 529, 8, 59)
        c.restore()
      }
    },
    1024,
    1920,
  )
}
