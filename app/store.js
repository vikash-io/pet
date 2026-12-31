const key = 'mochi-v1'
const defaults = { name: 'Mochi', coat: 'white', sound: true, roam: true, notes: [], todo: [] }

export function load() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(key)) }
  } catch {
    return structuredClone(defaults)
  }
}

export const data = load()

export function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    alert('Local storage is unavailable. Changes will only last until you close this window.')
  }
}
