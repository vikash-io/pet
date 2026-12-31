import { packager } from '@electron/packager'
import { execFileSync } from 'node:child_process'
import { basename, resolve } from 'node:path'
import { copyFile } from 'node:fs/promises'

const [build] = await packager({
  dir: '.',
  out: 'dist',
  name: 'Mochi',
  platform: 'win32',
  arch: 'x64',
  overwrite: true,
  asar: true,
  prune: false,
  icon: 'desktop/mochi.ico',
  ignore: (file) => !!file && !/^[/\\](app|desktop|package\.json)([/\\]|$)/.test(file),
})
await copyFile('docs/Start here.txt', resolve(build, 'Start here.txt'))
const zip = 'Mochi-Windows-x64.zip'
if (process.platform === 'win32') {
  execFileSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      'Compress-Archive -Path Mochi-win32-x64 -DestinationPath ' + zip + ' -Force',
    ],
    { cwd: 'dist' },
  )
} else {
  execFileSync('zip', ['-q', '-r', '-FS', zip, basename(build)], { cwd: 'dist' })
}
console.log(resolve('dist', zip))
