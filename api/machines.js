import { Redis } from '@upstash/redis'

// Dream Machine share codes: POST a machine, get a short code back; GET ?code= to load it.
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const KEY = (c) => 'dream-machine:' + c
const MAX = 12000

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const redis = Redis.fromEnv()
    if (req.method === 'GET') {
      const code = String(req.query?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
      if (!code) return res.status(400).json({ error: 'no code' })
      const data = await redis.get(KEY(code))
      if (!data) return res.status(404).json({ error: 'not found' })
      return res.status(200).json({ machine: typeof data === 'string' ? JSON.parse(data) : data })
    }
    if (req.method === 'POST') {
      const machine = req.body?.machine
      const raw = JSON.stringify(machine ?? null)
      if (!machine || !Array.isArray(machine.parts) || machine.parts.length > 400 || raw.length > MAX) return res.status(400).json({ error: 'bad machine' })
      for (let tries = 0; tries < 6; tries++) {
        const code = Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('')
        const ok = await redis.set(KEY(code), raw, { nx: true, ex: 60 * 60 * 24 * 365 })
        if (ok) return res.status(200).json({ code })
      }
      return res.status(503).json({ error: 'try again' })
    }
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'method not allowed' })
  } catch (err) {
    console.error('machines failed', err)
    return res.status(500).json({ error: 'unavailable' })
  }
}
