// api/status.js
import { kv } from '@vercel/kv'

export default async function handler(req, res) {
  try {
    const email = String(req.query.email || '').toLowerCase().trim()
    if (!email) return res.status(400).json({ error: 'Missing email' })
    const key = `paid:${email}`
    const data = await kv.get(key)
    if (!data) return res.status(200).json({ ready: false })
    return res.status(200).json({ ready: true, url: data.url, exp: data.exp })
  } catch (e) {
    console.error(e)
    return res.status(500).json({ error: 'Internal error' })
  }
}
