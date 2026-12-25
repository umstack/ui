import { SeatMap } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

const seats = [
  { id: 'a1', label: 'A1', row: 'A', x: 1, y: 1, status: 'available' as const, price: '$20' },
  { id: 'a2', label: 'A2', row: 'A', x: 2, y: 1, status: 'occupied' as const, price: '$20' },
  { id: 'a3', label: 'A3', row: 'A', x: 3, y: 1, status: 'available' as const, accessible: true, price: '$20' },
  { id: 'b1', label: 'B1', row: 'B', x: 1, y: 2, status: 'available' as const, price: '$15' },
  { id: 'b2', label: 'B2', row: 'B', x: 2, y: 2, status: 'reserved' as const, price: '$15' },
]

const floorZones = [
  { id: 'quiet', label: 'Quiet Study Zone', x: 1, y: 1, width: 4, height: 3, kind: 'zone' as const },
]
const floorItems = [
  { id: 'd1', label: 'Desk 1', x: 1.5, y: 2, status: 'available' as const },
  { id: 'd2', label: 'Desk 2', x: 3, y: 2, status: 'occupied' as const },
]

export default {
  react: () => (
    <Pair>
      <SeatMap label="Lecture Hall A seats" stageLabel="Stage" items={seats} defaultSelectedIds={['a1']} />
      <SeatMap label="Library coworking plan" mode="floor-plan" items={floorItems} zones={floorZones} />
    </Pair>
  ),
  web: pair(
    `<um-seat-map style="display:block" label="Lecture Hall A seats" stage-label="Stage" items='${JSON.stringify(seats)}' default-selected-ids='["a1"]'></um-seat-map>`,
    `<um-seat-map style="display:block" label="Library coworking plan" mode="floor-plan" items='${JSON.stringify(floorItems)}' zones='${JSON.stringify(floorZones)}'></um-seat-map>`,
  ),
} satisfies Scene
