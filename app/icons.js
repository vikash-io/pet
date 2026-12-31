const actions = ['feed', 'milk', 'play', 'walk', 'notes', 'todo']
const shapes = {
  pencil: '<path d="m15 5 4 4M3 21l4.8-1 12.4-12.5a2.9 2.9 0 0 0-4.1-4L3.9 16z"/>',
  heart:
    '<path stroke="none" fill="currentColor" d="M12 22S1 15 1 8.4a6.05 6.05 0 0 1 11-3.5 6.05 6.05 0 0 1 11 3.5C23 15 12 22 12 22Z"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5"/>',
  desktop: '<rect x="2" y="3" width="20" height="14" rx="3"/><path d="M12 18v3m-5 0h10"/>',
  settings:
    '<path d="m9.5 3 .35-1h4.3l.6 2.6 2.2 1.3 2.55-.8 2.15 3.7-1.95 1.9v2.6l1.95 1.9-2.15 3.7-2.55-.8-2.2 1.3-.6 2.6h-4.3l-.6-2.6-2.2-1.3-2.55.8-2.15-3.7 1.95-1.9v-2.6L2.35 8.8 4.5 5.1l2.55.8 2.2-1.3Z"/><circle cx="12" cy="12" r="3.4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
}

export function icon(kind) {
  const el = document.createElement('span')
  el.setAttribute('aria-hidden', 'true')
  if (actions.includes(kind)) {
    const i = actions.indexOf(kind)
    el.className = 'illustration'
    el.style.backgroundPosition = (i % 3) * 50 + '% ' + (i > 2 ? 100 : 0) + '%'
  } else {
    el.className = 'symbol'
    el.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      shapes[kind] +
      '</svg>'
  }
  return el
}
