import { portrait, drawCat, prepare } from './cat.js'
import { icon } from './icons.js'
import { data, save } from './store.js'
import { showPanel } from './dialogs.js'

const $ = (selector) => document.querySelector(selector)
const ctx = $('#pet canvas').getContext('2d')
const native = window.mochi
const float = Boolean(native)
const buddy = $('#buddy'),
  pet = $('#pet'),
  panel = $('#panel')
const walkButton = $('[data-action=walk]')
const dropdown = $('#dropdown')
const menu = $('#menu')
const tag = $('#name-tag')
const mew = new Audio('./assets/meow.wav')
mew.volume = 0.48
document.body.classList.toggle('float', float)
document.querySelectorAll('[data-icon]').forEach((el) => el.prepend(icon(el.dataset.icon)))

let pose = 'sit',
  frame = 0,
  direction = 1
let timers = [],
  outing = null,
  drag = null,
  idleRound = 0
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function refresh() {
  $('#name').textContent = $('#menu-name').textContent = data.name
  pet.setAttribute('aria-label', data.name + ' options')
  $('#affection').title = 'Pet ' + data.name
  $('#affection').setAttribute('aria-label', 'Pet ' + data.name)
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
  if (document.hidden || !dropdown.hidden || reduced.matches) return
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
    menu.hidden = true
    showPanel(action, { portrait, refresh, celebrate, close: hide })
    positionDropdown()
    return
  }
  hide(false)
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
    hide(false)
    cancel()
    drag.moved = true
    render('wave')
  }
  if (float) return native.drag(dx, dy)
  const edge = buddy.offsetWidth * 0.48
  buddy.style.left = (Math.max(edge, Math.min(innerWidth - edge, drag.left + dx)) / innerWidth) * 100 + '%'
  const floor = innerHeight - 78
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
  } else if (e.type === 'pointerup') toggleOptions()
}
pet.onpointerup = pet.onpointercancel = release
// Both modes use the same dropdown. Notes, tasks and settings replace the
// contents in place. Nothing in this path opens another window or a modal.
let layoutSide = null
function positionDropdown() {
  if (dropdown.hidden) return
  const padding = 14
  const { width, height } = dropdown.getBoundingClientRect()
  const box = buddy.getBoundingClientRect()
  const center = box.left + box.width / 2
  const edge = box.width * 0.47 + 13
  const clamp = (n, limit) => Math.max(padding, Math.min(n, limit - padding))
  const side = float
    ? layoutSide
    : innerWidth - center > width + edge + padding
      ? 'right'
      : center > width + edge + padding
        ? 'left'
        : 'below'
  let x = center - width / 2
  let y = box.bottom + 16
  if (side === 'right' || side === 'left') {
    x = side === 'right' ? center + edge : center - edge - width
    y = box.top + box.height * 0.44 - height * 0.5
  }
  dropdown.style.left = clamp(x, innerWidth - width) + 'px'
  dropdown.style.top = clamp(y, innerHeight - height) + 'px'
  dropdown.dataset.side = side
}

function setOpen(open) {
  document.body.classList.toggle('options-open', open)
  dropdown.hidden = !open
  pet.setAttribute('aria-expanded', String(open))
  tag.setAttribute('aria-expanded', String(open))
  native?.dropdown(open)
}

function hide(resume = true) {
  if (dropdown.hidden) return
  setOpen(false)
  if (resume && !outing) idle()
}

function showMenu() {
  menu.hidden = false
  panel.hidden = true
  positionDropdown()
}
function toggleOptions() {
  if (!dropdown.hidden) {
    hide()
    return
  }
  setOpen(true)
  showMenu()
  if (!outing) cancel()
}
pet.onclick = (e) => {
  // Pointer taps are handled by release(). Keyboard activation produces a
  // click with detail 0 and has no pointer events.
  if (e.detail === 0) {
    toggleOptions()
    if (!dropdown.hidden) $('#profile').focus()
  }
}
pet.oncontextmenu = (e) => {
  e.preventDefault()
  if (dropdown.hidden) toggleOptions()
}
tag.onclick = toggleOptions
$('#affection').onclick = () => {
  hide(false)
  celebrate()
}
$('#back').onclick = showMenu
document.querySelectorAll('.close').forEach((el) => (el.onclick = () => hide()))
$('#profile').onclick = $('#settings').onclick = () => activity('settings')
$('#sound').onclick = () => {
  data.sound = !data.sound
  save()
  refresh()
  sound()
}
document.querySelectorAll('[data-action]').forEach((el) => (el.onclick = () => activity(el.dataset.action)))
document.addEventListener('pointerdown', (e) => {
  if (!dropdown.contains(e.target) && !buddy.contains(e.target)) hide()
})
document.onkeydown = (e) => {
  if (e.key === 'Escape' && !dropdown.hidden) {
    hide()
    pet.focus({ preventScroll: true })
  }
}
window.addEventListener('blur', () => hide())
document.onvisibilitychange = idle
window.addEventListener('resize', positionDropdown)
new ResizeObserver(positionDropdown).observe(dropdown)
if (native) {
  native.onLayout(({ x, y, left }) => {
    $('#desk').style.left = x + 'px'
    $('#desk').style.top = y + 'px'
    layoutSide = left ? 'left' : 'right'
    positionDropdown()
  })
}
refresh()
idle()
