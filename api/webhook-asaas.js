// api/webhook-asaas.js
import crypto from 'node:crypto'
import { kv } from '@vercel/kv'

const ASAAS_WEBHOOK_TOKEN = process.env.ASAAS_WEBHOOK_TOKEN
const DOWNLOAD_SECRET = process.env.DOWNLOAD_SECRET || 'secret'
const DOWNLOAD_EXPIRES_HOURS = parseInt(process.env.DOWNLOAD_EXPIRES_HOURS || '48', 10)

const seen = new Set()

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}

function signToken(email, orderId, expiresAt) {
  const payload = JSON.stringify({ email, orderId, exp: expiresAt })
  const sig = crypto.createHmac('sha256', DOWNLOAD_SECRET).update(payload).digest()
  return b64url(Buffer.from(payload)) + '.' + b64url(sig)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const token = req.headers['x-asaas-token'] || req.query?.token
    if (!token || token !== ASAAS_WEBHOOK_TOKEN) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const event = req.body || {}
    const { event: eventType, id: eventId, payment, customer, data } = event

    if (eventId && seen.has(eventId)) {
      return res.status(200).json({ ok: true, dedup: true })
    }
    if (eventId) seen.add(eventId)

    const okTypes = new Set(['PAYMENT_CONFIRMED','PAYMENT_RECEIVED'])
    if (!okTypes.has(eventType)) {
      return res.status(200).json({ ok: true, ignored: eventType })
    }

    const email =
      (payment && (payment.customerEmail || payment.customer?.email)) ||
      (customer && customer.email) ||
      (data && data.customer && data.customer.email)

    if (!email) {
      return res.status(400).json({ error: 'Email not found' })
    }

    const now = Math.floor(Date.now() / 1000)
    const exp = now + DOWNLOAD_EXPIRES_HOURS * 3600
    const orderId = (payment && payment.id) || eventId || `ord_${now}`

    const tokenDL = signToken(String(email).toLowerCase(), orderId, exp)
    const baseUrl = process.env.SITE_URL || `https://${req.headers.host}`
    const downloadUrl = `${baseUrl}/api/download?token=${encodeURIComponent(tokenDL)}`

    // Store in KV so the Thank You page can fetch
    const key = `paid:${String(email).toLowerCase()}`
    await kv.set(key, { url: downloadUrl, exp }, { ex: Math.max(60, exp - now - 60) })

    return res.status(200).json({ ok: true, url: downloadUrl })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Internal error' })
  }
}

export const config = {
  api: { bodyParser: { sizeLimit: '2mb' } },
}
