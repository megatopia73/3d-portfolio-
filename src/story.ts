export const chapters = [
  {
    id: 'scan',
    name: 'Scan',
    at: 0.114,
    title: 'One scan.',
    detail: 'A barcode identifies the item at checkout.',
  },
  {
    id: 'stock',
    name: 'Stock',
    at: 0.36,
    title: 'On the shelf.',
    detail: 'The item is linked to its place in the warehouse.',
  },
  {
    id: 'trace',
    name: 'Trace',
    at: 0.644,
    title: 'The request.',
    detail: 'A sale travels from the checkout to the inventory record.',
  },
  {
    id: 'report',
    name: 'Report',
    at: 0.84,
    title: 'The record.',
    detail: 'Each sale becomes a row in the daily report.',
  },
]
export const chapterOf = (p: number) => (p < 0.215 ? 0 : p < 0.5 ? 1 : p < 0.768 ? 2 : 3)
export function ease(a: number, b: number, v: number) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export interface Playhead {
  current: number
  target: number
  active: boolean
  opening: number
  replay: boolean
  skip: boolean
  presentOpening?: (progress: number) => void
  refresh?: () => void
}
