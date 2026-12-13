// Função serverless da Vercel: POST /api/send-report
import { allowedByRateLimit, deliverReport } from '../lib/report.mjs'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' })
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  if (!allowedByRateLimit(ip)) return res.status(429).json({ error: 'Muitas tentativas. Aguarde um minuto e tente novamente.' })
  let payload = req.body
  if (typeof payload === 'string') { try { payload = JSON.parse(payload) } catch { payload = {} } }
  const { status, body } = await deliverReport(payload || {})
  return res.status(status).json(body)
}
