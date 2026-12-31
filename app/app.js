import { portrait, drawCat, prepare } from './cat.js'
import { icon } from './icons.js'
import { data, save, load } from './store.js'
import { showPanel } from './dialogs.js'

const $ = (selector) => document.querySelector(selector)
const ctx = $('#pet canvas').getContext('2d')
const native = window.mochi
const float = Boolean(native && location.hash === '#float')
const buddy = $('#buddy'),
  pet = $('#pet'),
  panel = $('#panel')
const walkButton = $('[data-action=walk]')
const mew = new Audio('./assets/meow.wav')
mew.volume = 0.48
document.body.classList.toggle('float', float)
document.querySelectorAll('[data-icon]').forEach((el) => el.prepend(icon(el.dataset.icon)))
for (let i = 0; i < 5; i++) $('#hearts').append(icon('heart'))

let pose = 'sit',
  frame = 0,
  direction = 1
let timers = [],
  outing = null,
  drag = null,
  idleRound = 0
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function refresh() {
  $('#name').textContent = data.name
  pet.setAttribute('aria-label', 'Pet ' + data.name)
  portrait($('.portrait canvas'), data.coat)
  $('#sound').replaceChildren(icon(data.sound ? 'sound' : 'mute'))
  $('#sound').setAttribute('aria-pressed', String(data.sound))
  $('#sound').title = data.sound ? 'Mute sounds' : 'Enable sounds'
  if (!data.sound) mew.pause()
  prepare(data.coat).then(() => render())
}
function render(next = pose, n = frame, face = direction) {
  pose = next
  frame = n
  direction = face
  buddy.classList.toggle('walking', next === 'walk')
  buddy.classList.toggle('sleeping', next === 'nap')
  drawCat(ctx, data.coat, pose, frame, direction)
}
function say(words) {
  $('.sr').textContent = data.name + ' ' + words
}

function sound() {
  if (data.sound) {
    mew.currentTime = 0
    mew.play().catch(() => {})
  }
}
function hearts() {
  for (let i = 0; i < 4; i++) {
    const love = icon('heart')
    love.classList.add('love')
    love.style.left = [15, 67, 26, 56][i] + '%'
    love.style.animationDelay = i * 0.15 + 's'
    love.addEventListener('animationend', () => love.remove(), { once: true })
    buddy.append(love)
  }
}
function after(ms, fn) {
  timers.push(setTimeout(fn, ms))
}
function cancel() {
  timers.forEach(clearTimeout)
  timers = []
  if (outing) {
    cancelAnimationFrame(outing.raf)
    buddy.style.translate = ''

    outing = null
  }
  document.querySelectorAll('.active').forEach((el) => el.classList.remove('active'))
  walkButton.querySelector('span:last-child').textContent = 'Walk'
  render('sit', 0, 1)
}
function idle() {
  cancel()
  if (document.hidden || panel.open || reduced.matches) return
  // Idle actions never interrupt feeding, dragging, or an open notebook.
  for (const delay of [4200, 10300, 16800]) {
    after(delay, () => render('blink'))
    after(delay + 230, () => render('sit'))
  }
  after(20900, () => {
    const action = ['groom', 'wander', 'wave', 'nap', 'wander'][idleRound++ % 5]
    if (action === 'wander') {
      if (data.roam) walk(true)
      else idle()
    } else {
      render(action)
      after(action === 'nap' ? 7500 : action === 'groom' ? 1750 : 1100, idle)
    }
  })
}
function celebrate() {
  cancel()
  render('wave')
  hearts()
  sound()
  say('waves a paw!')
  after(1200, idle)
}
function activity(action) {
  if (['notes', 'todo', 'settings'].includes(action)) {
    cancel()
    showPanel(action, { portrait, refresh, celebrate })
    return
  }
  if (action === 'walk') {
    if (outing) idle()
    else walk(false)
    return
  }

  if (!['play', 'feed', 'milk'].includes(action)) return
  cancel()
  $('[data-action=' + action + ']').classList.add('active')
  say({ play: 'is playing with yarn.', feed: 'is having a snack.', milk: 'is drinking milk.' }[action])
  render(action, 0)
  if (action === 'play') sound()
  const times = action === 'play' ? [700, 2100, 2800] : [650, 1580, 2200, 3100, 3550]
  times.forEach((t, i) => after(t, () => render(action, 1 - (i % 2))))
  after(4450, () => {
    render('blink', 0)
    hearts()
  })
  after(5300, idle)
}

// Walk inside the current little window. Only an explicit drag can move
// the window itself, so repeated steps never drift across the desktop.
function walk(short) {
  cancel()
  const token = { raf: 0 }
  outing = token
  walkButton.classList.add('active')
  walkButton.querySelector('span:last-child').textContent = 'Stop'
  say('is taking a little walk.')
  render('walk', 0, 1)
  const bounds = buddy.getBoundingClientRect()
  const center = bounds.left + bounds.width / 2
  const margin = bounds.width * 0.68
  const reach = short ? 38 : 75
  const right = Math.max(0, Math.min(reach, innerWidth - center - margin))
  const left = Math.max(0, Math.min(reach, center - margin))
  const duration = short ? 2100 : 3800
  const begin = performance.now()
  function step(now) {
    if (outing !== token) return
    const elapsed = Math.max(0, now - begin)
    if (elapsed >= duration) {
      idle()
      if (!short) hearts()
      return
    }
    const angle = (elapsed / duration) * Math.PI * 2
    const offset = Math.sin(angle)
    const dx = offset * (offset > 0 ? right : left)
    const dy = (Math.cos(angle) - 1) * 4
    buddy.style.translate = dx + 'px ' + dy + 'px'
    const next = Math.floor(elapsed / 138) % 6
    const facing = Math.cos(angle) >= 0 ? 1 : -1
    if (next !== frame || direction !== facing) render('walk', next, facing)
    token.raf = requestAnimationFrame(step)
  }
  token.raf = requestAnimationFrame(step)
}

// Pointer capture keeps the paws attached to the pointer during a drag.
pet.onpointerdown = (e) => {
  if (e.button !== 0) return
  const box = buddy.getBoundingClientRect()
  drag = {
    x: e.screenX,
    y: e.screenY,
    left: box.left + box.width * 0.5,
    top: box.top + box.height * 0.98,
    moved: false,
  }
  pet.setPointerCapture(e.pointerId)
  if (float) native.grab()
}
pet.onpointermove = (e) => {
  if (!drag) return
  const dx = e.screenX - drag.x,
    dy = e.screenY - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < 5) return
  if (!drag.moved) {
    cancel()
    drag.moved = true
    render('wave')
  }
  if (float) return native.drag(dx, dy)
  const edge = buddy.offsetWidth * 0.48
  buddy.style.left = (Math.max(edge, Math.min(innerWidth - edge, drag.left + dx)) / innerWidth) * 100 + '%'
  const floor = $('nav').getBoundingClientRect().top - 14
  buddy.style.top = (Math.max(innerHeight * 0.61, Math.min(floor, drag.top + dy)) / innerHeight) * 100 + '%'
}
function release(e) {
  if (!drag) return
  const moved = drag.moved
  drag = null
  if (moved) {
    render('sit', 0, 1)
    hearts()
    after(4300, idle)
  } else if (e.type === 'pointerup') celebrate()
}
pet.onpointerup = pet.onpointercancel = release
pet.onclick = (e) => {
  if (e.detail === 0) celebrate()
}
panel.onclose = () => {
  if (pose !== 'wave') idle()
}
$('#profile').onclick = $('#settings').onclick = () => activity('settings')
$('#sound').onclick = () => {
  data.sound = !data.sound
  save()
  refresh()
  sound()
}
document.querySelectorAll('[data-action]').forEach((el) => (el.onclick = () => activity(el.dataset.action)))
document.onkeydown = (e) => {
  if (e.key === 'Escape' && !panel.open) {
    if (float) native.restore()
    else idle()
  }
}
document.onvisibilitychange = idle
if (native) {
  if (float) pet.title = 'Right-click for actions · Double-click to return to the desk'
  $('#desktop').hidden = false
  $('#desktop').onclick = () => native.pop()
  pet.ondblclick = () => {
    if (float) native.restore()
  }
  native.onAction((action) => {
    if (action === 'show') {
      Object.assign(data, load())
      refresh()
      idle()
    } else activity(action)
  })
}
window.addEventListener('storage', () => {
  Object.assign(data, load())
  refresh()
})
refresh()
idle()
