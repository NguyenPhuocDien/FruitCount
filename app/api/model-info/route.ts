import { InvalidUpload, validateUploadForm } from '@/lib/upload-validation'
import { NextRequest, NextResponse } from 'next/server'
import { newRunId, runModelScript, safeUnlink, saveUpload } from '@/lib/python-runner'
import { authorizeBackend, forwardBackend } from '@/lib/backend'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const remote = await forwardBackend(req, '/api/model-info')
  if (remote) return remote
  const denied = authorizeBackend(req)
  if (denied) return denied
  if (process.env.FRUITCOUNT_ALLOW_MODEL_UPLOAD !== 'true') {
    return NextResponse.json({ error: 'Server chỉ dùng thư viện model đã cài.' }, { status: 403 })
  }
  let modelPath: string | null = null
  let labelsPath: string | null = null
  try {
    let form: FormData
    try { form = await req.formData() }
    catch { throw new InvalidUpload('Không đọc được dữ liệu multipart của request.') }
    validateUploadForm(form)
    const modelFile = form.get('modelFile') as File | null
    const labelsFile = form.get('labelsFile') as File | null
    if (!modelFile || modelFile.size === 0) {
      return NextResponse.json({ success: false, error: 'Chưa nhận được file mô hình để phân tích.' }, { status: 400 })
    }

    const runId = newRunId('inspect')
    modelPath = await saveUpload(modelFile, runId, 'model')
    const args = ['--model', modelPath, '--inspect', '--name', modelFile.name]
    if (labelsFile && labelsFile.size > 0) {
      labelsPath = await saveUpload(labelsFile, runId, 'labels')
      args.push('--labels', labelsPath)
    }
    const imgsz = form.get('imgsz')
    const norm = form.get('norm')
    if (imgsz && Number(imgsz) > 0) args.push('--imgsz', String(Number(imgsz)))
    if (norm) args.push('--norm', String(norm))

    const r = await runModelScript(args, 300_000, req.signal)
    if (req.signal.aborted) return new NextResponse(null, { status: 499 })
    if (!r.ok) return NextResponse.json({ success: false, error: r.error }, { status: 500 })
    return NextResponse.json(r.data, { status: r.data?.success ? 200 : 422 })
  } catch (err: any) {
    if (err instanceof InvalidUpload) return NextResponse.json({ success: false, error: err.message }, { status: 400 })
    return NextResponse.json({ success: false, error: err.message || 'Lỗi server khi phân tích model.' }, { status: 500 })
  } finally {
    safeUnlink(modelPath, labelsPath)
  }
}
