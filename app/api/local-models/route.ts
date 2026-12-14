import { NextResponse } from 'next/server'
import { listLocalModels } from '@/lib/fruitcount-models'
import { authorizeBackend, forwardBackend } from '@/lib/backend'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const remote = await forwardBackend(req, '/api/local-models')
  if (remote) return remote
  const denied = authorizeBackend(req)
  if (denied) return denied
  try { return NextResponse.json({ models: await listLocalModels() }) }
  catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 500 }) }
}
