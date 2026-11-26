import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'

const root = resolve(process.cwd(), 'dist')
const port = Number(process.env.PORT || 4173)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}

createServer(async (request, response) => {
  try {
    const urlPath = decodeURIComponent((request.url || '/').split('?')[0])
    if (urlPath === '/api/holidays') {
      try {
        const remote = await fetch('https://www.1823.gov.hk/common/ical/gc/tc.ics', {
          headers: { 'user-agent': 'ORDUE holiday proxy' },
        })
        const body = await remote.text()
        response.writeHead(remote.ok ? 200 : 502, {
          'Content-Type': 'text/calendar; charset=utf-8',
          'Cache-Control': 'public, max-age=21600',
          'Access-Control-Allow-Origin': '*',
        })
        response.end(body)
      } catch {
        response.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' })
        response.end('Holiday feed unavailable')
      }
      return
    }
    const safePath = normalize(urlPath).replace(/^(\.\.[/\\])+/, '')
    let filePath = join(root, safePath)
    try {
      const info = await stat(filePath)
      if (info.isDirectory()) filePath = join(filePath, 'index.html')
    } catch {
      filePath = join(root, 'index.html')
    }
    const body = await readFile(filePath)
    response.writeHead(200, {
      'Content-Type': types[extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    })
    response.end(body)
  } catch {
    response.writeHead(404)
    response.end('Not found')
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`ORDUE preview: http://127.0.0.1:${port}`)
})
