import * as T from 'three'

type Pen = CanvasRenderingContext2D

// Printed detail is created once at board resolution. It stays pinned to the
// copper tracks as the layers move or the viewer turns the model.
function texture(width: number, height: number, draw: (c: Pen) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function boardInk(index: number) {
  return texture(1024, 880, (c) => {
    const front = index === 0
    const glaze = c.createLinearGradient(120, 0, 840, 880)
    glaze.addColorStop(0, front ? '#444441' : '#383834')
    glaze.addColorStop(0.34, '#191918')
    glaze.addColorStop(0.72, '#131313')
    glaze.addColorStop(1, front ? '#41413f' : '#30302e')
    c.fillStyle = glaze
    c.fillRect(0, 0, 1024, 880)
    c.translate(512, 440)
    // Solder mask registration dots.
    c.fillStyle = '#88878378'
    for (let x = -30; x <= 30; x++) for (let y = -26; y <= 26; y++) c.fillRect(16 * x, 16 * y, 1.7, 1.7)

    let seed = 1012 + index
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let n = 0; n < 4; n++) {
      c.save()
      c.rotate(n * Math.PI * 0.5)
      const span = n % 2 ? 496 : 424
      for (let i = -20; i <= 20; i++) {
        const a = i * 12.6
        const run = Math.sign(i) * Math.min(Math.abs(i) * 6, 68)
        const step = 285 + Math.floor(random() * 34)
        const end = span - random() * 27
        const out = a + run
        const powered = i === -4 || i === 11 || i === 14 || i === -16
        const color = powered ? '#ff5134' : random() > 0.72 ? '#a7a6a1' : '#6c6c67'
        c.lineWidth = powered ? 4 : 2
        c.beginPath()
        c.moveTo(a, 158)
        c.lineTo(a, step)
        c.lineTo(out, step + Math.abs(run))
        c.lineTo(out, end)
        if (powered) {
          c.shadowColor = '#ff1e00'
          c.shadowBlur = 10
        }
        c.strokeStyle = color
        c.stroke()
        c.fillStyle = color
        c.beginPath()
        c.arc(out, end, 3.8, 0, Math.PI * 2)
        c.fill()
        c.shadowBlur = 0
      }
      c.restore()
    }
    // Small surface-mounted passives, inspection marks and solder lands.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 27; i++) {
        const y = i * 19 - 247
        c.fillStyle = i % 7 === 0 ? '#fb472b' : '#bebdb6'
        c.fillRect(s * 471 - 6, y, 12, 9)
        if (i % 5 === 0 || i % 4 === 1) {
          c.fillStyle = '#252422'
          c.fillRect(s * 425 - 18, y - 7, 36, 15)
          c.fillStyle = '#c6c4bc'
          c.fillRect(s * 425 - 17, y - 7, 5, 15)
          c.fillRect(s * 425 + 12, y - 7, 5, 15)
        }
      }
      for (const s2 of [-1, 1]) {
        c.strokeStyle = '#b2b0a9'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(360 * s, 394 * s2)
        c.lineTo(453 * s, 394 * s2)
        c.lineTo(480 * s, 367 * s2)
        c.lineTo(480 * s, 311 * s2)
        c.stroke()
        c.fillStyle = '#e0dfdd'
        c.font = '18px "IBM Plex Mono", monospace'
        c.fillText('0' + (index + 1) + ' / ' + (s2 * s > 0 ? 'A' : 'B'), 392 * s - 32, 307 * s2)
      }
    }
    const shade = c.createRadialGradient(0, 0, 144, 0, 0, 436)
    shade.addColorStop(0, '#000000f8')
    shade.addColorStop(0.43, '#000000be')
    shade.addColorStop(1, '#00000000')
    c.fillStyle = shade
    c.fillRect(-488, -430, 976, 860)
    if (!front) {
      c.fillStyle = '#00000038'
      c.fillRect(-512, -440, 1024, 880)
    }
  })
}

export function frontInk(index: number) {
  return texture(1024, 80, (c) => {
    c.fillStyle = '#121212'
    c.fillRect(0, 0, 1024, 80)
    c.fillStyle = '#ff4b33'
    c.font = 'bold 62px "IBM Plex Mono", monospace'
    c.fillText('0' + (index + 1), 8, 62)
    c.fillStyle = '#8c8b87'
    c.fillRect(121, 12, 2, 56)
    c.fillStyle = '#f9f7ee'
    c.font = '700 60px "Inter Variable", Arial, sans-serif'
    c.fillText(['INTERFACE', 'SERVICES', 'DATA'][index], 168, 62)
    c.fillStyle = '#e7e5db'
    for (let i = 0; i < 42; i++) {
      const fat = i % 6 === 2 || i % 7 === 3
      c.fillRect(792 + i * 5, 17, fat ? 4 : 1.5, 48)
    }
  })
}

export function badgeInk() {
  return texture(512, 512, (c) => {
    const lacquer = c.createLinearGradient(36, 0, 436, 512)
    lacquer.addColorStop(0, '#ff7156')
    lacquer.addColorStop(0.32, '#ff4429')
    lacquer.addColorStop(0.84, '#e4210b')
    lacquer.addColorStop(1, '#fc3519')
    c.fillStyle = lacquer
    c.fillRect(0, 0, 512, 512)
    c.save()
    c.translate(51, 115)
    c.scale(7.25, 7.7)
    // Letterforms follow the mark in the masthead.
    const r = new Path2D(
      'M1 34 6 2h15q12 0 11 10-.5 7-8 10l5 12H18l-4-11h-1.5l-1.8 11ZM14.6 9.5l-1 6h4.3q4 0 4.5-3t-3.6-3Z',
    )
    const s = new Path2D(
      'M55 12h-9q-.3-3.8-4-3.6-3.4.2-3.5 2.6-.2 2 6 3.6 10.5 2.6 9 10.1Q52 35 38 35q-14 0-13-11h9q.1 4 5.4 3.9 4-.1 4.1-2.8.1-1.8-5-3.1-12-3.1-9.4-12.1Q31.3 1 43.2 1 56 1 55 12Z',
    )
    c.fillStyle = '#fff9ee'
    c.fill(r, 'evenodd')
    c.fill(s)
    c.restore()
    c.font = '500 19px "IBM Plex Mono", monospace'
    c.fillStyle = '#ffded5'
    c.textAlign = 'center'
    c.fillText('R O H I T   S H A R M A', 256, 458)
    c.fillRect(24, 36, 462, 2)
    c.fillRect(24, 450, 80, 2)
    c.fillRect(406, 450, 80, 2)
  })
}
