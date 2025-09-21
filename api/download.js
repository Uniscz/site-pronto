// api/download.js
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const DOWNLOAD_SECRET = process.env.DOWNLOAD_SECRET || 'secret'
const PDF_PATH = path.join(process.cwd(), 'private', 'produto.pdf')

function b64urlToBuf(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/')
  const pad = s.length % 4 ? 4 - (s.length % 4) : 0
  if (pad) s += '='.repeat(pad)
  return Buffer.from(s, 'base64')
}

export default async function handler(req, res) {
  try {
    const { token } = req.query
    if (!token) return res.status(400).send('Missing token')

    const [payloadB64, sigB64] = String(token).split('.')
    if (!payloadB64 || !sigB64) return res.status(400).send('Invalid token')

    const payloadBuf = b64urlToBuf(payloadB64)
    const sigBuf = b64urlToBuf(sigB64)
    const h = crypto.createHmac('sha256', DOWNLOAD_SECRET).update(payloadBuf).digest()

    if (!crypto.timingSafeEqual(h, sigBuf)) return res.status(401).send('Invalid signature')

    const payload = JSON.parse(payloadBuf.toString('utf8'))
    if (!payload.exp || Date.now()/1000 > payload.exp) return res.status(401).send('Token expired')

    const stat = fs.statSync(PDF_PATH)
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Length', stat.size)
    res.setHeader('Content-Disposition', 'attachment; filename="Curso-IA.pdf"')
    fs.createReadStream(PDF_PATH).pipe(res)
  } catch (e) {
    console.error(e)
    res.status(500).send('Internal error')
  }
}

export const config = {
  api: { responseLimit: false },
}
