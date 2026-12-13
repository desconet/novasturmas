// Lógica compartilhada de envio do relatório por e-mail (Resend).
// Usada tanto pelo servidor Node (server.mjs) quanto pela função da Vercel (api/send-report.js).

const recipient = process.env.REPORT_RECIPIENT || 'capital.desco@gmail.com'
const sender = process.env.REPORT_FROM || 'Novas Turmas <onboarding@resend.dev>'
const requestsByIp = new Map()

export function allowedByRateLimit(ip) {
  const now = Date.now()
  const key = ip || 'unknown'
  const recent = (requestsByIp.get(key) || []).filter((timestamp) => now - timestamp < 60_000)
  if (recent.length >= 5) return false
  recent.push(now)
  requestsByIp.set(key, recent)
  return true
}

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

/** Recebe o corpo JSON enviado pelo navegador e devolve { status, body }. */
export async function deliverReport(payload) {
  if (!process.env.RESEND_API_KEY) return { status: 503, body: { error: 'O envio de e-mail ainda não está configurado.' } }
  const municipality = typeof payload?.municipio === 'string' && payload.municipio.trim() ? payload.municipio.trim() : 'Município não informado'
  const filename = typeof payload?.filename === 'string' && /^[\wÀ-ÿ .-]+\.pdf$/i.test(payload.filename) ? payload.filename : 'Novas-Turmas.pdf'
  const pdfBase64 = typeof payload?.pdfBase64 === 'string' ? payload.pdfBase64.replace(/^data:application\/pdf;base64,/, '') : ''
  if (!pdfBase64 || pdfBase64.length > 10 * 1024 * 1024) return { status: 400, body: { error: 'Relatório inválido.' } }

  try {
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        subject: `Relatório Novas Turmas — ${municipality}`,
        html: `<p>Relatório recebido pelo formulário Novas Turmas.</p><p><strong>Município:</strong> ${escapeHtml(municipality)}</p>`,
        attachments: [{ filename, content: pdfBase64 }],
      }),
    })
    if (!resendResponse.ok) {
      console.error('Resend rejected report', resendResponse.status, await resendResponse.text())
      return { status: 502, body: { error: 'O serviço de e-mail não aceitou o relatório. Tente novamente.' } }
    }
    return { status: 200, body: { ok: true } }
  } catch (error) {
    console.error('Report delivery error', error)
    return { status: 500, body: { error: 'Não foi possível enviar o relatório. Tente novamente.' } }
  }
}
