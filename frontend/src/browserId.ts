const KEY = 'car-inspector-browser-id'

/** A random ID that gives this browser, and only this browser, access to its cars. */
export function getBrowserId(): string {
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(KEY, id)
  }
  return id
}
