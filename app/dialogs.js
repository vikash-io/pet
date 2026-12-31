import { data, save } from './store.js'
import { icon } from './icons.js'

const panel = document.querySelector('#panel')
const content = panel.querySelector('#content')
const titles = { settings: 'Settings', notes: 'Notes', todo: 'To-do' }
function button(label, action, kind = '') {
  const el = document.createElement('button')
  el.type = 'button'
  el.onclick = action
  el.title = label
  if (kind) {
    el.setAttribute('aria-label', label)
    el.className = 'icon-button'
    el.append(icon(kind))
  } else {
    el.className = 'text-button'
    el.textContent = label
  }
  return el
}

export function showPanel(which, { portrait, refresh, celebrate, close }) {
  const prefs = which === 'settings'
  const template = document.querySelector(prefs ? '#preferences' : '#organizer')
  panel.querySelector('h1').replaceChildren(icon(which), titles[which])
  content.replaceChildren(template.content.cloneNode(true))
  panel.hidden = false
  const form = content.querySelector('form')
  if (prefs) {
    if (window.mochi) {
      const quit = form.querySelector('#quit')
      quit.hidden = false
      quit.onclick = () => window.mochi.quit()
    }
    const { catName, coat, roam } = form.elements
    catName.value = data.name
    coat.value = data.coat
    roam.checked = data.roam
    form.querySelectorAll('canvas').forEach((c) => portrait(c, c.previousElementSibling.value))
    catName.oninput = () => catName.setCustomValidity('')
    form.onsubmit = (e) => {
      e.preventDefault()
      if (!catName.value.trim()) {
        catName.setCustomValidity('Give your cat a name.')
        catName.reportValidity()
        return
      }
      data.name = catName.value.trim()
      data.coat = coat.value
      data.roam = roam.checked
      save()
      refresh()
      close()
      celebrate()
    }
  } else {
    organizer(which, form, celebrate)
  }

  if (!prefs) form.querySelector('textarea,input').focus()
}

function organizer(which, form, celebrate) {
  const list = content.querySelector('.items')
  const tasks = which === 'todo'
  const type = tasks ? 'task' : 'note'
  const items = data[which]
  const input = document.createElement(tasks ? 'input' : 'textarea')
  input.placeholder = tasks ? 'Add a task…' : 'Write a note…'
  input.setAttribute('aria-label', tasks ? 'Task' : 'Note')
  input.maxLength = tasks ? 240 : 4000
  input.required = true
  const add = button('Add')
  add.className = 'primary'
  add.type = 'submit'
  const cancel = button('Cancel', () => reset())
  form.append(input, add, cancel)
  if (!tasks)
    input.onkeydown = (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) form.requestSubmit()
    }
  let editing = null
  let removed = null

  function reset() {
    editing = null
    cancel.hidden = true
    input.value = ''
    add.textContent = 'Add'
    add.disabled = true
    input.focus()
    render()
  }
  input.oninput = () => (add.disabled = !input.value.trim())
  form.onsubmit = (e) => {
    e.preventDefault()
    if (!input.value.trim()) return
    if (editing) editing.text = input.value.trim()
    else items.unshift({ text: input.value.trim(), done: false })
    save()
    reset()
    list.scrollTop = 0
  }
  function render() {
    list.replaceChildren()
    if (removed) {
      const notice = document.createElement('div')
      notice.className = 'undo'
      notice.append(
        tasks ? 'Task removed' : 'Note removed',
        button('Undo', () => {
          items.splice(removed.index, 0, removed.item)
          removed = null
          save()
          render()
        }),
      )
      list.append(notice)
    }
    for (const [index, item] of items.entries()) {
      const row = document.createElement('article')
      row.classList.toggle('editing', editing === item)
      const text = document.createElement(tasks ? 'label' : 'div')
      text.className = 'item-text'
      if (tasks) {
        const check = document.createElement('input')
        check.type = 'checkbox'
        check.checked = item.done
        check.onchange = () => {
          item.done = check.checked
          save()
          if (item.done) {
            celebrate()
            check.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], 240)
          }
        }
        text.append(check)
      }
      const words = document.createElement('span')
      words.textContent = item.text
      text.append(words)
      row.append(
        text,
        button(
          'Edit ' + type,
          () => {
            editing = item
            input.value = item.text
            add.textContent = 'Save'
            cancel.hidden = false
            add.disabled = false
            input.focus()
            render()
          },
          'pencil',
        ),
        button(
          'Delete ' + type,
          () => {
            removed = { index, item }
            items.splice(index, 1)
            save()
            if (item === editing) reset()
            else render()
            list.scrollTop = 0
          },
          'close',
        ),
      )
      list.append(row)
    }
    if (!items.length && !removed) {
      const empty = document.createElement('p')
      empty.className = 'empty'
      empty.textContent = tasks ? 'No tasks yet.' : 'No notes yet.'
      list.append(empty)
    }
  }
  reset()
}
