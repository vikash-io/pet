import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { _electron as electron } from 'playwright-core'

test('one floating kitten with a compact menu, a notebook and short walks', async (t) => {
  const temp = mkdtempSync(path.join(tmpdir(), 'mochi-test-'))
  const app = await electron.launch({ args: ['--user-data-dir=' + temp, '.'] })
  t.after(async () => {
    await app.close()
    rmSync(temp, { recursive: true, force: true, maxRetries: 3 })
  })
  const errors = []
  const cat = await app.firstWindow()
  cat.on('pageerror', (error) => errors.push(error.message))
  cat.setDefaultTimeout(5000)
  await cat.waitForLoadState('load')
  const bounds = () =>
    app.evaluate(({ BrowserWindow }) => {
      const windows = BrowserWindow.getAllWindows()
      if (windows.length !== 1 || !windows[0].isAlwaysOnTop())
        throw Error('Expected one always-on-top window')
      return windows[0].getBounds()
    })
  const anchor = async () => {
    const { x, y } = await bounds()
    const box = await cat.locator('#buddy').boundingBox()
    return [x + box.x + box.width / 2, y + box.y + box.height]
  }
  const click = (label) => cat.getByRole('button', { name: label, exact: true }).click()
  const menu = cat.locator('#dropdown')
  const pet = cat.locator('#pet')
  const open = async (right = false) => {
    await pet.click({ button: right ? 'right' : 'left' })
    await menu.waitFor({ state: 'visible' })
    await cat.waitForFunction(() => innerWidth > 326)
  }
  const closed = async () => {
    await menu.waitFor({ state: 'hidden' })
    await cat.waitForFunction(() => innerWidth === 326)
  }
  const snapshot = async (name) => {
    if (process.env.MOCHI_SCREENSHOTS) {
      mkdirSync('.tmp', { recursive: true })
      await cat.screenshot({ path: '.tmp/' + name + '.png', scale: 'css' })
    }
  }
  const checkMenu = async () => {
    const rect = await menu.boundingBox()
    const win = await bounds()
    assert.ok(win.width <= 568 && win.height <= 394)
    assert.ok(rect.width <= 290 && rect.height <= 366)
    assert.ok(
      rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= win.width && rect.y + rect.height <= win.height,
    )
    assert.equal(await cat.locator('dialog').count(), 0)
  }
  await closed()
  await cat.waitForTimeout(400)
  const start = await anchor()
  await snapshot('kitty')
  await open()
  assert.equal(await cat.locator('.love').count(), 0)
  await checkMenu()
  assert.deepEqual(await anchor(), start)
  await click('Sound')
  assert.equal(await cat.locator('#sound').getAttribute('aria-pressed'), 'false')
  await snapshot('dropdown')
  await click('Pet Mochi')
  await closed()
  await cat.waitForSelector('.love')
  await open()
  for (const name of ['Feed', 'Milk', 'Play']) {
    await click(name)
    await closed()
    assert.equal(await cat.locator('.active').textContent(), name)
    await cat.waitForTimeout(800)
    await snapshot('pet-' + name)
    await open(true)
  }
  await click('Settings')
  await checkMenu()
  await snapshot('preferences')
  await cat.getByLabel('Cat’s name').fill('Mango')
  await cat.getByText('Ginger', { exact: true }).click()
  await cat.getByLabel('Take short strolls nearby').uncheck()
  await click('Save')
  await closed()
  assert.equal(await pet.getAttribute('aria-label'), 'Mango options')
  await open()
  await click('Notes')
  await cat.getByRole('textbox').fill('Keep this note')
  await click('Add')
  await click('Edit note')
  await cat.getByRole('textbox').fill('Keep this updated note')
  await click('Save')
  await click('Delete note')
  await click('Undo')
  await checkMenu()
  await snapshot('notebook')
  await click('Back')
  await click('To-do')
  await cat.getByRole('textbox').fill('Walk around the garden')
  await click('Add')
  await cat.getByRole('checkbox').check()
  await checkMenu()
  await click('Close')
  await closed()
  await cat.reload()
  await open()
  await click('To-do')
  assert.equal(await cat.getByRole('checkbox').isChecked(), true)
  await click('Back')
  await click('Notes')
  await cat.getByText('Keep this updated note').waitFor()
  await click('Back')
  await click('Settings')
  assert.equal(await cat.getByLabel('Ginger').isChecked(), true)
  assert.equal(await cat.getByLabel('Take short strolls nearby').isChecked(), false)
  await cat.keyboard.press('Escape')
  await closed()
  assert.deepEqual(await anchor(), start)
  const before = await bounds()
  await open()
  await click('Walk')
  await closed()
  await cat.waitForSelector('#buddy.walking')
  let extent = 0
  for (let i = 0; i < 10; i++) {
    const [x, y] = await anchor()
    const offset = Math.abs(x - start[0])
    extent = Math.max(extent, offset)
    assert.ok(offset <= 75.1)
    assert.ok(Math.abs(y - start[1]) <= 9)
    assert.deepEqual(await bounds(), before)
    await cat.waitForTimeout(90)
  }
  assert.ok(extent > 24)
  await cat.waitForSelector('#buddy.walking', { state: 'detached', timeout: 6000 })
  assert.deepEqual(await anchor(), start)
  await cat.mouse.move(160, 122)
  await cat.mouse.down()
  await cat.mouse.move(76, 60, { steps: 3 })
  await cat.mouse.up()
  await closed()
  assert.notDeepEqual(await bounds(), before)
  const afterDrag = await anchor()
  await open()
  await checkMenu()
  assert.deepEqual(await anchor(), afterDrag)
  await pet.click()
  await closed()
  assert.deepEqual(await anchor(), afterDrag)
  assert.deepEqual(errors, [])
})
