import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'

export function authorizeBackend(req: Request): Response | null {
  const token = process.env.FRUITCOUNT_BACKEND_TOKEN
  if (!token) return null
  const actual = Buffer.from(req.headers.get('authorization') || '')
  const expected = Buffer.from(`Bearer ${token}`)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
    ? null : NextResponse.json({ error: 'Backend authentication required.' }, { status: 401 })
}

export async function forwardBackend(req: Request, endpoint: string): Promise<Response | null> {
  const base = process.env.FRUITCOUNT_BACKEND_URL
  if (!base) {
    if (process.env.VERCEL) return NextResponse.json({ error: 'Backend chưa được cấu hình.' }, { status: 503 })
    return null
  }
  const url = new URL(base)
  if (url.protocol !== 'https:' && url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
    return NextResponse.json({ error: 'Backend URL phải dùng HTTPS.' }, { status: 503 })
  }
  const headers = new Headers()
  if (req.headers.get('content-type')) headers.set('content-type', req.headers.get('content-type')!)
  if (process.env.FRUITCOUNT_BACKEND_TOKEN) headers.set('authorization', `Bearer ${process.env.FRUITCOUNT_BACKEND_TOKEN}`)
  try {
    const response = await fetch(new URL(endpoint, url), { method: req.method, headers,
      body: req.method === 'GET' ? undefined : await req.arrayBuffer(),
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(290_000)]), cache: 'no-store', redirect: 'error' })
    return new Response(response.body, { status: response.status, headers: {
      'content-type': response.headers.get('content-type') || 'application/json', 'cache-control': 'no-store',
      ...(response.headers.get('retry-after') ? { 'retry-after': response.headers.get('retry-after')! } : {}) } })
  } catch {
    return NextResponse.json({ error: 'Không kết nối được backend. Vui lòng thử lại.' }, { status: 502 })
  }
}

// One Python model at a time per Node worker; reject overload instead of exhausting RAM/VRAM.
const state = globalThis as typeof globalThis & { fruitcountBusy?: boolean }
export function acquireInference() {
  if (state.fruitcountBusy) return null
  state.fruitcountBusy = true
  return () => { state.fruitcountBusy = false }
}
