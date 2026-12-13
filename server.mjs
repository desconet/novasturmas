import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { allowedByRateLimit, deliverReport } from './lib/report.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const port = Number(process.env.PORT || 3000)
const maxBodyBytes = 12 * 1024 * 1024
const development = process.argv.includes('--dev')

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(body)
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim()
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    let raw = ''
    req.setEncoding('utf8')
    req.on('data', (chunk) => {
      size += Buffer.byteLength(chunk)
      if (size > maxBodyBytes) {
        reject(new Error('payload_too_large'))
        req.destroy()
        return
      }
      raw += chunk
    })
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')) } catch { reject(new Error('invalid_json')) }
    })
    req.on('error', reject)
  })
}

async function sendReport(req, res) {
  if (!allowedByRateLimit(clientIp(req))) return sendJson(res, 429, { error: 'Muitas tentativas. Aguarde um minuto e tente novamente.' })
  try {
    const payload = await readJson(req)
    const { status, body } = await deliverReport(payload)
    return sendJson(res, status, body)
  } catch (error) {
    if (error instanceof Error && error.message === 'payload_too_large') return sendJson(res, 413, { error: 'O relatório excede o tamanho permitido.' })
    return sendJson(res, 400, { error: 'Relatório inválido.' })
  }
}

function serveStatic(req, res) {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
  const filePath = path.resolve(__dirname, 'dist', relative)
  if (!filePath.startsWith(path.resolve(__dirname, 'dist'))) return sendJson(res, 400, { error: 'Caminho inválido.' })
  fs.stat(filePath, (error, stats) => {
    if (!error && stats.isFile()) {
      const ext = path.extname(filePath)
      const contentType = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json; charset=utf-8' }[ext] || 'application/octet-stream'
      res.writeHead(200, { 'Content-Type': contentType })
      fs.createReadStream(filePath).pipe(res)
      return
    }
    const indexPath = path.resolve(__dirname, 'dist', 'index.html')
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    fs.createReadStream(indexPath).pipe(res)
  })
}

async function start() {
  const vite = development ? await import('vite').then(({ createServer }) => createServer({ server: { middlewareMode: true }, appType: 'spa' })) : null
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname
    if (req.method === 'GET' && pathname === '/_app/health') return sendJson(res, 200, { ok: true })
    if (req.method === 'POST' && pathname === '/api/send-report') return void sendReport(req, res)
    if (vite) return vite.middlewares(req, res)
    return serveStatic(req, res)
  })
  server.listen(port, '0.0.0.0', () => console.log(`Novas Turmas server listening on ${port}`))
}

start().catch((error) => { console.error(error); process.exit(1) })
