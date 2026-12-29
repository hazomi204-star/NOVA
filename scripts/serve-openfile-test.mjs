import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'

const root = resolve(process.cwd(), 'dist')
const fallback = resolve(root, 'openfile.html')
const host = process.env.E2E_HOST || '127.0.0.1'
const port = Number(process.env.E2E_PORT || 4173)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
}

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD', 'cache-control': 'no-store' })
    res.end('Method not allowed')
    return
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname)
  } catch {
    res.writeHead(400, { 'cache-control': 'no-store' })
    res.end('Bad request')
    return
  }

  // Serve real files (hashed JS/CSS, public media, fonts, images) from dist.
  // Every extensionless URL is an OpenFile client route, not the QUBIRA portal entry.
  const isFileRequest = extname(pathname) !== ''
  const candidate = resolve(root, `.${pathname}`)
  if (candidate !== root && !candidate.startsWith(root + sep)) {
    res.writeHead(403, { 'cache-control': 'no-store' })
    res.end('Forbidden')
    return
  }

  let target = isFileRequest ? candidate : fallback
  try {
    const info = await stat(target)
    if (!info.isFile()) throw new Error('not a file')
  } catch {
    if (isFileRequest) {
      res.writeHead(404, { 'cache-control': 'no-store' })
      res.end('Not found')
      return
    }
    target = fallback
  }

  try {
    const body = await readFile(target)
    res.writeHead(200, {
      'content-type': types[extname(target).toLowerCase()] || 'application/octet-stream',
      'content-length': body.length,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch {
    res.writeHead(500, { 'cache-control': 'no-store' })
    res.end('Unable to read test asset')
  }
})

server.listen(port, host, () => {
  console.log(`QUBIRA FILE e2e server serving OpenFile SPA at http://${host}:${port}/`)
})
