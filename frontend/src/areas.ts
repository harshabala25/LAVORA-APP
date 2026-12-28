export const AREAS = [
  {
    id: 'exterior',
    name: 'Exterior',
    lookFor: 'Rust, dents, mismatched paint, uneven panel gaps, damaged glass or lights.',
    warning: '',
  },
  {
    id: 'interior',
    name: 'Interior',
    lookFor: 'Water stains, damp carpet, damaged seats, heavy wear.',
    warning: '',
  },
  {
    id: 'engine_bay',
    name: 'Engine bay',
    lookFor: 'Leaks, worn belts, cracked hoses, corrosion.',
    warning: 'The engine must be off and cold.',
  },
  {
    id: 'fluids',
    name: 'Fluids',
    lookFor: 'Fluid levels and color, such as the oil on the dipstick.',
    warning: 'The engine must be off and cold. Never open a hot radiator cap.',
  },
  {
    id: 'tires',
    name: 'Tires',
    lookFor: 'Low tread, cracks, uneven wear. Check all four.',
    warning: '',
  },
  {
    id: 'brakes',
    name: 'Brakes',
    lookFor: 'Scored or rusty rotors and thin pads, seen through the wheel.',
    warning: 'Do not touch the brakes. They can be hot after driving.',
  },
  {
    id: 'underbody',
    name: 'Underbody',
    lookFor: 'Rust, leaks, damage. Hold the phone low and aim it under the car.',
    warning: 'Never get under a car held up only by a jack.',
  },
  {
    id: 'dashboard',
    name: 'Dashboard',
    lookFor: 'Start the car and check for warning lights that stay on.',
    warning: 'Start it outdoors, in park or neutral, with the parking brake on.',
  },
] as const

export type Area = (typeof AREAS)[number]
export type AreaId = Area['id']
