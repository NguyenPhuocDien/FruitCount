import { NextResponse } from 'next/server'
import { forwardBackend } from '@/lib/backend'
import { listLocalModels } from '@/lib/fruitcount-models'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const remote = await forwardBackend(req, '/api/health')
  if (remote) return remote
  try {
    const models = await listLocalModels()
    await promisify(execFile)(process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3'),
      ['-c', 'import torch, torchvision, numpy, cv2, PIL, ultralytics, ensemble_boxes, timm'], { timeout: 30000, windowsHide: true })
    const ready = models.filter(m => m.ready).length
    return NextResponse.json({ status: ready === 7 ? 'ready' : 'degraded', readyModels: ready, totalModels: models.length }, { status: ready === 7 ? 200 : 503 })
  } catch { return NextResponse.json({ status: 'unavailable', error: 'Python runtime hoặc model chưa sẵn sàng.' }, { status: 503 }) }
}
