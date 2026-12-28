export const AREAS = [
  { id: 'exterior', name: 'Exterior' },
  { id: 'interior', name: 'Interior' },
  { id: 'engine_bay', name: 'Engine bay' },
  { id: 'fluids', name: 'Fluids' },
  { id: 'tires', name: 'Tires' },
  { id: 'brakes', name: 'Brakes' },
  { id: 'underbody', name: 'Underbody' },
  { id: 'dashboard', name: 'Dashboard' },
] as const

export type AreaId = (typeof AREAS)[number]['id']
