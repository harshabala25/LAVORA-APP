export type CarInput = { year: number; make: string; model: string; asking_price: number | null }
export type Car = CarInput & { id: string }

export const MIN_YEAR = 1950
export const MAX_YEAR = new Date().getFullYear() + 1
export const MAX_PRICE = 10_000_000
