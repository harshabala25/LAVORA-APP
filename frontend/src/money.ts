const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export function formatRange(low: number, high: number) {
  if (low === high) return dollars.format(low)
  return `${dollars.format(low)} to ${dollars.format(high)}`
}
