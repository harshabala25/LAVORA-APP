export type CarInput = { year: number; make: string; model: string; asking_price: number | null }
export type Car = CarInput & { id: string }

export const MIN_YEAR = 1950
export const MAX_YEAR = new Date().getFullYear() + 1
export const MAX_PRICE = 10_000_000

/** Spelled the way NHTSA spells them, so recall lookups find a match. */
export const MAKES = [
  'Acura', 'Alfa Romeo', 'Audi', 'BMW', 'Buick', 'Cadillac', 'Chevrolet', 'Chrysler', 'Dodge',
  'Fiat', 'Ford', 'Genesis', 'GMC', 'Honda', 'Hummer', 'Hyundai', 'Infiniti', 'Isuzu', 'Jaguar',
  'Jeep', 'Kia', 'Land Rover', 'Lexus', 'Lincoln', 'Lucid', 'Maserati', 'Mazda', 'Mercedes-Benz',
  'Mercury', 'Mini', 'Mitsubishi', 'Nissan', 'Oldsmobile', 'Plymouth', 'Polestar', 'Pontiac',
  'Porsche', 'Ram', 'Rivian', 'Saab', 'Saturn', 'Scion', 'Smart', 'Subaru', 'Suzuki', 'Tesla',
  'Toyota', 'Volkswagen', 'Volvo',
]
