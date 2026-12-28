export type Car = { year: number; make: string; model: string; askingPrice: number | null }

export const MIN_YEAR = 1950
export const MAX_YEAR = new Date().getFullYear() + 1
