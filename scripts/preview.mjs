import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = fileURLToPath(new URL('../app/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
export function serve(port = 0) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost')
      const path = resolve(app, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
      if (!path.startsWith(app) || !types[extname(path)]) throw Error()
      const data = await readFile(path)
      res.writeHead(200, { 'Content-Type': types[extname(path)], 'Cache-Control': 'no-store' })
      res.end(data)
    } catch {
      res.writeHead(404).end()
    }
  }).listen(port, '127.0.0.1')
}
if (import.meta.main) {
  const server = serve(Number(process.env.PORT || 52742))
  server.on('listening', () => console.log('Mochi is at http://127.0.0.1:' + server.address().port))
}
