import { buildInterior } from './warehouse-interior'

// Each pocket of five bars supplies one 0.7 unit wide
// shelving lane. Two adjacent lanes also define one report column.
const patterns = [
  [2, 1, 1, 1, 3, 1, 1, 2, 2, 1],
  [1, 1, 2, 2, 2, 1, 3, 1, 1, 2],
  [1, 2, 1, 1, 1, 1, 3, 1, 1, 3],
  [3, 1, 2, 1, 1, 3, 1, 1, 2, 1],
  [1, 2, 2, 1, 1, 1, 3, 1, 1, 2],
  [2, 1, 1, 1, 1, 1, 1, 1, 2, 2],
]
const lanes = Array.from({ length: 12 }, (_, i) => (i - 5.5) * 0.7)
export const bars = lanes.flatMap((lane, i) => {
  const widths = patterns[(i * 5 + (i >> 2)) % patterns.length].slice()
  if (i === 5) widths[9] = 3
  if (i === 11) widths[9] = 0
  const step = 0.7 / widths.reduce((a, b) => a + b, 0)
  let x = lane - 0.35
  return Array.from({ length: 5 }, (_, j) => {
    const width = widths[j * 2] * step
    const center = x + width * 0.5
    x += (widths[j * 2] + widths[j * 2 + 1]) * step
    return { x: center, width }
  })
})

const report = [
  ['TIME', 'ITEM', 'ZONE', 'QTY', 'STOCK', 'EVENT'],
  ['17:41:38', 'RS-018', 'A-02', '− 1', '28', 'SALE'],
  ['17:41:46', 'RS-005', 'B-08', '+ 2', '51', 'RETURN'],
  ['17:42:03', 'RS-023', 'A-07', '− 1', '23', 'SALE'],
  ['17:42:11', 'RS-063', 'C-01', '− 2', '11', 'SALE'],
  ['17:42:19', 'RS-090', 'B-04', '− 1', '47', 'SALE'],
]

export function drawReport(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(w / 1680, h / 480)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  report.forEach((row, i) => {
    const highlighted = i === 3
    ctx.fillStyle = highlighted ? '#ff4025' : '#24231f'
    ctx.fillRect(0, i * 80, 1680, highlighted ? 80 : i < 2 ? 4 : 1)
    ctx.font = (i === 0 || highlighted ? 'bold ' : '') + '45px "IBM Plex Mono", monospace'
    ctx.fillStyle = '#161513'
    row.forEach((value, j) => ctx.fillText(value, (j + 0.5) * 280, (i + 0.5) * 80 + 1))
  })
  ctx.fillRect(0, 476, 1680, 4)
  ctx.restore()
}

export function createWarehouse() {
  return buildInterior(lanes, bars, drawReport)
}
