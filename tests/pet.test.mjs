import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { _electron as electron } from 'playwright-core'

test('pet care, notebook, preferences and floating desktop cat', async (t) => {
  const temp = mkdtempSync(path.join(tmpdir(), 'mochi-test-'))
  const app = await electron.launch({ args: ['--user-data-dir=' + temp, '.'] })
  t.after(async () => {
    await app.close()
    rmSync(temp, { recursive: true, force: true, maxRetries: 3 })
  })
  const errors = []
  const home = await app.firstWindow()
  const pages = app.windows()
  if (pages.length < 2) await app.waitForEvent('window')
  for (const page of app.windows()) {
    page.on('pageerror', (e) => errors.push(String(e)))
    page.setDefaultTimeout(5500)
    await page.waitForLoadState('load')
  }
  const desk = app.windows().find((p) => !p.url().endsWith('#float')) || home
  const cat = app.windows().find((p) => p.url().endsWith('#float'))
  assert.ok(cat)
  const button = (name, page = desk) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  if (process.env.MOCHI_SCREENSHOTS) mkdirSync('.tmp', { recursive: true })
  const snap = async (name, page = desk) => {
    if (process.env.MOCHI_SCREENSHOTS) await page.screenshot({ path: '.tmp/' + name + '.png' })
  }
  await desk.waitForSelector('#hearts .symbol')
  await desk.waitForTimeout(450)
  await snap('photo')
  await click('Sound')
  assert.equal(await button('Sound').getAttribute('aria-pressed'), 'false')
  await click('Pet Mochi')
  await desk.waitForSelector('.love')
  for (const action of ['Feed', 'Milk', 'Play']) {
    await click(action)
    assert.equal(await button(action).evaluate((el) => el.classList.contains('active')), true)
    await desk.waitForTimeout(800)
    await snap(action)
  }
  await click('Walk')
  await desk.waitForSelector('#buddy.walking')
  await desk.waitForTimeout(700)
  await snap('walk')
  await click('Stop')
  await click('Settings')
  await snap('settings')
  await desk.getByLabel('Cat’s name').fill('Mango')
  await desk.getByText('Ginger', { exact: true }).click()
  await desk.getByLabel('Take short strolls nearby').uncheck()
  await click('Save')
  await desk.waitForSelector('#panel:not([open])', { state: 'attached' })
  assert.equal(await desk.locator('#name').textContent(), 'Mango')
  await click('Notes')
  await desk.getByRole('textbox').fill('Keep this note')
  await click('Add')
  await click('Edit note')
  await desk.getByRole('textbox').fill('Keep this updated note')
  await click('Save')
  await click('Delete note')
  await click('Undo')
  await snap('notes')
  await click('Close')
  await click('To-do')
  await desk.getByRole('textbox').fill('Take a walk')
  await click('Add')
  await desk.getByRole('checkbox').check()
  await desk.reload()
  await click('To-do')
  assert.equal(await desk.getByRole('checkbox').isChecked(), true)
  await click('Close')
  await click('Notes')
  await desk.getByText('Keep this updated note').waitFor()
  await click('Close')
  await click('Settings')
  assert.equal(await desk.getByLabel('Ginger').isChecked(), true)
  assert.equal(await desk.getByLabel('Take short strolls nearby').isChecked(), false)
  await click('Close')
  await click('Desktop mode')
  await cat.waitForFunction(() => !document.hidden)
  await cat.waitForTimeout(450)
  await snap('float', cat)
  assert.equal(await cat.locator('#name').textContent(), 'Mango')
  const position = () =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .find((w) => w.webContents.getURL().endsWith('#float'))
        .getPosition(),
    )
  const before = await position()
  await app.evaluate(({ BrowserWindow }) => {
    const pet = BrowserWindow.getAllWindows().find((w) => w.webContents.getURL().endsWith('#float'))
    if (!pet.isAlwaysOnTop()) throw Error('Floating pet is covered')
    pet.webContents.send('action', 'walk')
  })
  await cat.waitForSelector('#buddy.walking')
  const center = async () =>
    cat.locator('#buddy').evaluate((el) => {
      const box = el.getBoundingClientRect()
      return [box.left + box.width / 2, box.bottom]
    })
  const view = await cat.evaluate(() => ({ width: innerWidth, height: innerHeight }))
  let extent = 0
  for (let i = 0; i < 9; i++) {
    const [x, y] = await center()
    const offset = Math.abs(x - view.width / 2)
    extent = Math.max(extent, offset)
    assert.ok(offset <= 75.1)
    assert.ok(y > view.height - 18)
    assert.deepEqual(await position(), before)
    await cat.waitForTimeout(95)
  }
  assert.ok(extent > 24)
  await snap('floatwalk', cat)
  await cat.waitForSelector('#buddy.walking', { state: 'detached', timeout: 6000 })
  assert.deepEqual(await position(), before)
  assert.ok(Math.abs((await center())[0] - view.width / 2) < 1)
  await cat.mouse.move(160, 122)
  await cat.mouse.down()
  await cat.mouse.move(76, 60, { steps: 3 })
  await cat.mouse.up()
  assert.notDeepEqual(await position(), before)
  await cat.keyboard.press('Escape')
  await desk.waitForFunction(() => !document.hidden)
  await desk.setViewportSize({ width: 404, height: 759 })
  await snap('sidebar')
  assert.deepEqual(errors, [])
})
